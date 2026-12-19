import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useParams } from "react-router-dom";
import { useAuth } from "./AuthContext";
import { loadSpeechScore, saveSpeechScore } from "./justTalkSave.js";
import { C1_LESSONS, C1_BLOCKS, C1_WHEEL, C1_FORMATS } from "./justTalkC1Data";
import { C1_S1, C1_PHRASES_S1 } from "./justTalkC1S1";
import { C1_S2, C1_PHRASES_S2 } from "./justTalkC1S2";
import { C1_S3, C1_PHRASES_S3 } from "./justTalkC1S3";
import { C1_S4, C1_PHRASES_S4 } from "./justTalkC1S4";
import { C1_S5, C1_PHRASES_S5 } from "./justTalkC1S5";
import { Ink, Items } from "./JustTalkInk.jsx";
import { readPhoto } from "./justTalkPhoto.js";
import { fitBoardWindow, useFitScale } from "./justTalkWindow.js";
import FitBox from "./JustTalkFitBox.jsx";
import { ONAIR_CSS } from "./justTalkOnAirCss.js";

// Just Talk Board for C1-C2: same board as B1-B2 (On Air look, annotation rail, Fix it, blank pages,
// bottom step bar), recolored with the C1-C2 banner (plum, lavender, gold).
// Lesson: Impromptu speech (wheel, 30 s think, 2-3 min talk, filler counter) > Power language (block trick,
// sound focus, 6 module phrases) > Main task (Debate, Dilemma, Solve it or Read the data) > Hot seat (questions
// against the side the student took, 30 s answers) > Wrap-up. The block's last lesson is a checkpoint:
// its impromptu speech is compared with the block's first lesson (saved board).
// Never saved: every time it opens it is fresh, from the first step. One exception: the impromptu speech score
// (fillers, seconds, trick) of a block's first lesson, which the checkpoint lesson shows as "Before".

const OWNER_EMAIL = "caldrin1999@gmail.com";
const BOARD_STUDENT = "C1-C2";
const CONTENT = { ...C1_S1, ...C1_S2, ...C1_S3, ...C1_S4, ...C1_S5 };
const PHRASES = { ...C1_PHRASES_S1, ...C1_PHRASES_S2, ...C1_PHRASES_S3, ...C1_PHRASES_S4, ...C1_PHRASES_S5 };
// The main task is split into parts, one per step.
const MAIN_PARTS = {
  Debate: [["brief", "The brief"], ["debate", "Debate"]],
  Dilemma: [["dilemma", "The dilemma"], ["choose", "Your choice"], ["twist", "The twist"]],
  Solve: [["problem", "The problem"], ["plan", "The plan"]],
  Data: [["data", "The data"]],
  Summarize: [["read", "Read it"], ["sumup", "30 seconds"], ["respond", "Do you agree?"]],
  Steelman: [["brief", "The brief"], ["think", "What you think"], ["steel", "Their best case"], ["answer", "Your answer"]],
};
function stepsFor(L, C) {
  if (!L || !C) return [["title", "Title"]];
  const fmt = C.format || (L.check ? "Debate" : L.format);
  const M = C.main.choices ? { ...C.main, ...C.main.choices[0] } : C.main;
  return [["title", "Title"], ["spin", "Impromptu speech"], ["speech", "Your speech"], ...(L.checkpoint ? [["compare", "Before and now"]] : []),
    ...(L.check ? [["review", "Review"]] : [["trick", "Speaker's trick"], ["sound", "Sound focus"], ["power", "Power phrases"]]),
    ...(MAIN_PARTS[fmt] || MAIN_PARTS.Debate).filter(([k]) => k !== "brief" || M.brief?.length),
    ["hot", "Hot seat"], ["sum", "Sum it up"], ["wrap", "Wrap-up"]];
}
const WHEEL_COLORS = ["#5B3F8C", "#F2B93B", "#E8735A", "#2C7A6E", "#7A55A0", "#3E2A63", "#E0A21F", "#8C6BB8"];
const MODES = { topic: ["Topic", "chat", "Think for 30 seconds, then talk for 2-3 minutes without stopping."], flip: ["Flip side", "swap_horiz", "Defend the side you disagree with. 30 seconds to think, then 2-3 minutes."], three: ["Three words", "auto_stories", "Spin three times, then tell one 2-3 minute story that uses all three words."], simple: ["Explain it simply", "lightbulb", "Explain it so a 10-year-old would understand. 30 seconds to think, then 2-3 minutes."] };
const SUMS = { Debate: ["My strongest argument", "A trick or phrase I used well", "Something I'd say better next time"], Dilemma: ["What I decided and why", "Did the twist change my mind?", "Something I'd say better next time"], Solve: ["My plan in one sentence", "The weakest part of my plan", "Something I'd say better next time"], Data: ["The most surprising number", "My best explanation", "Something I'd say better next time"], Summarize: ["The writer's main point in one sentence", "Where I agree, and where I don't", "Something I'd say better next time"], Steelman: ["The other side's best argument", "My answer to it", "Something I'd say better next time"] };
const STAMPS = [["Great point!", "#5B3F8C"], ["Nice phrase!", "#E0A21F"], ["Wow!", "#3E2A63"]];
const INKS = ["#241B33", "#5B3F8C", "#E0A21F"];
const uid = () => Math.random().toString(36).slice(2, 9);
const pickOne = (list) => list[Math.floor(Math.random() * list.length)];
const mmss = (s) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.max(0, s) % 60).padStart(2, "0")}`;
const EMPTY = () => ({ step: 0, mode: null, rot: 0, pick: null, picks3: [], fill1: 0, talked: 0, trickUsed: false, pi: null, fi: 0, side: null, ideas: {}, round: 1, hq: 0, plan: ["", "", ""], dp: 0, drev: {}, sum: ["", "", ""], fixes: [], mi: 0, mrev: {}, strokes: {}, items: {} });

const Ms = ({ n }) => <span className="ms" aria-hidden="true">{n}</span>;
const Html = ({ s, as: Tag = "span", className }) => <Tag className={className} dangerouslySetInnerHTML={{ __html: s }} />;
const Ph = ({ title }) => <h2 className="ph-t">{title}</h2>;

function StepNav({ i, n, onGo, noun = "" }) {
  return (
    <div className="stepnav">
      <button type="button" disabled={i === 0} onClick={() => onGo(i - 1)}><Ms n="chevron_left" />Back</button>
      <div className="sn-dots">{Array.from({ length: n }, (_, j) => <i key={j} className={j === i ? "cur" : j < i ? "on" : ""} />)}</div>
      <button type="button" className="nx" disabled={i === n - 1} onClick={() => onGo(i + 1)}>Next{noun ? ` ${noun}` : ""}<Ms n="chevron_right" /></button>
    </div>
  );
}

// Think-then-talk clock. Reports how long the student talked when the clock is stopped or runs out.
function SpeechClock({ think = 0, talk, onTalked, label }) {
  const [phase, setPhase] = useState("idle");
  const [left, setLeft] = useState(think || talk);
  const ref = useRef({ phase: "idle", left: think || talk });
  useEffect(() => {
    if (phase !== "think" && phase !== "talk") return undefined;
    const t = setInterval(() => {
      const r = ref.current;
      r.left -= 1;
      if (r.left <= 0 && r.phase === "think") { r.phase = "talk"; r.left = talk; setPhase("talk"); }
      else if (r.left <= 0 && r.phase === "talk") { r.phase = "over"; r.left = 0; setPhase("over"); onTalked?.(talk); }
      setLeft(r.left);
    }, 1000);
    return () => clearInterval(t);
  }, [phase, talk, onTalked]);
  const start = () => { ref.current = { phase: think ? "think" : "talk", left: think || talk }; setLeft(ref.current.left); setPhase(ref.current.phase); };
  const talkNow = () => { ref.current = { phase: "talk", left: talk }; setLeft(talk); setPhase("talk"); }; // skip the rest of the thinking time
  const stop = () => { if (ref.current.phase === "talk") onTalked?.(talk - ref.current.left); ref.current.phase = "over"; setPhase("over"); };
  const names = { idle: label || "Ready", think: "Think", talk: "Talk", over: "Time" };
  return (
    <div className="speechclock">
      <div className={`clockbig ${phase}`}><b>{mmss(left)}</b><small>{names[phase]}</small></div>
      {phase === "think" || phase === "talk"
        ? <div className="row">
            {phase === "think" && <button type="button" className="spin-btn" onClick={talkNow}><Ms n="mic" />Start talking now</button>}
            <button type="button" className="ans-btn ghost" onClick={stop}><Ms n="stop" />Stop</button>
          </div>
        : <button type="button" className="spin-btn" onClick={start}><Ms n="play_arrow" />{phase === "over" ? "Again" : think ? `Start: ${think} sec to think` : "Start the clock"}</button>}
    </div>
  );
}

function Editable({ value, onChange, className, ph }) {
  const ref = useRef(null);
  useEffect(() => { if (ref.current && ref.current.textContent !== value) ref.current.textContent = value || ""; }, [value]);
  return <span ref={ref} className={className} contentEditable suppressContentEditableWarning data-ph={ph} onInput={(e) => onChange(e.currentTarget.textContent)} />;
}

function Board() {
  const { user, loading } = useAuth();
  const { lesson } = useParams();
  const L = useMemo(() => C1_LESSONS.find((x) => x.key === lesson), [lesson]);
  const C = CONTENT[lesson];
  const isCheck = !!L?.check;
  const steps = useMemo(() => stepsFor(L, C), [L, C]);
  const moreList = C?.more || [];
  const moreN = moreList.length;

  const [doc, setDoc] = useState(EMPTY);
  const [page, setPage] = useState("lesson");
  const [scratch, setScratch] = useState({ pages: [], strokes: {}, items: {} });
  const [fixOpen, setFixOpen] = useState(false);
  const [fSaid, setFSaid] = useState("");
  const [fBetter, setFBetter] = useState("");
  const [fKind, setFKind] = useState("fix");
  const fitK = useFitScale();
  const [tool, setTool] = useState("move");
  const [color, setColor] = useState(INKS[0]);
  const [stamp, setStamp] = useState(null);
  const [height, setHeight] = useState(1000);
  const [spinRot, setSpinRot] = useState(null);
  const [before, setBefore] = useState(null);
  const saidRef = useRef(null);
  const sheetRef = useRef(null);

  const patch = useCallback((p) => setDoc((d) => ({ ...d, ...(typeof p === "function" ? p(d) : p) })), []);

  // The board is never saved: every time it opens it is fresh, from the first step and first question.

  // Checkpoint: the impromptu speech from the block's first lesson.
  useEffect(() => {
    if (!user || !L?.checkpoint || !L.firstOfBlock) return;
    loadSpeechScore(BOARD_STUDENT, L.firstOfBlock).then(setBefore);
  }, [user, L]);
  const isBlockStart = !!L && C1_LESSONS.some((x) => x.firstOfBlock === L.key);
  const { fill1, talked, trickUsed } = doc;
  useEffect(() => {
    if (!user || !isBlockStart || (!talked && !fill1)) return undefined;
    const t = setTimeout(() => saveSpeechScore(BOARD_STUDENT, L.key, { fill1, talked, trickUsed }), 800);
    return () => clearTimeout(t);
  }, [user, isBlockStart, L, fill1, talked, trickUsed]);

  const goStep = useCallback((i) => { patch({ step: Math.max(0, Math.min(steps.length - 1, i)) }); }, [patch, steps.length]);
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") { setFixOpen(false); setTool("move"); setStamp(null); sheetRef.current?.classList.remove("spot"); sheetRef.current?.querySelectorAll(".lit").forEach((x) => x.classList.remove("lit")); }
      if (e.target.closest?.("[contenteditable], input, select, textarea")) return;
      if (page === "more" && moreN) {
        if (e.key === "ArrowRight") patch((d) => ({ mi: Math.min(moreN - 1, d.mi + 1) }));
        if (e.key === "ArrowLeft") patch((d) => ({ mi: Math.max(0, d.mi - 1) }));
        return;
      }
      if (page !== "lesson") return;
      if (e.key === "ArrowRight") goStep(doc.step + 1);
      if (e.key === "ArrowLeft") goStep(doc.step - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [page, goStep, doc.step, moreN, patch]);

  useEffect(() => { fitBoardWindow(); }, []);
  useEffect(() => {
    const el = sheetRef.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(() => setHeight(el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, [page, loading, user]);
  const onTalked = useCallback((secs) => patch({ talked: secs }), [patch]);

  if (loading) return null;
  if (user?.email?.toLowerCase() !== OWNER_EMAIL) return <div className="jt1 c1"><style>{CSS}</style><p className="denied">Not available.</p></div>;
  if (!L || !C) return <div className="jt1 c1"><style>{CSS}</style><p className="denied">This lesson doesn't have a board yet.</p></div>;

  const step = Math.min(doc.step, steps.length - 1);
  const stepKey = steps[step][0];
  const block = C1_BLOCKS[L.block];
  const phrases = PHRASES[L.module] || [];
  const wheel = C1_WHEEL[L.stage] || C1_WHEEL[1];
  const mode = doc.mode || C?.wheel || L.wheel;
  const fixes = doc.fixes || [];
  const fmt = C.format || (isCheck ? "Debate" : L.format);
  const kicker = isCheck ? `Stage ${L.stage} · ${L.lv} · Check-in` : `Stage ${L.stage} · Module ${String(L.modNum).padStart(2, "0")} ${L.module} · Lesson ${L.n}`;
  const mi = Math.max(0, Math.min(doc.mi, moreN - 1));
  // Drawings, text and stamps belong to the part on screen: each step and each extra question has its own.
  const ak = page === "lesson" ? `s:${stepKey}` : page === "more" ? `more:${mi}` : page;
  const free = page.startsWith("p-");
  const layer = free ? scratch : doc;
  const pageItems = (layer.items || {})[ak] || [];
  const pageStrokes = (layer.strokes || {})[ak] || [];
  const setLayer = (fn) => (free ? setScratch((x) => ({ ...x, ...fn(x) })) : patch(fn));
  const setItems = (list) => setLayer((d) => ({ items: { ...(d.items || {}), [ak]: list } }));
  const addPage = () => { const id = `p-${uid()}`; setScratch((x) => ({ ...x, pages: [...x.pages, id] })); setPage(id); };
  const closePage = (id) => { setScratch((x) => { const strokes = { ...x.strokes }, items = { ...x.items }; delete strokes[id]; delete items[id]; return { pages: x.pages.filter((p) => p !== id), strokes, items }; }); if (page === id) setPage("lesson"); };
  const addFix = () => {
    const said = fSaid.trim();
    if (!said) { saidRef.current?.focus(); return; }
    patch((d) => ({ fixes: [...(d.fixes || []), { id: uid(), kind: fKind, said, better: fBetter.trim() }] }));
    setFSaid(""); setFBetter(""); saidRef.current?.focus();
  };
  function clearSpot() { sheetRef.current?.classList.remove("spot"); sheetRef.current?.querySelectorAll(".lit").forEach((x) => x.classList.remove("lit")); }
  function pickTool(id) { setTool(tool === id && id !== "move" ? "move" : id); setStamp(null); if (id !== "spot") clearSpot(); }
  function onSheetClick(e) {
    if (e.target.closest(".item")) return;
    const el = sheetRef.current, r = el.getBoundingClientRect();
    const k = el.offsetWidth ? r.width / el.offsetWidth : 1; // the frame is scaled, so screen pixels become board pixels
    const x = (e.clientX - r.left) / k, y = (e.clientY - r.top) / k;
    if (tool === "text") { setItems([...pageItems, { id: uid(), type: "txt", x: x - 10, y: y - 18, text: "", focus: true }]); setTool("move"); }
    else if (tool === "stamp" && stamp) { setItems([...pageItems, { id: uid(), type: "stamp", x: x - 60, y: y - 18, text: stamp[0], bg: stamp[1] }]); setTool("move"); setStamp(null); }
    else if (tool === "spot") {
      const hit = e.target.closest(".stack, .speak, .wheel-zone, .rule, .act-box, .phr, .wcard, .compare, .chart, .lines, .fixes, .sticky-wrap, .fu-wrap, .opts-row");
      const already = hit?.classList.contains("lit");
      clearSpot();
      if (hit && !already) { hit.classList.add("lit"); sheetRef.current.classList.add("spot"); }
    }
  }
  function addPicture(file) {
    readPhoto(file, (src) => { setItems([...pageItems, { id: uid(), type: "img", x: 60, y: 120, w: 300, src }]); setTool("move"); });
  }

  /* ----- 1. Impromptu speech ----- */
  function spin() {
    const items = wheel[mode];
    let pool = items.map((_, i) => i);
    if (mode === "three") pool = pool.filter((i) => !doc.picks3.includes(i));
    if (!pool.length) return;
    const i = pickOne(pool);
    const seg = 360 / items.length, center = i * seg + seg / 2;
    const cur = ((doc.rot % 360) + 360) % 360;
    const want = (360 - center) % 360;
    const rot = doc.rot + 1800 + ((want - cur + 360) % 360);
    setSpinRot(rot);
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    setTimeout(() => { setSpinRot(null); patch((d) => (mode === "three" ? { rot, picks3: [...d.picks3, i] } : { rot, pick: i })); }, reduce ? 50 : 3100);
  }
  function speechTopic() {
    const items = wheel[mode];
    const seg = 360 / items.length;
    const grad = items.map((_, i) => `${WHEEL_COLORS[i % WHEEL_COLORS.length]} ${i * seg}deg ${(i + 1) * seg}deg`).join(", ");
    const done3 = mode === "three" && doc.picks3.length >= 3;
    const ready = mode === "three" ? done3 : doc.pick !== null;
    const topic = mode === "three" ? doc.picks3.map((i) => items[i]).join(" · ") : doc.pick !== null ? items[doc.pick] : "";
    return { items, seg, grad, done3, ready, topic };
  }
  const modePrompt = mode === "flip" ? "Defend this, even if you disagree" : mode === "simple" ? "Explain it simply" : mode === "three" ? "Use all three words" : "Your topic";
  function Title() {
    return (
      <div className="part">
        <div className="stack cover"><div className="icard cover-card"><small>{isCheck ? `Stage ${L.stage} · Check-in` : L.module}</small><h1>{L.title}</h1><span className="tag"><Ms n="forum" />{C1_FORMATS[fmt]}{L.checkpoint ? " · Checkpoint" : ""}</span></div></div>
      </div>
    );
  }
  function Spin() {
    const { items, seg, grad, done3, topic } = speechTopic();
    return (
      <div className="part">
        <Ph title="Impromptu speech" />
        <div className="modes">{Object.entries(MODES).map(([k, m]) => <button key={k} type="button" className={`mode ${mode === k ? "on" : ""}`} onClick={() => patch({ mode: k, pick: null, picks3: [] })}><Ms n={m[1]} />{m[0]}</button>)}</div>
        <div className="wheel-zone">
          <div className="wheel-box"><div className="pointer" /><div className={`wheel ${spinRot !== null ? "spinning" : ""}`} style={{ background: `conic-gradient(${grad})`, transform: `rotate(${spinRot ?? doc.rot}deg)` }}>
            {items.map((_, i) => { const a = (i * seg + seg / 2) * Math.PI / 180; return <span key={i}><b className={mode === "three" && doc.picks3.includes(i) ? "used" : ""} style={{ left: `${(Math.sin(a) * 37).toFixed(1)}cqw`, top: `${(-Math.cos(a) * 37).toFixed(1)}cqw`, transform: `translate(-50%, -50%) rotate(${-(spinRot ?? doc.rot)}deg)` }}>{i + 1}</b></span>; })}
          </div><div className="hub">SPIN</div></div>
          <button type="button" className="spin-btn" disabled={spinRot !== null || done3} onClick={() => { if (mode !== "three") patch({ pick: null }); spin(); }}><Ms n="cyclone" />{mode === "three" ? (done3 ? "Three words ready" : `Spin for word ${doc.picks3.length + 1}`) : doc.pick !== null ? "Spin again" : "Spin"}</button>
        </div>
        {mode === "three" && doc.picks3.length > 0 && <div className="three">{[0, 1, 2].map((k) => <div key={k} className={`sticky ${doc.picks3[k] === undefined ? "empty3" : ""}`}>{doc.picks3[k] !== undefined ? items[doc.picks3[k]] : `word ${k + 1}`}</div>)}</div>}
        {mode !== "three" && doc.pick !== null && <div className="stack fu pop"><div className="icard"><small>{modePrompt}</small><p className="q">{topic}</p></div></div>}
      </div>
    );
  }
  function Speech() {
    const { ready, topic } = speechTopic();
    return (
      <div className="part">
        {ready
          ? <div className="stack"><div className="icard"><small>{modePrompt}</small><p className="q">{topic}</p></div></div>
          : <><Ph title="Your speech" /><button type="button" className="phr-btn" onClick={() => goStep(step - 1)}><Ms n="cyclone" />Spin the wheel for a topic</button></>}
        <SpeechClock think={30} talk={180} onTalked={onTalked} />
        <div className="counter"><span className="um">Fillers <b>{doc.fill1}</b></span><button type="button" className="mini" onClick={() => patch((d) => ({ fill1: d.fill1 + 1 }))}><Ms n="add" />um / like / you know</button><button type="button" className="mini" onClick={() => patch((d) => ({ fill1: Math.max(0, d.fill1 - 1) }))}><Ms n="remove" />Undo</button></div>
        <button type="button" className={`upr ${doc.trickUsed ? "on" : ""}`} onClick={() => patch((d) => ({ trickUsed: !d.trickUsed }))}><Ms n={doc.trickUsed ? "check_circle" : "radio_button_unchecked"} />Used the trick: {block.trick.name}</button>
      </div>
    );
  }
  function Compare() {
    const B = before || {};
    const dF = (B.fill1 || 0) - doc.fill1, dT = doc.talked - (B.talked || 0);
    const bits = [];
    if ((B.fill1 || B.talked) && (doc.fill1 || doc.talked)) bits.push(dF > 0 ? `${dF} fewer filler${dF === 1 ? "" : "s"}` : dF === 0 ? "same fillers" : `${-dF} more filler${dF === -1 ? "" : "s"}`);
    if (doc.talked && B.talked) bits.push(dT > 0 ? `${dT} seconds longer` : dT === 0 ? "same length" : `${-dT} seconds shorter`);
    if (doc.trickUsed) bits.push("trick used");
    return (
      <div className="part">
        <Ph title="Before and now" />
        <div className="compare">
          <div className="take one"><small>Before · Module {String(C1_LESSONS.find((x) => x.key === L.firstOfBlock)?.modNum || "").padStart(2, "0")}, Lesson 1</small><span className="big">{before?.fill1 ?? "?"}</span><span className="muted">fillers · talked {before?.talked ? mmss(before.talked) : "?"} · trick {before?.trickUsed ? "used" : "not used"}</span>{(!before || (!before.fill1 && !before.talked)) && <span className="muted">No score from that lesson yet.</span>}</div>
          <div className="take two"><small>Now</small><span className="big">{doc.fill1}</span><span className="muted">fillers · talked {doc.talked ? mmss(doc.talked) : "..."} · trick {doc.trickUsed ? "used" : "not yet"}</span></div>
        </div>
        {bits.length > 0 && <div className="sticky-wrap"><div className="sticky big pop">{bits.join(" · ")}</div></div>}
      </div>
    );
  }

  /* ----- 2. Power language / Review ----- */
  function Trick() {
    return (
      <div className="part">
        <Ph title="Speaker's trick" />
        <div className="rule"><h3>{block.trick.name}</h3><p>{block.trick.how}</p><Html as="p" className="wex" s={block.trick.ex} /></div>
      </div>
    );
  }
  function Sound() {
    return (
      <div className="part">
        <Ph title="Sound focus" />
        <div className="rule sound"><h3>{block.sound.name}</h3><p>{block.sound.how}</p><Html as="p" className="wex" s={block.sound.ex} /></div>
      </div>
    );
  }
  function Power() {
    const P = doc.pi === null ? null : phrases[doc.pi];
    const groups = [...new Set(phrases.map((p) => p[0]))];
    return (
      <div className="part">
        <Ph title="Power phrases" />
        <div className="phr">{groups.map((g) => <div key={g} className="pgroup"><small>{g}</small><div className="words">{phrases.map((p, i) => p[0] === g && <button key={p[1]} type="button" className={`word ${doc.pi === i ? "on" : ""}`} onClick={() => patch({ pi: doc.pi === i ? null : i })}>{p[1]}</button>)}</div></div>)}</div>
        {P && <div className="wcard pop" key={P[1]}><b className="wbig">{P[1]}</b><p className="wmean">{P[2]}</p><Html as="p" className="wex" s={P[3]} /></div>}
      </div>
    );
  }
  function Review() {
    return (
      <div className="part">
        <Ph title="Review: tricks and sounds" />
        {C.review.map((bi) => { const b = C1_BLOCKS[bi]; return (
          <div key={bi} className="rule"><h3>{b.trick.name} · {b.sound.name}</h3><Html as="p" className="wex" s={b.trick.ex} /></div>
        ); })}
      </div>
    );
  }

  /* ----- 3. Main task: one part per step ----- */
  const M0 = C.main;
  const ch = Math.min(doc.ideas.mi || 0, (M0.choices?.length || 1) - 1);
  const M = M0.choices ? { ...M0, ...M0.choices[ch] } : M0;
  // A side the student can take, with its ideas hidden until clicked (and hidden again on a second click).
  const Side = (k, title, list) => (
    <div key={k} className={`side ${doc.side === k ? "on" : ""}`}>
      <button type="button" className="side-h" onClick={() => patch({ side: doc.side === k ? null : k, hq: 0 })}><Ms n={doc.side === k ? "radio_button_checked" : "radio_button_unchecked"} />{title}</button>
      {doc.ideas[k] && <ul>{list.map((x) => <li key={x}>{x}</li>)}</ul>}
      {Ideas(k, "Ideas")}
    </div>
  );
  const Ideas = (k, label) => <button type="button" className="mini" aria-expanded={!!doc.ideas[k]} onClick={() => patch((d) => ({ ideas: { ...d.ideas, [k]: !d.ideas[k] } }))}><Ms n={doc.ideas[k] ? "visibility_off" : "lightbulb"} />{doc.ideas[k] ? "Hide" : label}</button>;
  function Brief() {
    const fi = Math.min(doc.fi, M.brief.length - 1), f = M.brief[fi];
    return (
      <div className="part">
        <Ph title="The brief" />
        <div className="stack"><div className="icard pop" key={fi}><small>{f[0]}</small><p className="d">{f[1]}</p></div></div>
        {M.brief.length > 1 && <StepNav i={fi} n={M.brief.length} onGo={(i) => patch({ fi: i })} />}
      </div>
    );
  }
  function Debate() {
    return (
      <div className="part">
        <Ph title={doc.round === 2 ? "Now argue the other side" : "Debate"} />
        {M0.choices && <div className="row">{M0.choices.map((c, i) => <button key={c.motion} type="button" className={`chip ${ch === i ? "on" : ""}`} onClick={() => patch({ side: null, fi: 0, ideas: { mi: i } })}>Motion {i + 1}</button>)}</div>}
        <div className="stack"><div className="icard"><small>The motion</small><p className="q">{M.motion}</p></div></div>
        <div className="sides">{Side("for", "Agree", M.for)}{Side("against", "Disagree", M.against)}</div>
        <SpeechClock key={`deb${doc.round}`} talk={M.time || 120} label="Each side" />
        <button type="button" className="mini" onClick={() => patch((d) => ({ round: d.round === 1 ? 2 : 1 }))}><Ms n={doc.round === 1 ? "swap_horiz" : "undo"} />{doc.round === 1 ? "Switch sides" : "Back to round 1"}</button>
      </div>
    );
  }
  function Dilemma() {
    return (
      <div className="part">
        <Ph title="What would you do?" />
        <div className="stack"><div className="icard"><p className="d big">{M.situation}</p></div></div>
      </div>
    );
  }
  function Choose() {
    return (
      <div className="part">
        <Ph title="Choose and defend it" />
        <div className="opts-row">{M.options.map(([k, label, reasons]) => Side(k, label, reasons))}</div>
        <SpeechClock talk={M.time || 150} label="Defend it" />
      </div>
    );
  }
  function Twist() {
    return (
      <div className="part">
        <Ph title="The twist" />
        <div className="fu-wrap"><div className="stack pop"><div className="icard"><p className="q">{M.twist}</p></div></div></div>
        <p className="how" style={{ marginTop: 0 }}>Do you still choose the same?</p>
        <div className="row">{M.options.map(([k, label]) => <button key={k} type="button" className={`chip ${doc.side === k ? "on" : ""}`} onClick={() => patch({ side: k, hq: 0 })}>{label}</button>)}</div>
      </div>
    );
  }
  function Problem() {
    return (
      <div className="part">
        <Ph title="Solve it" />
        <div className="stack"><div className="icard"><p className="d big">{M.problem}</p></div></div>
        <div className="limits">{M.limits.map((x) => <span key={x}><Ms n="lock" />{x}</span>)}</div>
      </div>
    );
  }
  function Plan() {
    return (
      <div className="part">
        <Ph title="Your plan" />
        <div className="lines">{doc.plan.map((t, i) => <div key={i} className="line"><i>{i + 1}</i><Editable className="ed" ph={["Step 1: the first thing I'd do", "Step 2", "Step 3"][i]} value={t} onChange={(v) => patch((d) => { const p = [...d.plan]; p[i] = v; return { plan: p }; })} /></div>)}</div>
        <SpeechClock think={60} talk={M.time || 240} label="Present the plan" />
        {doc.ideas.solve && <div className="sticky-wrap"><div className="sticky green pop">{M.ideas.join(" · ")}</div></div>}
        {Ideas("solve", "Ideas if stuck")}
      </div>
    );
  }
  function DataTask() {
    const max = Math.max(...M.rows.map((r) => r[1]));
    const di = Math.min(doc.dp, M.prompts.length - 1), pr = M.prompts[di];
    return (
      <div className="part">
        <div className="chart">
          <h3>{M.title}</h3>
          {M.rows.map(([label, v, shown]) => <div key={label} className="bar-row"><span className="bl">{label}</span><span className="track"><i style={{ width: `${Math.max(4, (v / max) * 100)}%` }} /></span><span className="bv">{shown}</span></div>)}
          {M.note && <p className="note">{M.note}</p>}
          <p className="src">Source: {M.source}</p>
        </div>
        <div className="stack fu"><div className="icard pop" key={di}><small>{pr[0]}</small><p className="q">{pr[1]}</p></div></div>
        {doc.drev[di] && <div className="sticky-wrap"><div className="sticky green pop">{pr[2].join(" · ")}</div></div>}
        <button type="button" className="mini" aria-expanded={!!doc.drev[di]} onClick={() => patch((d) => ({ drev: { ...d.drev, [di]: !d.drev[di] } }))}><Ms n={doc.drev[di] ? "visibility_off" : "lightbulb"} />{doc.drev[di] ? "Hide" : "Ideas"}</button>
        <StepNav i={di} n={M.prompts.length} onGo={(i) => patch({ dp: i })} />
      </div>
    );
  }
  function ReadIt() {
    return (
      <div className="part">
        <article className="text-card"><small>{M.byline}</small><h3>{M.title}</h3>{M.text.map((p) => <p key={p.slice(0, 24)}>{p}</p>)}</article>
      </div>
    );
  }
  function SumUp() {
    return (
      <div className="part">
        <Ph title="Sum it up in 30 seconds" />
        <p className="how">The writer's main point and two details, in your own words.</p>
        <SpeechClock talk={30} label="30 seconds" />
        {doc.ideas.points && <div className="sticky-wrap"><div className="sticky green pop">{M.points.join(" · ")}</div></div>}
        {Ideas("points", "Key points")}
      </div>
    );
  }
  function Respond() {
    return (
      <div className="part">
        <Ph title="Do you agree?" />
        <div className="sides">{Side("agree", "Agree", M.agree)}{Side("disagree", "Disagree", M.disagree)}</div>
        <SpeechClock talk={120} label="Respond" />
      </div>
    );
  }
  // Steelman: the student says what they really think, argues the other side at its best, then answers it.
  const real = doc.side, other = real === "for" ? "against" : real === "against" ? "for" : null;
  const pickReal = <div className="row">{["for", "against"].map((k) => <button key={k} type="button" className={`chip ${real === k ? "on" : ""}`} onClick={() => patch({ side: real === k ? null : k, hq: 0 })}>I really {k === "for" ? "agree" : "disagree"}</button>)}</div>;
  const motionCard = () => <div className="stack"><div className="icard"><small>The statement</small><p className="q">{M.motion}</p></div></div>;
  function Think() {
    return <div className="part"><Ph title="What do you really think?" />{motionCard()}{pickReal}</div>;
  }
  function Steel() {
    if (!other) return Think();
    return (
      <div className="part">
        <Ph title={`Make the best case for "${other === "for" ? "Agree" : "Disagree"}"`} />
        {motionCard()}
        <SpeechClock talk={M.time || 90} label="Their best case" />
        {doc.ideas[other] && <ul className="steel-list">{M[other].map((x) => <li key={x}>{x}</li>)}</ul>}
        {Ideas(other, "Their ideas")}
        <button type="button" className={`upr ${doc.ideas.signed ? "on" : ""}`} onClick={() => patch((d) => ({ ideas: { ...d.ideas, signed: !d.ideas.signed } }))}><Ms n={doc.ideas.signed ? "check_circle" : "radio_button_unchecked"} />The other side would sign this</button>
      </div>
    );
  }
  function Answer() {
    if (!other) return Think();
    return (
      <div className="part">
        <Ph title="Now answer it" />
        <p className="how">Start with "Having said that..." and answer their best point.</p>
        <SpeechClock talk={120} label="Your answer" />
        {doc.ideas[real] && <ul className="steel-list">{M[real].map((x) => <li key={x}>{x}</li>)}</ul>}
        {Ideas(real, "Your side's ideas")}
      </div>
    );
  }

  /* ----- 4. Hot seat ----- */
  function Hot() {
    const H = C.hot;
    let list, sides = null;
    if (H.all) list = H.all;
    else {
      sides = fmt === "Debate" ? [["for", "Agree"], ["against", "Disagree"]] : fmt === "Steelman" ? [["for", "Really agrees"], ["against", "Really disagrees"]] : fmt === "Summarize" ? [["agree", "Agrees"], ["disagree", "Disagrees"]] : C.main.options.map(([k, label]) => [k, label]);
      list = doc.side && H[doc.side] ? [...H[doc.side], ...H.neutral] : H.neutral;
    }
    const i = Math.min(doc.hq, list.length - 1);
    return (
      <div className="part">
        <Ph title="Hot seat" />
        {sides && <div className="row">{sides.map(([k, label]) => <button key={k} type="button" className={`chip ${doc.side === k ? "on" : ""}`} onClick={() => patch({ side: k, hq: 0 })}>{label}</button>)}</div>}
        <div className="fu-wrap"><div className="stack pop" key={`${doc.side}-${i}`}><div className="icard"><p className="q">{list[i]}</p></div></div></div>
        <SpeechClock key={`hs${doc.side}${i}`} talk={30} label="30 seconds" />
        <StepNav i={i} n={list.length} onGo={(n) => patch({ hq: n })} />
      </div>
    );
  }

  /* ----- 5. Wrap-up ----- */
  function Sum() {
    const sums = SUMS[fmt] || SUMS.Debate;
    return (
      <div className="part">
        <Ph title="Sum it up" />
        <div className="lines">{doc.sum.map((t, i) => <div key={i} className="line"><i>{i + 1}</i><Editable className="ed" ph={sums[i]} value={t} onChange={(v) => patch((d) => { const s = [...d.sum]; s[i] = v; return { sum: s }; })} /></div>)}</div>
        {phrases.length > 0 && <div className="words small">{phrases.map((p) => <span key={p[1]} className="word">{p[1]}</span>)}</div>}
      </div>
    );
  }
  function Wrap() {
    return (
      <div className="part">
        <Ph title={fixes.length ? "Fix it together" : "Great job today!"} />
        {fixes.length > 0 && <div className="fixes">{fixes.map((f) => (
          <div key={f.id} className={`fx ${f.kind === "up" ? "up" : ""}`}><div className="fx-said">{f.said}</div>{f.better && <div className="fx-better"><Ms n="arrow_forward" />{f.better}</div>}</div>
        ))}</div>}
        <div className="sticky-wrap"><div className="sticky big"><small>At home · 2-3 minutes</small>{C.home}</div></div>
        {typeof window !== "undefined" && window.opener && <button type="button" className="go-mid" onClick={() => window.close()}><Ms n="done_all" />Finish and close</button>}
      </div>
    );
  }

  // More questions: one question per page, moved with Back / Next at the bottom.
  function MorePage() {
    const q = moreList[mi];
    if (!q) return null;
    return (
      <div className="part" key={`m${mi}`}>
        <div className="stack"><div className="icard pop"><small>More questions</small><p className="q">{q[0]}</p></div></div>
        <button type="button" className="phr-btn" aria-expanded={!!doc.mrev[mi]} onClick={() => patch((d) => ({ mrev: { ...d.mrev, [mi]: !d.mrev[mi] } }))}><Ms n={doc.mrev[mi] ? "visibility_off" : "visibility"} />{doc.mrev[mi] ? "Hide follow-up" : "Show follow-up"}</button>
        {doc.mrev[mi] && <div className="fu-wrap"><div className="stack fu pop"><div className="icard"><small>Follow-up</small><p className="q">{q[1]}</p></div></div></div>}
      </div>
    );
  }

  const VIEWS = { title: Title, spin: Spin, speech: Speech, compare: Compare, trick: Trick, sound: Sound, power: Power, review: Review, brief: Brief, debate: Debate, dilemma: Dilemma, choose: Choose, twist: Twist, problem: Problem, plan: Plan, data: DataTask, read: ReadIt, sumup: SumUp, respond: Respond, think: Think, steel: Steel, answer: Answer, hot: Hot, sum: Sum, wrap: Wrap };
  const View = VIEWS[stepKey];

  return (
    <div className="jt1 c1">
      <style>{CSS}</style>
      <div className="frame" style={{ transform: `translate(-50%, -50%) scale(${fitK})` }}>
      <header className="bar">
        <div className="mark-t"><b>Just Talk · {L.lv}</b><span>{kicker}</span></div>
        <div className="right">
          <nav className="pages" aria-label="Pages">
            <button type="button" className={`pg ${page === "lesson" ? "on" : ""}`} onClick={() => setPage("lesson")}>{isCheck ? "Check-in" : "Lesson"}</button>
            <button type="button" className={`pg ${page === "more" ? "on" : ""}`} onClick={() => setPage("more")}>More questions</button>
            {scratch.pages.map((id, i) => (
              <button type="button" key={id} className={`pg ${page === id ? "on" : ""}`} onClick={() => setPage(id)}>Page {i + 1}
                <span className="pg-x" role="button" aria-label={`Close page ${i + 1}`} onClick={(e) => { e.stopPropagation(); closePage(id); }}><Ms n="close" /></span>
              </button>
            ))}
            <button type="button" className="pg add" onClick={addPage} aria-label="Add a blank page" title="Add a blank page"><Ms n="add" /></button>
          </nav>
          <button type="button" className="tool fix" onClick={() => { setFixOpen(true); setTimeout(() => saidRef.current?.focus(), 200); }}><Ms n="edit_note" />Fix it <span className="badge">{fixes.length}</span></button>
        </div>
      </header>

        <div className="rail" role="toolbar" aria-label="Board tools">
          {[["move", "arrow_selector_tool", "Select"], ["pen", "stylus", "Pen"], ["text", "text_fields", "Text"], ["eraser", "ink_eraser", "Eraser"]].map(([id, ic, label]) => (
            <button type="button" key={id} className={`tl${tool === id ? " on" : ""}`} onClick={() => pickTool(id)}><Ms n={ic} />{label}</button>
          ))}
          <div className="inks">{INKS.map((c) => <button type="button" key={c} className={`dot${color === c ? " on" : ""}`} style={{ background: c }} aria-label="Ink color" onClick={() => { setColor(c); setTool("pen"); }} />)}</div>
          <hr />
          <button type="button" className={`tl${tool === "spot" ? " on" : ""}`} onClick={() => { if (tool === "spot") { setTool("move"); clearSpot(); } else setTool("spot"); }}><Ms n="highlight" />Spotlight</button>
          <div className="stamps">{STAMPS.map((st) => <button type="button" key={st[0]} className={`stmp${stamp?.[0] === st[0] ? " on" : ""}`} style={{ background: st[1] }} onClick={() => { setStamp(st); setTool("stamp"); }}>{st[0].replace(" point!", "!").replace(" phrase!", "!")}</button>)}</div>
          <hr />
          <label className="tl"><Ms n="add_photo_alternate" />Picture<input type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) addPicture(f); }} /></label>
          <button type="button" className="tl" onClick={() => setLayer((d) => ({ strokes: { ...(d.strokes || {}), [ak]: [] }, items: { ...(d.items || {}), [ak]: [] } }))}><Ms n="mop" />Clear</button>
        </div>

          <section ref={sheetRef} className={`sheet${free ? " free" : ""}`} onClick={onSheetClick} style={{ cursor: tool === "text" ? "text" : tool === "stamp" ? "copy" : tool === "spot" ? "zoom-in" : undefined }}>
            {free
              ? <div className="free-hint"><b>Page {scratch.pages.indexOf(page) + 1}</b></div>
              : <FitBox key={ak}><div className="lesson anim">{page === "more" ? MorePage() : View()}</div></FitBox>}
            <Ink strokes={pageStrokes} tool={tool} color={color} height={height} onStroke={(st) => setLayer((d) => ({ strokes: { ...(d.strokes || {}), [ak]: [...((d.strokes || {})[ak] || []), st] } }))} />
            <Items items={pageItems} tool={tool} onChange={setItems} />
          </section>

      {page === "more" && moreN > 0 && (
        <div className="present" aria-label="More questions">
          <button type="button" disabled={mi === 0} onClick={() => patch({ mi: mi - 1 })}><Ms n="chevron_left" />Back</button>
          <span className="st-name">{mi + 1} / {moreN}</span>
          <button type="button" className="next" disabled={mi >= moreN - 1} onClick={() => patch({ mi: mi + 1 })}>Next<Ms n="chevron_right" /></button>
        </div>
      )}
      {page === "lesson" && (
        <div className="present" aria-label="Lesson steps">
          <button type="button" disabled={step === 0} onClick={() => goStep(step - 1)}><Ms n="chevron_left" />Back</button>
          <span className="dots">{steps.map(([k, t], i) => <button key={k} type="button" className={i === step ? "cur" : i < step ? "on" : ""} title={t} aria-label={t} onClick={() => goStep(i)}>{i === step && <b>{t}</b>}</button>)}</span>
          <button type="button" className="next" disabled={step >= steps.length - 1} onClick={() => goStep(step + 1)}>{step >= steps.length - 1 ? "Done" : <>Next<Ms n="chevron_right" /></>}</button>
        </div>
      )}
      </div>

      {fixOpen && <div className="scrim" onClick={() => setFixOpen(false)} />}
      <aside className={`fixd ${fixOpen ? "open" : ""}`} aria-label="Fix it" aria-hidden={!fixOpen}>
        <div className="fixd-h"><h2>Fix it</h2><button type="button" onClick={() => setFixOpen(false)} aria-label="Close"><Ms n="close" /></button></div>
        <div className="fform">
          <label htmlFor="jtc-said">What they said</label>
          <textarea id="jtc-said" ref={saidRef} rows={2} value={fSaid} onChange={(e) => setFSaid(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); document.getElementById("jtc-better")?.focus(); } }} placeholder="It's very unique." />
          <label htmlFor="jtc-better">Better version (you can add it later)</label>
          <input id="jtc-better" value={fBetter} onChange={(e) => setFBetter(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addFix()} placeholder="It's truly one of a kind." />
          <div className="fadd">
            <div className="fseg"><button type="button" className={fKind === "fix" ? "on" : ""} onClick={() => setFKind("fix")}>Fix</button><button type="button" className={`up ${fKind === "up" ? "on" : ""}`} onClick={() => setFKind("up")}>Upgrade</button></div>
            <button type="button" className="add" onClick={addFix}><Ms n="add" />Add</button>
          </div>
        </div>
        <div className="flist">
          {fixes.length === 0 && <p className="flist-empty">Notes you add here show up in the wrap-up.</p>}
          {[...fixes].reverse().map((f) => (
            <div key={f.id} className={`fl ${f.kind === "up" ? "up" : "fx0"}`}>
              <b>{f.said}</b>
              <Editable className="fl-better" ph="add a better version" value={f.better || ""} onChange={(v) => patch((d) => ({ fixes: d.fixes.map((x) => (x.id === f.id ? { ...x, better: v } : x)) }))} />
              <button type="button" onClick={() => patch((d) => ({ fixes: d.fixes.filter((x) => x.id !== f.id) }))} aria-label="Delete"><Ms n="delete" /></button>
            </div>
          ))}
        </div>
      </aside>
    </div>
  );
}

const CSS = ONAIR_CSS + `
/* C1-C2: colors from the C1-C2 banner (plum main, deep plum, lavender stage, gold) */
.jt1.c1 { --stage: #EFEAF7; --ink: #241B33; --muted: #6E6480; --line: #DDD3EC; --soft: #F5F1FA; --red: #5B3F8C; --red-wash: #EEE8F6; --teal: #3E2A63; --teal-wash: #ECE6F5; --gold: #F2B93B; --gold-wash: #FFF4D6; --plum: #3E2A63; --plum-2: #5B3F8C; --plum-wash: #EEE8F6; --fold: #DCD2EA; --rule-line: #EEE8F5;
  background: radial-gradient(ellipse 60% 40% at 55% 12%, #FFFFFF 0%, rgba(255,255,255,0) 70%), radial-gradient(ellipse 40% 40% at 100% 100%, #DCCFF0 0%, rgba(220,207,240,0) 70%), var(--stage); background-attachment: fixed; }
.jt1.c1 .present { box-shadow: 0 12px 28px rgba(50,30,80,.3); }
.jt1 .rule.sound { border-top-color: var(--red); }
.jt1 .rule.sound small { color: var(--red); }
.jt1 .icard p.d.big { font-size: 24px; line-height: 1.4; }
.jt1 .modes { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
.jt1 .mode { display: inline-flex; align-items: center; gap: 6px; background: var(--card); border: 1px solid var(--line); border-radius: 10px; padding: 8px 13px 8px 10px; font-weight: 600; font-size: 13.5px; }
.jt1 .mode.on { background: var(--red); border-color: var(--red); color: #fff; }
.jt1 .mode .ms { font-size: 18px; }
.jt1 .wheel-zone { display: grid; justify-items: center; gap: 14px; }
.jt1 .wheel-box { position: relative; width: 300px; aspect-ratio: 1; max-width: 100%; container-type: inline-size; }
.jt1 .wheel { position: absolute; inset: 0; border-radius: 50%; box-shadow: 0 10px 26px rgba(50,30,80,.22), inset 0 0 0 6px #fff; }
/* each number turns back as much as the wheel turns, so it stays upright during and after a spin */
.jt1 .wheel.spinning, .jt1 .wheel.spinning span b { transition: transform 3s cubic-bezier(.12,.75,.1,1); }
.jt1 .wheel span { position: absolute; left: 50%; top: 50%; width: 0; height: 0; }
.jt1 .wheel span b { position: absolute; transform: translate(-50%, -50%); font-family: var(--disp); font-weight: 800; font-size: 24px; color: #fff; text-shadow: 0 1px 2px rgba(0,0,0,.25); }
.jt1 .wheel span b.used { opacity: .35; }
.jt1 .hub { position: absolute; left: 50%; top: 50%; width: 22%; aspect-ratio: 1; transform: translate(-50%, -50%); border-radius: 50%; background: #fff; display: grid; place-items: center; color: var(--red); box-shadow: 0 3px 10px rgba(0,0,0,.18); font-weight: 700; font-size: 13px; }
.jt1 .pointer { position: absolute; left: 50%; top: -8px; transform: translateX(-50%); width: 0; height: 0; border-left: 14px solid transparent; border-right: 14px solid transparent; border-top: 26px solid var(--gold); filter: drop-shadow(0 2px 2px rgba(0,0,0,.2)); z-index: 2; }
.jt1 .spin-btn { display: inline-flex; align-items: center; gap: 8px; background: var(--red); color: #fff; border-radius: 12px; padding: 11px 20px; font-weight: 600; font-size: 15px; }
.jt1 .spin-btn:disabled { opacity: .45; }
.jt1 .three { display: flex; gap: 10px; flex-wrap: wrap; justify-content: center; }
.jt1 .three .sticky.empty3 { color: var(--muted); border-left-color: var(--line); }
.jt1 .speak { display: grid; gap: 12px; justify-items: center; width: min(100%, 640px); justify-self: center; background: var(--card); border: 1px solid var(--line); border-radius: 14px; padding: 16px; }
.jt1 .speechclock { display: grid; justify-items: center; gap: 8px; }
.jt1 .clockbig { display: grid; justify-items: center; gap: 2px; }
.jt1 .clockbig b { font-family: var(--disp); font-weight: 800; font-size: 52px; line-height: 1; font-variant-numeric: tabular-nums; }
.jt1 .clockbig small { font-size: 12px; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; color: var(--muted); }
.jt1 .clockbig.think b { color: #C98A16; }
.jt1 .clockbig.talk b { color: var(--red); }
.jt1 .counter { font-family: var(--body); display: flex; align-items: center; gap: 10px; flex-wrap: wrap; justify-content: center; }
.jt1 .um { display: inline-flex; align-items: center; gap: 8px; background: var(--gold-wash); color: #7A5200; border-radius: 12px; padding: 9px 15px; font-weight: 700; font-size: 15px; }
.jt1 .um b { font-family: var(--disp); font-size: 28px; line-height: 1; min-width: 28px; text-align: center; font-variant-numeric: tabular-nums; }
.jt1 .mini { display: inline-flex; align-items: center; gap: 4px; background: var(--soft); border-radius: 9px; padding: 7px 11px; font-weight: 600; font-size: 13px; justify-self: center; }
.jt1 .upr { display: inline-flex; align-items: center; gap: 8px; background: var(--card); border: 1px solid var(--line); border-radius: 10px; padding: 8px 12px; font-weight: 600; font-size: 14px; text-align: left; }
.jt1 .upr .ms { color: var(--line); }
.jt1 .upr.on { background: var(--red-wash); border-color: var(--red); }
.jt1 .upr.on .ms { color: var(--red); }
.jt1 .compare { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; width: min(100%, 640px); justify-self: center; }
.jt1 .take { background: var(--card); border: 1px solid var(--line); border-radius: 12px; padding: 14px 16px; display: grid; gap: 6px; align-content: start; }
.jt1 .take small { font-size: 11.5px; font-weight: 700; letter-spacing: .1em; text-transform: uppercase; color: var(--muted); }
.jt1 .take .big { font-family: var(--disp); font-weight: 800; font-size: 34px; line-height: 1; }
.jt1 .take.two { border-top: 4px solid var(--red); }
.jt1 .take .muted { color: var(--muted); font-size: 13.5px; }
.jt1 .better { font-weight: 700; color: var(--red); font-size: 14px; }
.jt1 .phr { display: grid; gap: 12px; width: min(100%, 640px); justify-self: center; }
.jt1 .pgroup { display: grid; gap: 8px; }
.jt1 .pgroup > small { font-size: 11.5px; font-weight: 700; color: var(--red); letter-spacing: .12em; text-transform: uppercase; }
.jt1 .pgroup .words { justify-content: flex-start; }
.jt1 .wcard { background: var(--card); border-radius: 12px; padding: 18px 22px; box-shadow: 0 12px 26px rgba(50,30,80,.10); border-top: 8px solid var(--gold); width: min(100%, 640px); }
.jt1 .wbig { font-family: var(--disp); font-weight: 800; font-size: 28px; letter-spacing: -.02em; }
.jt1 .wcard .wex { color: var(--ink); font-size: 17px; }
.jt1 .round { display: inline-flex; align-items: center; gap: 6px; background: var(--red-wash); color: var(--red); border-radius: 8px; padding: 5px 10px; font-weight: 700; font-size: 13px; }
.jt1 .opts-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 10px; width: min(100%, 680px); justify-self: center; }
.jt1 .go-mid { justify-self: center; display: inline-flex; align-items: center; gap: 8px; background: var(--red); color: #fff; border-radius: 12px; padding: 12px 20px; font-family: var(--disp); font-weight: 700; font-size: 15px; }
.jt1 .text-card { width: min(100%, 680px); justify-self: center; background: var(--card); border: 1px solid var(--line); border-top: 8px solid var(--gold); border-radius: 12px; padding: 20px 24px; box-shadow: 0 12px 26px rgba(50,30,80,.08); }
.jt1 .text-card small { font-size: 11.5px; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; color: var(--muted); }
.jt1 .text-card h3 { margin: 6px 0 10px; font-family: var(--disp); font-weight: 800; font-size: 28px; letter-spacing: -.015em; line-height: 1.1; }
.jt1 .text-card p { margin: 0 0 12px; font-size: 18px; line-height: 1.6; }
.jt1 .text-card p:last-child { margin-bottom: 0; }
.jt1 .steel-list { margin: 0; padding-left: 20px; display: grid; gap: 6px; font-size: 16px; width: min(100%, 520px); }
.jt1 .limits { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
.jt1 .limits span { display: inline-flex; align-items: center; gap: 6px; background: var(--card); border: 1px solid var(--line); border-radius: 999px; padding: 6px 12px; font-weight: 600; font-size: 14px; }
.jt1 .limits .ms { font-size: 16px; color: var(--red); }
.jt1 .chart { width: min(100%, 680px); justify-self: center; background: var(--card); border: 1px solid var(--line); border-radius: 14px; padding: 14px 18px; display: grid; gap: 6px; }
.jt1 .chart h3 { margin: 0 0 4px; font-family: var(--disp); font-weight: 800; font-size: 20px; letter-spacing: -.01em; }
.jt1 .bar-row { display: grid; grid-template-columns: 110px minmax(0, 1fr) auto; gap: 10px; align-items: center; font-size: 15px; }
.jt1 .bl { font-weight: 600; }
.jt1 .track { height: 14px; background: var(--soft); border-radius: 99px; overflow: hidden; }
.jt1 .track i { display: block; height: 100%; background: linear-gradient(90deg, var(--red), #8C6BB8); border-radius: 99px; }
.jt1 .bv { font-variant-numeric: tabular-nums; font-weight: 700; font-size: 14px; white-space: nowrap; }
.jt1 .chart .note { margin: 4px 0 0; font-size: 14px; color: var(--ink); font-weight: 600; }
.jt1 .chart .src { margin: 0; font-size: 12.5px; color: var(--muted); display: flex; gap: 6px; align-items: flex-start; }
@media (max-width: 560px) { .jt1 .compare { grid-template-columns: 1fr; } .jt1 .bar-row { grid-template-columns: 80px minmax(0, 1fr) auto; } }
@media (prefers-reduced-motion: reduce) { .jt1 .wheel.spinning { transition: none; } }
`;

// Keyed by address, so each lesson always gets its own fresh board.
export default function JustTalkC1Board() {
  const { pathname } = useLocation();
  return <Board key={pathname} />;
}
