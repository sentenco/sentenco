import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { openCustomLessonPopup } from "./customLessonsRegistry";
import { lower } from "./atelierText.js";

// The Atelier: shared player for Omri's lessons (a fashion designer who lectures at university, B2+ to C1).
// Portrait pages dressed in fabric prints that are plain CSS, so no pictures are needed. Steps in every lesson:
// Sketch, Pattern, Cut, Fitting, Runway, Mirror. Its own look on purpose, not the Think Lab kit.
// A lesson passes `pages` ({ step, time, print, View }) and `script` (what the teacher says, page by page).
// The teacher script opens in a second window (#script) and follows the slides through a BroadcastChannel.
// Answers live in sessionStorage: a refresh keeps them, a newly opened lesson starts clean.

const BLANK = { page: 0, topic: "", print: "", notes: {}, fit: {}, first: {}, last: {}, goal: "", who: -1, seen: [] };

export const Band = ({ print, size = "" }) => <div className={`band pr ${print} ${size}`} />;

export function Page({ print, size, children }) {
  return <div>{print && <Band print={print} size={size} />}<div className="body">{children}</div></div>;
}

export function Timer({ seconds }) {
  const [left, setLeft] = useState(seconds);
  const [on, setOn] = useState(false);
  const end = useRef(0);
  useEffect(() => {
    if (!on) return undefined;
    const t = setInterval(() => {
      const l = Math.max(0, Math.round((end.current - Date.now()) / 1000));
      setLeft(l);
      if (!l) setOn(false);
    }, 200);
    return () => clearInterval(t);
  }, [on]);
  const toggle = () => { if (!on) end.current = Date.now() + left * 1000; setOn(!on); };
  const label = on ? "Pause" : !left ? "Time's up" : left < seconds ? "Continue" : "Start";
  return (
    <div className="row">
      <div className={`time${left ? "" : " z"}`}>{Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</div>
      <button type="button" className="btn on" onClick={toggle} disabled={!left}>{label}</button>
      <button type="button" className="btn" onClick={() => { setOn(false); setLeft(seconds); }}>Reset</button>
    </div>
  );
}

// One sentence at a time, with an answer to show or hide. items: [prompt, answer, print]
export function Reveals({ items, hint, label, size = "", big }) {
  const [i, setI] = useState(0);
  const [open, setOpen] = useState(false);
  const [q, a, print] = items[i];
  return (
    <Page print={print} size={size}>
      <p className="sub">{hint}</p>
      {big ? <h2>{q}</h2> : <p className="se">{q}</p>}
      {big && open && <h2 className="ans">{a}</h2>}
      <button type="button" className="btn" style={{ alignSelf: "flex-start" }} onClick={() => setOpen(!open)}>{open ? "Hide" : label}</button>
      {!big && open && <p className="se ans">{a}</p>}
      <div className="row end">
        {items.map((x, j) => (
          <button key={x[0]} type="button" className="btn" aria-pressed={j === i} aria-label={`Sentence ${j + 1}`} onClick={() => { setI(j); setOpen(false); }}>{j + 1}</button>
        ))}
      </div>
    </Page>
  );
}

export function Cover({ title, lesson, go }) {
  const script = () => openCustomLessonPopup(`${window.location.pathname}#script`, "atelierScript", 620, 860);
  return (
    <div className="pr gi cover">
      <div className="lab">
        <h1>{title}</h1>
        <p className="sub">The Atelier, lesson {lesson}</p>
        <button type="button" className="btn on" onClick={() => go(1)}>Start</button>
      </div>
      <button type="button" className="link scr" onClick={script}>Teacher script</button>
    </div>
  );
}

const SCORES = [["clear", "Clear", "A beginner could follow it"], ["vivid", "Vivid", "There was an image to remember"], ["structured", "Structured", "It had all the parts"], ["convincing", "Convincing", "The audience wanted more"]];

function Scale({ value, onPick, label }) {
  return (
    <div className="sc">
      {[1, 2, 3, 4, 5].map((v) => <button key={v} type="button" aria-label={`${label} ${v} of 5`} aria-pressed={value === v} onClick={() => onPick(v)}>{v}</button>)}
    </div>
  );
}

// The last page of every lesson: the same four scores for the first try and the lecture.
export function Mirror({ S, set, reset, next, homework }) {
  const [sure, setSure] = useState(false);
  const diff = SCORES.filter(([k]) => S.first[k] && S.last[k]).map(([k, n]) => [lower(n), S.last[k] - S.first[k]]).sort((a, b) => b[1] - a[1]);
  const top = diff[0]?.[1];
  let result = "";
  if (diff.length === 4) {
    if (top <= 0) result = "No change yet. Choose one goal and try again next lesson.";
    else if (diff[3][1] === top) result = `All four went up by ${top}.`;
    else result = `Biggest improvement: ${diff.filter((d) => d[1] === top).map((d) => d[0]).join(" and ")}, up ${top}.`;
  }
  return (
    <Page print="gi" size="thin">
      <h2>What changed?</h2>
      <p className="sub">Score your first try, then your lecture.</p>
      <div className="marks">
        <span className="e" /><span className="hd">Sketch</span><span className="hd">Runway</span>
        {SCORES.map(([k, n, d]) => [
          <b key={k}>{n}<small>{d}</small></b>,
          <Scale key={`${k}1`} label={`${n}, Sketch`} value={S.first[k]} onPick={(v) => set((s) => ({ first: { ...s.first, [k]: v } }))} />,
          <Scale key={`${k}2`} label={`${n}, Runway`} value={S.last[k]} onPick={(v) => set((s) => ({ last: { ...s.last, [k]: v } }))} />,
        ])}
      </div>
      {result && <p className="se lec ans">{result}</p>}
      <input type="text" maxLength={100} value={S.goal} placeholder="Next time, I want to..." aria-label="Your goal for next lesson" onChange={(e) => set({ goal: e.target.value })} />
      <p><b>Before Lesson {next}: </b>{homework}</p>
      <div className="row">
        <button type="button" className="btn on" onClick={() => window.close()}>Close lesson</button>
        <button type="button" className="link" style={{ marginLeft: 8 }} onClick={() => (sure ? reset() : setSure(true))}>{sure ? "Click again to clear everything" : "Clear all answers"}</button>
      </div>
    </Page>
  );
}

const typing = (e) => /INPUT|TEXTAREA/.test(e.target.tagName);

function Slides({ id, pages }) {
  const key = `atelier-${id}`;
  const [S, setS] = useState(() => {
    try { return { ...BLANK, ...JSON.parse(sessionStorage.getItem(key) || "{}") }; } catch { return BLANK; }
  });
  // patch is an object, or a function of the latest answers (so quick clicks never overwrite each other)
  const set = useCallback((patch) => setS((s) => ({ ...s, ...(typeof patch === "function" ? patch(s) : patch) })), []);
  const go = useCallback((i) => setS((s) => ({ ...s, page: Math.max(0, Math.min(pages.length - 1, i)) })), [pages.length]);
  const touch = useRef(null);

  useEffect(() => { try { sessionStorage.setItem(key, JSON.stringify(S)); } catch { /* private window: answers just aren't kept */ } }, [key, S]);

  // Tell the script window which page is open, and answer it when it asks.
  const { page, topic } = S;
  useEffect(() => {
    if (!window.BroadcastChannel) return undefined;
    const c = new BroadcastChannel(key);
    const tell = () => c.postMessage({ page, topic });
    c.onmessage = (e) => { if (e.data === "where") tell(); };
    tell();
    return () => c.close();
  }, [key, page, topic]);

  useEffect(() => {
    const onKey = (e) => {
      const d = { ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 }[e.key];
      if (!d || typing(e)) return;
      e.preventDefault();
      go(page + d);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, page]);

  const swipeEnd = (e) => {
    const t = e.changedTouches[0], a = touch.current;
    if (!a) return;
    const dx = t.clientX - a.x;
    if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(t.clientY - a.y)) go(page + (dx < 0 ? 1 : -1));
  };
  const { step, time, View } = pages[page];
  const mine = S.print || "gi";
  return (
    <main className="slides">
      <div
        className="page"
        onTouchStart={(e) => { touch.current = typing(e) ? null : { x: e.touches[0].clientX, y: e.touches[0].clientY }; }}
        onTouchEnd={swipeEnd}
      >
        <View key={page} S={S} set={set} go={go} mine={mine} reset={() => setS(BLANK)} />
      </div>
      <nav className="bar" aria-label="Pages">
        <p><b>{step}</b>{time || `${pages.length} pages, 25 min`}</p>
        <div className="sw">
          {pages.map((p, i) => (
            <button key={i} type="button" aria-label={`Page ${i + 1}, ${p.step}`} aria-current={i === page ? "page" : undefined} onClick={() => go(i)}>
              <i className={p.print === "mine" ? mine : p.print} />
            </button>
          ))}
        </div>
      </nav>
    </main>
  );
}

function Script({ id, pages, script }) {
  const [at, setAt] = useState({ page: 0, topic: "" });
  const now = useRef(null);
  useEffect(() => {
    if (!window.BroadcastChannel) return undefined;
    const c = new BroadcastChannel(`atelier-${id}`);
    c.onmessage = (e) => { if (e.data?.page >= 0) setAt(e.data); };
    c.postMessage("where");
    return () => c.close();
  }, [id]);
  useEffect(() => { if (at.page) now.current?.scrollIntoView({ block: "start" }); }, [at.page]);
  return (
    <main className="script">
      <h2>Teacher script</h2>
      <p className="sub">Keep this window for yourself and share the lesson window. The page you are on is outlined here as you teach.</p>
      {script.map(([title, lines], i) => (
        <section key={title} ref={i === at.page ? now : null} className={`sp${i === at.page ? " now" : ""}`}>
          <h3>{i + 1}. {title}<small>{pages[i].time}</small></h3>
          {lines.map(([who, text]) => (
            <p key={text} className={who === "Say" ? "s" : undefined}><b>{who}</b><span>{text.replace("{t}", lower(at.topic) || "your technique")}</span></p>
          ))}
        </section>
      ))}
    </main>
  );
}

export function AtelierPlayer({ id, title, pages, script }) {
  const isScript = useLocation().hash === "#script";
  useEffect(() => {
    const was = document.title;
    document.title = isScript ? `Script: ${title}` : title;
    return () => { document.title = was; };
  }, [isScript, title]);
  return (
    <div className="at">
      <style>{CSS}</style>
      {isScript ? <Script id={id} pages={pages} script={script} /> : <Slides id={id} pages={pages} />}
    </div>
  );
}

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600&family=Young+Serif&display=swap');
.at{color-scheme:light;--ink:#1c1b22;--mute:#5c5b66;--line:#d9d7df;--red:#C8402C;--w:min(100vw - 32px,max((100dvh - 84px)*.75,540px));--h:calc(100dvh - 84px);min-height:100dvh;width:100%;box-sizing:border-box;background:#EFEDF2;color:var(--ink);font:17px/1.45 Figtree,system-ui,sans-serif;letter-spacing:0;text-align:left;overflow-x:clip}
.at *{box-sizing:border-box;min-width:0}
.at [hidden]{display:none!important}
.at button,.at input,.at textarea{font:inherit;color:inherit}
.at button{cursor:pointer}
.at :focus-visible{outline:3px solid #2f5fd0;outline-offset:2px}
.at p,.at h1,.at h2,.at h3{margin:0;color:inherit;letter-spacing:0}
.at h1,.at h2,.at .se{font-family:"Young Serif",Georgia,serif;font-weight:400}
.at .pr{--u:1.3cqw}
.at .gi{background:linear-gradient(90deg,#2d6a4f8c 50%,#0000 0) 0 0/calc(var(--u)*10) calc(var(--u)*10),linear-gradient(#2d6a4f8c 50%,#0000 0) 0 0/calc(var(--u)*10) calc(var(--u)*10),#fff}
.at .st{background:repeating-linear-gradient(90deg,#E8604C 0 calc(var(--u)*4),#FFF3EE 0 calc(var(--u)*8))}
.at .pi{background:repeating-linear-gradient(90deg,#2F55B8 0 calc(var(--u)*.5),#E3EBFB 0 calc(var(--u)*4))}
.at .bi{background:repeating-linear-gradient(45deg,#F3C644 0 calc(var(--u)*3),#FFF8E0 0 calc(var(--u)*6))}
.at .la{background:repeating-linear-gradient(45deg,#8566B5 0 calc(var(--u)*.45),#0000 0 calc(var(--u)*4)),repeating-linear-gradient(-45deg,#8566B5 0 calc(var(--u)*.45),#0000 0 calc(var(--u)*4)),#EFE7F9}
.at .pl{background:repeating-linear-gradient(90deg,#DC8299 0,#FCE3E9 calc(var(--u)*4.4),#F1B3C2 calc(var(--u)*6))}
.at .do{background:radial-gradient(circle,#E8604C 27%,#0000 29%) 0 0/calc(var(--u)*6) calc(var(--u)*6),radial-gradient(circle,#E8604C 27%,#0000 29%) calc(var(--u)*3) calc(var(--u)*3)/calc(var(--u)*6) calc(var(--u)*6),#D3E2FA}
.at .dy{background:linear-gradient(#F4F8FF,#BBD0F1 32%,#6890D4 66%,#2B4A96)}
.at .ri{background:repeating-radial-gradient(circle at 50% 50%,#CC6A41 0 calc(var(--u)*2),#FBE6D8 0 calc(var(--u)*4))}
.at .ch{background:conic-gradient(#8C2F4A 25%,#F9D9E0 0 50%,#8C2F4A 0 75%,#F9D9E0 0) 0 0/calc(var(--u)*8) calc(var(--u)*8)}
.at .gr{background:linear-gradient(#2D6A4F 0 calc(var(--u)*.45),#0000 0) 0 0/calc(var(--u)*4) calc(var(--u)*4),linear-gradient(90deg,#2D6A4F 0 calc(var(--u)*.45),#0000 0) 0 0/calc(var(--u)*4) calc(var(--u)*4),#E6F3EC}
.at .slides{width:var(--w);margin:auto;padding-top:12px}
.at .page{width:100%;height:var(--h);background:#fff;container-type:inline-size;position:relative;overflow:hidden;box-shadow:0 2px 12px #1c1b2214}
.at .page>*{height:100%;display:flex;flex-direction:column;animation:at-in .25s ease-out}
@keyframes at-in{from{opacity:0}}
.at .band{flex:0 0 26%}
.at .band.big{flex-basis:44%}
.at .band.thin{flex-basis:11%}
.at .body{flex:1;overflow-y:auto;padding:clamp(18px,5.4cqw,38px) clamp(18px,7cqw,46px) clamp(16px,4cqw,28px);display:flex;flex-direction:column;gap:clamp(10px,2.4cqw,18px)}
.at h2{font-size:clamp(27px,6.9cqw,44px);line-height:1.12;text-wrap:balance}
.at .se{font-size:clamp(23px,5.9cqw,37px);line-height:1.28}
.at .lec{font-size:clamp(17px,3.65cqw,23px);line-height:1.5}
.at .sub{color:var(--mute);font-size:clamp(16px,3.1cqw,19px)}
.at .row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.at .end{margin-top:auto}
.at .btn{min-height:44px;border:1.5px solid var(--ink);border-radius:6px;background:#fff;padding:0 16px;font-weight:600}
.at .btn:hover{background:#f3f1f6}
.at .btn.on,.at .btn[aria-pressed=true]{background:var(--ink);color:#fff}
.at .btn:disabled{opacity:.4;cursor:default}
.at .link{border:0;background:none;padding:0;min-height:44px;font-weight:600;text-decoration:underline;text-underline-offset:4px;text-align:left}
.at .cover{position:relative;align-items:center;justify-content:center}
.at .lab{background:#fff;text-align:center;padding:7cqw 8cqw;width:68cqw}
.at h1{font-size:14.5cqw;line-height:1;margin-bottom:3cqw}
.at .lab .btn{margin-top:5cqw;min-width:130px}
.at .tiles{flex:1;min-height:0;display:grid;grid-template:repeat(3,minmax(84px,1fr))/1fr 1fr;gap:clamp(8px,2.2cqw,14px)}
.at .tiles button{border:0;background:none;padding:0;display:flex;flex-direction:column;gap:5px;text-align:left;font-weight:600;font-size:clamp(16px,3.1cqw,19px);line-height:1.25}
.at .tiles i{flex:1;width:100%;--u:1cqw}
.at .tiles button:hover i{outline:3px solid var(--ink)}
.at input[type=text],.at textarea{width:100%;border:1.5px solid var(--line);border-radius:6px;background:#fff;padding:9px 12px;font-size:17px}
.at textarea{resize:none;height:clamp(58px,13cqw,82px);display:block}
.at .time{font-family:"Young Serif",Georgia,serif;font-size:clamp(50px,13cqw,82px);line-height:1;font-variant-numeric:tabular-nums lining-nums;margin-right:8px}
.at .time.z{color:var(--red)}
.at .lec span{box-decoration-break:clone;-webkit-box-decoration-break:clone;padding:1px 2px}
.at .lec .hit{background:#F9DC83}
.at .ans{color:var(--red)}
.at .four{display:grid;grid-template-columns:1fr 1fr;gap:clamp(10px,2.6cqw,20px) clamp(12px,3cqw,22px)}
.at label{font-weight:600}
.at label small,.at .cue small{display:block;font-weight:400;font-size:15px;line-height:1.3;color:var(--mute)}
.at label small{margin-bottom:5px}
.at .fit{display:flex;gap:5px;margin-top:6px}
.at .fit button{flex:1 1 auto;min-height:44px;border:1.5px solid var(--line);border-radius:6px;background:#fff;padding:0 4px;font-size:14px;font-weight:600;white-space:nowrap}
.at .fit [aria-pressed=true]{background:var(--ink);border-color:var(--ink);color:#fff}
.at .cue{display:grid;grid-template-columns:1fr 1fr;gap:8px 20px;font-size:clamp(16px,3.2cqw,20px);font-weight:600;line-height:1.3}
.at .marks{display:grid;grid-template-columns:minmax(100px,1.05fr) 1fr 1fr;gap:8px clamp(8px,2.4cqw,16px);align-items:center}
.at .marks b{font-weight:600;line-height:1.2}
.at .marks small{display:block;font-weight:400;font-size:14px;line-height:1.25;color:var(--mute)}
.at .marks .hd{font-weight:600;font-size:15px;color:var(--mute)}
.at .sc{display:grid;grid-template-columns:repeat(5,1fr);gap:3px}
.at .sc button{height:44px;border:1.5px solid var(--line);border-radius:5px;background:#fff;padding:0;font-weight:600;font-size:16px}
.at .sc [aria-pressed=true]{background:var(--ink);border-color:var(--ink);color:#fff}
.at .bar{display:flex;align-items:center;gap:14px;height:66px}
.at .bar p{flex:0 0 auto;width:124px;line-height:1.2;font-size:15px;color:var(--mute)}
.at .bar p b{display:block;color:var(--ink);font-weight:600;font-size:16px}
.at .sw{flex:1;display:flex;gap:2px}
.at .sw button{flex:1;height:48px;border:0;background:none;padding:0;display:grid;place-items:center}
.at .sw i{width:min(100%,24px);height:24px;--u:1.6px;transition:height .15s}
.at .sw [aria-current] i{height:42px;width:min(100%,30px);outline:2px solid var(--ink);outline-offset:1px}
.at .script{max-width:760px;margin:auto;padding:28px 16px 80px}
.at .script h2{font-size:34px;margin-bottom:6px}
.at .sp{background:#fff;padding:18px 20px;margin-top:12px;scroll-margin-top:12px;border:3px solid #fff}
.at .sp.now{border-color:var(--ink)}
.at .sp h3{font-family:"Young Serif",Georgia,serif;font-weight:400;font-size:22px;margin-bottom:10px}
.at .sp h3 small{font:400 15px Figtree,sans-serif;color:var(--mute);margin-left:8px}
.at .sp p{display:grid;grid-template-columns:64px 1fr;gap:10px;margin-bottom:8px}
.at .sp p b{color:var(--red);font-weight:600}
.at .sp p.s span{font-weight:600}
@media(max-height:780px){
.at .band{flex-basis:18%}
.at .band.big{flex-basis:38%}
.at .band.thin{flex-basis:5%}
.at .body{padding-top:16px;padding-bottom:10px;gap:10px}
.at h2{font-size:clamp(25px,5.8cqw,36px)}
.at .lec{font-size:17px;line-height:1.42}
.at textarea{height:54px}
.at .marks{row-gap:4px}
.at .sc button,.at .fit button{height:38px;min-height:38px}
.at .marks small{line-height:1.15}
}
@media(max-width:560px){
.at{--w:100vw;--h:calc(100dvh - 92px)}
.at .slides{padding:0}
.at .page{box-shadow:none}
.at .bar{flex-direction:column;align-items:stretch;gap:0;height:92px;padding:6px 12px}
.at .bar p{width:auto;display:flex;gap:8px;align-items:baseline}
.at .sw{flex:none}
.at .marks{grid-template-columns:1fr 1fr;gap:4px 12px}
.at .marks b{grid-column:1/-1;margin-top:4px}
.at .marks small{display:inline;margin-left:6px}
.at .marks .e{display:none}
.at .lab{width:80cqw}
.at .fit{flex-wrap:wrap}
.at .sp p{grid-template-columns:1fr;gap:0}
}
@media(prefers-reduced-motion:reduce){
.at *{animation:none!important;transition:none!important}
}
.at .scr{position:absolute;bottom:4cqw;background:#fff;padding:0 14px;font-size:15px}
`;
