import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "./AuthContext";
import { supabase } from "./supabaseClient";
import AuthForm from "./AuthForm";
import QrPayDialog from "./QrPayDialog";
import { PASS_LENGTHS, PASS_PRICES, lengthOf, lengthLabel, savePercent } from "./passLengths";

// How teachers pay: "qr" = scan the Sentenco Maya QR, then the owner checks (sql/qr_payments.sql).
// "checkout" = Maya Checkout (api/maya-checkout.js), once Maya gives live API keys.
const PAY_WITH = "qr";

function CheckIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4.5 10.5l3.5 3.5 7.5-8" />
    </svg>
  );
}

// What each plan unlocks (kept in line with the real gates: RouteAccessGate, audienceAccess, unseenAccess, Library).
// Prices are in pesos (src/passLengths.js); the database keeps its own copy in sql/qr_payments.sql
// and never trusts the browser's amount. Maya Checkout (api/_maya.js) only knows 1 month and 1 year.
const TIERS = [
  { key: "free", name: "Free" },
  { key: "pro", name: "Pro", price: PASS_PRICES.pro, wasMonthly: 499, highlighted: true },
  { key: "pro_plus", name: "Pro+", price: PASS_PRICES.pro_plus, wasMonthly: 599 },
];

// The comparison table: [label, Free, Pro, Pro+]. true = included, false = not, text = partly.
const COMPARE = [
  { group: "Community" },
  ["Homeroom: community, Teacher's Desk and clock", true, true, true],
  ["Follow, connect and message other teachers", true, true, true],
  ["Teacher's Desk always unlocked", "After 3 posts, comments or likes a day", true, true],
  { group: "Lessons" },
  ["Articles (the Gazette)", true, true, true],
  ["Letter Board games", true, true, true],
  ["Story books", "Kids", "Kids, Teens, Adults", "Kids, Teens, Adults"],
  ["Every lesson in Speaking, Grammar, Vocabulary, Writing and Listening", false, true, true],
  ["Unseen Reading: 269 reading cases", false, true, true],
  ["Custom Lessons made for your students", false, true, true],
  { group: "Curriculum" },
  ["SPARK trial classes", "Kids", "Kids", "Kids, Teens, Adults"],
  ["The full A1 and A2 curriculum: 384 ready-to-teach lessons", false, false, true],
  ["Kids (Discover, Soar), Teens (Ignite, Ablaze), Adults (Sprout, Bloom)", false, false, true],
  ["A teacher guide for every curriculum lesson", false, false, true],
];

function CompareMark({ value, navy }) {
  if (value === true) return <span className={`sub-mark${navy ? " is-navy" : ""}`} aria-label="Included"><CheckIcon /></span>;
  if (value === false) return <span className="sub-mark-no" aria-label="Not included">&ndash;</span>;
  return <span className="sub-mark-text">{value}</span>;
}

const peso = (n) => "₱" + Number(n).toLocaleString("en-PH", { maximumFractionDigits: 0 });

const ERRORS = {
  trial_already_used: "You've already used your free trial.",
  invalid_code: "That code isn't valid. Check it and try again.",
  code_expired: "That code has expired.",
  code_used_up: "That code has already been used the maximum number of times.",
  already_redeemed: "You've already redeemed that code.",
  not_signed_in: "Sign in first, then try again.",
};

function friendlyError(error) {
  const key = Object.keys(ERRORS).find((k) => (error?.message || "").includes(k));
  return key ? ERRORS[key] : "Something went wrong. Please try again in a moment.";
}

const PLAN_NAMES = { free: "Free", pro: "Pro", pro_plus: "Pro+" };

function daysLeft(endsAt) {
  return Math.max(1, Math.ceil((new Date(endsAt).getTime() - Date.now()) / 86400000));
}
function niceDate(endsAt) {
  return new Date(endsAt).toLocaleDateString("en-PH", { month: "long", day: "numeric", timeZone: "Asia/Manila" });
}

function AccessPanel({ qrConfirmed, onChoose }) {
  const { user, plan, planInfo, refreshPlan } = useAuth();
  const [authMode, setAuthMode] = useState(null);
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState("");
  const [codeOpen, setCodeOpen] = useState(false);
  const [message, setMessage] = useState(null); // { kind: "ok" | "error", text }

  async function startTrial() {
    setBusy(true); setMessage(null);
    const { error } = await supabase.rpc("start_trial");
    setBusy(false);
    if (error) { setMessage({ kind: "error", text: friendlyError(error) }); return; }
    await refreshPlan();
    setMessage({ kind: "ok", text: "Your 7-day free trial has started. Everything is unlocked." });
  }

  async function redeem(e) {
    e.preventDefault();
    if (!code.trim()) { setMessage({ kind: "error", text: "Enter your code first." }); return; }
    setBusy(true); setMessage(null);
    const { error } = await supabase.rpc("redeem_code", { p_code: code });
    setBusy(false);
    if (error) { setMessage({ kind: "error", text: friendlyError(error) }); return; }
    setCode("");
    await refreshPlan();
    setMessage({ kind: "ok", text: "Code redeemed. Your access is active." });
  }

  const active = planInfo.source === "trial" || planInfo.source === "grant";
  let headline; let sub; let action = null;
  if (!user) {
    headline = "Try everything free for 7 days";
    sub = "Pro+ access: every category and the full curriculum. No card needed.";
    action = <button type="button" className="sub-access-btn" onClick={() => setAuthMode("signup")}>Create a free account to start</button>;
  } else if (planInfo.notSetUp) {
    headline = "Free trials are opening soon";
    sub = "We're setting up beta access. Check back in a little while.";
  } else if (planInfo.source === "pending" && planInfo.endsAt && qrConfirmed) {
    headline = "Payment confirmed";
    sub = `Your ${PLAN_NAMES[plan]} pass starts ${niceDate(planInfo.endsAt)}. Everything stays unlocked until then.`;
  } else if (planInfo.source === "pending" && planInfo.endsAt) {
    headline = `${PLAN_NAMES[plan]} is on while we check your payment`;
    sub = `Everything in ${PLAN_NAMES[plan]} is unlocked until ${niceDate(planInfo.endsAt)}. When your payment is confirmed, your full pass starts the next day.`;
  } else if (planInfo.source === "paid" && planInfo.endsAt) {
    headline = `${PLAN_NAMES[plan]} is active`;
    sub = `Paid until ${niceDate(planInfo.endsAt)} (${daysLeft(planInfo.endsAt)} day${daysLeft(planInfo.endsAt) === 1 ? "" : "s"} left). Buy another pass any time: it starts when this one ends.`;
  } else if (active) {
    const what = planInfo.source === "trial" ? "Free trial" : "Free access";
    headline = `${what} active: ${PLAN_NAMES[plan]}`;
    sub = `${daysLeft(planInfo.endsAt)} day${daysLeft(planInfo.endsAt) === 1 ? "" : "s"} left. Ends ${niceDate(planInfo.endsAt)}.`;
  } else if (planInfo.trialAvailable) {
    headline = "Try everything free for 7 days";
    sub = "Pro+ access: every category and the full curriculum. No card needed. Your 7 days start when you press the button.";
    action = <button type="button" className="sub-access-btn" disabled={busy} onClick={startTrial}>{busy ? "Starting..." : "Start my free trial"}</button>;
  } else if (plan === "free") {
    headline = "Your free trial has ended";
    sub = "You still have Homeroom, Articles, Kids stories and the Letter Board. Pick a plan below to unlock the rest, or use a code if you were invited.";
  } else {
    headline = `You're on ${PLAN_NAMES[plan]}`;
    sub = "Everything in your plan is unlocked.";
  }

  const showBar = user && active && planInfo.endsAt && planInfo.source === "trial";
  const barPct = showBar ? Math.min(100, Math.round((daysLeft(planInfo.endsAt) / 7) * 100)) : 0;
  if (showBar) {
    headline = `Free trial: ${daysLeft(planInfo.endsAt)} day${daysLeft(planInfo.endsAt) === 1 ? "" : "s"} left`;
    sub = `${PLAN_NAMES[plan]} is unlocked until ${niceDate(planInfo.endsAt)}. Pick a plan to keep it.`;
    action = <button type="button" className="sub-access-btn" onClick={onChoose}>Choose a plan</button>;
  }

  return (
    <div className="sub-rib">
      <div className="sub-rib-text">
        <p className="sub-rib-eyebrow">{planInfo.source === "paid" || planInfo.source === "pending" ? "Your plan" : active ? (planInfo.source === "trial" ? "Free trial" : "Free access") : "Beta access"}</p>
        <h3 className="sub-rib-title">{headline}</h3>
        <p className="sub-rib-sub">{sub}</p>
      </div>
      <div className="sub-rib-actions">
        {action}
        {user && !planInfo.notSetUp && (
          codeOpen ? (
            <form className="sub-redeem-row" onSubmit={redeem}>
              <input id="sub-code" className="sub-redeem-input" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Your code" aria-label="Your code" autoComplete="off" spellCheck={false} autoFocus />
              <button type="submit" className="sub-redeem-btn" disabled={busy}>Redeem</button>
              <button type="button" className="sub-redeem-cancel" onClick={() => { setCodeOpen(false); setCode(""); }} aria-label="Close">&times;</button>
            </form>
          ) : (
            <button type="button" className="sub-redeem-toggle" onClick={() => setCodeOpen(true)}>Have a code?</button>
          )
        )}
      </div>
      {showBar && <div className="sub-bar" aria-hidden="true"><i style={{ width: `${barPct}%` }} /></div>}
      {message && <p className={`sub-access-msg is-${message.kind}`} role="status">{message.text}</p>}
      {authMode && <AuthForm mode={authMode} onClose={() => setAuthMode(null)} />}
    </div>
  );
}

const PAY_MESSAGES = {
  cancelled: { kind: "info", text: "Payment cancelled. Nothing was charged." },
  failed: { kind: "error", text: "The payment didn't go through. Nothing was charged. You can try again, or use another card or wallet." },
  expired: { kind: "error", text: "The payment page expired before it was finished. Nothing was charged. You can start again." },
  pending: { kind: "info", text: "Maya is still processing your payment. Your plan turns on as soon as it's confirmed; you can refresh this page in a minute." },
};

async function callApi(path, body) {
  const { data } = await supabase.auth.getSession();
  const token = data?.session?.access_token;
  const res = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body),
  });
  let json = {};
  try { json = await res.json(); } catch { /* empty */ }
  return { ok: res.ok, json };
}

// The teacher's latest QR payment: waiting, can't be found, confirmed or revoked.
function QrPaymentStatus({ payment, onEdit }) {
  if (!payment) return null;
  const recent = payment.recent;
  const label = `${PLAN_NAMES[payment.plan]}, ${lengthLabel(payment.period)} (${peso(payment.amount)})`;
  if (payment.review_status === "to_check") {
    return (
      <div className="sub-qr is-wait" role="status">
        <div><b>Payment sent, we're checking it.</b> {label}.{payment.order_code ? ` Order ${payment.order_code}.` : ""} Reference {payment.reference_no}. We'll confirm it within 3 days.</div>
        <button type="button" className="sub-qr-btn" onClick={onEdit}>Edit reference</button>
      </div>
    );
  }
  if (payment.review_status === "cant_find") {
    return (
      <div className="sub-qr is-warn" role="alert">
        <div><b>We couldn't find your payment.</b> Please check the reference number against your receipt. Your access stays on while you fix it.</div>
        <button type="button" className="sub-qr-btn" onClick={onEdit}>Fix reference</button>
      </div>
    );
  }
  if (payment.review_status === "revoked" && recent) {
    return (
      <div className="sub-qr is-warn" role="status">
        <div><b>We couldn't confirm your payment</b> for {label}, so the access was turned off. If you did pay, message us with your receipt and we'll sort it out.</div>
      </div>
    );
  }
  if (payment.review_status === "confirmed" && recent) {
    return <div className="sub-qr is-ok" role="status"><div><b>Payment confirmed.</b> {label}. Your pass starts the day after we confirmed it. Thank you!</div></div>;
  }
  return null;
}

export default function Subscription() {
  const { user, plan, planInfo, refreshPlan } = useAuth();
  const [period, setPeriod] = useState("month");
  const [notice, setNotice] = useState(null); // { kind: "ok" | "error" | "info", text }
  const [busyTier, setBusyTier] = useState(null);
  const [authMode, setAuthMode] = useState(null);
  const [qrPay, setQrPay] = useState(null); // { plan, period, amount, existing? }
  const [qrPayment, setQrPayment] = useState(null); // latest QR payment of this teacher
  const handled = useRef(false);
  const tableRef = useRef(null);
  const testMode = typeof window !== "undefined" && !/^(www\.)?sentenco\.com$/i.test(window.location.hostname);

  // Back from Maya: /library/subscription?pay=done|failed|cancelled&ref=<payment id>
  useEffect(() => {
    if (handled.current || !user) return;
    const params = new URLSearchParams(window.location.search);
    const pay = params.get("pay");
    const ref = params.get("ref");
    if (!pay || !ref) return;
    handled.current = true;
    const clean = () => window.history.replaceState(null, "", window.location.pathname);
    (async () => {
      setNotice({ kind: "info", text: "Checking your payment with Maya..." });
      let result = null;
      for (let i = 0; i < 5; i++) {
        const { ok, json } = await callApi("/api/maya-confirm", { ref });
        result = ok ? json : { status: "error", error: json.error };
        if (!ok || result.status !== "pending" || pay !== "done") break;
        await new Promise((r) => setTimeout(r, 2500));
      }
      clean();
      if (result?.status === "paid") {
        await refreshPlan();
        const until = result.ends_at ? ` until ${niceDate(result.ends_at)}` : "";
        setNotice({ kind: "ok", text: `Payment received. ${PLAN_NAMES[result.plan] || "Your plan"} is active${until}. Thank you!` });
      } else if (result?.status && PAY_MESSAGES[result.status]) {
        setNotice(PAY_MESSAGES[pay === "cancelled" && result.status === "pending" ? "cancelled" : result.status]);
      } else {
        setNotice({ kind: "error", text: result?.error || "We couldn't check the payment just now. If you paid, your plan turns on shortly; refresh this page in a minute." });
      }
    })();
  }, [user, refreshPlan]);

  const fetchQrPayment = useCallback(() => {
    if (!user) return Promise.resolve(null);
    return supabase.from("payments")
      .select("id, plan, period, amount, reference_no, claimed_paid_at, payer_name, payer_last4, review_status, reviewed_at, created_at, order_code")
      .eq("user_id", user.id).eq("provider", "maya_qr")
      .order("created_at", { ascending: false }).limit(1)
      .then(({ data }) => {
        const p = data?.[0];
        // "recent" = checked or sent in the last 7 days (old confirmations stop showing).
        return p ? { ...p, recent: Date.now() - new Date(p.reviewed_at || p.created_at).getTime() < 7 * 86400000 } : null;
      });
  }, [user]);
  const loadQrPayment = () => fetchQrPayment().then(setQrPayment);
  useEffect(() => {
    let off = false;
    fetchQrPayment().then((p) => { if (!off) setQrPayment(p); });
    return () => { off = true; };
  }, [fetchQrPayment]);

  const waiting = user && qrPayment && (qrPayment.review_status === "to_check" || qrPayment.review_status === "cant_find");

  async function handleUpgrade(tier) {
    if (!user) { setAuthMode("signup"); return; }
    if (PAY_WITH === "qr") {
      if (waiting) {
        setNotice({ kind: "info", text: "You already have a payment waiting to be checked. You can buy another pass once it's confirmed." });
        return;
      }
      setNotice(null);
      setQrPay({ plan: tier.key, period, amount: tier.price[period] });
      return;
    }
    setBusyTier(tier.key);
    setNotice(null);
    const { ok, json } = await callApi("/api/maya-checkout", { plan: tier.key, period });
    if (ok && json.redirectUrl) {
      window.location.assign(json.redirectUrl);
      return;
    }
    setBusyTier(null);
    setNotice({ kind: "error", text: json.error || "We couldn't open the payment page. Please try again." });
  }

  const paidOrTrial = planInfo.source === "paid" || planInfo.source === "grant" || planInfo.source === "trial";

  return (
    <div className="sub-shell">
      <style>{CSS}</style>
      <div className="sub-page">
        <div className="sub-intro">
          <h2 className="sub-heading">Pick the plan that fits your teaching</h2>
          <p className="sub-lede">Start free. Upgrade when the lessons or the curriculum become part of your daily routine.</p>
        </div>

        <AccessPanel
          qrConfirmed={!!(user && qrPayment?.review_status === "confirmed" && qrPayment.recent)}
          onChoose={() => tableRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
        />

        <QrPaymentStatus payment={user ? qrPayment : null} onEdit={() => setQrPay({ plan: qrPayment.plan, period: qrPayment.period, amount: qrPayment.amount, existing: qrPayment })} />

        {notice && (
          <div className={`sub-notice is-${notice.kind}`} role="status">
            {notice.text}
            <button type="button" className="sub-notice-close" onClick={() => setNotice(null)} aria-label="Dismiss">&times;</button>
          </div>
        )}

        <div className="sub-period" role="group" aria-label="How long">
          {PASS_LENGTHS.map((l) => {
            const save = Math.min(savePercent("pro", l.key), savePercent("pro_plus", l.key)); // true for both plans
            return (
              <button key={l.key} type="button" aria-pressed={period === l.key} onClick={() => setPeriod(l.key)}>
                <span>{l.label}</span>{save > 0 && <span className="sub-save">Save {save}%</span>}
              </button>
            );
          })}
        </div>

        <div className="sub-cmp-wrap" ref={tableRef}>
          <table className="sub-cmp">
            <colgroup><col className="sub-cmp-col-label" /><col /><col className="is-pro" /><col /></colgroup>
            <thead>
              <tr>
                <th scope="col" className="sub-cmp-corner">
                  <span className="sub-cmp-corner-title">What you get</span>
                  <span className="sub-cmp-corner-sub">Prices for {lengthLabel(period)}</span>
                </th>
                {TIERS.map((t) => {
                  const isCurrent = plan === t.key && (t.key === "free" || paidOrTrial);
                  const price = t.price?.[period];
                  const months = lengthOf(period).months;
                  let cta; let onClick = () => handleUpgrade(t); let disabled = busyTier !== null;
                  if (t.key === "free") {
                    if (!user) { cta = "Sign up free"; onClick = () => setAuthMode("signup"); }
                    else { cta = plan === "free" ? "Current plan" : "Included"; disabled = true; }
                  } else {
                    cta = busyTier === t.key ? "Opening Maya..." : isCurrent && planInfo.source === "paid" ? `Add ${lengthLabel(period)}` : `Get ${t.name}`;
                  }
                  return (
                    <th scope="col" key={t.key} className={`sub-cmp-head${t.highlighted ? " is-pro" : ""}`}>
                      {t.highlighted && <span className="sub-cmp-pill">Most popular</span>}
                      {isCurrent && t.key !== "free" && <span className="sub-cmp-pill is-yours">Your plan</span>}
                      <span className="sub-cmp-name">{t.name}</span>
                      <span className="sub-cmp-price">{price ? peso(price) : "\u20B10"}</span>
                      {price ? (
                        <span className="sub-cmp-per">
                          <s>{peso(t.wasMonthly * months)}</s>{" "}
                          {months === 1 ? "a month" : `about ${peso(Math.round(price / months))} a month`}
                        </span>
                      ) : (
                        <span className="sub-cmp-per">forever</span>
                      )}
                      <button type="button" className={`sub-cmp-cta${t.highlighted ? " is-coral" : ""}${t.key === "free" && user ? " is-ghost" : ""}`} disabled={disabled} onClick={onClick}>
                        {cta}
                      </button>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {COMPARE.map((row) => row.group ? (
                <tr className="sub-cmp-group" key={row.group}><th colSpan={4} scope="colgroup">{row.group}</th></tr>
              ) : (
                <tr key={row[0]}>
                  <th scope="row">{row[0]}</th>
                  <td><CompareMark value={row[1]} /></td>
                  <td className="is-pro"><CompareMark value={row[2]} /></td>
                  <td><CompareMark value={row[3]} navy /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="sub-faq">
          <details open>
            <summary>How do I pay?</summary>
            {PAY_WITH === "qr" ? (
              <p>Scan our QR with GCash, Maya or your bank app, then send the reference number from your receipt. Your plan turns on right away, and we confirm the payment within 3 days.
                {testMode && <><br /><b>Test mode:</b> payments sent here are marked Test and don't count as income.</>}
              </p>
            ) : (
              <p>Pay on Maya's secure page with the Maya app, QR Ph (works with GCash and other banks) or a credit or debit card.
                {testMode && <><br /><b>Test mode:</b> no real money moves here. Use Maya's test card 4123 4501 3100 1381, any name, 12/30, CVV 123, password mctest1.</>}
              </p>
            )}
          </details>
          <details>
            <summary>Does it renew by itself?</summary>
            <p>No. Every pass is paid once, and we'll remind you before yours ends. If you buy another pass while one is active, it starts when the current one ends.</p>
          </details>
          <details>
            <summary>Why are these prices lower than the crossed-out ones?</summary>
            <p>They're early adopter prices for teachers who join now.</p>
          </details>
        </div>

        <p className="sub-legal-note">
          By subscribing you agree to our <a href="/library/legal/terms">Terms of Service</a> and{" "}
          <a href="/library/legal/refund">Refund & Cancellation Policy</a>.
        </p>
      </div>
      {authMode && <AuthForm mode={authMode} onClose={() => setAuthMode(null)} />}
      {qrPay && (
        <QrPayDialog
          plan={qrPay.plan} period={qrPay.period} amount={qrPay.amount} existing={qrPay.existing}
          onClose={() => setQrPay(null)}
          onDone={() => { refreshPlan(); loadQrPayment(); }}
        />
      )}
    </div>
  );
}

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Fredoka:wght@600;700&family=Quicksand:wght@500;600;700&display=swap');

.sub-shell {
  --ink: #2B2A4A; --muted: #8B84A3; --coral: #FF6B4A; --coral-deep: #E0502F; --coral-pale: #FDECE5; --navy: #1B2A4A; --hair: rgba(43,42,74,0.1);
  min-height: 100%; background: #F1F3F8; color: var(--ink); font-family: 'Quicksand', sans-serif;
}
.sub-shell * { box-sizing: border-box; }
.sub-page { max-width: 1040px; margin: 0 auto; padding: 32px 24px 100px; }

.sub-intro { text-align: center; max-width: 580px; margin: 0 auto 20px; }
.sub-heading { font-family: 'Fredoka', sans-serif; font-weight: 600; font-size: 34px; line-height: 1.12; margin: 6px 0 8px; text-wrap: balance; }
.sub-lede { margin: 0; font-size: 15px; font-weight: 600; line-height: 1.55; color: var(--muted); }

.sub-rib {
  position: relative; display: flex; align-items: center; gap: 12px 18px; flex-wrap: wrap;
  background: linear-gradient(90deg, #fff, #FFF4EF); border: 1.5px solid #FBD5CB; border-radius: 20px; padding: 14px 18px; margin: 0 auto 22px; max-width: 780px;
}
.sub-bar { flex-basis: 100%; height: 8px; border-radius: 99px; background: #F1E3DE; overflow: hidden; }
.sub-bar i { display: block; height: 100%; background: linear-gradient(90deg, var(--coral), #FF9B6A); border-radius: 99px; }
.sub-rib-text { flex: 1; min-width: 230px; }
.sub-rib-eyebrow { margin: 0; font-size: 11px; letter-spacing: 0.1em; text-transform: uppercase; font-weight: 700; color: var(--coral-deep); }
.sub-rib-title { font-family: 'Fredoka', sans-serif; font-weight: 600; font-size: 19px; margin: 2px 0; }
.sub-rib-sub { margin: 0; font-size: 13.5px; font-weight: 600; line-height: 1.5; color: var(--muted); }
.sub-rib-fine { margin: 6px 0 0; font-size: 12px; font-weight: 600; color: var(--muted); }
.sub-rib-actions { display: flex; flex-direction: column; align-items: flex-end; gap: 4px; }
.sub-access-btn {
  font-family: 'Quicksand', sans-serif; font-weight: 700; font-size: 14px; color: #fff; background: var(--coral); border: none; border-radius: 999px;
  padding: 12px 22px; cursor: pointer; white-space: nowrap; box-shadow: 0 10px 22px -10px rgba(255,107,74,0.75); transition: background 0.15s;
}
.sub-access-btn:hover:not(:disabled) { background: var(--coral-deep); }
.sub-access-btn:disabled { opacity: 0.6; cursor: default; }
.sub-access-btn:focus-visible { outline: 3px solid var(--navy); outline-offset: 2px; }
.sub-redeem-toggle { font-family: 'Quicksand', sans-serif; font-weight: 700; font-size: 13px; color: var(--coral-deep); background: none; border: none; padding: 4px 2px; cursor: pointer; text-decoration: underline; text-underline-offset: 3px; border-radius: 6px; }
.sub-redeem-toggle:hover { color: #C2411F; }
.sub-redeem-toggle:focus-visible { outline: 3px solid var(--navy); outline-offset: 2px; }
.sub-redeem-row { display: flex; align-items: center; gap: 6px; max-width: 300px; }
.sub-redeem-input {
  flex: 1; min-width: 0; font-family: 'Quicksand', sans-serif; font-weight: 700; font-size: 13px; letter-spacing: 0.04em; text-transform: uppercase;
  border: 1.5px solid var(--hair); border-radius: 10px; padding: 7px 11px; background: #fff; color: var(--ink);
}
.sub-redeem-input:focus { outline: 3px solid var(--navy); outline-offset: 1px; }
.sub-redeem-btn { font-family: 'Quicksand', sans-serif; font-weight: 700; font-size: 13px; color: #fff; background: var(--navy); border: none; border-radius: 10px; padding: 8px 14px; cursor: pointer; }
.sub-redeem-btn:disabled { opacity: 0.6; cursor: default; }
.sub-redeem-cancel { width: 28px; height: 28px; border: none; border-radius: 50%; background: none; color: var(--muted); font-size: 18px; line-height: 1; cursor: pointer; flex-shrink: 0; }
.sub-redeem-cancel:hover { background: rgba(43,42,74,0.08); color: var(--ink); }
.sub-access-msg { flex-basis: 100%; font-size: 13.5px; font-weight: 600; margin: 0; border-radius: 12px; padding: 10px 14px; }
.sub-access-msg.is-ok { background: #E3F5EA; color: #1F7A47; }
.sub-access-msg.is-error { background: #FBE3E0; color: #B3261E; }

.sub-notice { position: relative; max-width: 780px; margin: -12px auto 22px; background: #FFF4D6; color: #7A5C0C; border-radius: 18px; padding: 12px 40px 12px 16px; font-size: 13.5px; font-weight: 700; line-height: 1.5; }
.sub-notice.is-ok { background: #E3F5EA; color: #1F7A47; }
.sub-notice.is-error { background: #FBE3E0; color: #B3261E; }
.sub-notice.is-info { background: #EAF0FB; color: #2B3F6B; }
.sub-period { display: flex; justify-content: center; gap: 4px; width: max-content; max-width: 100%; margin: 0 auto 22px; padding: 4px; background: #fff; border-radius: 999px; box-shadow: 0 1px 2px rgba(27,42,74,0.06), 0 10px 22px -18px rgba(27,42,74,0.4); }
.sub-period button { font-family: 'Quicksand', sans-serif; font-weight: 700; font-size: 14px; color: var(--ink); background: none; border: none; border-radius: 999px; padding: 9px 16px; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 7px; white-space: nowrap; }
.sub-period button[aria-pressed="true"] { background: var(--navy); color: #fff; }
.sub-period button:focus-visible { outline: 3px solid var(--coral); outline-offset: 2px; }
.sub-save { font-size: 11px; font-weight: 700; background: var(--coral-pale); color: var(--coral-deep); border-radius: 999px; padding: 2px 8px; }
.sub-period button[aria-pressed="true"] .sub-save { background: var(--coral); color: #fff; }
.sub-notice-close { position: absolute; right: 8px; top: 8px; width: 26px; height: 26px; border: none; border-radius: 50%; background: none; color: inherit; font-size: 18px; cursor: pointer; }

.sub-cmp-wrap { background: #fff; border-radius: 26px; overflow: hidden; box-shadow: 0 20px 40px -30px rgba(27,42,74,0.45); scroll-margin-top: 90px; }
.sub-cmp { width: 100%; border-collapse: collapse; table-layout: fixed; }
.sub-cmp-col-label { width: 34%; }
.sub-cmp col.is-pro, .sub-cmp .is-pro { background: #FFF7F4; }
.sub-cmp th, .sub-cmp td { padding: 13px 16px; border-bottom: 1px solid var(--hair); font-size: 14px; font-weight: 600; text-align: center; vertical-align: middle; }
.sub-cmp tbody th { text-align: left; }
.sub-cmp-corner { text-align: left !important; vertical-align: bottom !important; border-bottom: none !important; }
.sub-cmp-corner-title { display: block; font-family: 'Fredoka', sans-serif; font-weight: 600; font-size: 18px; }
.sub-cmp-corner-sub { display: block; font-size: 12px; font-weight: 700; color: var(--muted); }
.sub-cmp-head { padding: 20px 14px 16px !important; border-bottom: none !important; vertical-align: bottom !important; }
.sub-cmp-head > span { display: block; }
.sub-cmp-pill { width: max-content; margin: 0 auto 4px; font-size: 10.5px; letter-spacing: 0.08em; text-transform: uppercase; font-weight: 700; background: var(--coral); color: #fff; border-radius: 999px; padding: 3px 10px; }
.sub-cmp-pill.is-yours { background: var(--navy); }
.sub-cmp-name { font-family: 'Fredoka', sans-serif; font-weight: 600; font-size: 22px; }
.sub-cmp-price { font-family: 'Fredoka', sans-serif; font-weight: 600; font-size: 30px; line-height: 1.15; }
.sub-cmp-per { font-size: 12px; font-weight: 700; color: var(--muted); min-height: 18px; }
.sub-cmp-per s { opacity: 0.8; }
.sub-cmp-cta { width: 100%; margin-top: 10px; font-family: 'Quicksand', sans-serif; font-weight: 700; font-size: 13.5px; border: none; border-radius: 999px; padding: 10px 14px; cursor: pointer; background: var(--navy); color: #fff; transition: background 0.15s; }
.sub-cmp-cta:hover:not(:disabled) { background: #12203B; }
.sub-cmp-cta.is-coral { background: var(--coral); box-shadow: 0 10px 22px -10px rgba(255,107,74,0.75); }
.sub-cmp-cta.is-coral:hover:not(:disabled) { background: var(--coral-deep); }
.sub-cmp-cta.is-ghost, .sub-cmp-cta:disabled { background: #F1F3F8; color: var(--muted); box-shadow: none; cursor: default; }
.sub-cmp-cta:focus-visible { outline: 3px solid var(--navy); outline-offset: 2px; }
.sub-cmp-group th { background: #F1F3F8; text-align: left; padding: 10px 16px; font-size: 11.5px; letter-spacing: 0.1em; text-transform: uppercase; font-weight: 700; color: var(--muted); }
.sub-cmp tbody tr:last-child th, .sub-cmp tbody tr:last-child td { border-bottom: none; }
.sub-mark { width: 20px; height: 20px; border-radius: 50%; background: var(--coral); color: #fff; display: inline-flex; align-items: center; justify-content: center; }
.sub-mark.is-navy { background: var(--navy); }
.sub-mark svg { width: 12px; height: 12px; stroke-width: 3; }
.sub-mark-no { color: #C9C5D6; font-size: 18px; font-weight: 700; }
.sub-mark-text { font-size: 12.5px; font-weight: 700; color: var(--muted); line-height: 1.35; }
.sub-cmp .is-pro .sub-mark-text { color: var(--ink); }

.sub-faq { max-width: 780px; margin: 26px auto 0; display: grid; gap: 10px; }
.sub-faq details { background: #fff; border-radius: 16px; padding: 14px 18px; border: 1px solid var(--hair); }
.sub-faq summary { font-family: 'Fredoka', sans-serif; font-weight: 600; font-size: 16px; cursor: pointer; }
.sub-faq summary:focus-visible { outline: 3px solid var(--navy); outline-offset: 3px; border-radius: 6px; }
.sub-faq p { margin: 8px 0 0; font-size: 13.5px; font-weight: 600; color: var(--muted); line-height: 1.6; }
.sub-faq b { color: var(--ink); }

.sub-qr { max-width: 780px; margin: -12px auto 22px; display: flex; align-items: center; gap: 14px; flex-wrap: wrap; border-radius: 18px; padding: 12px 14px 12px 16px; font-size: 13.5px; font-weight: 600; line-height: 1.5; }
.sub-qr > div { flex: 1; min-width: 220px; }
.sub-qr.is-wait { background: #EAF0FB; color: #2B3F6B; }
.sub-qr.is-warn { background: #FFF1D6; color: #7A4B00; }
.sub-qr.is-ok { background: #E3F5EA; color: #1F7A47; }
.sub-qr-btn { font-family: 'Quicksand', sans-serif; font-weight: 700; font-size: 13px; color: #fff; background: var(--navy); border: none; border-radius: 999px; padding: 9px 16px; cursor: pointer; white-space: nowrap; }
.sub-qr-btn:focus-visible { outline: 3px solid var(--coral); outline-offset: 2px; }

.sub-legal-note { text-align: center; font-size: 12.5px; font-weight: 600; color: var(--muted); margin: 24px 0 0; }
.sub-legal-note a { color: var(--ink); }

@media (max-width: 880px) {
  .sub-heading { font-size: 28px; }
  .sub-period { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); width: 100%; border-radius: 18px; }
  .sub-period button { flex-direction: column; gap: 3px; padding: 8px 4px; font-size: 13px; border-radius: 14px; }
  .sub-cmp th, .sub-cmp td { padding: 11px 10px; font-size: 13px; }
  .sub-cmp-head { padding: 18px 8px 14px !important; }
  .sub-cmp-col-label { width: 30%; }
}
@media (max-width: 640px) {
  .sub-page { padding: 20px 12px 80px; }
  .sub-rib-actions { align-items: flex-start; }
  .sub-save { font-size: 10px; padding: 1px 5px; }
  .sub-period button { font-size: 12px; }
  /* Phone: each feature name on its own line, the three marks under it */
  .sub-cmp, .sub-cmp thead, .sub-cmp tbody { display: block; }
  .sub-cmp colgroup, .sub-cmp-corner { display: none; }
  .sub-cmp tr { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .sub-cmp tbody tr:not(.sub-cmp-group) th { grid-column: 1 / -1; border-bottom: none; padding: 12px 14px 2px; }
  .sub-cmp tbody td { padding: 6px 6px 12px; }
  .sub-cmp-group th { grid-column: 1 / -1; }
  .sub-cmp-head { padding: 16px 6px 12px !important; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; }
  .sub-cmp-name { font-size: 19px; }
  .sub-cmp-price { font-size: 24px; }
  .sub-cmp-per { font-size: 11px; }
  .sub-cmp-cta { padding: 9px 6px; font-size: 12.5px; }
}
@media (prefers-reduced-motion: reduce) { .sub-access-btn, .sub-cmp-cta { transition: none; } }
`;
