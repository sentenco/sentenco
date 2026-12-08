import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "./supabaseClient";
import { useAuth } from "./AuthContext";
import { ADMIN_CSS } from "./adminStyles";

// Owner-only list of Maya payments: who paid, for which plan, how much, and when their pass ends.
// The rows come from admin_list_payments(), which returns nothing unless the caller is the owner,
// so hiding this page is a convenience, not the security.

const ADMIN_EMAIL = "caldrin1999@gmail.com";
const PLAN_LABEL = { pro: "Pro", pro_plus: "Pro+" };
const PERIOD_LABEL = { month: "Monthly", year: "Yearly" };
const STATUS_LABEL = { paid: "Paid", pending: "Not finished", failed: "Failed", cancelled: "Cancelled", expired: "Expired" };
const REVIEW_LABEL = { to_check: "To check", cant_find: "Can't find", confirmed: "Paid", revoked: "Revoked" };
const REVIEW_ERRORS = {
  reference_used: "That reference number is already on another payment.",
  not_waiting: "This payment was already checked. Refresh the page.",
  not_authorized: "Only the owner can do this.",
};

// One QR payment waiting for the owner's check: the details the teacher sent, plus
// Confirm (reference can be corrected first), Can't find and Revoke (asks once more).
function ReviewCard({ r, onDone }) {
  const [reference, setReference] = useState(r.reference_no || "");
  const [busy, setBusy] = useState(null);
  const [sure, setSure] = useState(false);
  const [error, setError] = useState(null);

  async function act(action) {
    setBusy(action); setError(null);
    const changedRef = action === "confirm" && reference.trim() && reference.trim() !== r.reference_no ? reference.trim() : null;
    const { error: err } = await supabase.rpc("admin_review_qr_payment", { p_payment_id: r.id, p_action: action, p_reference: changedRef });
    setBusy(null);
    if (err) {
      const key = Object.keys(REVIEW_ERRORS).find((k) => err.message.includes(k));
      setError(key ? REVIEW_ERRORS[key] : err.message);
      return;
    }
    onDone();
  }

  return (
    <div className={`apy-card${r.review_status === "cant_find" ? " is-warn" : ""}`}>
      <div className="apy-card-top">
        <span className="apy-card-amt">{peso(r.amount)}</span>
        <span>{PLAN_LABEL[r.plan]} {PERIOD_LABEL[r.period]}</span>
        <span className={`apy-chip is-${r.review_status}`}>{REVIEW_LABEL[r.review_status]}</span>
        {r.test_mode && <em className="apy-test">Test</em>}
      </div>
      <p className="apy-card-who aac-wrap">{r.email || "(deleted account)"}</p>
      <dl className="apy-dl">
        {r.order_code && <><dt>Order</dt><dd>{r.order_code}</dd></>}
        <dt>Paid at</dt><dd>{fmt(r.claimed_paid_at, true)}</dd>
        <dt>Paid by</dt><dd>{r.payer_name} · mobile ending {r.payer_last4}</dd>
        <dt>Sent</dt><dd>{fmt(r.created_at, true)}</dd>
        <dt>Access on until</dt><dd>{r.pending_ends_at ? fmt(r.pending_ends_at, true) : "-"}</dd>
      </dl>
      <label className="apy-ref">
        <span>Reference</span>
        <input value={reference} onChange={(e) => setReference(e.target.value)} spellCheck={false} autoComplete="off" aria-label="Reference number" />
      </label>
      {error && <p className="apy-card-err">{error}</p>}
      {sure ? (
        <div className="apy-actions">
          <span className="apy-sure">Turn their access off now?</span>
          <button type="button" className="apy-btn is-red" disabled={!!busy} onClick={() => act("revoke")}>{busy === "revoke" ? "Revoking..." : "Yes, revoke"}</button>
          <button type="button" className="apy-btn is-soft" disabled={!!busy} onClick={() => setSure(false)}>Keep</button>
        </div>
      ) : (
        <div className="apy-actions">
          <button type="button" className="apy-btn is-green" disabled={!!busy} onClick={() => act("confirm")}>{busy === "confirm" ? "Confirming..." : "Confirm"}</button>
          {r.review_status === "to_check" && (
            <button type="button" className="apy-btn is-soft" disabled={!!busy} onClick={() => act("cant_find")}>{busy === "cant_find" ? "Sending..." : "Can't find"}</button>
          )}
          <button type="button" className="apy-btn is-ghost" disabled={!!busy} onClick={() => setSure(true)}>Revoke</button>
        </div>
      )}
    </div>
  );
}
const FILTERS = [
  { id: "paid", label: "Paid" },
  { id: "unpaid", label: "Not paid" },
  { id: "all", label: "All" },
];

const peso = (n) => `₱${Number(n || 0).toLocaleString("en-PH", { maximumFractionDigits: 2 })}`;

function fmt(iso, withTime = false) {
  if (!iso) return "-";
  return new Date(iso).toLocaleString("en-PH", {
    year: "numeric", month: "short", day: "numeric",
    ...(withTime ? { hour: "numeric", minute: "2-digit" } : {}),
    timeZone: "Asia/Manila",
  });
}

const manilaMonth = (d) => new Date(d).toLocaleDateString("en-CA", { year: "numeric", month: "2-digit", timeZone: "Asia/Manila" });

export default function AdminPayments() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const isAdmin = user?.email?.toLowerCase() === ADMIN_EMAIL;
  const [rows, setRows] = useState(null);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState("paid");
  const [now] = useState(() => Date.now());

  const apply = useCallback(({ data, error: err }) => {
    if (err) {
      setError(err.message.includes("function")
        ? "The payments list isn't set up yet. Run sql/payments_admin_and_reminders.sql in the Supabase SQL editor."
        : err.message);
      setRows([]);
      return;
    }
    setError(null);
    setRows(data || []);
  }, []);
  const load = () => supabase.rpc("admin_list_payments").then(apply);

  useEffect(() => {
    if (isAdmin) supabase.rpc("admin_list_payments").then(apply);
  }, [isAdmin, apply]);

  const stats = useMemo(() => {
    const real = (rows || []).filter((r) => r.status === "paid" && !r.test_mode);
    const thisMonth = manilaMonth(now);
    const monthIncome = real.filter((r) => manilaMonth(r.paid_at || r.created_at) === thisMonth).reduce((s, r) => s + Number(r.amount), 0);
    const allIncome = real.reduce((s, r) => s + Number(r.amount), 0);
    const payingNow = new Set(real.filter((r) => r.ends_at && new Date(r.ends_at).getTime() > now && new Date(r.starts_at).getTime() <= now).map((r) => r.email)).size;
    const monthly = real.filter((r) => r.period === "month").length;
    const yearly = real.filter((r) => r.period === "year").length;
    const endingSoon = real.filter((r) => {
      const end = r.ends_at ? new Date(r.ends_at).getTime() : 0;
      return end > now && end <= now + 7 * 86400000;
    }).length;
    return { monthIncome, allIncome, payingNow, monthly, yearly, endingSoon };
  }, [rows, now]);

  const toCheck = useMemo(() => (rows || []).filter((r) => r.review_status === "to_check" || r.review_status === "cant_find")
    .sort((a, b) => new Date(a.created_at) - new Date(b.created_at)), [rows]);

  const shown = useMemo(() => (rows || []).filter((r) => (
    filter === "all" ? true : filter === "paid" ? r.status === "paid" : r.status !== "paid"
  )), [rows, filter]);

  if (authLoading) return null;

  return (
    <div className="aac-shell">
      <style>{ADMIN_CSS + CSS}</style>
      <div className="aac-topbar">
        <button type="button" className="aac-brand" onClick={() => navigate("/library")} title="Back to Homeroom">
          <img src="/logo-sentenco.png" alt="" className="aac-brand-logo" />entenco
        </button>
        <h1 className="aac-title">Payments</h1>
        <button type="button" className="aac-toplink" onClick={() => navigate("/library/admin/access")}>Access codes</button>
      </div>

      <div className="aac-page">
        {!isAdmin ? (
          <p className="aac-status">Not authorized.</p>
        ) : (
          <>
            {error && <div className="aac-error">{error}</div>}

            {toCheck.length > 0 && (
              <section className="apy-check">
                <h2 className="aac-h">To check <span className="apy-count">{toCheck.length}</span></h2>
                <p className="aac-sub apy-check-note">Find each payment in your Maya Business app by amount, time and name. The reference the teacher typed may differ from the one Maya shows, so match on the other details too.</p>
                <div className="apy-cards">
                  {toCheck.map((r) => <ReviewCard key={r.id} r={r} onDone={load} />)}
                </div>
              </section>
            )}

            <div className="apy-stats">
              <div className="apy-stat"><span className="apy-k">This month</span><span className="apy-v">{peso(stats.monthIncome)}</span></div>
              <div className="apy-stat"><span className="apy-k">All time</span><span className="apy-v">{peso(stats.allIncome)}</span></div>
              <div className="apy-stat"><span className="apy-k">Paying teachers now</span><span className="apy-v">{stats.payingNow}</span></div>
              <div className="apy-stat"><span className="apy-k">Monthly / yearly</span><span className="apy-v">{stats.monthly} / {stats.yearly}</span></div>
              <div className="apy-stat"><span className="apy-k">Ending in 7 days</span><span className="apy-v">{stats.endingSoon}</span></div>
            </div>
            <p className="aac-sub apy-note">Totals count confirmed, real payments only. Rows tagged Test were made on staging or localhost. Money arrives in Maya Business; refunds are done there too, then end the pass under Access codes.</p>

            <div className="apy-head">
              <h2 className="aac-h">Payments</h2>
              <div className="apy-seg" role="tablist" aria-label="Show">
                {FILTERS.map((f) => (
                  <button key={f.id} type="button" role="tab" aria-selected={filter === f.id}
                    className={`apy-seg-btn${filter === f.id ? " is-on" : ""}`} onClick={() => setFilter(f.id)}>{f.label}</button>
                ))}
              </div>
              <button type="button" className="aac-ghost" onClick={load}>Refresh</button>
            </div>

            {rows === null ? <p className="aac-status">Loading...</p> : shown.length === 0 ? (
              <p className="aac-status">{filter === "paid" ? "No payments yet." : "Nothing here."}</p>
            ) : (
              <div className="apy-scroll">
                <div className="aac-table apy-table">
                  <div className="aac-row aac-row--head apy-row"><span>Date</span><span>Email</span><span>Plan</span><span>Amount</span><span>Status</span><span>Pass ends</span></div>
                  {shown.map((r) => {
                    const active = r.status === "paid" && r.ends_at && new Date(r.ends_at).getTime() > now;
                    return (
                      <div className={`aac-row apy-row${r.status === "paid" ? "" : " is-off"}`} key={r.id}>
                        <span>{fmt(r.paid_at || r.created_at, true)}</span>
                        <span className="aac-wrap">{r.email || "(deleted account)"}</span>
                        <span>{PLAN_LABEL[r.plan]} {PERIOD_LABEL[r.period]}</span>
                        <span>{peso(r.amount)}{r.test_mode && <em className="apy-test">Test</em>}{r.provider === "maya_qr" && <em className="apy-qrtag">QR</em>}</span>
                        <span className={`apy-status is-${r.review_status || r.status}`}>{r.review_status ? REVIEW_LABEL[r.review_status] : STATUS_LABEL[r.status] || r.status}</span>
                        <span className={active ? "aac-on" : "aac-offtxt"}>{r.status === "paid" ? fmt(r.ends_at) : "-"}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

const CSS = `
.apy-stats { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 12px; }
@media (max-width: 860px) { .apy-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
.apy-stat { background: #fff; border: 1px solid rgba(43,42,74,0.09); border-radius: 14px; padding: 14px 16px; display: grid; gap: 4px; }
.apy-k { font-size: 11px; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; color: #8B84A3; }
.apy-v { font-family: 'Fredoka', sans-serif; font-weight: 600; font-size: 24px; color: #1B2A4A; }
.apy-note { margin: 12px 0 28px; max-width: 70ch; line-height: 1.5; }
.apy-head { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; margin: 0 0 12px; }
.apy-seg { display: inline-flex; background: #E9ECF3; border-radius: 999px; padding: 3px; }
.apy-seg-btn { font: 700 12.5px 'Quicksand', sans-serif; color: #1B2A4A; background: none; border: none; border-radius: 999px; padding: 6px 14px; cursor: pointer; }
.apy-seg-btn.is-on { background: #1B2A4A; color: #fff; }
.apy-scroll { overflow-x: auto; }
.apy-table { min-width: 720px; }
.aac-row.apy-row { grid-template-columns: 1.3fr 1.8fr 1.1fr 0.9fr 0.9fr 0.9fr; }
.apy-test { font-style: normal; font-size: 10.5px; font-weight: 800; letter-spacing: 0.05em; text-transform: uppercase; color: #8A5A00; background: #FFF1C2; border-radius: 999px; padding: 2px 7px; margin-left: 6px; }
.apy-status { font-weight: 800; }
.apy-status.is-confirmed { color: #1F7A47; }
.apy-status.is-to_check, .apy-status.is-cant_find { color: #8A5A00; }
.apy-status.is-revoked { color: #A3322A; }
.apy-qrtag { font-style: normal; font-size: 10.5px; font-weight: 800; letter-spacing: 0.05em; color: #2B3F6B; background: #EAF0FB; border-radius: 999px; padding: 2px 7px; margin-left: 6px; }
.apy-check { margin: 0 0 30px; }
.apy-count { display: inline-block; min-width: 24px; text-align: center; font-size: 13px; background: #FF6B4A; color: #fff; border-radius: 999px; padding: 2px 8px; margin-left: 6px; vertical-align: middle; }
.apy-check-note { margin: 6px 0 14px; max-width: 70ch; line-height: 1.5; }
.apy-cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 12px; }
.apy-card { background: #fff; border: 1px solid rgba(43,42,74,0.09); border-left: 5px solid #FF6B4A; border-radius: 14px; padding: 14px 16px; display: grid; gap: 8px; min-width: 0; }
.apy-card.is-warn { border-left-color: #E2A23B; }
.apy-card-top { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; font-weight: 700; color: #1B2A4A; }
.apy-card-amt { font-family: 'Fredoka', sans-serif; font-weight: 600; font-size: 22px; }
.apy-chip { font-size: 11px; font-weight: 800; border-radius: 999px; padding: 3px 9px; }
.apy-chip.is-to_check { background: #FFF1C2; color: #8A5A00; }
.apy-chip.is-cant_find { background: #FDE3C8; color: #8A4100; }
.apy-card-who { margin: 0; font-weight: 700; color: #1B2A4A; }
.apy-dl { margin: 0; display: grid; grid-template-columns: auto 1fr; gap: 4px 12px; font-size: 13px; }
.apy-dl dt { color: #8B84A3; font-weight: 700; }
.apy-dl dd { margin: 0; color: #1B2A4A; font-weight: 600; min-width: 0; overflow-wrap: anywhere; }
.apy-ref { display: grid; gap: 4px; font-size: 12px; font-weight: 800; color: #8B84A3; text-transform: uppercase; letter-spacing: 0.05em; }
.apy-ref input { font: 700 14px 'Quicksand', sans-serif; letter-spacing: 0.03em; color: #1B2A4A; border: 1.5px solid #E3E6EE; border-radius: 10px; padding: 8px 10px; text-transform: none; }
.apy-ref input:focus { outline: 3px solid #1B2A4A; outline-offset: 1px; }
.apy-card-err { margin: 0; background: #FBE3E0; color: #B3261E; border-radius: 10px; padding: 8px 10px; font-size: 13px; font-weight: 700; }
.apy-actions { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
.apy-sure { font-size: 13px; font-weight: 700; color: #A3322A; flex-basis: 100%; }
.apy-btn { font: 700 13px 'Quicksand', sans-serif; border: none; border-radius: 999px; padding: 8px 16px; cursor: pointer; }
.apy-btn:disabled { opacity: 0.55; cursor: default; }
.apy-btn:focus-visible { outline: 3px solid #1B2A4A; outline-offset: 2px; }
.apy-btn.is-green { background: #1F7A47; color: #fff; }
.apy-btn.is-soft { background: #E9ECF3; color: #1B2A4A; }
.apy-btn.is-ghost { background: none; color: #A3322A; text-decoration: underline; text-underline-offset: 3px; }
.apy-btn.is-red { background: #A3322A; color: #fff; }
.apy-status.is-paid { color: #1F7A47; }
.apy-status.is-pending { color: #8A5A00; }
.apy-status.is-failed, .apy-status.is-cancelled, .apy-status.is-expired { color: #A3322A; }
`;
