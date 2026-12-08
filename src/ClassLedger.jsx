// Class Ledger: the owner's private salary tracker (owner-only page).
// Ported from the standalone classledger.netlify.app. Same rules:
// - a shift runs 19:00 to 05:00 (optional afternoon 12:00 to 19:00), 30-minute slots, 25-minute classes
// - day rate 12:00-19:00, evening 19:00-02:00, night 02:00-05:00
// - completed AND missed classes are paid; unbooked and cancelled are not
// - cut-offs: 1st to 15th, 16th to month end; salary days the 5th and 20th
// Data lives in Supabase (sql/create_class_ledger.sql) so it follows the owner across devices,
// with a localStorage copy as a fallback until that SQL has been run.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "./AuthContext";
import { supabase } from "./supabaseClient";

const OWNER_EMAIL = "caldrin1999@gmail.com";
const LOCAL_KEY = "sentenco_class_ledger_v1";

const STATUSES = ["unbooked", "completed", "missed", "cancelled"];
const STATUS_LABELS = { unbooked: "Unbooked", completed: "Completed", missed: "Missed", cancelled: "Cancelled" };
const RATE_TYPES = ["day", "evening", "night"];
const RATE_LABELS = { day: "Day", evening: "Evening", night: "Night" };
const RATE_HOURS = { day: "12:00 to 19:00", evening: "19:00 to 02:00", night: "02:00 to 05:00" };
const DEFAULT_RATES = { day: 90, evening: 100, night: 115 };
const INCENTIVES = [
  ["sessionReport", "Session report incentives"],
  ["trialClasses", "Successful trial classes"],
  ["holiday", "Holiday incentives"],
  ["others", "Others"],
];

// ── Slots and rates ─────────────────────────────────────────────────────
function slotsFrom(start, end) {
  const out = [];
  for (let h = start; h < end; h++) { out.push({ h, m: 0 }); out.push({ h, m: 30 }); }
  return out;
}
const EVENING_SLOTS = slotsFrom(19, 24);
const LATE_SLOTS = slotsFrom(0, 5);
const AFTERNOON_SLOTS = slotsFrom(12, 19);
const ALL_SLOTS = [...AFTERNOON_SLOTS, ...EVENING_SLOTS, ...LATE_SLOTS];

const slotKey = (s) => `s_${s.h}_${s.m}`;
const pad = (n) => String(n).padStart(2, "0");
const fmtTime = (h, m) => `${pad(h)}:${pad(m)}`;
const slotLabel = (s) => `${fmtTime(s.h, s.m)} to ${fmtTime(s.h, s.m + 25)}`;
function rateTypeOf(h) {
  if (h >= 12 && h < 19) return "day";
  if ((h >= 19 && h < 24) || (h >= 0 && h < 2)) return "evening";
  return "night";
}
const peso = (n) => `₱${(Number(n) || 0).toLocaleString("en-PH")}`;
const num = (v) => parseFloat(v) || 0;

// ── Dates ───────────────────────────────────────────────────────────────
const toDateStr = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;
function todayStr() { const n = new Date(); return toDateStr(n.getFullYear(), n.getMonth(), n.getDate()); }
const daysIn = (y, m) => new Date(y, m + 1, 0).getDate();
const monthLabel = (y, m, style = "long") => new Date(y, m, 1).toLocaleDateString("en-PH", { month: style, year: "numeric" });
const shiftKey = (date) => `shift:${date}`;
const payslipKey = (y, m, cut) => `payslip:${y}-${pad(m + 1)}-${cut}`;

function breakdown(shift) {
  const out = { day: { completed: 0, missed: 0 }, evening: { completed: 0, missed: 0 }, night: { completed: 0, missed: 0 } };
  if (!shift) return out;
  ALL_SLOTS.forEach((s) => {
    const st = shift[slotKey(s)]?.status;
    if (st === "completed" || st === "missed") out[rateTypeOf(s.h)][st]++;
  });
  return out;
}
function earnedFrom(bd, rates) {
  return RATE_TYPES.reduce((sum, t) => sum + (bd[t].completed + bd[t].missed) * num(rates[t]), 0);
}
function hasClasses(shift) {
  return !!shift && Object.values(shift).some((v) => v && (v.status !== "unbooked" || v.classId));
}

function download(name, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function beep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator(); const g = ctx.createGain();
    o.connect(g); g.connect(ctx.destination);
    o.frequency.value = 880; o.type = "sine";
    g.gain.setValueAtTime(0.25, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
    o.start(); o.stop(ctx.currentTime + 0.5);
  } catch { /* no audio */ }
}

// ── Storage: Supabase with a local fallback ─────────────────────────────
function readLocal() {
  try { return JSON.parse(localStorage.getItem(LOCAL_KEY) || "{}") || {}; } catch { return {}; }
}
function writeLocal(store) {
  try { localStorage.setItem(LOCAL_KEY, JSON.stringify(store)); } catch { /* storage full or blocked */ }
}

function useLedgerStore(userId, enabled) {
  const [store, setStore] = useState(() => readLocal());
  const [mode, setMode] = useState("loading"); // loading | cloud | local
  const pending = useRef({});
  const timer = useRef(null);
  const modeRef = useRef("loading");

  useEffect(() => {
    if (!enabled || !userId) return undefined;
    let off = false;
    supabase.from("class_ledger").select("key, data").eq("owner_id", userId).then(async ({ data, error }) => {
      if (off) return;
      if (error) { modeRef.current = "local"; setMode("local"); return; }
      const cloud = Object.fromEntries((data || []).map((r) => [r.key, r.data]));
      const local = readLocal();
      // Anything saved here before the table existed gets uploaded once.
      const missing = Object.keys(local).filter((k) => !(k in cloud));
      if (missing.length) {
        await supabase.from("class_ledger").upsert(missing.map((k) => ({ owner_id: userId, key: k, data: local[k], updated_at: new Date().toISOString() })));
      }
      if (off) return;
      const merged = { ...local, ...cloud };
      writeLocal(merged);
      setStore(merged);
      modeRef.current = "cloud"; setMode("cloud");
    });
    return () => { off = true; };
  }, [userId, enabled]);

  const flush = useCallback(() => {
    clearTimeout(timer.current);
    const rows = Object.entries(pending.current);
    pending.current = {};
    if (!rows.length || modeRef.current !== "cloud") return;
    const now = new Date().toISOString();
    supabase.from("class_ledger").upsert(rows.map(([key, data]) => ({ owner_id: userId, key, data, updated_at: now })))
      .then(({ error }) => { if (error) console.warn("Class Ledger save failed", error.message); });
  }, [userId]);

  useEffect(() => () => flush(), [flush]);

  const setItem = useCallback((key, data) => {
    setStore((prev) => {
      const next = { ...prev, [key]: data };
      writeLocal(next);
      return next;
    });
    pending.current[key] = data;
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, 600);
  }, [flush]);

  const importMany = useCallback((items) => {
    setStore((prev) => {
      const next = { ...prev, ...items };
      writeLocal(next);
      return next;
    });
    Object.assign(pending.current, items);
    flush();
  }, [flush]);

  return { store, mode, setItem, importMany };
}

// Old classledger.netlify.app keys -> ours. Its payslip month is 0-based.
function convertOldExport(obj) {
  const out = {};
  Object.entries(obj || {}).forEach(([k, raw]) => {
    let v = raw;
    if (typeof raw === "string") { try { v = JSON.parse(raw); } catch { return; } }
    let m;
    if (k === "cl_rates") out.rates = v;
    else if ((m = k.match(/^cl_shift_(\d{4}-\d{2}-\d{2})$/))) out[shiftKey(m[1])] = v;
    else if ((m = k.match(/^cl_payslip_(\d{4})_(\d{1,2})_(first|second)$/))) out[payslipKey(+m[1], +m[2], m[3])] = v;
  });
  return out;
}

const EXPORT_SNIPPET = "copy(JSON.stringify(Object.fromEntries(Object.entries(localStorage).filter(([k]) => k.startsWith('cl_')))))";

// ── Page ────────────────────────────────────────────────────────────────
export default function ClassLedger() {
  const { user, loading } = useAuth();
  const isOwner = user?.email?.toLowerCase() === OWNER_EMAIL;
  const { store, mode, setItem, importMany } = useLedgerStore(user?.id, isOwner);
  const navigate = useNavigate();

  const now0 = new Date();
  const [cal, setCal] = useState({ y: now0.getFullYear(), m: now0.getMonth() });
  const [view, setView] = useState({ name: "calendar" }); // calendar | shift {date} | payslip {y,m,cut}
  const [overlay, setOverlay] = useState(null); // settings | endShift | download | import
  const [toast, setToast] = useState("");
  const [alert, setAlert] = useState(false);
  const [clock, setClock] = useState(() => new Date());
  const [alertsOn, setAlertsOn] = useState(() => { try { return localStorage.getItem("sentenco_cl_alerts") !== "off"; } catch { return true; } });
  const lastAlert = useRef("");

  const rates = useMemo(() => ({ ...DEFAULT_RATES, ...(store.rates || {}) }), [store.rates]);

  const showToast = useCallback((msg) => { setToast(msg); setTimeout(() => setToast(""), 2800); }, []);

  // Clock + class-ending alert at :25 and :55.
  useEffect(() => {
    const id = setInterval(() => {
      const n = new Date();
      setClock(n);
      const m = n.getMinutes();
      const tag = `${n.getHours()}:${m}`;
      if (alertsOn && (m === 25 || m === 55) && lastAlert.current !== tag) {
        lastAlert.current = tag;
        setAlert(true); setTimeout(() => setAlert(false), 4200);
        beep();
        if ("Notification" in window && Notification.permission === "granted") {
          try { new Notification("Class Ledger", { body: "Your class ends in a moment." }); } catch { /* blocked */ }
        }
      }
    }, 1000);
    return () => clearInterval(id);
  }, [alertsOn]);

  if (loading) return null;
  if (!isOwner) {
    return (
      <div className="cl-page"><style>{CSS}</style>
        <div className="cl-wrap"><div className="cl-card cl-empty">Not available.</div></div>
      </div>
    );
  }

  const getShift = (date) => store[shiftKey(date)] || null;
  const getPayslip = (y, m, cut) => store[payslipKey(y, m, cut)] || {};
  const periodRange = (y, m, cut) => (cut === "first" ? [1, 15] : [16, daysIn(y, m)]);
  const periodClasses = (y, m, cut) => {
    const [a, b] = periodRange(y, m, cut);
    const agg = breakdown(null);
    for (let d = a; d <= b; d++) {
      const bd = breakdown(getShift(toDateStr(y, m, d)));
      RATE_TYPES.forEach((t) => { agg[t].completed += bd[t].completed; agg[t].missed += bd[t].missed; });
    }
    return agg;
  };
  const extrasOf = (ps) => num(ps.sessionReport) + num(ps.trialClasses) + num(ps.holiday) + num(ps.others) - num(ps.penalty);
  const periodTotal = (y, m, cut) => earnedFrom(periodClasses(y, m, cut), rates) + extrasOf(getPayslip(y, m, cut));

  const header = (
    <div className="cl-top">
      <div className="cl-brand">
        <button type="button" className="cl-back-home" onClick={() => navigate("/library")} aria-label="Back to Homeroom">‹</button>
        <h1>Class Ledger</h1>
        <span className="cl-private">Only you</span>
      </div>
      <div className="cl-top-right">
        <span className="cl-clock">{fmtTime(clock.getHours(), clock.getMinutes())}<small>:{pad(clock.getSeconds())}</small></span>
        <button type="button" className="cl-icon-btn" onClick={() => setOverlay("settings")} aria-label="Settings">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h0a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h0a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v0a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" /></svg>
        </button>
      </div>
    </div>
  );

  return (
    <div className="cl-page">
      <style>{CSS}</style>
      <div className="cl-wrap">
        {header}
        {mode === "local" && (
          <p className="cl-note">Saving on this device only. Run <code>sql/create_class_ledger.sql</code> in Supabase to keep it in sync across your devices; what you save now gets uploaded then.</p>
        )}

        {view.name === "calendar" && (
          <CalendarView
            cal={cal} setCal={setCal} getShift={getShift} rates={rates} periodTotal={periodTotal}
            openShift={(date) => setView({ name: "shift", date })}
            openPayslip={(cut) => setView({ name: "payslip", y: cal.y, m: cal.m, cut })}
          />
        )}
        {view.name === "shift" && (
          <ShiftView
            key={view.date} date={view.date} shift={getShift(view.date) || {}} rates={rates} clock={clock}
            onChange={(data) => setItem(shiftKey(view.date), data)}
            onBack={() => setView({ name: "calendar" })}
            onEnd={() => setOverlay("endShift")}
            onDownload={() => setOverlay("download")}
          />
        )}
        {view.name === "payslip" && (
          <PayslipView
            {...view} rates={rates} agg={periodClasses(view.y, view.m, view.cut)}
            payslip={getPayslip(view.y, view.m, view.cut)}
            onChange={(data) => setItem(payslipKey(view.y, view.m, view.cut), data)}
            onBack={() => setView({ name: "calendar" })}
          />
        )}
      </div>

      {overlay === "settings" && (
        <SettingsOverlay
          rates={rates} alertsOn={alertsOn}
          onClose={() => setOverlay(null)}
          onSave={(r, a) => {
            setItem("rates", r);
            setAlertsOn(a);
            try { localStorage.setItem("sentenco_cl_alerts", a ? "on" : "off"); } catch { /* ignore */ }
            setOverlay(null); showToast("Rates updated");
          }}
          onImport={() => setOverlay("import")}
        />
      )}
      {overlay === "import" && (
        <ImportOverlay
          onClose={() => setOverlay(null)}
          onImport={(items) => { importMany(items); setOverlay(null); showToast(`Imported ${Object.keys(items).length} items`); }}
        />
      )}
      {overlay === "endShift" && (
        <Modal title="End this shift?" onClose={() => setOverlay(null)}>
          <p className="cl-modal-p">Your classes are already saved. This takes you back to the calendar.</p>
          <div className="cl-modal-actions">
            <button type="button" className="cl-btn" onClick={() => setOverlay(null)}>Keep going</button>
            <button type="button" className="cl-btn cl-btn--primary" onClick={() => { setOverlay(null); setView({ name: "calendar" }); showToast("Shift saved"); }}>End shift</button>
          </div>
        </Modal>
      )}
      {overlay === "download" && view.name === "shift" && (
        <DownloadOverlay date={view.date} shift={getShift(view.date) || {}} rates={rates} onClose={() => setOverlay(null)} />
      )}

      {alert && <div className="cl-alert" role="status">Class ending, wrap up!</div>}
      {toast && <div className="cl-toast" role="status">{toast}</div>}
    </div>
  );
}

// ── Calendar ────────────────────────────────────────────────────────────
function CalendarView({ cal, setCal, getShift, rates, periodTotal, openShift, openPayslip }) {
  const { y, m } = cal;
  const td = todayStr();
  const now = new Date();
  const isThisMonth = y === now.getFullYear() && m === now.getMonth();
  const firstActive = isThisMonth && now.getDate() <= 15;
  const dim = daysIn(y, m);
  const lead = new Date(y, m, 1).getDay();
  const short = new Date(y, m, 1).toLocaleDateString("en-PH", { month: "short" });
  const move = (dir) => {
    let nm = m + dir, ny = y;
    if (nm < 0) { nm = 11; ny--; }
    if (nm > 11) { nm = 0; ny++; }
    setCal({ y: ny, m: nm });
  };
  const monthTotal = periodTotal(y, m, "first") + periodTotal(y, m, "second");

  return (
    <>
      <div className="cl-month-row">
        <h2>{monthLabel(y, m)}</h2>
        <span className="cl-month-total">{peso(monthTotal)} this month</span>
        <div className="cl-month-nav">
          <button type="button" className="cl-icon-btn" onClick={() => move(-1)} aria-label="Previous month">‹</button>
          {!isThisMonth && <button type="button" className="cl-btn cl-btn--sm" onClick={() => setCal({ y: now.getFullYear(), m: now.getMonth() })}>Today</button>}
          <button type="button" className="cl-icon-btn" onClick={() => move(1)} aria-label="Next month">›</button>
        </div>
      </div>

      <div className="cl-periods">
        {[["first", "1st cut-off", `${short} 1 to 15`, firstActive], ["second", "2nd cut-off", `${short} 16 to ${dim}`, isThisMonth && !firstActive]].map(([cut, label, range, active]) => (
          <button type="button" key={cut} className={`cl-period${active ? " is-active" : ""}`} onClick={() => openPayslip(cut)}>
            <span className="cl-eyebrow">{label}</span>
            <b>{peso(periodTotal(y, m, cut))}</b>
            <span className="cl-period-range">{range}<em>Payslip ›</em></span>
          </button>
        ))}
      </div>

      <div className="cl-card cl-cal">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => <span key={d} className="cl-dow">{d}</span>)}
        {Array.from({ length: lead }, (_, i) => <span key={`e${i}`} className="cl-day is-empty" />)}
        {Array.from({ length: dim }, (_, i) => {
          const d = i + 1;
          const ds = toDateStr(y, m, d);
          const shift = getShift(ds);
          const rec = hasClasses(shift);
          const earned = rec ? earnedFrom(breakdown(shift), rates) : 0;
          const isToday = ds === td;
          const future = ds > td;
          const cls = ["cl-day", rec && "has-record", isToday && "is-today", future && "is-future", d === 15 && "cut", d === dim && "cut", (d === 5 || d === 20) && "pay"].filter(Boolean).join(" ");
          return (
            <button type="button" key={d} className={cls} disabled={future} onClick={() => openShift(ds)}>
              <span className="cl-day-num">{d}</span>
              {rec && <span className="cl-day-amt">{peso(earned)}</span>}
              {(d === 5 || d === 20) && <span className="cl-day-tag cl-day-tag--pay">Payday</span>}
              {(d === 15 || d === dim) && <span className="cl-day-tag">Cut-off</span>}
            </button>
          );
        })}
      </div>

      <div className="cl-legend">
        <span><i className="lg-rec" />Shift recorded</span>
        <span><i className="lg-today" />Today</span>
        <span><i className="lg-pay" />Salary day (5th and 20th)</span>
        <span><i className="lg-cut" />Cut-off (15th and month end)</span>
      </div>
    </>
  );
}

// ── Shift ───────────────────────────────────────────────────────────────
function ShiftView({ date, shift, rates, clock, onChange, onBack, onEnd, onDownload }) {
  const [showAfternoon, setShowAfternoon] = useState(() => AFTERNOON_SLOTS.some((s) => shift[slotKey(s)]));
  const td = todayStr();
  const isToday = date === td;
  const isPast = date < td;
  const dateLabel = new Date(`${date}T00:00:00`).toLocaleDateString("en-PH", { weekday: "long", year: "numeric", month: "long", day: "numeric" });

  const update = (k, patch) => {
    const cur = shift[k] || { status: "unbooked", classId: "" };
    const nextSlot = { ...cur, ...patch };
    const next = { ...shift };
    if (nextSlot.status === "unbooked" && !nextSlot.classId) delete next[k];
    else next[k] = nextSlot;
    onChange(next);
  };
  const cycle = (k) => {
    const cur = shift[k]?.status || "unbooked";
    update(k, { status: STATUSES[(STATUSES.indexOf(cur) + 1) % STATUSES.length] });
  };

  const visible = showAfternoon ? ALL_SLOTS : [...EVENING_SLOTS, ...LATE_SLOTS];
  const bd = breakdown(Object.fromEntries(Object.entries(shift).filter(([k]) => visible.some((s) => slotKey(s) === k))));
  const earned = earnedFrom(bd, rates);
  const booked = visible.filter((s) => { const st = shift[slotKey(s)]?.status; return st && st !== "unbooked"; }).length;
  const completed = RATE_TYPES.reduce((n, t) => n + bd[t].completed, 0);

  let timeTitle = "Shift", timeValue = "19:00 to 05:00", timeSub = isPast ? "completed" : "upcoming";
  if (isToday) {
    const end = new Date(clock); end.setHours(5, 0, 0, 0);
    if (clock.getHours() >= 5) end.setDate(end.getDate() + 1);
    const diff = end - clock;
    timeTitle = "Shift ends";
    timeValue = diff > 0 ? `${Math.floor(diff / 3600000)}h ${Math.floor((diff % 3600000) / 60000)}m` : "Done";
    timeSub = "at 05:00";
  }

  const renderSlots = (slots) => slots.map((s) => {
    const k = slotKey(s);
    const sl = shift[k] || {};
    const status = sl.status || "unbooked";
    const active = isToday && clock.getHours() === s.h && clock.getMinutes() >= s.m && clock.getMinutes() < s.m + 30;
    return (
      <div key={k} className={`cl-slot${active ? " is-now" : ""}`}>
        <span className="cl-slot-time"><i className={`dot dot--${status}`} />{slotLabel(s)}</span>
        <input className="cl-input" placeholder="Class ID" value={sl.classId || ""} onChange={(e) => update(k, { classId: e.target.value })} aria-label={`Class ID for ${slotLabel(s)}`} />
        <button type="button" className={`cl-status cl-status--${status}`} onClick={() => cycle(k)}>{STATUS_LABELS[status]}</button>
      </div>
    );
  });

  return (
    <>
      <div className="cl-sub-head">
        <button type="button" className="cl-btn cl-btn--sm" onClick={onBack}>‹ Calendar</button>
        <h2>{dateLabel}</h2>
        {isPast && <span className="cl-badge">Past shift</span>}
        <div className="cl-sub-actions">
          <button type="button" className="cl-btn cl-btn--sm" onClick={onDownload}>Download</button>
          <button type="button" className="cl-btn cl-btn--sm cl-btn--primary" onClick={onEnd}>End shift</button>
        </div>
      </div>

      <div className="cl-stats">
        <div className="cl-card cl-stat"><span className="cl-eyebrow">Earned</span><b className="cl-green">{peso(earned)}</b><small>this shift</small></div>
        <div className="cl-card cl-stat"><span className="cl-eyebrow">Classes</span><b>{booked}</b><small>booked</small></div>
        <div className="cl-card cl-stat"><span className="cl-eyebrow">Completed</span><b>{completed}</b><small>of booked</small></div>
        <div className="cl-card cl-stat"><span className="cl-eyebrow">{timeTitle}</span><b>{timeValue}</b><small>{timeSub}</small></div>
      </div>

      <div className="cl-rates">
        {RATE_TYPES.map((t) => (
          <div key={t} className={`cl-card cl-rate cl-rate--${t}`}>
            <span className="cl-eyebrow">{RATE_LABELS[t]} rate <em>{RATE_HOURS[t]}</em></span>
            <div className="cl-rate-row"><span>Completed</span><b>{bd[t].completed}</b></div>
            <div className="cl-rate-row"><span>Missed</span><b>{bd[t].missed}</b></div>
            <div className="cl-rate-row"><span>Rate</span><b>{peso(rates[t])}</b></div>
            <div className="cl-rate-row cl-rate-total"><span>Total</span><b>{peso((bd[t].completed + bd[t].missed) * num(rates[t]))}</b></div>
          </div>
        ))}
      </div>

      <div className="cl-table-head">
        <span className="cl-eyebrow">Tonight's shift</span>
        <button type="button" className="cl-link" onClick={() => setShowAfternoon((v) => !v)}>{showAfternoon ? "Hide afternoon" : "+ Afternoon slots"}</button>
      </div>
      {showAfternoon && (
        <div className="cl-card cl-table">
          <div className="cl-table-title">12:00 to 19:00 <span className="cl-rate-chip cl-rate-chip--day">Day rate</span></div>
          <div className="cl-slots-grid">{renderSlots(AFTERNOON_SLOTS)}</div>
        </div>
      )}
      <div className="cl-two">
        <div className="cl-card cl-table">
          <div className="cl-table-title">19:00 to 00:00 <span className="cl-rate-chip cl-rate-chip--evening">Evening rate</span></div>
          {renderSlots(EVENING_SLOTS)}
        </div>
        <div className="cl-card cl-table">
          <div className="cl-table-title">00:00 to 05:00 <span className="cl-rate-chip cl-rate-chip--evening">Evening to 02:00</span><span className="cl-rate-chip cl-rate-chip--night">Night from 02:00</span></div>
          {renderSlots(LATE_SLOTS)}
        </div>
      </div>
    </>
  );
}

// ── Payslip ─────────────────────────────────────────────────────────────
function PayslipView({ y, m, cut, rates, agg, payslip, onChange, onBack }) {
  const dim = daysIn(y, m);
  const range = cut === "first" ? "1 to 15" : `16 to ${dim}`;
  const classesTotal = earnedFrom(agg, rates);
  const extras = num(payslip.sessionReport) + num(payslip.trialClasses) + num(payslip.holiday) + num(payslip.others);
  const grand = Math.max(0, classesTotal + extras - num(payslip.penalty));
  const set = (field, value) => onChange({ ...payslip, [field]: value });
  const totC = RATE_TYPES.reduce((n, t) => n + agg[t].completed, 0);
  const totM = RATE_TYPES.reduce((n, t) => n + agg[t].missed, 0);

  const downloadTxt = () => {
    const line = "=".repeat(44), thin = "-".repeat(44);
    let txt = `CLASS LEDGER PAYSLIP\n${monthLabel(y, m)} · ${cut === "first" ? "1st" : "2nd"} cut-off (${range})\n${line}\n\nCLASSES EARNED\n${thin}\n`;
    RATE_TYPES.forEach((t) => {
      txt += `${RATE_LABELS[t]} rate (${peso(rates[t])}):\n  Completed : ${agg[t].completed}\n  Missed    : ${agg[t].missed}\n  Subtotal  : ${peso((agg[t].completed + agg[t].missed) * num(rates[t]))}\n\n`;
    });
    txt += `Classes subtotal : ${peso(classesTotal)}\n\nINCENTIVES\n${thin}\n`;
    INCENTIVES.forEach(([k, label]) => { txt += `${label}${k === "others" && payslip.othersDesc ? ` (${payslip.othersDesc})` : ""} : ${peso(payslip[k])}\n`; });
    txt += `\nDEDUCTIONS\n${thin}\nClass penalty : -${peso(payslip.penalty)}\n\n${line}\nGRAND TOTAL: ${peso(grand)}\n`;
    download(`Payslip_${y}_${m + 1}_${cut}.txt`, txt, "text/plain");
  };

  return (
    <>
      <div className="cl-sub-head">
        <button type="button" className="cl-btn cl-btn--sm" onClick={onBack}>‹ Calendar</button>
        <h2>{cut === "first" ? "1st" : "2nd"} cut-off payslip</h2>
        <span className="cl-badge cl-badge--soft">{monthLabel(y, m)} · {range}</span>
        <div className="cl-sub-actions"><button type="button" className="cl-btn cl-btn--sm" onClick={downloadTxt}>Download</button></div>
      </div>

      <div className="cl-pay-grid">
        <div className="cl-card cl-pay">
          <span className="cl-eyebrow">Classes earned</span>
          <table className="cl-pay-table">
            <thead><tr><th>Rate</th><th>Completed</th><th>Missed</th><th>Rate</th><th>Total</th></tr></thead>
            <tbody>
              {RATE_TYPES.map((t) => (
                <tr key={t}><td><span className={`cl-rate-chip cl-rate-chip--${t}`}>{RATE_LABELS[t]}</span></td><td>{agg[t].completed}</td><td>{agg[t].missed}</td><td>{peso(rates[t])}</td><td>{peso((agg[t].completed + agg[t].missed) * num(rates[t]))}</td></tr>
              ))}
            </tbody>
            <tfoot><tr><td>Subtotal</td><td>{totC}</td><td>{totM}</td><td /><td>{peso(classesTotal)}</td></tr></tfoot>
          </table>
        </div>

        <div className="cl-card cl-pay">
          <span className="cl-eyebrow">Incentives</span>
          {INCENTIVES.map(([k, label]) => (
            <label key={k} className="cl-field">
              <span>{label}</span>
              <span className="cl-money"><i>₱</i><input type="number" inputMode="decimal" min="0" value={payslip[k] ?? ""} placeholder="0" onChange={(e) => set(k, e.target.value)} /></span>
            </label>
          ))}
          <label className="cl-field cl-field--full">
            <span>What were the others for?</span>
            <input className="cl-input" value={payslip.othersDesc || ""} placeholder="Optional note" onChange={(e) => set("othersDesc", e.target.value)} />
          </label>
          <span className="cl-eyebrow cl-eyebrow--gap">Deductions</span>
          <label className="cl-field">
            <span>Class penalty</span>
            <span className="cl-money cl-money--minus"><i>−₱</i><input type="number" inputMode="decimal" min="0" value={payslip.penalty ?? ""} placeholder="0" onChange={(e) => set("penalty", e.target.value)} /></span>
          </label>
        </div>
      </div>

      <div className="cl-card cl-grand">
        <span>Grand total</span>
        <b>{peso(grand)}</b>
      </div>
    </>
  );
}

// ── Overlays ────────────────────────────────────────────────────────────
function Modal({ title, children, onClose }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="cl-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="cl-modal" role="dialog" aria-modal="true" aria-label={title}>
        <div className="cl-modal-head"><h3>{title}</h3><button type="button" className="cl-icon-btn" onClick={onClose} aria-label="Close">×</button></div>
        {children}
      </div>
    </div>
  );
}

function SettingsOverlay({ rates, alertsOn, onClose, onSave, onImport }) {
  const [r, setR] = useState({ ...rates });
  const [a, setA] = useState(alertsOn);
  const notifState = "Notification" in window ? Notification.permission : "unsupported";
  return (
    <Modal title="Settings" onClose={onClose}>
      <span className="cl-eyebrow">Rates per class</span>
      {RATE_TYPES.map((t) => (
        <label key={t} className="cl-field">
          <span>{RATE_LABELS[t]} <small>{RATE_HOURS[t]}</small></span>
          <span className="cl-money"><i>₱</i><input type="number" inputMode="decimal" min="0" value={r[t]} onChange={(e) => setR({ ...r, [t]: e.target.value })} /></span>
        </label>
      ))}
      <span className="cl-eyebrow cl-eyebrow--gap">Class-ending alert</span>
      <label className="cl-check"><input type="checkbox" checked={a} onChange={(e) => setA(e.target.checked)} />Beep and show a banner at :25 and :55 while this page is open</label>
      {notifState === "default" && (
        <button type="button" className="cl-link" onClick={() => Notification.requestPermission()}>Also show a desktop notification</button>
      )}
      <span className="cl-eyebrow cl-eyebrow--gap">Old data</span>
      <button type="button" className="cl-link" onClick={onImport}>Bring over my shifts from classledger.netlify.app</button>
      <div className="cl-modal-actions">
        <button type="button" className="cl-btn" onClick={onClose}>Cancel</button>
        <button type="button" className="cl-btn cl-btn--primary" onClick={() => onSave({ day: num(r.day) || DEFAULT_RATES.day, evening: num(r.evening) || DEFAULT_RATES.evening, night: num(r.night) || DEFAULT_RATES.night }, a)}>Save</button>
      </div>
    </Modal>
  );
}

function ImportOverlay({ onClose, onImport }) {
  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  const [copied, setCopied] = useState(false);
  const run = () => {
    try {
      const items = convertOldExport(JSON.parse(text));
      if (!Object.keys(items).length) { setErr("No Class Ledger data found in that text."); return; }
      onImport(items);
    } catch {
      setErr("That doesn't look like the copied data. Try the steps again.");
    }
  };
  return (
    <Modal title="Bring over your old data" onClose={onClose}>
      <ol className="cl-steps">
        <li>Open <b>classledger.netlify.app</b> in the browser where you used it.</li>
        <li>Open the console: <b>Cmd + Option + J</b> (Chrome on Mac).</li>
        <li>Paste this line and press Enter. It copies your data.
          <div className="cl-code"><code>{EXPORT_SNIPPET}</code>
            <button type="button" className="cl-btn cl-btn--sm" onClick={() => { navigator.clipboard?.writeText(EXPORT_SNIPPET).then(() => setCopied(true), () => {}); }}>{copied ? "Copied" : "Copy"}</button>
          </div>
        </li>
        <li>Come back and paste it below.</li>
      </ol>
      <textarea className="cl-textarea" rows={4} value={text} onChange={(e) => { setText(e.target.value); setErr(""); }} placeholder="Paste here" />
      {err && <p className="cl-err">{err}</p>}
      <div className="cl-modal-actions">
        <button type="button" className="cl-btn" onClick={onClose}>Cancel</button>
        <button type="button" className="cl-btn cl-btn--primary" disabled={!text.trim()} onClick={run}>Import</button>
      </div>
    </Modal>
  );
}

function DownloadOverlay({ date, shift, rates, onClose }) {
  const [fmt, setFmt] = useState("csv");
  const dateLabel = new Date(`${date}T00:00:00`).toLocaleDateString("en-PH", { year: "numeric", month: "short", day: "numeric" });
  const run = () => {
    let total = 0;
    const rows = ALL_SLOTS.map((s) => {
      const sl = shift[slotKey(s)] || {};
      const status = sl.status || "unbooked";
      const t = rateTypeOf(s.h);
      const earned = status === "completed" || status === "missed" ? num(rates[t]) : 0;
      total += earned;
      return { time: slotLabel(s), classId: sl.classId || "", status: STATUS_LABELS[status], t, rate: num(rates[t]), earned };
    });
    if (fmt === "csv") {
      let csv = `Class Ledger - ${dateLabel}\n\nTime,Class ID,Status,Rate type,Rate (PHP),Earned (PHP)\n`;
      rows.forEach((r) => { csv += `"${r.time}","${r.classId.replace(/"/g, '""')}","${r.status}","${r.t}",${r.rate},${r.earned}\n`; });
      csv += `\nTotal earned,,,,,${total}\n`;
      download(`ClassLedger_${date}.csv`, csv, "text/csv");
    } else {
      let txt = `CLASS LEDGER\n${dateLabel}\n${"-".repeat(42)}\n\n`;
      rows.filter((r) => r.status !== "Unbooked").forEach((r) => {
        txt += `${r.time}  [${r.t.toUpperCase()}]\n  Class ID : ${r.classId || "-"}\n  Status   : ${r.status}\n  Rate     : ${peso(r.rate)}\n  Earned   : ${peso(r.earned)}\n\n`;
      });
      txt += `${"-".repeat(42)}\nTOTAL EARNED: ${peso(total)}\n`;
      download(`ClassLedger_${date}.txt`, txt, "text/plain");
    }
    onClose();
  };
  return (
    <Modal title={`Download ${dateLabel}`} onClose={onClose}>
      <label className="cl-check"><input type="radio" name="clfmt" checked={fmt === "csv"} onChange={() => setFmt("csv")} />Spreadsheet (CSV)</label>
      <label className="cl-check"><input type="radio" name="clfmt" checked={fmt === "txt"} onChange={() => setFmt("txt")} />Text summary (TXT)</label>
      <div className="cl-modal-actions">
        <button type="button" className="cl-btn" onClick={onClose}>Cancel</button>
        <button type="button" className="cl-btn cl-btn--primary" onClick={run}>Download</button>
      </div>
    </Modal>
  );
}

const CSS = `
.cl-page { --ink: #2B2A4A; --navy: #1B2A4A; --muted: #8B84A3; --line: rgba(43,42,74,0.09); --coral: #E5502F;
  --green: #3F9E6B; --amber: #C98A1A; --red: #D04A4A; --grey: #A3A7BD;
  --shadow: 0 1px 2px rgba(27,42,74,0.04), 0 10px 28px -18px rgba(27,42,74,0.22);
  background: #F1F3F8; min-height: 100vh; color: var(--ink); font-family: 'Quicksand', system-ui, sans-serif; }
.cl-page * { box-sizing: border-box; }
.cl-wrap { max-width: 1040px; margin: 0 auto; padding: 18px 20px 60px; display: flex; flex-direction: column; gap: 14px; }
.cl-card { background: #fff; border-radius: 22px; box-shadow: var(--shadow); }
.cl-empty { padding: 40px; text-align: center; color: var(--muted); font-weight: 600; }
.cl-eyebrow { font-size: 11px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: var(--muted); }
.cl-eyebrow em { font-style: normal; letter-spacing: 0; text-transform: none; font-weight: 600; margin-left: 6px; }
.cl-eyebrow--gap { margin-top: 10px; }

.cl-top { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.cl-brand { display: flex; align-items: center; gap: 10px; }
.cl-brand h1 { margin: 0; font-family: 'Fredoka', system-ui, sans-serif; font-weight: 600; font-size: 26px; color: var(--navy); }
.cl-private { font-size: 11.5px; font-weight: 700; background: #E7EAF2; color: #62668C; border-radius: 999px; padding: 3px 10px; }
.cl-back-home { border: 0; background: #fff; width: 36px; height: 36px; border-radius: 50%; font-size: 22px; line-height: 1; color: var(--navy); cursor: pointer; box-shadow: var(--shadow); }
.cl-top-right { display: flex; align-items: center; gap: 8px; }
.cl-clock { font-family: 'Fredoka', system-ui, sans-serif; font-weight: 600; font-size: 18px; color: var(--navy); background: #fff; border-radius: 999px; padding: 6px 14px; box-shadow: var(--shadow); font-variant-numeric: tabular-nums; }
.cl-clock small { font-size: 13px; color: var(--muted); }
.cl-icon-btn { border: 0; background: #fff; width: 38px; height: 38px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; color: var(--navy); cursor: pointer; font-size: 22px; line-height: 1; box-shadow: var(--shadow); }
.cl-icon-btn svg { width: 19px; height: 19px; }
.cl-icon-btn:hover, .cl-back-home:hover { color: var(--coral); }
.cl-note { margin: 0; background: #FFF4D6; color: #7A5C0C; border-radius: 14px; padding: 10px 14px; font-size: 13px; font-weight: 600; }
.cl-note code { background: rgba(122,92,12,0.1); border-radius: 6px; padding: 1px 5px; }

.cl-btn { border: 0; background: #fff; color: var(--ink); border-radius: 999px; padding: 10px 18px; font: inherit; font-weight: 700; font-size: 14px; cursor: pointer; box-shadow: 0 0 0 1px var(--line); }
.cl-btn:hover { box-shadow: 0 0 0 1px rgba(43,42,74,0.25); }
.cl-btn--sm { padding: 7px 14px; font-size: 13px; }
.cl-btn--primary { background: #F2583A; color: #fff; box-shadow: none; }
.cl-btn--primary:hover { background: var(--coral); box-shadow: none; }
.cl-btn:disabled { opacity: 0.5; cursor: default; }
.cl-link { border: 0; background: none; padding: 4px 0; font: inherit; font-weight: 700; font-size: 13.5px; color: var(--coral); cursor: pointer; text-align: left; }

.cl-month-row { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; margin-top: 4px; }
.cl-month-row h2, .cl-sub-head h2 { margin: 0; font-family: 'Fredoka', system-ui, sans-serif; font-weight: 600; font-size: 22px; color: var(--ink); }
.cl-month-total { font-size: 13px; font-weight: 700; color: var(--green); background: #E6F4EC; border-radius: 999px; padding: 4px 11px; }
.cl-month-nav { margin-left: auto; display: flex; align-items: center; gap: 6px; }

.cl-periods { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.cl-period { text-align: left; border: 0; background: #fff; border-radius: 22px; padding: 16px 18px; cursor: pointer; display: flex; flex-direction: column; gap: 4px; font: inherit; color: inherit; box-shadow: var(--shadow); }
.cl-period b { font-family: 'Fredoka', system-ui, sans-serif; font-weight: 600; font-size: 28px; color: var(--navy); }
.cl-period-range { display: flex; justify-content: space-between; font-size: 13px; font-weight: 600; color: var(--muted); }
.cl-period-range em { font-style: normal; color: var(--coral); font-weight: 700; }
.cl-period.is-active { box-shadow: 0 0 0 2px #F2583A, var(--shadow); }
.cl-period.is-active b { color: var(--coral); }
.cl-period:hover { transform: translateY(-1px); }

.cl-cal { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 6px; padding: 14px; }
.cl-dow { text-align: center; font-size: 11px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: var(--muted); padding: 4px 0 6px; }
.cl-day { position: relative; min-height: 86px; border: 0; border-radius: 14px; background: #F7F8FB; font: inherit; color: var(--ink); cursor: pointer; display: flex; flex-direction: column; align-items: flex-start; justify-content: flex-start; padding: 8px 9px; gap: 4px; text-align: left; transition: background .15s, box-shadow .15s; }
.cl-day:hover:not(:disabled) { background: #EEF0F6; }
.cl-day.is-empty { background: transparent; cursor: default; }
.cl-day.is-future { opacity: 0.45; cursor: default; }
.cl-day-num { font-family: 'Fredoka', system-ui, sans-serif; font-weight: 600; font-size: 16px; }
.cl-day-amt { font-size: 12.5px; font-weight: 700; color: var(--green); background: #E6F4EC; border-radius: 999px; padding: 2px 8px; }
.cl-day.has-record { background: #F2FAF5; }
.cl-day.is-today { box-shadow: inset 0 0 0 2px #F2583A; }
.cl-day.is-today .cl-day-num { color: var(--coral); }
.cl-day-tag { margin-top: auto; font-size: 10.5px; font-weight: 700; color: #62668C; background: #E7EAF2; border-radius: 999px; padding: 1px 7px; }
.cl-day-tag--pay { color: #7A5C0C; background: #FFF4D6; }
.cl-day.pay.cut .cl-day-tag + .cl-day-tag { margin-top: 2px; }

.cl-legend { display: flex; flex-wrap: wrap; gap: 8px 18px; font-size: 12.5px; font-weight: 600; color: var(--muted); padding: 0 4px; }
.cl-legend span { display: inline-flex; align-items: center; gap: 7px; }
.cl-legend i { width: 12px; height: 12px; border-radius: 4px; display: inline-block; }
.lg-rec { background: #E6F4EC; box-shadow: inset 0 0 0 1px var(--green); }
.lg-today { box-shadow: inset 0 0 0 2px #F2583A; }
.lg-pay { background: #FFF4D6; box-shadow: inset 0 0 0 1px #C99A1A; }
.lg-cut { background: #E7EAF2; box-shadow: inset 0 0 0 1px #62668C; }

.cl-sub-head { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; margin-top: 4px; }
.cl-sub-actions { margin-left: auto; display: flex; gap: 8px; }
.cl-badge { font-size: 12px; font-weight: 700; background: #FFF4D6; color: #7A5C0C; border-radius: 999px; padding: 3px 10px; }
.cl-badge--soft { background: #E7EAF2; color: #62668C; }

.cl-stats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
.cl-stat { padding: 14px 16px; display: flex; flex-direction: column; gap: 2px; }
.cl-stat b { font-family: 'Fredoka', system-ui, sans-serif; font-weight: 600; font-size: 26px; color: var(--navy); }
.cl-stat small { font-size: 12.5px; font-weight: 600; color: var(--muted); }
.cl-green { color: var(--green) !important; }

.cl-rates { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
.cl-rate { padding: 14px 16px; display: flex; flex-direction: column; gap: 6px; border-top: 4px solid transparent; }
.cl-rate--day { border-top-color: #F0B43C; }
.cl-rate--evening { border-top-color: #5B8FE0; }
.cl-rate--night { border-top-color: #7A5AF8; }
.cl-rate-row { display: flex; justify-content: space-between; font-size: 13.5px; font-weight: 600; }
.cl-rate-total { border-top: 1px solid var(--line); padding-top: 6px; }
.cl-rate-total b { color: var(--green); }
.cl-rate-chip { display: inline-block; font-size: 11px; font-weight: 700; border-radius: 999px; padding: 2px 9px; margin-left: 6px; }
.cl-rate-chip--day { background: #FFF4D6; color: #7A5C0C; }
.cl-rate-chip--evening { background: #E3F0FB; color: #1B4F7A; }
.cl-rate-chip--night { background: #EEE9FF; color: #4B32B8; }

.cl-table-head { display: flex; align-items: center; justify-content: space-between; margin-top: 4px; }
.cl-two { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.cl-table { padding: 8px 12px 10px; }
.cl-table-title { font-family: 'Fredoka', system-ui, sans-serif; font-weight: 600; font-size: 15px; padding: 8px 4px 10px; border-bottom: 1px solid var(--line); display: flex; align-items: center; flex-wrap: wrap; gap: 4px; }
.cl-slots-grid { display: grid; grid-template-columns: 1fr 1fr; column-gap: 18px; }
.cl-slot { display: grid; grid-template-columns: 128px minmax(0, 1fr) 104px; align-items: center; gap: 8px; padding: 6px 4px; border-bottom: 1px solid var(--line); border-radius: 10px; }
.cl-slot:last-child { border-bottom: 0; }
.cl-slot.is-now { background: #FFF1EC; box-shadow: inset 3px 0 0 #F2583A; }
.cl-slot-time { display: flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 700; font-variant-numeric: tabular-nums; white-space: nowrap; }
.dot { width: 9px; height: 9px; border-radius: 50%; flex-shrink: 0; background: var(--grey); }
.dot--completed { background: var(--green); } .dot--missed { background: var(--amber); } .dot--cancelled { background: var(--red); }
.cl-input { width: 100%; min-width: 0; border: 0; background: #F4F6FB; border-radius: 10px; padding: 8px 10px; font: inherit; font-size: 13.5px; font-weight: 600; color: var(--ink); }
.cl-input:focus { outline: 2px solid rgba(242,88,58,0.35); background: #fff; }
.cl-status { border: 0; border-radius: 999px; padding: 7px 0; font: inherit; font-size: 12.5px; font-weight: 700; cursor: pointer; background: #EEF0F5; color: #62668C; }
.cl-status--completed { background: #E6F4EC; color: #2C7A50; }
.cl-status--missed { background: #FDF1DC; color: #8A5B0C; }
.cl-status--cancelled { background: #FBE6E6; color: #A83232; }

.cl-pay-grid { display: grid; grid-template-columns: 1.2fr 1fr; gap: 12px; align-items: start; }
.cl-pay { padding: 16px 18px; display: flex; flex-direction: column; gap: 10px; }
.cl-pay-table { width: 100%; border-collapse: collapse; font-size: 14px; font-weight: 600; }
.cl-pay-table th { text-align: left; font-size: 11px; letter-spacing: 0.06em; text-transform: uppercase; color: var(--muted); font-weight: 700; padding: 6px 4px; border-bottom: 1px solid var(--line); }
.cl-pay-table td { padding: 10px 4px; border-bottom: 1px solid var(--line); }
.cl-pay-table th:last-child, .cl-pay-table td:last-child { text-align: right; }
.cl-pay-table tfoot td { border-bottom: 0; font-weight: 700; }
.cl-pay-table tfoot td:last-child { color: var(--green); }
.cl-field { display: flex; align-items: center; justify-content: space-between; gap: 12px; font-size: 14px; font-weight: 600; }
.cl-field small { color: var(--muted); font-weight: 600; margin-left: 4px; }
.cl-field--full { flex-direction: column; align-items: stretch; gap: 6px; }
.cl-money { display: inline-flex; align-items: center; background: #F4F6FB; border-radius: 10px; padding: 0 10px; width: 140px; }
.cl-money i { white-space: nowrap; font-style: normal; font-weight: 700; color: var(--muted); }
.cl-money input { width: 100%; border: 0; background: transparent; padding: 8px 4px; font: inherit; font-weight: 700; color: var(--ink); text-align: right; }
.cl-money:focus-within { outline: 2px solid rgba(242,88,58,0.35); background: #fff; }
.cl-money input:focus { outline: none; }
.cl-money--minus i, .cl-money--minus input { color: var(--red); }
.cl-grand { display: flex; align-items: center; justify-content: space-between; padding: 18px 22px; background: #1B2A4A; color: #fff; }
.cl-grand span { font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; font-size: 12px; color: #C9CEE0; }
.cl-grand b { font-family: 'Fredoka', system-ui, sans-serif; font-weight: 600; font-size: 32px; }

.cl-overlay { position: fixed; inset: 0; z-index: 200; background: rgba(27,42,74,0.35); display: flex; align-items: center; justify-content: center; padding: 16px; }
.cl-modal { width: 440px; max-width: 100%; max-height: calc(100vh - 32px); overflow-y: auto; background: #fff; border-radius: 24px; padding: 18px 20px 20px; display: flex; flex-direction: column; gap: 10px; box-shadow: 0 24px 60px -12px rgba(27,42,74,0.35); }
.cl-modal-head { display: flex; align-items: center; justify-content: space-between; }
.cl-modal-head h3 { margin: 0; font-family: 'Fredoka', system-ui, sans-serif; font-weight: 600; font-size: 19px; }
.cl-modal-head .cl-icon-btn { box-shadow: none; background: #F4F6FB; width: 32px; height: 32px; }
.cl-modal-p { margin: 0; font-size: 14px; font-weight: 600; color: #62668C; line-height: 1.5; }
.cl-modal-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 8px; }
.cl-check { display: flex; align-items: flex-start; gap: 9px; font-size: 14px; font-weight: 600; line-height: 1.4; cursor: pointer; }
.cl-check input { margin-top: 3px; accent-color: #F2583A; }
.cl-steps { margin: 0; padding-left: 20px; display: flex; flex-direction: column; gap: 8px; font-size: 14px; font-weight: 600; line-height: 1.45; }
.cl-code { display: flex; align-items: center; gap: 8px; margin-top: 6px; background: #F4F6FB; border-radius: 10px; padding: 8px 8px 8px 10px; }
.cl-code code { flex: 1; min-width: 0; font-size: 11.5px; word-break: break-all; color: var(--navy); }
.cl-textarea { width: 100%; border: 0; background: #F4F6FB; border-radius: 12px; padding: 10px 12px; font: inherit; font-size: 13px; resize: vertical; }
.cl-err { margin: 0; color: var(--red); font-size: 13px; font-weight: 700; }

.cl-alert { position: fixed; top: 16px; left: 50%; transform: translateX(-50%); z-index: 210; background: #F2583A; color: #fff; font-weight: 700; padding: 12px 22px; border-radius: 999px; box-shadow: 0 14px 30px -10px rgba(229,80,47,0.6); }
.cl-toast { position: fixed; bottom: 22px; left: 50%; transform: translateX(-50%); z-index: 210; background: #1B2A4A; color: #fff; font-weight: 700; font-size: 14px; padding: 11px 20px; border-radius: 999px; }

@media (max-width: 900px) {
  .cl-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .cl-rates, .cl-two, .cl-pay-grid { grid-template-columns: 1fr; }
  .cl-slots-grid { grid-template-columns: 1fr; }
}
@media (max-width: 560px) {
  .cl-wrap { padding: 12px 12px 40px; }
  .cl-periods { grid-template-columns: 1fr; }
  .cl-cal { gap: 4px; padding: 8px; }
  .cl-day { min-height: 58px; padding: 6px; border-radius: 10px; }
  .cl-day-num { font-size: 14px; }
  .cl-day-amt { font-size: 10px; padding: 1px 5px; }
  .cl-day-tag { display: none; }
  .cl-slot { grid-template-columns: 1fr 96px; }
  .cl-slot .cl-input { grid-column: 1 / -1; grid-row: 2; }
  .cl-brand h1 { font-size: 21px; }
  .cl-sub-actions { margin-left: 0; width: 100%; }
}
`;
