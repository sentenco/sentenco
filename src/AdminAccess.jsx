import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "./supabaseClient";
import { useAuth } from "./AuthContext";
import { ADMIN_CSS } from "./adminStyles";

// Owner-only screen for the beta: make promo codes, grant access to one
// account by email, and see / extend / end anyone's trial or free access.
// Every action runs a database function that re-checks the caller is the
// owner, so hiding this page is a convenience, not the security.
// Layout: the form stays on the left, everyone in one filterable list on the right.

const ADMIN_EMAIL = "caldrin1999@gmail.com";
const PLAN_LABEL = { pro: "Pro", pro_plus: "Pro+" };
const DAY_PICKS = [7, 14, 30, 60, 90];
const DAY_MS = 86400000;

function fmt(iso) {
  if (!iso) return "-";
  return new Date(iso).toLocaleDateString("en-PH", { month: "short", day: "numeric", timeZone: "Asia/Manila" });
}

function randomCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 6; i += 1) out += alphabet[Math.floor(Math.random() * alphabet.length)];
  return `BETA-${out}`;
}

const ERRORS = {
  no_such_user: "No account uses that email yet. Ask the teacher to sign up first, or send them a code instead.",
  duplicate: "That code already exists. Press New for another one.",
  bad_days: "Days must be between 1 and 366.",
};
function friendly(err) {
  const msg = err?.message || "";
  if (msg.includes("admin_extend")) return "Adding days needs sql/admin_extend_access.sql run in Supabase first.";
  const key = Object.keys(ERRORS).find((k) => msg.includes(k));
  return key ? ERRORS[key] : msg || "Something went wrong.";
}

function howLabel(g) {
  if (g.source === "trial") return "Trial";
  if (g.source === "paid") return "Paid";
  if (g.source === "pending") return "Checking payment";
  return g.code ? null : "Given by you";
}

function PlanPick({ value, onChange }) {
  return (
    <span className="ax-quick" role="group" aria-label="Plan">
      {["pro_plus", "pro"].map((p) => (
        <button key={p} type="button" aria-pressed={value === p} onClick={() => onChange(p)}>{PLAN_LABEL[p]}</button>
      ))}
    </span>
  );
}

function DaysPick({ value, onChange }) {
  return (
    <span className="ax-quick" role="group" aria-label="Days">
      {DAY_PICKS.map((d) => (
        <button key={d} type="button" aria-pressed={Number(value) === d} onClick={() => onChange(d)}>{d}</button>
      ))}
      <input className="ax-in ax-in--days" type="number" min="1" max="366" value={value} onChange={(e) => onChange(e.target.value)} aria-label="Other number of days" />
    </span>
  );
}

export default function AdminAccess() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const isAdmin = user?.email?.toLowerCase() === ADMIN_EMAIL;
  const [codes, setCodes] = useState([]);
  const [grants, setGrants] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [mode, setMode] = useState("code"); // "code" | "email"
  const [filter, setFilter] = useState("all");
  const [made, setMade] = useState(null); // last code made
  const [copied, setCopied] = useState(null);
  const [loadedAt, setLoadedAt] = useState(0); // when the lists were loaded (days left count from here)

  const [code, setCode] = useState(randomCode());
  const [plan, setPlan] = useState("pro_plus");
  const [days, setDays] = useState(30);
  const [maxUses, setMaxUses] = useState(1);
  const [note, setNote] = useState("");

  const [email, setEmail] = useState("");
  const [gPlan, setGPlan] = useState("pro_plus");
  const [gDays, setGDays] = useState(30);
  const [gNote, setGNote] = useState("");

  const load = useCallback(async () => {
    const [c, g] = await Promise.all([supabase.rpc("admin_list_codes"), supabase.rpc("admin_list_entitlements")]);
    if (c.error || g.error) {
      setError((c.error || g.error).message.includes("function")
        ? "The access tables aren't set up yet. Run sql/entitlements_trial_and_codes.sql in the Supabase SQL editor."
        : (c.error || g.error).message);
      return;
    }
    setError(null);
    setCodes(c.data || []);
    setGrants(g.data || []);
    setLoadedAt(Date.now());
  }, []);

  useEffect(() => { if (isAdmin) load(); }, [isAdmin, load]);

  async function run(fn, okText) {
    setBusy(true); setNotice(null);
    const { error: err } = await fn();
    setBusy(false);
    if (err) { setNotice({ kind: "error", text: friendly(err) }); return false; }
    if (okText) setNotice({ kind: "ok", text: okText });
    await load();
    return true;
  }

  async function copy(text) {
    try { await navigator.clipboard.writeText(text); setCopied(text); setTimeout(() => setCopied((c) => (c === text ? null : c)), 1600); }
    catch { setNotice({ kind: "error", text: `Couldn't copy. The code is ${text}.` }); }
  }

  async function createCode(e) {
    e.preventDefault();
    const clean = code.trim().toUpperCase();
    const ok = await run(
      () => supabase.rpc("admin_create_code", {
        p_code: clean, p_plan: plan, p_days: Number(days), p_max_uses: Number(maxUses), p_expires: null, p_note: note || null,
      }),
      null,
    );
    if (ok) { setMade(clean); setCode(randomCode()); setNote(""); setFilter((f) => (f === "all" || f === "codes" ? f : "codes")); }
  }

  async function grantByEmail(e) {
    e.preventDefault();
    const ok = await run(
      () => supabase.rpc("admin_grant", { p_email: email, p_plan: gPlan, p_days: Number(gDays), p_note: gNote || null }),
      `Gave ${email.trim()} ${PLAN_LABEL[gPlan]} for ${gDays} days.`,
    );
    if (ok) { setEmail(""); setGNote(""); }
  }

  // Everyone in one list: people (trials, free access, passes) and codes.
  const items = useMemo(() => {
    const now = loadedAt;
    const people = grants.map((g) => {
      const ends = new Date(g.ends_at).getTime();
      const total = Math.max(1, Math.round((ends - new Date(g.starts_at).getTime()) / DAY_MS));
      const left = g.active ? Math.max(1, Math.ceil((ends - now) / DAY_MS)) : 0;
      return { kind: "person", key: `p-${g.id}`, g, left, pct: g.active ? Math.min(100, Math.round((left / total) * 100)) : 0, soon: g.active && left <= 3 };
    });
    // Soonest ending first among the active ones, then the ended ones (newest first, as loaded).
    const active = people.filter((p) => p.g.active).sort((a, b) => a.left - b.left);
    const ended = people.filter((p) => !p.g.active);
    const codeItems = codes.map((c) => ({ kind: "code", key: `c-${c.code}`, c, usable: c.active && c.used_count < c.max_uses }));
    return { active, ended, codes: codeItems };
  }, [grants, codes, loadedAt]);

  const lists = {
    all: [...items.active, ...items.codes.filter((c) => c.usable), ...items.ended, ...items.codes.filter((c) => !c.usable)],
    active: items.active,
    soon: items.active.filter((p) => p.soon),
    trials: [...items.active, ...items.ended].filter((p) => p.g.source === "trial"),
    codes: items.codes,
    ended: items.ended,
  };
  const FILTERS = [["all", "Everyone"], ["active", "Active"], ["soon", "Ending soon"], ["trials", "Trials"], ["codes", "Codes"], ["ended", "Ended"]];
  const shown = lists[filter];

  if (authLoading) return null;

  return (
    <div className="aac-shell">
      <style>{ADMIN_CSS + AX_CSS}</style>
      <div className="aac-topbar">
        <button type="button" className="aac-brand" onClick={() => navigate("/library")} title="Back to Homeroom">
          <img src="/logo-sentenco.png" alt="" className="aac-brand-logo" />entenco
        </button>
        <h1 className="aac-title">Access codes</h1>
        <button type="button" className="aac-toplink" onClick={() => navigate("/library/admin/teachers")}>Teacher activity</button>
      </div>

      <div className="ax-page">
        {!isAdmin ? (
          <p className="aac-status">Not authorized.</p>
        ) : (
          <>
            <div className="ax-head">
              <p className="ax-lede">Promo codes, trials and free access in one place.</p>
            </div>
            {error && <div className="aac-error">{error}</div>}

            <div className="ax-wrap">
              <aside className="ax-side">
                <div className="ax-seg" role="tablist" aria-label="What to make">
                  <button type="button" role="tab" aria-selected={mode === "code"} onClick={() => { setMode("code"); setNotice(null); }}>Make a code</button>
                  <button type="button" role="tab" aria-selected={mode === "email"} onClick={() => { setMode("email"); setNotice(null); }}>Give by email</button>
                </div>

                {mode === "code" ? (
                  <form className="ax-form" onSubmit={createCode}>
                    <p className="ax-hint">For chosen teachers. Their days start when they redeem it.</p>
                    <label className="ax-lab">Code
                      <span className="ax-inline">
                        <input className="ax-in ax-mono" value={code} onChange={(e) => setCode(e.target.value)} spellCheck={false} />
                        <button type="button" className="ax-ghost" onClick={() => setCode(randomCode())}>New</button>
                      </span>
                    </label>
                    <div className="ax-lab">Plan<PlanPick value={plan} onChange={setPlan} /></div>
                    <div className="ax-lab">Days<DaysPick value={days} onChange={setDays} /></div>
                    <div className="ax-two">
                      <label className="ax-lab">Uses
                        <input className="ax-in" type="number" min="1" value={maxUses} onChange={(e) => setMaxUses(e.target.value)} />
                      </label>
                      <label className="ax-lab">For
                        <input className="ax-in" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Maria, mentor" />
                      </label>
                    </div>
                    <button type="submit" className="ax-btn" disabled={busy || !code.trim()}>{busy ? "Making..." : "Create code"}</button>
                  </form>
                ) : (
                  <form className="ax-form" onSubmit={grantByEmail}>
                    <p className="ax-hint">The teacher needs an account already. It starts right now.</p>
                    <label className="ax-lab">Email
                      <input className="ax-in" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="teacher@email.com" />
                    </label>
                    <div className="ax-lab">Plan<PlanPick value={gPlan} onChange={setGPlan} /></div>
                    <div className="ax-lab">Days<DaysPick value={gDays} onChange={setGDays} /></div>
                    <label className="ax-lab">Note
                      <input className="ax-in" value={gNote} onChange={(e) => setGNote(e.target.value)} placeholder="optional" />
                    </label>
                    <button type="submit" className="ax-btn" disabled={busy || !email.trim()}>{busy ? "Giving..." : "Give access"}</button>
                  </form>
                )}

                {made && mode === "code" && (
                  <div className="ax-made" role="status">
                    <span><span className="ax-mono">{made}</span> made</span>
                    <button type="button" className="ax-ghost" onClick={() => copy(made)}>{copied === made ? "Copied" : "Copy"}</button>
                  </div>
                )}
                {notice && <div className={`ax-note is-${notice.kind}`} role="status">{notice.text}</div>}
              </aside>

              <div className="ax-main">
                <div className="ax-filters" role="group" aria-label="Show">
                  {FILTERS.map(([k, label]) => (
                    <button key={k} type="button" aria-pressed={filter === k} onClick={() => setFilter(k)}>
                      {label}<em>{lists[k].length}</em>
                    </button>
                  ))}
                </div>

                {shown.length === 0 ? (
                  <p className="ax-empty">{filter === "codes" ? "No codes yet." : filter === "soon" ? "Nobody's access ends in the next 3 days." : "Nobody here yet."}</p>
                ) : (
                  <div className="ax-list">
                    {shown.map((it) => it.kind === "person" ? (
                      <div className={`ax-card${it.g.active ? "" : " is-ended"}`} key={it.key}>
                        <div className={`ax-ring${it.soon ? " is-soon" : ""}${it.g.plan === "pro_plus" && !it.soon ? " is-navy" : ""}`} style={{ "--p": it.pct }} aria-label={it.g.active ? `${it.left} days left` : "Ended"}>
                          <span>{it.left}<small>{it.left === 1 ? "day" : "days"}</small></span>
                        </div>
                        <div className="ax-body">
                          <div className="ax-t">{it.g.email}</div>
                          <div className="ax-m">
                            <span className={`ax-chip ${it.g.plan === "pro_plus" ? "is-plus" : "is-pro"}`}>{PLAN_LABEL[it.g.plan] || it.g.plan}</span>
                            {it.g.source === "trial" && <span className="ax-chip is-trial">Trial</span>}
                            {it.g.code && <span className="ax-mono ax-small">{it.g.code}</span>}
                            {howLabel(it.g) && it.g.source !== "trial" && <span>{howLabel(it.g)}</span>}
                            {it.g.note && <span>{it.g.note}</span>}
                            <span>{it.g.active ? `ends ${fmt(it.g.ends_at)}` : `ended ${fmt(it.g.ends_at)}`}</span>
                          </div>
                        </div>
                        <div className="ax-acts">
                          {it.g.active ? (
                            <>
                              <button type="button" className="ax-ghost" disabled={busy}
                                onClick={() => run(() => supabase.rpc("admin_extend", { p_id: it.g.id, p_days: 7 }), `Added 7 days for ${it.g.email}.`)}>+7 days</button>
                              <button type="button" className="ax-ghost is-red" disabled={busy}
                                onClick={() => run(() => supabase.rpc("admin_revoke", { p_id: it.g.id }), `Ended access for ${it.g.email}.`)}>End</button>
                            </>
                          ) : <span className="ax-chip is-off">Ended</span>}
                        </div>
                      </div>
                    ) : (
                      <div className={`ax-card${it.usable ? "" : " is-ended"}`} key={it.key}>
                        <div className="ax-codetile" aria-hidden="true">CODE</div>
                        <div className="ax-body">
                          <div className="ax-t ax-mono">{it.c.code}</div>
                          <div className="ax-m">
                            <span className={`ax-chip ${it.c.plan === "pro_plus" ? "is-plus" : "is-pro"}`}>{PLAN_LABEL[it.c.plan]}</span>
                            <span>{it.c.days} days</span>
                            <span>{it.c.used_count} of {it.c.max_uses} used</span>
                            {it.c.note && <span>{it.c.note}</span>}
                            {!it.c.active && <span className="ax-chip is-off">Off</span>}
                          </div>
                          {it.c.redeemed_by && <div className="ax-by">Redeemed by {it.c.redeemed_by}</div>}
                        </div>
                        <div className="ax-acts">
                          <button type="button" className="ax-ghost" onClick={() => copy(it.c.code)}>{copied === it.c.code ? "Copied" : "Copy"}</button>
                          <button type="button" className="ax-ghost" disabled={busy}
                            onClick={() => run(() => supabase.rpc("admin_set_code_active", { p_code: it.c.code, p_active: !it.c.active }), it.c.active ? `${it.c.code} turned off.` : `${it.c.code} turned on.`)}>
                            {it.c.active ? "Turn off" : "Turn on"}
                          </button>
                        </div>
                      </div>
                    ))}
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

const AX_CSS = `
.aac-shell { background: #F1F3F8; }
.ax-page { --ink: #2B2A4A; --muted: #8B84A3; --coral: #FF6B4A; --coral-deep: #E0502F; --coral-pale: #FDECE5; --navy: #1B2A4A; --hair: rgba(43,42,74,0.1);
  max-width: 1060px; margin: 0 auto; padding: 24px 20px 70px; }
.ax-head { margin: 0 0 16px; }
.ax-title { font-family: 'Fredoka', sans-serif; font-weight: 600; font-size: 28px; margin: 0; }
.ax-lede { margin: 2px 0 0; font-size: 14px; font-weight: 600; color: var(--muted); }
.ax-wrap { display: grid; grid-template-columns: 330px minmax(0, 1fr); gap: 18px; align-items: start; }

.ax-side { position: sticky; top: 16px; background: #fff; border-radius: 22px; padding: 18px; display: grid; gap: 12px; box-shadow: 0 18px 36px -28px rgba(27,42,74,0.5); }
.ax-seg { display: flex; background: #EEF0F6; border-radius: 999px; padding: 3px; gap: 2px; }
.ax-seg button { flex: 1; border: none; background: none; border-radius: 999px; padding: 8px 10px; font: 700 13px 'Quicksand', sans-serif; color: var(--ink); cursor: pointer; white-space: nowrap; }
.ax-seg button[aria-selected="true"] { background: #fff; box-shadow: 0 2px 6px rgba(27,42,74,0.12); }
.ax-form { display: grid; gap: 12px; }
.ax-hint { margin: 0; font-size: 12.5px; font-weight: 600; color: var(--muted); line-height: 1.45; }
.ax-lab { display: grid; gap: 6px; font-size: 11.5px; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; color: var(--muted); }
.ax-in { width: 100%; min-width: 0; font: 600 14px 'Quicksand', sans-serif; border: 1.5px solid rgba(43,42,74,0.14); border-radius: 12px; padding: 9px 12px; background: #fff; color: var(--ink); text-transform: none; letter-spacing: 0; }
.ax-in:focus { outline: 3px solid var(--navy); outline-offset: 1px; }
.ax-in--days { width: 64px; padding: 5px 8px; border-radius: 999px; font-size: 13px; }
.ax-inline { display: flex; gap: 6px; }
.ax-two { display: grid; grid-template-columns: 0.7fr 1fr; gap: 8px; }
.ax-mono { font-family: ui-monospace, Menlo, monospace; font-weight: 700; letter-spacing: 0.04em; }
.ax-quick { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; text-transform: none; letter-spacing: 0; }
.ax-quick button { border: 1.5px solid var(--hair); background: #fff; border-radius: 999px; padding: 5px 11px; font: 700 12.5px 'Quicksand', sans-serif; color: var(--ink); cursor: pointer; }
.ax-quick button[aria-pressed="true"] { border-color: var(--navy); background: var(--navy); color: #fff; }
.ax-quick button:focus-visible, .ax-seg button:focus-visible, .ax-filters button:focus-visible, .ax-ghost:focus-visible, .ax-btn:focus-visible { outline: 3px solid var(--coral); outline-offset: 2px; }
.ax-btn { font: 700 14px 'Quicksand', sans-serif; border: none; border-radius: 999px; padding: 11px 20px; cursor: pointer; color: #fff; background: var(--coral); box-shadow: 0 10px 22px -10px rgba(255,107,74,0.75); }
.ax-btn:hover:not(:disabled) { background: var(--coral-deep); }
.ax-btn:disabled { opacity: 0.55; cursor: default; box-shadow: none; }
.ax-ghost { font: 700 12.5px 'Quicksand', sans-serif; border: none; border-radius: 999px; padding: 7px 13px; cursor: pointer; background: #EEF0F6; color: var(--navy); white-space: nowrap; }
.ax-ghost:hover:not(:disabled) { background: #E2E6EF; }
.ax-ghost.is-red { background: #FBE3E0; color: #B3261E; }
.ax-ghost:disabled { opacity: 0.55; cursor: default; }
.ax-made { background: #E3F5EA; color: #1F7A47; border-radius: 14px; padding: 10px 12px; font-size: 13px; font-weight: 700; display: flex; justify-content: space-between; align-items: center; gap: 8px; }
.ax-note { border-radius: 14px; padding: 10px 12px; font-size: 13px; font-weight: 700; line-height: 1.45; }
.ax-note.is-ok { background: #E3F5EA; color: #1F7A47; }
.ax-note.is-error { background: #FBE3E0; color: #B3261E; }

.ax-filters { display: flex; gap: 6px; flex-wrap: wrap; margin: 0 0 12px; }
.ax-filters button { border: none; background: #fff; border-radius: 999px; padding: 7px 13px; font: 700 13px 'Quicksand', sans-serif; color: var(--ink); cursor: pointer; box-shadow: 0 4px 12px -8px rgba(27,42,74,0.4); }
.ax-filters button[aria-pressed="true"] { background: var(--navy); color: #fff; }
.ax-filters em { font-style: normal; opacity: 0.6; margin-left: 5px; }
.ax-empty { background: #fff; border-radius: 18px; padding: 18px; font-size: 14px; font-weight: 600; color: var(--muted); margin: 0; }
.ax-list { display: grid; gap: 10px; }
.ax-card { background: #fff; border-radius: 18px; padding: 12px 14px; display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 12px; align-items: center; box-shadow: 0 10px 24px -22px rgba(27,42,74,0.5); }
.ax-card.is-ended { opacity: 0.55; }
.ax-ring { --p: 50; width: 46px; height: 46px; border-radius: 50%; flex-shrink: 0; display: flex; align-items: center; justify-content: center; background: conic-gradient(var(--coral) calc(var(--p) * 1%), #F1E3DE 0); }
.ax-ring.is-navy { background: conic-gradient(var(--navy) calc(var(--p) * 1%), #E7EAF2 0); }
.ax-ring.is-soon { background: conic-gradient(#E0502F calc(var(--p) * 1%), #FBE3E0 0); }
.ax-card.is-ended .ax-ring { background: #EEF0F6; }
.ax-ring span { width: 36px; height: 36px; border-radius: 50%; background: #fff; display: flex; flex-direction: column; align-items: center; justify-content: center; font: 600 14px 'Fredoka', sans-serif; line-height: 1; color: var(--ink); }
.ax-ring small { font: 700 8px 'Quicksand', sans-serif; color: var(--muted); text-transform: uppercase; letter-spacing: 0.05em; }
.ax-codetile { width: 46px; height: 46px; border-radius: 14px; background: var(--coral-pale); color: var(--coral-deep); display: flex; align-items: center; justify-content: center; font: 700 10.5px 'Quicksand', sans-serif; letter-spacing: 0.06em; }
.ax-body { min-width: 0; }
.ax-t { font-weight: 700; font-size: 14px; overflow-wrap: anywhere; color: var(--ink); }
.ax-m { display: flex; gap: 6px 8px; flex-wrap: wrap; margin-top: 4px; align-items: center; font-size: 12px; font-weight: 600; color: var(--muted); }
.ax-by { margin-top: 3px; font-size: 12px; font-weight: 600; color: var(--muted); overflow-wrap: anywhere; }
.ax-small { font-size: 11.5px; }
.ax-chip { display: inline-flex; align-items: center; font-size: 11.5px; font-weight: 700; border-radius: 999px; padding: 2px 9px; white-space: nowrap; }
.ax-chip.is-plus { background: var(--navy); color: #fff; }
.ax-chip.is-pro { background: var(--coral-pale); color: var(--coral-deep); }
.ax-chip.is-trial { background: #EAF0FB; color: #2B3F6B; }
.ax-chip.is-off { background: #EEF0F6; color: var(--muted); }
.ax-acts { display: flex; gap: 6px; }

/* Half screen */
@media (max-width: 880px) {
  .ax-page { padding: 18px 14px 60px; }
  .ax-title { font-size: 24px; }
  .ax-wrap { grid-template-columns: 270px minmax(0, 1fr); gap: 12px; }
  .ax-side { padding: 14px; }
  .ax-quick button { padding: 5px 9px; }
  .ax-card { grid-template-columns: auto minmax(0, 1fr); padding: 11px 12px; }
  .ax-acts { grid-column: 2; }
}
/* Phone */
@media (max-width: 600px) {
  .ax-wrap { grid-template-columns: 1fr; }
  .ax-side { position: static; }
}
`;
