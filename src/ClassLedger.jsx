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
      const value = typeof data === "function" ? data(prev[key]) : data;
      const next = { ...prev, [key]: value };
      writeLocal(next);
      pending.current[key] = value;
      return next;
    });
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
// One screen: summary cards, then the month calendar beside the selected day's shift.
// Built to work in a half-screen window: under ~1100px the two stack, with the shift first.
export default function ClassLedger() {
  const { user, loading } = useAuth();
  const isOwner = user?.email?.toLowerCase() === OWNER_EMAIL;
  const { store, mode, setItem, importMany } = useLedgerStore(user?.id, isOwner);
  const navigate = useNavigate();

  const now0 = new Date();
  const [cal, setCal] = useState({ y: now0.getFullYear(), m: now0.getMonth() });
  const [selected, setSelected] = useState(() => todayStr());
  const [payslipFor, setPayslipFor] = useState(null); // {y,m,cut}
  const [overlay, setOverlay] = useState(null); // settings | endShift | download | import
  const [toast, setToast] = useState("");
  const [alert, setAlert] = useState(false);
  const [clock, setClock] = useState(() => new Date());
  const [alertsOn, setAlertsOn] = useState(() => { try { return localStorage.getItem("sentenco_cl_alerts") !== "off"; } catch { return true; } });
  const lastAlert = useRef("");
  const panelRef = useRef(null);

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

  const { y, m } = cal;
  const isThisMonth = y === now0.getFullYear() && m === now0.getMonth();
  const firstActive = isThisMonth && now0.getDate() <= 15;
  const short = new Date(y, m, 1).toLocaleDateString("en-PH", { month: "short" });
  const p1 = periodTotal(y, m, "first");
  const p2 = periodTotal(y, m, "second");
  let classCount = 0, shiftCount = 0;
  for (let d = 1; d <= daysIn(y, m); d++) {
    const s = getShift(toDateStr(y, m, d));
    if (!hasClasses(s)) continue;
    shiftCount++;
    const bd = breakdown(s);
    classCount += RATE_TYPES.reduce((n, t) => n + bd[t].completed + bd[t].missed, 0);
  }
  const moveMonth = (dir) => {
    let nm = m + dir, ny = y;
    if (nm < 0) { nm = 11; ny--; }
    if (nm > 11) { nm = 0; ny++; }
    setCal({ y: ny, m: nm });
  };
  const pickDay = (ds) => {
    setSelected(ds);
    // Stacked (half-screen) layout: the shift panel sits above the calendar.
    if (window.matchMedia("(max-width: 1099px)").matches) panelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="cl-page">
      <style>{CSS}</style>
      <div className="cl-wrap">
        <header className="cl-top">
          <button type="button" className="cl-round" onClick={() => (payslipFor ? setPayslipFor(null) : navigate("/library"))} aria-label={payslipFor ? "Back to the ledger" : "Back to Homeroom"}>‹</button>
          <h1>{payslipFor ? "Payslip" : "Class Ledger"}</h1>
          <span className="cl-chip">Only you</span>
          <div className="cl-top-right">
            {!payslipFor && (
              <div className="cl-month-pill">
                <button type="button" onClick={() => moveMonth(-1)} aria-label="Previous month">‹</button>
                <span>{monthLabel(y, m)}</span>
                <button type="button" onClick={() => moveMonth(1)} aria-label="Next month">›</button>
              </div>
            )}
            <span className="cl-clock">{fmtTime(clock.getHours(), clock.getMinutes())}</span>
            <button type="button" className="cl-round" onClick={() => setOverlay("settings")} aria-label="Settings">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><line x1="4" y1="7" x2="20" y2="7" /><line x1="4" y1="17" x2="20" y2="17" /><circle cx="9" cy="7" r="2.2" fill="#fff" /><circle cx="15" cy="17" r="2.2" fill="#fff" /></svg>
            </button>
          </div>
        </header>

        {mode === "local" && (
          <p className="cl-note">Saving on this device only right now; it will sync once Supabase answers.</p>
        )}

        {!payslipFor && !store.meta?.importDone && (
          <div className="cl-import-bar">
            <span><b>Have shifts on classledger.netlify.app?</b> Bring your marked classes and payslips over here.</span>
            <div className="cl-import-actions">
              <button type="button" className="cl-btn cl-btn--primary cl-btn--sm" onClick={() => setOverlay("import")}>Import old data</button>
              <button type="button" className="cl-link" onClick={() => setItem("meta", (prev) => ({ ...(prev || {}), importDone: true }))}>Hide</button>
            </div>
          </div>
        )}

        {payslipFor ? (
          <PayslipView
            {...payslipFor} rates={rates} agg={periodClasses(payslipFor.y, payslipFor.m, payslipFor.cut)}
            payslip={getPayslip(payslipFor.y, payslipFor.m, payslipFor.cut)}
            onChange={(data) => setItem(payslipKey(payslipFor.y, payslipFor.m, payslipFor.cut), data)}
            onBack={() => setPayslipFor(null)}
          />
        ) : (
          <>
            <section className="cl-summary">
              <div className="cl-total">
                <span>{monthLabel(y, m, "long").split(" ")[0]} {isThisMonth ? "so far" : ""}</span>
                <b>{peso(p1 + p2)}</b>
                <small>{classCount} classes across {shiftCount} shift{shiftCount === 1 ? "" : "s"}</small>
              </div>
              {[["first", "1st cut-off", `${short} 1 to 15`, p1, firstActive], ["second", "2nd cut-off", `${short} 16 to ${daysIn(y, m)}`, p2, isThisMonth && !firstActive]].map(([cut, label, range, amt, active]) => (
                <button type="button" key={cut} className={`cl-period${active ? " is-active" : ""}`} onClick={() => setPayslipFor({ y, m, cut })}>
                  <span className="cl-period-label">{label} · {range}</span>
                  <b className={amt ? "" : "is-zero"}>{peso(amt)}</b>
                  <span className="cl-period-link">Open payslip ›</span>
                </button>
              ))}
            </section>

            <div className="cl-main">
              <CalendarCard y={y} m={m} selected={selected} getShift={getShift} rates={rates} onPick={pickDay} onToday={() => { setCal({ y: now0.getFullYear(), m: now0.getMonth() }); pickDay(todayStr()); }} isThisMonth={isThisMonth} />
              <div ref={panelRef} className="cl-panel-wrap">
                <ShiftPanel
                  key={selected} date={selected} shift={getShift(selected) || {}} rates={rates} clock={clock}
                  onChange={(data) => setItem(shiftKey(selected), data)}
                  onEnd={() => setOverlay("endShift")}
                  onDownload={() => setOverlay("download")}
                />
              </div>
            </div>
          </>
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
          onImport={(items) => { importMany({ ...items, meta: { ...(store.meta || {}), importDone: true } }); setOverlay(null); showToast(`Imported ${Object.keys(items).length} items`); }}
        />
      )}
      {overlay === "endShift" && (
        <Modal title="End tonight's shift?" onClose={() => setOverlay(null)}>
          <p className="cl-modal-p">Your classes are already saved as you go. Ending just wraps up the night.</p>
          <div className="cl-modal-actions">
            <button type="button" className="cl-btn" onClick={() => setOverlay(null)}>Keep going</button>
            <button type="button" className="cl-btn cl-btn--primary" onClick={() => { setOverlay(null); showToast("Shift saved"); }}>End shift</button>
          </div>
        </Modal>
      )}
      {overlay === "download" && (
        <DownloadOverlay date={selected} shift={getShift(selected) || {}} rates={rates} onClose={() => setOverlay(null)} />
      )}

      {alert && <div className="cl-alert" role="status">Class ending, wrap up!</div>}
      {toast && <div className="cl-toast" role="status">{toast}</div>}
    </div>
  );
}

// ── Calendar ────────────────────────────────────────────────────────────
function CalendarCard({ y, m, selected, getShift, rates, onPick, onToday, isThisMonth }) {
  const td = todayStr();
  const dim = daysIn(y, m);
  const lead = new Date(y, m, 1).getDay();
  return (
    <section className="cl-card cl-cal-card">
      <div className="cl-cal">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => <span key={d} className="cl-dow">{d}</span>)}
        {Array.from({ length: lead }, (_, i) => <span key={`e${i}`} className="cl-day is-empty" />)}
        {Array.from({ length: dim }, (_, i) => {
          const d = i + 1;
          const ds = toDateStr(y, m, d);
          const shift = getShift(ds);
          const rec = hasClasses(shift);
          const future = ds > td;
          const dot = d === 5 || d === 20 ? "pay" : d === 15 || d === dim ? "cut" : "";
          const cls = ["cl-day", rec && "has-record", ds === td && "is-today", ds === selected && "is-selected", future && "is-future"].filter(Boolean).join(" ");
          return (
            <button type="button" key={d} className={cls} disabled={future} onClick={() => onPick(ds)} aria-pressed={ds === selected}>
              <span className="cl-day-num">{d}</span>
              {rec && <span className="cl-day-amt">{peso(earnedFrom(breakdown(shift), rates))}</span>}
              {dot && <i className={`cl-day-dot cl-day-dot--${dot}`} title={dot === "pay" ? "Payday" : "Cut-off"} />}
            </button>
          );
        })}
      </div>
      <div className="cl-legend">
        <span><i className="cl-day-dot cl-day-dot--pay" />Payday (5th, 20th)</span>
        <span><i className="cl-day-dot cl-day-dot--cut" />Cut-off (15th, month end)</span>
        <span><i className="lg-today" />Today</span>
        {!isThisMonth && <button type="button" className="cl-link" onClick={onToday}>Back to today</button>}
      </div>
    </section>
  );
}

// ── Shift panel ─────────────────────────────────────────────────────────
function ShiftPanel({ date, shift, rates, clock, onChange, onEnd, onDownload }) {
  const [showAfternoon, setShowAfternoon] = useState(() => AFTERNOON_SLOTS.some((s) => shift[slotKey(s)]));
  const td = todayStr();
  const isToday = date === td;
  const d = new Date(`${date}T00:00:00`);
  const dateLabel = d.toLocaleDateString("en-PH", { weekday: "short", month: "short", day: "numeric" });

  // Updates work from the latest saved shift, so quick taps never undo each other.
  const update = (k, patchFn) => onChange((prevShift) => {
    const base = prevShift || {};
    const cur = base[k] || { status: "unbooked", classId: "" };
    const nextSlot = { ...cur, ...patchFn(cur) };
    const next = { ...base };
    if (nextSlot.status === "unbooked" && !nextSlot.classId) delete next[k];
    else next[k] = nextSlot;
    return next;
  });
  const cycle = (k) => update(k, (cur) => ({ status: STATUSES[(STATUSES.indexOf(cur.status || "unbooked") + 1) % STATUSES.length] }));

  const visible = showAfternoon ? ALL_SLOTS : [...EVENING_SLOTS, ...LATE_SLOTS];
  const bd = breakdown(Object.fromEntries(Object.entries(shift).filter(([k]) => visible.some((s) => slotKey(s) === k))));
  const earned = earnedFrom(bd, rates);
  const booked = visible.filter((s) => { const st = shift[slotKey(s)]?.status; return st && st !== "unbooked"; }).length;
  const done = RATE_TYPES.reduce((n, t) => n + bd[t].completed, 0);

  let left = "";
  if (isToday) {
    const end = new Date(clock); end.setHours(5, 0, 0, 0);
    if (clock.getHours() >= 5) end.setDate(end.getDate() + 1);
    const diff = end - clock;
    left = diff > 0 ? `${Math.floor(diff / 3600000)}h ${Math.floor((diff % 3600000) / 60000)}m left` : "Done";
  }

  const renderSlots = (slots) => slots.map((s) => {
    const k = slotKey(s);
    const sl = shift[k] || {};
    const status = sl.status || "unbooked";
    const active = isToday && clock.getHours() === s.h && clock.getMinutes() >= s.m && clock.getMinutes() < s.m + 30;
    return (
      <div key={k} className={`cl-slot${active ? " is-now" : ""}`}>
        <i className={`dot dot--${status}`} />
        <span className="cl-slot-time">{fmtTime(s.h, s.m)}</span>
        <input className="cl-slot-id" placeholder="Add class ID" value={sl.classId || ""} onChange={(e) => { const v = e.target.value; update(k, () => ({ classId: v })); }} aria-label={`Class ID for ${slotLabel(s)}`} />
        <button type="button" className={`cl-status cl-status--${status}`} onClick={() => cycle(k)} aria-label={`${slotLabel(s)}: ${STATUS_LABELS[status]}. Tap to change.`}>{status === "unbooked" ? "Open" : STATUS_LABELS[status]}</button>
      </div>
    );
  });

  return (
    <aside className="cl-card cl-panel">
      <div className="cl-panel-head">
        <h2>{isToday ? `Tonight · ${dateLabel}` : dateLabel}</h2>
        {left && <span className="cl-left">{left}</span>}
      </div>
      <div className="cl-mini">
        <div className="cl-mini-tile is-green"><b>{peso(earned)}</b><span>earned</span></div>
        <div className="cl-mini-tile"><b>{booked}</b><span>booked</span></div>
        <div className="cl-mini-tile"><b>{done}</b><span>done</span></div>
      </div>
      <p className="cl-rate-line">
        {RATE_TYPES.map((t) => <span key={t}><i className={`cl-rate-dot cl-rate-dot--${t}`} />{RATE_LABELS[t]} {peso((bd[t].completed + bd[t].missed) * num(rates[t]))}</span>)}
      </p>

      {showAfternoon && (
        <div className="cl-group">
          <span className="cl-group-title">Afternoon · 12:00 to 19:00</span>
          <div className="cl-slot-list">{renderSlots(AFTERNOON_SLOTS)}</div>
        </div>
      )}
      <div className="cl-groups">
        <div className="cl-group">
          <span className="cl-group-title">Evening · 19:00 to 00:00</span>
          <div className="cl-slot-list">{renderSlots(EVENING_SLOTS)}</div>
        </div>
        <div className="cl-group">
          <span className="cl-group-title">Late · 00:00 to 05:00 <small>night rate from 02:00</small></span>
          <div className="cl-slot-list">{renderSlots(LATE_SLOTS)}</div>
        </div>
      </div>
      <button type="button" className="cl-link cl-afternoon" onClick={() => setShowAfternoon((v) => !v)}>{showAfternoon ? "Hide afternoon slots" : "+ Afternoon slots"}</button>

      <div className="cl-panel-foot">
        <button type="button" className="cl-btn cl-btn--soft" onClick={onDownload}>Download</button>
        {isToday && <button type="button" className="cl-btn cl-btn--primary" onClick={onEnd}>End shift</button>}
      </div>
    </aside>
  );
}

// ── Payslip ─────────────────────────────────────────────────────────────
function PayslipView({ y, m, cut, rates, agg, payslip, onChange, onBack }) {
  const dim = daysIn(y, m);
  const range = cut === "first" ? "1 to 15" : `16 to ${dim}`;
  const classesTotal = earnedFrom(agg, rates);
  const extras = num(payslip.sessionReport) + num(payslip.trialClasses) + num(payslip.holiday) + num(payslip.others);
  const grand = Math.max(0, classesTotal + extras - num(payslip.penalty));
  const set = (field, value) => onChange((prev) => ({ ...(prev || {}), [field]: value }));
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
        <li>Open the console: <b>Cmd + Option + J</b> (Chrome or Comet on Mac).</li>
        <li>Paste this line and press Enter. It copies your data. If pasting is blocked, type <b>allow pasting</b>, press Enter, and paste again.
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
.cl-page { --ink: #2B2A4A; --navy: #1B2A4A; --muted: #62668C; --soft: #8B84A3; --line: rgba(43,42,74,0.08); --coral: #F2583A; --coral-ink: #E5502F;
  --green: #2C7A50; --green-bg: #E9F5EE; --tile: #F6F7FB;
  --shadow: 0 10px 28px -18px rgba(27,42,74,0.3);
  background: #F1F3F8; min-height: 100vh; color: var(--ink); font-family: 'Quicksand', system-ui, sans-serif; }
.cl-page * { box-sizing: border-box; }
.cl-wrap { max-width: 1160px; margin: 0 auto; padding: 22px 20px 56px; display: flex; flex-direction: column; gap: 16px; }
.cl-card { background: #fff; border-radius: 26px; box-shadow: var(--shadow); }
.cl-empty { padding: 40px; text-align: center; color: var(--soft); font-weight: 600; }
.cl-eyebrow { font-size: 13px; font-weight: 700; color: var(--muted); }
.cl-eyebrow em { font-style: normal; font-weight: 600; margin-left: 6px; color: var(--soft); }
.cl-eyebrow--gap { margin-top: 10px; }

/* Header */
.cl-top { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.cl-top h1 { margin: 0; font-family: 'Fredoka', system-ui, sans-serif; font-weight: 600; font-size: 28px; color: var(--navy); }
.cl-chip { font-size: 12px; font-weight: 700; background: #fff; color: var(--muted); border-radius: 999px; padding: 5px 12px; }
.cl-top-right { margin-left: auto; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.cl-round { width: 44px; height: 44px; flex-shrink: 0; border-radius: 50%; border: 0; background: #fff; color: var(--navy); cursor: pointer; display: inline-flex; align-items: center; justify-content: center; font-size: 22px; line-height: 1; box-shadow: var(--shadow); }
.cl-round svg { width: 19px; height: 19px; }
.cl-round:hover { color: var(--coral-ink); }
.cl-month-pill { display: flex; align-items: center; gap: 6px; background: #fff; border-radius: 999px; padding: 4px; box-shadow: var(--shadow); }
.cl-month-pill button { width: 36px; height: 36px; border-radius: 50%; border: 0; background: #F1F3F8; color: var(--navy); font-size: 18px; cursor: pointer; }
.cl-month-pill button:hover { background: #E7EAF2; }
.cl-month-pill span { font-family: 'Fredoka', system-ui, sans-serif; font-weight: 500; font-size: 16px; min-width: 132px; text-align: center; }
.cl-clock { font-family: 'Fredoka', system-ui, sans-serif; font-weight: 500; font-size: 16px; background: #fff; border-radius: 999px; padding: 11px 16px; box-shadow: var(--shadow); font-variant-numeric: tabular-nums; }
.cl-import-bar { display: flex; align-items: center; gap: 12px 16px; flex-wrap: wrap; background: #fff; border-radius: 20px; padding: 12px 14px 12px 18px; box-shadow: 0 0 0 2px #FDECE5, var(--shadow); font-size: 14px; font-weight: 600; color: var(--muted); }
.cl-import-bar b { color: var(--navy); }
.cl-import-bar > span { flex: 1 1 260px; min-width: 0; }
.cl-import-actions { display: flex; align-items: center; gap: 14px; }
.cl-note { margin: 0; background: #FFF4D6; color: #7A5C0C; border-radius: 16px; padding: 10px 14px; font-size: 13px; font-weight: 600; }

/* Buttons */
.cl-btn { border: 0; background: #fff; color: var(--ink); border-radius: 999px; padding: 12px 20px; font: inherit; font-weight: 700; font-size: 14px; cursor: pointer; box-shadow: 0 0 0 1px var(--line); }
.cl-btn:hover { box-shadow: 0 0 0 1px rgba(43,42,74,0.22); }
.cl-btn--sm { padding: 9px 16px; font-size: 13px; }
.cl-btn--soft { background: #F1F3F8; box-shadow: none; color: var(--navy); }
.cl-btn--soft:hover { background: #E7EAF2; box-shadow: none; }
.cl-btn--primary { background: var(--coral); color: #fff; box-shadow: none; }
.cl-btn--primary:hover { background: var(--coral-ink); box-shadow: none; }
.cl-btn:disabled { opacity: 0.5; cursor: default; }
.cl-link { border: 0; background: none; padding: 4px 0; font: inherit; font-weight: 700; font-size: 13px; color: var(--coral-ink); cursor: pointer; text-align: left; }
.cl-icon-btn { border: 0; background: #F1F3F8; width: 34px; height: 34px; border-radius: 50%; color: var(--navy); cursor: pointer; font-size: 20px; line-height: 1; }

/* Summary */
.cl-summary { display: grid; grid-template-columns: 1.2fr 1fr 1fr; gap: 14px; }
.cl-total { background: var(--navy); color: #fff; border-radius: 26px; padding: 20px 22px; display: flex; flex-direction: column; gap: 4px; }
.cl-total span { font-size: 13px; font-weight: 700; color: #C9CEE0; }
.cl-total b { font-family: 'Fredoka', system-ui, sans-serif; font-weight: 600; font-size: 40px; line-height: 1.05; }
.cl-total small { font-size: 13px; font-weight: 600; color: #C9CEE0; }
.cl-period { text-align: left; border: 0; background: #fff; border-radius: 26px; padding: 20px 22px; cursor: pointer; display: flex; flex-direction: column; gap: 4px; font: inherit; color: inherit; box-shadow: var(--shadow); }
.cl-period-label { font-size: 13px; font-weight: 700; color: var(--muted); }
.cl-period b { font-family: 'Fredoka', system-ui, sans-serif; font-weight: 600; font-size: 30px; line-height: 1.1; color: var(--navy); }
.cl-period b.is-zero { color: #A3A7BD; }
.cl-period-link { font-size: 13px; font-weight: 700; color: var(--coral-ink); }
.cl-period.is-active { box-shadow: 0 0 0 2px var(--coral), var(--shadow); }
.cl-period.is-active .cl-period-label { color: var(--coral-ink); }

/* Calendar + panel */
.cl-main { display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); gap: 16px; align-items: start; }
.cl-cal-card { padding: 16px; display: flex; flex-direction: column; gap: 14px; }
.cl-cal { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 7px; }
.cl-dow { text-align: center; font-size: 12px; font-weight: 700; color: var(--soft); padding: 2px 0 4px; }
.cl-day { position: relative; min-height: 76px; border: 0; border-radius: 16px; background: var(--tile); font: inherit; color: var(--ink); cursor: pointer; display: flex; flex-direction: column; align-items: flex-start; gap: 5px; padding: 8px 9px; text-align: left; transition: background .15s, box-shadow .15s; }
.cl-day:hover:not(:disabled) { background: #EDEFF6; }
.cl-day.is-empty { background: transparent; cursor: default; }
.cl-day.is-future { opacity: 0.45; cursor: default; }
.cl-day.has-record { background: #EEF7F1; }
.cl-day.has-record:hover { background: #E3F2E9; }
.cl-day-num { font-family: 'Fredoka', system-ui, sans-serif; font-weight: 500; font-size: 16px; }
.cl-day-amt { font-size: 12px; font-weight: 700; color: var(--green); }
.cl-day.is-today { box-shadow: inset 0 0 0 2px var(--coral); }
.cl-day.is-today .cl-day-num { color: var(--coral-ink); }
.cl-day.is-selected { background: var(--navy); }
.cl-day.is-selected .cl-day-num { color: #fff; }
.cl-day.is-selected .cl-day-amt { color: #A9E0C0; }
.cl-day.is-selected.is-today { box-shadow: inset 0 0 0 2px var(--coral), inset 0 0 0 4px var(--navy); }
.cl-day-dot { position: absolute; top: 10px; right: 10px; width: 8px; height: 8px; border-radius: 50%; display: inline-block; }
.cl-day-dot--pay { background: #F2C14E; }
.cl-day-dot--cut { background: #8FA0D8; }
.cl-legend { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 18px; font-size: 12.5px; font-weight: 600; color: var(--muted); padding: 0 4px; }
.cl-legend span { display: inline-flex; align-items: center; gap: 7px; }
.cl-legend .cl-day-dot { position: static; }
.lg-today { width: 12px; height: 12px; border-radius: 4px; box-shadow: inset 0 0 0 2px var(--coral); display: inline-block; }
.cl-legend .cl-link { margin-left: auto; }

.cl-panel-wrap { scroll-margin-top: 12px; container-type: inline-size; min-width: 0; }
.cl-panel { padding: 18px 16px 16px; display: flex; flex-direction: column; gap: 12px; }
.cl-panel-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 0 4px; }
.cl-panel-head h2 { margin: 0; font-family: 'Fredoka', system-ui, sans-serif; font-weight: 600; font-size: 20px; color: var(--navy); }
.cl-left { font-size: 12px; font-weight: 700; color: var(--coral-ink); background: #FDECE5; border-radius: 999px; padding: 5px 11px; white-space: nowrap; }
.cl-mini { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
.cl-mini-tile { background: #F1F3F8; border-radius: 16px; padding: 10px 12px; display: flex; flex-direction: column; }
.cl-mini-tile b { font-family: 'Fredoka', system-ui, sans-serif; font-weight: 600; font-size: 22px; color: var(--navy); }
.cl-mini-tile span { font-size: 12px; font-weight: 700; color: var(--muted); }
.cl-mini-tile.is-green { background: var(--green-bg); }
.cl-mini-tile.is-green b { color: var(--green); }
.cl-mini-tile.is-green span { color: #3F7A5A; }
.cl-rate-line { margin: 0; display: flex; flex-wrap: wrap; gap: 6px 14px; padding: 0 4px; font-size: 12.5px; font-weight: 700; color: var(--muted); }
.cl-rate-line span { display: inline-flex; align-items: center; gap: 6px; }
.cl-rate-dot { width: 8px; height: 8px; border-radius: 50%; display: inline-block; }
.cl-rate-dot--day { background: #F0B43C; } .cl-rate-dot--evening { background: #5B8FE0; } .cl-rate-dot--night { background: #7A5AF8; }

.cl-groups { display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; }
@container (min-width: 600px) { .cl-groups { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
.cl-group { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.cl-group-title { font-size: 12.5px; font-weight: 700; color: var(--muted); padding: 4px 8px; }
.cl-group-title small { font-weight: 600; color: var(--soft); margin-left: 4px; }
.cl-slot-list { display: flex; flex-direction: column; gap: 2px; }
.cl-slot { display: flex; align-items: center; gap: 9px; padding: 5px 6px 5px 10px; border-radius: 14px; }
.cl-slot:hover { background: #F8F9FC; }
.cl-slot.is-now { background: #FFF1EC; }
.dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; background: #C9CCDA; }
.dot--completed { background: #3F9E6B; } .dot--missed { background: #D99A2B; } .dot--cancelled { background: #D04A4A; }
.cl-slot-time { font-size: 13px; font-weight: 700; width: 44px; flex-shrink: 0; font-variant-numeric: tabular-nums; }
.cl-slot-id { flex: 1; min-width: 0; border: 0; background: transparent; border-radius: 10px; padding: 8px 8px; font: inherit; font-size: 13px; font-weight: 600; color: var(--ink); }
.cl-slot-id::placeholder { color: #B4B7C8; }
.cl-slot-id:hover { background: #F1F3F8; }
.cl-slot-id:focus { outline: 2px solid rgba(242,88,58,0.35); background: #fff; }
.cl-status { flex-shrink: 0; border: 0; border-radius: 999px; min-width: 94px; padding: 7px 12px; font: inherit; font-size: 12px; font-weight: 700; cursor: pointer; background: var(--tile); color: var(--soft); }
.cl-status--completed { background: var(--green-bg); color: var(--green); }
.cl-status--missed { background: #FDF1DC; color: #8A5B0C; }
.cl-status--cancelled { background: #FBE6E6; color: #A83232; }
.cl-afternoon { align-self: flex-start; padding-left: 8px; }
.cl-panel-foot { display: flex; gap: 10px; padding-top: 4px; }
.cl-panel-foot .cl-btn { flex: 1; height: 46px; }

/* Payslip */
.cl-sub-head { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
.cl-sub-head h2 { margin: 0; font-family: 'Fredoka', system-ui, sans-serif; font-weight: 600; font-size: 22px; color: var(--navy); }
.cl-sub-actions { margin-left: auto; display: flex; gap: 8px; }
.cl-badge { font-size: 12px; font-weight: 700; background: #FFF4D6; color: #7A5C0C; border-radius: 999px; padding: 4px 11px; }
.cl-badge--soft { background: #fff; color: var(--muted); }
.cl-pay-grid { display: grid; grid-template-columns: 1.2fr 1fr; gap: 14px; align-items: start; }
.cl-pay { padding: 18px 20px; display: flex; flex-direction: column; gap: 10px; }
.cl-pay-table { width: 100%; border-collapse: collapse; font-size: 14px; font-weight: 600; }
.cl-pay-table th { text-align: left; font-size: 12px; color: var(--soft); font-weight: 700; padding: 6px 4px; border-bottom: 1px solid var(--line); }
.cl-pay-table td { padding: 11px 4px; border-bottom: 1px solid var(--line); }
.cl-pay-table th:last-child, .cl-pay-table td:last-child { text-align: right; }
.cl-pay-table tfoot td { border-bottom: 0; font-weight: 700; }
.cl-pay-table tfoot td:last-child { color: var(--green); }
.cl-rate-chip { display: inline-block; font-size: 11.5px; font-weight: 700; border-radius: 999px; padding: 3px 10px; }
.cl-rate-chip--day { background: #FFF4D6; color: #7A5C0C; }
.cl-rate-chip--evening { background: #E3F0FB; color: #1B4F7A; }
.cl-rate-chip--night { background: #EEE9FF; color: #4B32B8; }
.cl-field { display: flex; align-items: center; justify-content: space-between; gap: 12px; font-size: 14px; font-weight: 600; }
.cl-field small { color: var(--soft); font-weight: 600; margin-left: 4px; }
.cl-field--full { flex-direction: column; align-items: stretch; gap: 6px; }
.cl-input { width: 100%; min-width: 0; border: 0; background: #F1F3F8; border-radius: 12px; padding: 10px 12px; font: inherit; font-size: 13.5px; font-weight: 600; color: var(--ink); }
.cl-input:focus { outline: 2px solid rgba(242,88,58,0.35); background: #fff; }
.cl-money { display: inline-flex; align-items: center; background: #F1F3F8; border-radius: 12px; padding: 0 10px; width: 140px; }
.cl-money i { white-space: nowrap; font-style: normal; font-weight: 700; color: var(--soft); }
.cl-money input { width: 100%; border: 0; background: transparent; padding: 9px 4px; font: inherit; font-weight: 700; color: var(--ink); text-align: right; }
.cl-money:focus-within { outline: 2px solid rgba(242,88,58,0.35); background: #fff; }
.cl-money input:focus { outline: none; }
.cl-money--minus i, .cl-money--minus input { color: #C23B3B; }
.cl-grand { display: flex; align-items: center; justify-content: space-between; padding: 20px 24px; background: var(--navy); color: #fff; }
.cl-grand span { font-weight: 700; font-size: 14px; color: #C9CEE0; }
.cl-grand b { font-family: 'Fredoka', system-ui, sans-serif; font-weight: 600; font-size: 34px; }

/* Overlays */
.cl-overlay { position: fixed; inset: 0; z-index: 200; background: rgba(27,42,74,0.35); display: flex; align-items: center; justify-content: center; padding: 16px; }
.cl-modal { width: 440px; max-width: 100%; max-height: calc(100vh - 32px); overflow-y: auto; background: #fff; border-radius: 26px; padding: 18px 20px 20px; display: flex; flex-direction: column; gap: 10px; box-shadow: 0 24px 60px -12px rgba(27,42,74,0.35); }
.cl-modal-head { display: flex; align-items: center; justify-content: space-between; }
.cl-modal-head h3 { margin: 0; font-family: 'Fredoka', system-ui, sans-serif; font-weight: 600; font-size: 19px; color: var(--navy); }
.cl-modal-p { margin: 0; font-size: 14px; font-weight: 600; color: var(--muted); line-height: 1.5; }
.cl-modal-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 8px; }
.cl-check { display: flex; align-items: flex-start; gap: 9px; font-size: 14px; font-weight: 600; line-height: 1.4; cursor: pointer; }
.cl-check input { margin-top: 3px; accent-color: var(--coral); }
.cl-steps { margin: 0; padding-left: 20px; display: flex; flex-direction: column; gap: 8px; font-size: 14px; font-weight: 600; line-height: 1.45; }
.cl-code { display: flex; align-items: center; gap: 8px; margin-top: 6px; background: #F1F3F8; border-radius: 12px; padding: 8px 8px 8px 10px; }
.cl-code code { flex: 1; min-width: 0; font-size: 11.5px; word-break: break-all; color: var(--navy); }
.cl-textarea { width: 100%; border: 0; background: #F1F3F8; border-radius: 14px; padding: 10px 12px; font: inherit; font-size: 13px; resize: vertical; }
.cl-err { margin: 0; color: #C23B3B; font-size: 13px; font-weight: 700; }
.cl-alert { position: fixed; top: 16px; left: 50%; transform: translateX(-50%); z-index: 210; background: var(--coral); color: #fff; font-weight: 700; padding: 12px 22px; border-radius: 999px; box-shadow: 0 14px 30px -10px rgba(229,80,47,0.6); }
.cl-toast { position: fixed; bottom: 22px; left: 50%; transform: translateX(-50%); z-index: 210; background: var(--navy); color: #fff; font-weight: 700; font-size: 14px; padding: 11px 20px; border-radius: 999px; }

/* Half-screen and narrower: stack, tonight's shift first */
@media (max-width: 1099px) {
  .cl-main { grid-template-columns: minmax(0, 1fr); }
  .cl-panel-wrap { order: -1; }
  .cl-day { min-height: 64px; }
  .cl-pay-grid { grid-template-columns: 1fr; }
}
@media (max-width: 720px) {
  .cl-wrap { padding: 14px 12px 40px; gap: 12px; }
  .cl-summary { grid-template-columns: 1fr 1fr; }
  .cl-total { grid-column: 1 / -1; flex-direction: row; align-items: baseline; flex-wrap: wrap; gap: 4px 12px; padding: 16px 18px; }
  .cl-total b { font-size: 32px; }
  .cl-period { padding: 14px 16px; border-radius: 20px; }
  .cl-period b { font-size: 24px; }
  .cl-top h1 { font-size: 22px; }
  .cl-chip { display: none; }
  .cl-month-pill span { min-width: 112px; font-size: 14px; }
  .cl-cal { gap: 4px; }
  .cl-cal-card { padding: 10px; }
  .cl-day { min-height: 54px; padding: 6px; border-radius: 12px; }
  .cl-day-num { font-size: 14px; }
  .cl-day-amt { font-size: 10px; }
  .cl-day-dot { top: 7px; right: 7px; width: 6px; height: 6px; }
  .cl-sub-actions { margin-left: 0; }
}
`;
