import { useEffect, useRef, useState } from "react";
import { supabase } from "./supabaseClient";

// Pay with the Sentenco Maya QR, then tell us the payment details.
// The plan turns on right away for 3 days while the owner checks the payment in Maya
// (sql/qr_payments.sql). Also used to correct the details of a payment that is waiting.

export const QR_IMAGE = "/pay/maya-qr.png";
const PLAN_NAMES = { pro: "Pro", pro_plus: "Pro+" };
const peso = (n) => "₱" + Number(n).toLocaleString("en-PH", { maximumFractionDigits: 0 });

const ERRORS = {
  bad_reference: "Check the reference number. It should be 6 to 30 letters or numbers.",
  bad_name: "Type the name on the account you paid from.",
  bad_last4: "Type the last 4 digits of that account's mobile number.",
  bad_time: "Check the date and time you paid. It should be within the last 7 days.",
  reference_used: "That reference number was already sent. Check it against your receipt.",
  payment_waiting: "You already have a payment waiting to be checked. You can edit it on the Plans page.",
  not_waiting: "This payment has already been checked.",
  not_signed_in: "Sign in first, then try again.",
};
function friendly(error) {
  const key = Object.keys(ERRORS).find((k) => (error?.message || "").includes(k));
  return key ? ERRORS[key] : "Something went wrong. Please try again in a moment.";
}

// "2026-12-09T14:05" in the browser's own time, for <input type="datetime-local">.
function localInputValue(date) {
  const d = new Date(date);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// A fresh order number for every checkout, e.g. SN-7K3Q9P (no 0/O, 1/I look-alikes).
function newOrderCode() {
  const abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  return "SN-" + Array.from(bytes, (b) => abc[b % abc.length]).join("");
}

export default function QrPayDialog({ plan, period, amount, existing, onClose, onDone }) {
  const editing = !!existing;
  const [step, setStep] = useState(editing ? "details" : "start");
  const [orderCode] = useState(() => existing?.order_code || newOrderCode());
  const [orderDate] = useState(() => new Date());
  const [reference, setReference] = useState(existing?.reference_no || "");
  const [paidAt, setPaidAt] = useState(() => localInputValue(existing?.claimed_paid_at || Date.now()));
  const [payerName, setPayerName] = useState(existing?.payer_name || "");
  const [last4, setLast4] = useState(existing?.payer_last4 || "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [qrMissing, setQrMissing] = useState(false);
  const closeRef = useRef(null);

  // After "Generate QR", a short moment while the order is set up, then the payment card.
  useEffect(() => {
    if (step !== "preparing") return undefined;
    const t = setTimeout(() => setStep("pay"), 1100);
    return () => clearTimeout(t);
  }, [step]);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e) => { if (e.key === "Escape" && !busy) onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, onClose]);

  const planName = PLAN_NAMES[plan] || "Pro";
  const what = `${planName}, ${period === "year" ? "1 year" : "1 month"}`;
  const ready = reference.replace(/[^A-Za-z0-9]/g, "").length >= 6 && payerName.trim().length >= 2 && /^\d{4}$/.test(last4) && paidAt;

  async function submit(e) {
    e.preventDefault();
    if (!ready || busy) return;
    setBusy(true); setError("");
    const fields = {
      p_reference: reference.trim(),
      p_paid_at: new Date(paidAt).toISOString(),
      p_payer_name: payerName.trim(),
      p_payer_last4: last4,
    };
    const { data, error: err } = editing
      ? await supabase.rpc("update_qr_payment", { p_payment_id: existing.id, ...fields })
      : await supabase.rpc("submit_qr_payment", {
          p_plan: plan, p_period: period, ...fields, p_order_code: orderCode,
          p_test: !/^(www\.)?sentenco\.com$/i.test(window.location.hostname),
        });
    setBusy(false);
    if (err) { setError(friendly(err)); return; }
    setStep("done");
    onDone?.(data);
  }

  return (
    <div className="qrp-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget && !busy) onClose(); }}>
      <style>{CSS}</style>
      <div className="qrp-card" role="dialog" aria-modal="true" aria-labelledby="qrp-title">
        <button type="button" ref={closeRef} className="qrp-close" onClick={onClose} disabled={busy} aria-label="Close">&times;</button>

        {step === "start" && (
          <>
            <p className="qrp-eyebrow">Step 1 of 2</p>
            <h2 id="qrp-title" className="qrp-title">Pay for {what}</h2>
            <div className="qrp-ticket">
              <div className="qrp-ticket-head">
                <span className="qrp-brand"><img src="/logo-sentenco.png" alt="" />entenco</span>
                <span className="qrp-order">Order {orderCode}</span>
              </div>
              <div className="qrp-ticket-amt">
                <strong>{peso(amount)}</strong>
                <span>{what}</span>
              </div>
              <p className="qrp-start-note">Pay with GCash, Maya or your bank app.</p>
            </div>
            <button type="button" className="qrp-primary" onClick={() => setStep("preparing")}>Generate QR</button>
          </>
        )}

        {step === "preparing" && (
          <div className="qrp-preparing" role="status">
            <span className="qrp-spinner" aria-hidden="true" />
            <h2 id="qrp-title" className="qrp-title is-center">Generating your QR</h2>
            <p className="qrp-sub is-center">{what}, {peso(amount)}</p>
          </div>
        )}

        {step === "pay" && (
          <>
            <p className="qrp-eyebrow">Step 1 of 2</p>
            <h2 id="qrp-title" className="qrp-title">Scan and pay</h2>
            <div className="qrp-ticket">
              <div className="qrp-ticket-head">
                <span className="qrp-brand"><img src="/logo-sentenco.png" alt="" />entenco</span>
                <span className="qrp-order">Order {orderCode}</span>
              </div>
              <div className="qrp-ticket-amt">
                <strong>{peso(amount)}</strong>
                <span>{what}</span>
              </div>
              <div className="qrp-qr">
                {qrMissing ? (
                  <div className="qrp-qr-missing">The QR code is being set up. Please check back soon.</div>
                ) : (
                  <figure className="qrp-qr-fig">
                    <figcaption className="qrp-qr-name">SENTENCO</figcaption>
                    <img src={QR_IMAGE} alt={`QR code to pay ${peso(amount)} to Sentenco`} onError={() => setQrMissing(true)} />
                  </figure>
                )}
              </div>
              <div className="qrp-ticket-foot">
                <span>{orderDate.toLocaleString("en-PH", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" })}</span>
                <span>GCash · Maya · Banks</span>
              </div>
            </div>
            <ol className="qrp-steps">
              <li>Scan the QR with GCash, Maya or your bank app.</li>
              <li>Type the amount: <b>{peso(amount)}</b>.</li>
              <li>Pay, then keep your receipt open for the next step.</li>
            </ol>
            <p className="qrp-tip">Your app shows the receiver as the account holder, Sentenco's owner.</p>
            <button type="button" className="qrp-primary" disabled={qrMissing} onClick={() => setStep("details")}>I have paid</button>
          </>
        )}

        {step === "details" && (
          <form onSubmit={submit} noValidate>
            <p className="qrp-eyebrow">{editing ? "Fix your payment details" : "Step 2 of 2"}</p>
            <h2 id="qrp-title" className="qrp-title">{editing ? "Check your receipt" : "Your payment details"}</h2>
            <p className="qrp-sub">{editing ? "Copy the details again from the receipt in the app you paid with." : `We use these to find your ${peso(amount)} payment. ${planName} turns on as soon as you send them.`}</p>
            <label className="qrp-field">
              <span>Reference number</span>
              <input value={reference} onChange={(e) => { setReference(e.target.value); setError(""); }} placeholder="From your receipt" autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={40} required autoFocus />
            </label>
            <label className="qrp-field">
              <span>When did you pay?</span>
              <input type="datetime-local" value={paidAt} onChange={(e) => { setPaidAt(e.target.value); setError(""); }} required />
            </label>
            <label className="qrp-field">
              <span>Name on the account you paid from</span>
              <input value={payerName} onChange={(e) => { setPayerName(e.target.value); setError(""); }} placeholder="As shown in GCash, Maya or your bank" autoComplete="name" maxLength={80} required />
            </label>
            <label className="qrp-field">
              <span>Last 4 digits of that account's mobile number</span>
              <input value={last4} onChange={(e) => { setLast4(e.target.value.replace(/\D/g, "").slice(0, 4)); setError(""); }} placeholder="1234" inputMode="numeric" autoComplete="off" maxLength={4} required />
            </label>
            {error && <p className="qrp-error" role="alert">{error}</p>}
            <div className="qrp-actions">
              {!editing && <button type="button" className="qrp-ghost" onClick={() => setStep("pay")} disabled={busy}>Back</button>}
              <button type="submit" className="qrp-primary" disabled={!ready || busy}>{busy ? "Sending..." : editing ? "Save details" : `Turn on ${planName}`}</button>
            </div>
          </form>
        )}

        {step === "done" && (
          <>
            <p className="qrp-eyebrow">{editing ? "Saved" : "Thank you"}</p>
            <h2 id="qrp-title" className="qrp-title">{editing ? "Details updated" : `${planName} is on`}</h2>
            <p className="qrp-sub">
              {editing
                ? "We'll check your payment again and let you know in your notifications."
                : `Order ${orderCode}. We'll check your payment within 3 days. When it's confirmed, your full pass starts from the day you paid, and you'll get a notification.`}
            </p>
            <button type="button" className="qrp-primary" onClick={onClose}>Done</button>
          </>
        )}
      </div>
    </div>
  );
}

const CSS = `
.qrp-overlay { position: fixed; inset: 0; z-index: 500; background: rgba(27,42,74,0.4); display: flex; align-items: center; justify-content: center; padding: 16px; overflow-y: auto; }
.qrp-card { position: relative; width: 420px; max-width: 100%; background: #fff; border-radius: 26px; padding: 26px 24px 22px; color: #2B2A4A; font-family: 'Quicksand', sans-serif; box-shadow: 0 30px 70px -20px rgba(27,42,74,0.45); margin: auto; }
.qrp-card * { box-sizing: border-box; }
.qrp-close { position: absolute; right: 12px; top: 12px; width: 32px; height: 32px; border: none; border-radius: 50%; background: #F1F3F8; color: #2B2A4A; font-size: 20px; line-height: 1; cursor: pointer; }
.qrp-close:focus-visible { outline: 3px solid #1B2A4A; outline-offset: 2px; }
.qrp-eyebrow { margin: 0; font-size: 11px; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; color: #E0502F; }
.qrp-title { font-family: 'Fredoka', sans-serif; font-weight: 600; font-size: 24px; line-height: 1.15; margin: 4px 36px 6px 0; }
.qrp-sub { margin: 0 0 16px; font-size: 14px; font-weight: 600; line-height: 1.5; color: #6E6886; }
.qrp-title.is-center, .qrp-sub.is-center { text-align: center; margin-right: 0; }
.qrp-preparing { display: flex; flex-direction: column; align-items: center; padding: 34px 0 18px; }
.qrp-spinner { width: 44px; height: 44px; border-radius: 50%; border: 4px solid #FDECE5; border-top-color: #FF6B4A; animation: qrp-spin 0.8s linear infinite; margin-bottom: 18px; }
@keyframes qrp-spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .qrp-spinner { animation-duration: 2.4s; } }
.qrp-ticket { margin: 8px 0 0; border-radius: 22px; overflow: hidden; background: #fff; box-shadow: 0 0 0 1.5px #E7E9F0, 0 16px 32px -24px rgba(27,42,74,0.5); }
.qrp-ticket-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; background: #FDECE5; color: #1B2A4A; padding: 10px 14px; }
.qrp-brand { display: inline-flex; align-items: center; font-family: 'Fredoka', sans-serif; font-weight: 600; font-size: 17px; }
.qrp-brand img { height: 22px; width: auto; margin-right: 1px; }
.qrp-order { font-size: 12px; font-weight: 700; letter-spacing: 0.05em; background: #fff; color: #E0502F; border-radius: 999px; padding: 4px 10px; }
.qrp-ticket-amt { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; padding: 12px 16px 4px; }
.qrp-ticket-amt strong { font-family: 'Fredoka', sans-serif; font-weight: 600; font-size: 30px; color: #1B2A4A; }
.qrp-ticket-amt span { font-size: 13px; font-weight: 700; color: #6E6886; }
.qrp-qr { padding: 6px 16px 10px; display: flex; justify-content: center; }
.qrp-qr-fig { margin: 0; width: 100%; max-width: 250px; display: flex; flex-direction: column; align-items: center; }
.qrp-qr-name { font-family: 'Quicksand', sans-serif; font-weight: 700; font-size: 17px; letter-spacing: 0.06em; color: #1B2A4A; margin: 6px 0 2px; }
.qrp-qr img { display: block; width: 100%; max-width: 250px; height: auto; }
.qrp-start-note { margin: 0; padding: 4px 16px 14px; font-size: 13px; font-weight: 600; color: #6E6886; }
.qrp-ticket-foot { display: flex; justify-content: space-between; gap: 8px; border-top: 2px dashed #E7E9F0; padding: 9px 16px; font-size: 11.5px; font-weight: 700; color: #8B84A3; }
.qrp-steps { margin: 14px 0 0; padding-left: 20px; font-size: 13.5px; font-weight: 600; line-height: 1.6; color: #2B2A4A; }
.qrp-steps b { color: #E0502F; }
.qrp-qr-missing { padding: 40px 16px; text-align: center; font-size: 14px; font-weight: 700; color: #6E6886; }
.qrp-tip { margin: 8px 2px 0; font-size: 12.5px; font-weight: 600; line-height: 1.5; color: #6E6886; }
.qrp-field { display: flex; flex-direction: column; gap: 6px; margin: 0 0 12px; font-size: 13px; font-weight: 700; }
.qrp-field input { border: 1.5px solid #E3E6EE; border-radius: 12px; padding: 11px 13px; font: inherit; font-size: 15px; font-weight: 600; color: #2B2A4A; background: #fff; width: 100%; }
.qrp-field input:focus { outline: none; border-color: #FF6B4A; box-shadow: 0 0 0 3px rgba(255,107,74,0.18); }
.qrp-error { margin: 0 0 12px; background: #FBE3E0; color: #B3261E; border-radius: 12px; padding: 10px 12px; font-size: 13px; font-weight: 700; line-height: 1.45; }
.qrp-actions { display: flex; gap: 8px; margin-top: 4px; }
.qrp-primary { flex: 1; width: 100%; margin-top: 16px; font: inherit; font-weight: 700; font-size: 15px; color: #fff; background: #FF6B4A; border: none; border-radius: 999px; padding: 13px 20px; cursor: pointer; box-shadow: 0 10px 22px -10px rgba(255,107,74,0.75); }
.qrp-actions .qrp-primary { margin-top: 0; }
.qrp-primary:hover:not(:disabled) { background: #E0502F; }
.qrp-primary:disabled { opacity: 0.5; cursor: default; box-shadow: none; }
.qrp-ghost { font: inherit; font-weight: 700; font-size: 15px; color: #2B2A4A; background: #F1F3F8; border: none; border-radius: 999px; padding: 13px 20px; cursor: pointer; }
.qrp-primary:focus-visible, .qrp-ghost:focus-visible { outline: 3px solid #1B2A4A; outline-offset: 2px; }
`;
