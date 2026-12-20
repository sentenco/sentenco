import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "./supabaseClient";
import { useAuth } from "./AuthContext";
import { ADMIN_CSS } from "./adminStyles";
import { lengthLabel } from "./passLengths";
import LoadingScreen from "./LoadingScreen.jsx";

// Owner-only list of Maya payments: who paid, for which plan, how much, and when their pass ends.
// The rows come from admin_list_payments(), which returns nothing unless the caller is the owner,
// so hiding this page is a convenience, not the security.

const ADMIN_EMAIL = "caldrin1999@gmail.com";
const PLAN_LABEL = { pro: "Pro", pro_plus: "Pro+" };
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
        <span className={`apy-chip ${r.plan === "pro_plus" ? "is-plus" : "is-pro"}`}>{PLAN_LABEL[r.plan]} · {lengthLabel(r.period)}</span>
        <span className={`apy-chip is-${r.review_status}`}>{REVIEW_LABEL[r.review_status]}</span>
        {r.test_mode && <span className="apy-chip is-test">Test</span>}
      </div>
      <p className="apy-card-who">{r.email || "(deleted account)"}</p>
      <dl className="apy-dl">
        {r.order_code && <><dt>Order</dt><dd>{r.order_code}</dd></>}
        <dt>Sent</dt><dd>{fmt(r.created_at, true)}</dd>
        {r.payer_name && <><dt>Paid by</dt><dd>{r.payer_name}{r.payer_last4 ? ` · mobile ending ${r.payer_last4}` : ""}</dd></>}
        <dt>Access until</dt><dd>{r.pending_ends_at ? fmt(r.pending_ends_at) : "-"}</dd>
      </dl>
      <input className="apy-ref" value={reference} onChange={(e) => setReference(e.target.value)} spellCheck={false} autoComplete="off" aria-label="Reference number" placeholder="Reference number" />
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

const dayOf = (d) => new Date(d).toLocaleDateString("en-PH", { day: "numeric", timeZone: "Asia/Manila" });
const monthOf = (d) => new Date(d).toLocaleDateString("en-PH", { month: "short", timeZone: "Asia/Manila" });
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
    const longer = real.filter((r) => r.period !== "month").length;
    const endingSoon = real.filter((r) => {
      const end = r.ends_at ? new Date(r.ends_at).getTime() : 0;
      return end > now && end <= now + 7 * 86400000;
    }).length;
    return { monthIncome, allIncome, payingNow, monthly, longer, endingSoon };
  }, [rows, now]);

  const toCheck = useMemo(() => (rows || []).filter((r) => r.review_status === "to_check" || r.review_status === "cant_find")
    .sort((a, b) => new Date(a.created_at) - new Date(b.created_at)), [rows]);

  const counts = useMemo(() => {
    const all = rows || [];
    const paid = all.filter((r) => r.status === "paid").length;
    return { paid, unpaid: all.length - paid, all: all.length };
  }, [rows]);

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

      <div className="apy-page">
        {!isAdmin ? (
          <p className="aac-status">Not authorized.</p>
        ) : (
          <>
            <p className="apy-lede">Money from Maya, payments to check, and every pass.</p>
            {error && <div className="aac-error">{error}</div>}

            <div className="apy-wrap">
              <aside className="apy-side">
                <h2 className="apy-h">To check {toCheck.length > 0 && <span className="apy-count">{toCheck.length}</span>}</h2>
                {toCheck.length > 0 ? (
                  <>
                    <p className="apy-tip">Find each one in Maya Business by its reference number. If it doesn't match, look for the same amount around that time.</p>
                    {toCheck.map((r) => <ReviewCard key={r.id} r={r} onDone={load} />)}
                  </>
                ) : (
                  <p className="apy-clear">All caught up. New QR payments show here for you to confirm.</p>
                )}
              </aside>

              <div className="apy-main">
                <div className="apy-stats">
                  <div className="apy-stat is-hero"><span className="apy-k">This month</span><span className="apy-v">{peso(stats.monthIncome)}</span></div>
                  <div className="apy-stat"><span className="apy-k">All time</span><span className="apy-v">{peso(stats.allIncome)}</span></div>
                  <div className="apy-stat"><span className="apy-k">Paying now</span><span className="apy-v">{stats.payingNow}</span></div>
                  <div className="apy-stat"><span className="apy-k">Ending in 7 days</span><span className={`apy-v${stats.endingSoon ? " is-hot" : ""}`}>{stats.endingSoon}</span></div>
                </div>
                <p className="apy-note">{stats.monthly} one-month and {stats.longer} longer passes. Totals count confirmed, real payments only; Test rows were made on staging or localhost. Refunds are done in Maya Business, then end the pass under Access codes.</p>

                <div className="apy-head">
                  <div className="apy-filters" role="group" aria-label="Show">
                    {FILTERS.map((f) => (
                      <button key={f.id} type="button" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>
                        {f.label}<em>{counts[f.id]}</em>
                      </button>
                    ))}
                  </div>
                  <button type="button" className="apy-btn is-soft" onClick={load}>Refresh</button>
                </div>

                {rows === null ? <LoadingScreen small /> : shown.length === 0 ? (
                  <p className="apy-empty">{filter === "paid" ? "No payments yet." : "Nothing here."}</p>
                ) : (
                  <div className="apy-list">
                    {shown.map((r) => {
                      const when = r.paid_at || r.created_at;
                      const active = r.status === "paid" && r.ends_at && new Date(r.ends_at).getTime() > now;
                      const status = r.review_status ? REVIEW_LABEL[r.review_status] : STATUS_LABEL[r.status] || r.status;
                      return (
                        <div className={`apy-row${r.status === "paid" ? "" : " is-off"}`} key={r.id}>
                          <div className="apy-date" title={fmt(when, true)}>
                            <b>{dayOf(when)}</b><span>{monthOf(when)}</span>
                          </div>
                          <div className="apy-row-body">
                            <div className="apy-row-email">{r.email || "(deleted account)"}</div>
                            <div className="apy-row-meta">
                              <span className={`apy-chip ${r.plan === "pro_plus" ? "is-plus" : "is-pro"}`}>{PLAN_LABEL[r.plan]} · {lengthLabel(r.period)}</span>
                              {r.provider === "maya_qr" && <span className="apy-chip is-qr">QR</span>}
                              {r.test_mode && <span className="apy-chip is-test">Test</span>}
                              {r.status === "paid" && r.ends_at && <span className={active ? "" : "apy-past"}>pass {active ? "ends" : "ended"} {fmt(r.ends_at)}</span>}
                            </div>
                          </div>
                          <div className="apy-amt">
                            {peso(r.amount)}
                            <small className={`apy-status is-${r.review_status || r.status}`}>{status}</small>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

const CSS = `
.aac-shell { background: #F1F3F8; }
.apy-page { --ink: #2B2A4A; --muted: #8B84A3; --coral: #FF6B4A; --coral-deep: #E0502F; --coral-pale: #FDECE5; --navy: #1B2A4A; --hair: rgba(43,42,74,0.1);
  max-width: 1080px; margin: 0 auto; padding: 22px 20px 70px; }
.apy-lede { margin: 0 0 16px; font-size: 14px; font-weight: 600; color: var(--muted); }
.apy-wrap { display: grid; grid-template-columns: 340px minmax(0, 1fr); gap: 18px; align-items: start; }
.apy-side { position: sticky; top: 16px; display: grid; gap: 10px; max-height: calc(100vh - 32px); overflow-y: auto; overscroll-behavior: contain; padding-bottom: 4px; }
.apy-h { font-family: 'Fredoka', sans-serif; font-weight: 600; font-size: 18px; margin: 0; display: flex; align-items: center; gap: 8px; color: var(--ink); }
.apy-count { font: 700 12px 'Quicksand', sans-serif; background: var(--coral); color: #fff; border-radius: 999px; padding: 2px 8px; }
.apy-tip { margin: 0; font-size: 12.5px; font-weight: 600; color: var(--muted); line-height: 1.45; }
.apy-clear { margin: 0; background: #E3F5EA; color: #1F7A47; border-radius: 16px; padding: 14px; font-size: 13.5px; font-weight: 700; line-height: 1.45; }

.apy-card { background: #fff; border-radius: 18px; border-left: 5px solid var(--coral); padding: 14px; display: grid; gap: 9px; min-width: 0; box-shadow: 0 10px 24px -22px rgba(27,42,74,0.5); }
.apy-card.is-warn { border-left-color: #E2A23B; }
.apy-card-top { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.apy-card-amt { font-family: 'Fredoka', sans-serif; font-weight: 600; font-size: 22px; color: var(--ink); }
.apy-card-who { margin: 0; font-weight: 700; font-size: 14px; color: var(--ink); overflow-wrap: anywhere; }
.apy-dl { margin: 0; display: grid; grid-template-columns: auto 1fr; gap: 3px 10px; font-size: 12.5px; }
.apy-dl dt { color: var(--muted); font-weight: 700; }
.apy-dl dd { margin: 0; color: var(--ink); font-weight: 600; min-width: 0; overflow-wrap: anywhere; }
.apy-ref { width: 100%; min-width: 0; font: 700 14px 'Quicksand', sans-serif; letter-spacing: 0.03em; color: var(--navy); border: 1.5px solid #E3E6EE; border-radius: 12px; padding: 8px 10px; }
.apy-ref:focus { outline: 3px solid var(--navy); outline-offset: 1px; }
.apy-card-err { margin: 0; background: #FBE3E0; color: #B3261E; border-radius: 10px; padding: 8px 10px; font-size: 13px; font-weight: 700; }
.apy-actions { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; }
.apy-sure { font-size: 13px; font-weight: 700; color: #A3322A; flex-basis: 100%; }
.apy-btn { font: 700 13px 'Quicksand', sans-serif; border: none; border-radius: 999px; padding: 9px 16px; cursor: pointer; white-space: nowrap; }
.apy-btn:disabled { opacity: 0.55; cursor: default; }
.apy-btn:focus-visible, .apy-filters button:focus-visible { outline: 3px solid var(--coral); outline-offset: 2px; }
.apy-btn.is-green { background: #1F7A47; color: #fff; }
.apy-btn.is-soft { background: #E6E9F1; color: var(--navy); }
.apy-btn.is-ghost { background: none; color: #A3322A; text-decoration: underline; text-underline-offset: 3px; padding: 9px 6px; }
.apy-btn.is-red { background: #A3322A; color: #fff; }

.apy-chip { display: inline-flex; align-items: center; font-size: 11.5px; font-weight: 700; border-radius: 999px; padding: 2px 9px; white-space: nowrap; }
.apy-chip.is-plus { background: var(--navy); color: #fff; }
.apy-chip.is-pro { background: var(--coral-pale); color: var(--coral-deep); }
.apy-chip.is-to_check { background: #FFF1C2; color: #8A5A00; }
.apy-chip.is-cant_find { background: #FDE3C8; color: #8A4100; }
.apy-chip.is-test { background: #FFF1C2; color: #8A5A00; }
.apy-chip.is-qr { background: #EAF0FB; color: #2B3F6B; }

.apy-stats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; }
.apy-stat { background: #fff; border-radius: 18px; padding: 12px 14px; display: grid; gap: 2px; box-shadow: 0 10px 24px -22px rgba(27,42,74,0.5); min-width: 0; }
.apy-stat.is-hero { background: var(--navy); }
.apy-k { font-size: 11px; font-weight: 700; letter-spacing: 0.07em; text-transform: uppercase; color: var(--muted); }
.apy-stat.is-hero .apy-k { color: #B9C2DA; }
.apy-v { font-family: 'Fredoka', sans-serif; font-weight: 600; font-size: 24px; color: var(--navy); overflow-wrap: anywhere; }
.apy-stat.is-hero .apy-v { color: #fff; }
.apy-v.is-hot { color: var(--coral-deep); }
.apy-note { margin: 10px 2px 16px; font-size: 12.5px; font-weight: 600; color: var(--muted); line-height: 1.5; }
.apy-head { display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; margin: 0 0 10px; }
.apy-filters { display: flex; gap: 6px; flex-wrap: wrap; }
.apy-filters button { border: none; background: #fff; border-radius: 999px; padding: 7px 13px; font: 700 13px 'Quicksand', sans-serif; color: var(--ink); cursor: pointer; box-shadow: 0 4px 12px -8px rgba(27,42,74,0.4); }
.apy-filters button[aria-pressed="true"] { background: var(--navy); color: #fff; }
.apy-filters em { font-style: normal; opacity: 0.6; margin-left: 5px; }
.apy-empty { background: #fff; border-radius: 18px; padding: 18px; margin: 0; font-size: 14px; font-weight: 600; color: var(--muted); }
.apy-list { display: grid; gap: 8px; }
.apy-row { background: #fff; border-radius: 18px; padding: 11px 14px; display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 12px; align-items: center; box-shadow: 0 10px 24px -22px rgba(27,42,74,0.5); }
.apy-row.is-off { opacity: 0.55; }
.apy-date { width: 46px; text-align: center; line-height: 1.05; color: var(--ink); }
.apy-date b { display: block; font-family: 'Fredoka', sans-serif; font-weight: 600; font-size: 18px; }
.apy-date span { font-size: 10.5px; font-weight: 700; color: var(--muted); text-transform: uppercase; }
.apy-row-body { min-width: 0; }
.apy-row-email { font-weight: 700; font-size: 14px; color: var(--ink); overflow-wrap: anywhere; }
.apy-row-meta { display: flex; gap: 6px 8px; flex-wrap: wrap; margin-top: 3px; font-size: 12px; font-weight: 600; color: var(--muted); align-items: center; }
.apy-past { text-decoration: line-through; text-decoration-color: rgba(139,132,163,0.5); }
.apy-amt { text-align: right; font-family: 'Fredoka', sans-serif; font-weight: 600; font-size: 18px; color: var(--ink); white-space: nowrap; }
.apy-amt small { display: block; font: 700 11px 'Quicksand', sans-serif; }
.apy-status { color: var(--muted); }
.apy-status.is-paid, .apy-status.is-confirmed { color: #1F7A47; }
.apy-status.is-to_check, .apy-status.is-cant_find, .apy-status.is-pending { color: #8A5A00; }
.apy-status.is-revoked, .apy-status.is-failed, .apy-status.is-cancelled, .apy-status.is-expired { color: #A3322A; }

/* Half screen */
@media (max-width: 880px) {
  .apy-page { padding: 16px 14px 60px; }
  .apy-wrap { grid-template-columns: 270px minmax(0, 1fr); gap: 12px; }
  .apy-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
  .apy-v { font-size: 20px; }
  .apy-row { padding: 10px 12px; }
}
/* Phone */
@media (max-width: 600px) {
  .apy-wrap { grid-template-columns: 1fr; }
  .apy-side { position: static; max-height: none; overflow: visible; }
}
`;
