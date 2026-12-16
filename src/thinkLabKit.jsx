import { createContext, useContext, useEffect, useState } from "react";

// Think Lab: Eitan's conceptual lessons (clear right answers). Look = "Bubble Lab", chosen 2026-12-17:
// candy pastel gradient, glossy floating bubbles, puffy white "clay" cards, Fredoka.
// Every slide is ONE fixed 960x540 stage, scaled to fit the window (half screen = the same slide, smaller).
// Lessons pass an array of slide elements to <ThinkLabPlayer>; everything inside a slide is placed with
// absolute positions in the 960x540 frame. Keep slide content above y=480 (the bottom bar lives below).

export const TL = {
  plum: "#3B2A5A",
  soft: "#7A6A98",
  faint: "#A99CC4",
  pink: "#FFB8D6",
  blue: "#BFD3FF",
  yellow: "#FFE58F",
  mint: "#A6EBD2",
  lilac: "#D9CCFF",
  peach: "#FFCBA4",
  hot: "#FF7EB3",
  mist: "#EDE7F6",
};

// Page = 1 cm (38px) of background on every side of the slide. On the slide: the Sentenco logo bubble (before the top pill),
// side bubble arrows, a progress line along the bottom edge with the slide number, and a faint S watermark.
const PAD = 38;

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Fredoka:wght@400;500;600;700&display=swap');
.tl-root{position:fixed;inset:0;background:#EEE8F6;display:flex;align-items:center;justify-content:center;overflow:auto;padding:${PAD}px;font-family:Fredoka,'Baloo 2',system-ui,sans-serif;color:${TL.plum}}
.tl-frame{position:relative;overflow:hidden;border-radius:18px;box-shadow:0 14px 40px rgba(80,60,140,.16);margin:auto;flex:none}
/* Side bubble arrows, a progress line on the bottom edge, the slide number, a faint S watermark. */
.tl-arrow{position:absolute;top:247px;z-index:3;width:46px;height:46px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:26px;font-weight:600;line-height:1;cursor:pointer;
  background:radial-gradient(circle at 32% 28%,rgba(255,255,255,.95) 0 10%,transparent 11%),rgba(255,255,255,.75);backdrop-filter:blur(6px);
  box-shadow:inset -5px -6px 12px rgba(190,170,235,.45),0 10px 20px rgba(120,90,180,.18);transition:transform .15s}
.tl-arrow:hover{transform:scale(1.08)}
.tl-arrow.l{left:9px}.tl-arrow.r{right:9px}
.tl-arrow.off{visibility:hidden}
.tl-line{position:absolute;left:0;bottom:0;z-index:3;height:6px;background:linear-gradient(90deg,${TL.hot},#A98BFF);border-radius:0 999px 999px 0;transition:width .3s}
.tl-num{position:absolute;left:0;right:0;bottom:14px;z-index:3;text-align:center;font-weight:600;font-size:13px;color:#9C8DBA;pointer-events:none}
.tl-wm{position:absolute;right:-40px;bottom:-60px;width:300px;opacity:.07;pointer-events:none}
.tl-logo{width:40px;height:40px;flex:none;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;
  background:radial-gradient(circle at 32% 26%,#fff 0 9%,transparent 10%),#fff;box-shadow:inset -4px -5px 10px rgba(190,170,235,.5),0 8px 16px rgba(120,90,180,.16)}
.tl-logo img{height:22px;width:auto;display:block}
.tl-stage{position:absolute;left:0;top:0;width:960px;height:540px;transform-origin:0 0;overflow:hidden;
  background:linear-gradient(160deg,#FFE6F2 0%,#EAEFFF 50%,#E2FBF2 100%);color:${TL.plum};font-family:Fredoka,'Baloo 2',system-ui,sans-serif}
.tl-stage *{box-sizing:border-box}
.tl-a{position:absolute}
.tl-b{position:absolute;border-radius:50%;pointer-events:none;background:radial-gradient(circle at 32% 28%,rgba(255,255,255,.95) 0 9%,transparent 10%),var(--c);
  box-shadow:inset -10px -12px 22px rgba(0,0,0,.08),0 14px 26px rgba(120,90,180,.16)}
.tl-slide{position:absolute;inset:0;animation:tl-in .35s ease both}
@keyframes tl-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
.tl-pill{display:inline-flex;align-items:center;gap:8px;border-radius:999px;font-weight:600;font-size:16px;padding:9px 18px;background:${TL.mist};color:${TL.plum};
  box-shadow:inset -4px -5px 10px rgba(0,0,0,.07),0 8px 16px rgba(120,90,180,.14);white-space:nowrap}
.tl-stage h1,.tl-stage h2{font-family:Fredoka,'Baloo 2',system-ui,sans-serif;color:${TL.plum};margin:0}
.tl-h1{font-weight:700;font-size:76px;line-height:.98;margin:0;letter-spacing:-.01em;text-wrap:balance}
.tl-h2{font-weight:700;font-size:60px;line-height:1;margin:0;letter-spacing:-.01em}
.tl-sub{font-weight:500;font-size:21px;color:${TL.soft};line-height:1.35}
.tl-clay{background:#fff;border-radius:30px;box-shadow:10px 12px 28px rgba(140,110,200,.18),inset -6px -6px 14px rgba(210,200,245,.35),inset 6px 6px 14px #fff}
.tl-pop{display:inline-block;background:${TL.plum};color:#fff;border-radius:999px;padding:12px 24px;font-weight:600;font-size:19px;line-height:1.3}
.tl-ans{background:${TL.plum};color:#fff;border-radius:26px;padding:16px 24px;font-weight:500;font-size:19px;line-height:1.4;animation:tl-in .3s ease both}
.tl-ans b{font-weight:600;color:${TL.yellow}}
.tl-btn{font:inherit;border:0;cursor:pointer;color:${TL.plum}}
.tl-opt{display:flex;align-items:center;justify-content:center;text-align:center;border-radius:999px;font-weight:600;font-size:19px;height:58px;padding:0 16px;
  background:var(--c,#fff);box-shadow:inset -4px -5px 10px rgba(0,0,0,.08),0 8px 16px rgba(120,90,180,.14);transition:transform .15s,opacity .2s}
.tl-opt:hover{transform:translateY(-2px)}
.tl-opt.on{outline:5px solid #fff;box-shadow:0 0 0 9px ${TL.hot},0 12px 22px rgba(255,90,160,.3);transform:scale(1.04)}
.tl-opt.no{opacity:.4;text-decoration:line-through}
.tl-opt.no:hover{transform:none}
.tl-q{display:flex;align-items:center;gap:14px;width:100%;text-align:left;padding:9px 14px;border-radius:20px;background:transparent;font-weight:500;font-size:20px;line-height:1.3}
.tl-q.big{font-size:25px;font-weight:600;padding:16px 18px;gap:18px;line-height:1.3}
.tl-q.big .tl-n{width:40px;height:40px;font-size:17px}
.tl-q:hover{background:#F8F4FF}
.tl-q.on{background:#F1EBFF}
.tl-n{width:34px;height:34px;flex:none;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:15px;background:var(--c,#F1EBFF);color:${TL.plum};
  box-shadow:inset -3px -4px 8px rgba(0,0,0,.07)}
.tl-flip{position:absolute;perspective:1200px}
.tl-flip .in{position:relative;width:100%;height:100%;transition:transform .7s;transform-style:preserve-3d}
.tl-flip.open .in{transform:rotateY(180deg)}
.tl-face{position:absolute;inset:0;backface-visibility:hidden;border-radius:30px;padding:24px 34px;display:flex;flex-direction:column;justify-content:center;gap:10px;text-align:center}
.tl-face small{font-size:14px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:${TL.soft}}
.tl-face div{font-size:27px;font-weight:600;line-height:1.3}
.tl-face.back{transform:rotateY(180deg);background:${TL.plum};color:#fff}
.tl-face.back small{color:${TL.pink}}
.tl-pic{position:absolute;border-radius:50%;overflow:hidden;background:#fff;padding:0;border:8px solid #fff;
  box-shadow:10px 12px 28px rgba(140,110,200,.2),inset 0 0 0 1px rgba(0,0,0,.03)}
.tl-pic img{width:100%;height:100%;object-fit:cover;display:block}
.tl-pic.zoomable{cursor:zoom-in}
.tl-slot{width:100%;height:100%;border-radius:50%;border:3px dashed #D6CCEE;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;
  color:${TL.faint};font-weight:600;font-size:13px;text-align:center;padding:24px;background:rgba(255,255,255,.6)}
.tl-zoom{position:fixed;inset:0;z-index:50;background:rgba(59,42,90,.55);display:flex;align-items:center;justify-content:center;cursor:zoom-out;padding:4vmin}
.tl-zoom img{max-width:100%;max-height:100%;border-radius:28px;border:10px solid #fff;box-shadow:0 20px 60px rgba(0,0,0,.3);background:#fff}
`;

// Glossy bubbles. Four layouts that keep clear of the content column and the bottom-right buttons.
const BUBBLE_SETS = [
  [[884, 330, 130, TL.pink], [912, 120, 40, TL.yellow], [-55, 330, 120, TL.blue]],
  [[-55, 90, 110, TL.mint], [892, 340, 84, TL.lilac], [-18, 430, 46, TL.yellow]],
  [[886, 80, 112, TL.blue], [-45, 340, 96, TL.peach], [924, 420, 36, TL.pink]],
  [[-48, 90, 120, TL.yellow], [892, 330, 92, TL.mint], [-16, 440, 50, TL.lilac]],
];

// The Sentenco S in its own little bubble. Lessons put it just before the top pill of every slide.
export const Logo = () => <span className="tl-logo"><img src="/logo-sentenco.png" alt="Sentenco" /></span>;

export function Bubbles({ list }) {
  return list.map(([x, y, s, c], i) => (
    <div key={i} className="tl-b" style={{ left: x, top: y, width: s, height: s, "--c": c }} />
  ));
}

export const At = ({ x, y, w, h, style, className = "", children }) => (
  <div className={`tl-a ${className}`} style={{ left: x, top: y, width: w, height: h, ...style }}>{children}</div>
);

export const Pill = ({ c, style, children }) => (
  <span className="tl-pill" style={{ background: c, ...style }}>{children}</span>
);

const ZoomCtx = createContext(() => {});

// A round picture. While the file is missing it shows a labelled slot; once it exists it opens big on click.
export function Pic({ src, label, x, y, size = 250 }) {
  const zoom = useContext(ZoomCtx);
  const [ok, setOk] = useState(true);
  useEffect(() => setOk(true), [src]);
  return (
    <button
      type="button"
      className={`tl-btn tl-pic ${ok ? "zoomable" : ""}`}
      style={{ left: x, top: y, width: size, height: size }}
      onClick={() => ok && zoom(src)}
      aria-label={label}
    >
      {ok ? (
        <img src={src} alt={label} onError={() => setOk(false)} />
      ) : (
        <div className="tl-slot"><span>PICTURE</span><span>{label}</span></div>
      )}
    </button>
  );
}

// Questions with model answers: tap a question and its answer appears in the plum box below the list.
export function Reveal({ items, x = 64, y = 100, w = 832, ansY, color, big }) {
  const [open, setOpen] = useState(-1);
  return (
    <>
      <At x={x} y={y} w={w} className="tl-clay" style={{ padding: "12px 12px" }}>
        {items.map(([q], i) => (
          <button key={i} type="button" className={`tl-btn tl-q ${big ? "big" : ""} ${open === i ? "on" : ""}`} onClick={() => setOpen(open === i ? -1 : i)}>
            <span className="tl-n" style={{ "--c": color }}>{i + 1}</span>
            <span>{q}</span>
          </button>
        ))}
      </At>
      {open >= 0 && (
        <At x={x} y={ansY} w={w} key={open}>
          <div className="tl-ans">{items[open][1]}</div>
        </At>
      )}
    </>
  );
}

// One "Model answer" button that shows a single answer.
export function OneAnswer({ x, y, w = 832, label = "Model answer", children }) {
  const [on, setOn] = useState(false);
  return (
    <At x={x} y={y} w={w}>
      {on ? (
        <div className="tl-ans" style={{ cursor: "pointer" }} onClick={() => setOn(false)}>{children}</div>
      ) : (
        <button type="button" className="tl-btn tl-pill" style={{ cursor: "pointer" }} onClick={() => setOn(true)}>{label}</button>
      )}
    </At>
  );
}

// Multiple choice. Wrong picks fade and cross out (try again); the right pick glows and shows the reason.
export function Choice({ options, correct, why, x = 64, y, w = 832, cols, gap = 14, popY, popX, popW }) {
  const [picked, setPicked] = useState([]);
  const solved = picked.includes(correct);
  const n = cols || options.length;
  return (
    <>
      <At x={x} y={y} w={w} style={{ display: "grid", gridTemplateColumns: `repeat(${n}, 1fr)`, gap }}>
        {options.map(([label, c], i) => {
          const state = picked.includes(i) ? (i === correct ? "on" : "no") : "";
          return (
            <button
              key={i}
              type="button"
              className={`tl-btn tl-opt ${state}`}
              style={{ "--c": c }}
              disabled={solved}
              onClick={() => setPicked((p) => (p.includes(i) ? p : [...p, i]))}
            >
              {label}
            </button>
          );
        })}
      </At>
      {solved && (
        <At x={popX ?? x} y={popY} w={popW ?? w}>
          <div className="tl-ans">{why}</div>
        </At>
      )}
    </>
  );
}

// Fill the gap: each blank opens to its answer on click.
export function GapLines({ rows, x = 64, y = 100, w = 832 }) {
  const [open, setOpen] = useState([]);
  return (
    <At x={x} y={y} w={w} className="tl-clay" style={{ padding: "14px 22px" }}>
      {rows.map(([start, answer, c], i) => {
        const on = open.includes(i);
        return (
          <div key={i} style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "6px 10px", padding: "7px 0", fontSize: 18, fontWeight: 500, lineHeight: 1.3 }}>
            <span className="tl-n" style={{ "--c": c, width: 30, height: 30, fontSize: 14 }}>{i + 1}</span>
            <span>{start}</span>
            <button
              type="button"
              className="tl-btn"
              onClick={() => setOpen((o) => (o.includes(i) ? o.filter((k) => k !== i) : [...o, i]))}
              style={on
                ? { background: c, borderRadius: 999, padding: "3px 12px", fontWeight: 600, fontSize: 17 }
                : { minWidth: 220, height: 30, borderRadius: 999, border: "2.5px dashed #D6CCEE", background: "rgba(255,255,255,.7)" }}
            >
              {on ? answer : ""}
            </button>
          </div>
        );
      })}
    </At>
  );
}

// The slide stays 960x540 (text never grows). It only shrinks when the window is too small to show it whole.
function useFit() {
  const [k, setK] = useState(1);
  useEffect(() => {
    const fit = () => {
      const W = window.innerWidth - PAD * 2;
      const H = window.innerHeight - PAD * 2;
      setK(Math.min(1, W / 960, H / 540));
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);
  return k;
}

export function ThinkLabPlayer({ title, slides }) {
  const [i, setI] = useState(0);
  const [zoom, setZoom] = useState(null);
  const k = useFit();
  const n = slides.length;

  useEffect(() => { document.title = `Think Lab · ${title}`; }, [title]);
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") setZoom(null);
      if (zoom) return;
      if (e.key === "ArrowRight" || e.key === "PageDown") setI((v) => Math.min(n - 1, v + 1));
      if (e.key === "ArrowLeft" || e.key === "PageUp") setI((v) => Math.max(0, v - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [n, zoom]);

  return (
    <ZoomCtx.Provider value={setZoom}>
      <div className="tl-root">
        <style>{CSS}</style>
        <div className="tl-frame" style={{ width: 960 * k, height: 540 * k }}>
          <div className="tl-stage" style={{ transform: `scale(${k})` }}>
            <img className="tl-wm" src="/logo-sentenco.png" alt="" />
            <Bubbles list={BUBBLE_SETS[i % BUBBLE_SETS.length]} />
            <div className="tl-slide" key={i}>{slides[i]}</div>
            <button type="button" className={`tl-btn tl-arrow l ${i === 0 ? "off" : ""}`} onClick={() => setI(Math.max(0, i - 1))} aria-label="Previous slide">‹</button>
            {i === n - 1
              ? <button type="button" className="tl-btn tl-arrow r" style={{ fontSize: 20 }} onClick={() => window.close()} aria-label="Close lesson">✕</button>
              : <button type="button" className="tl-btn tl-arrow r" onClick={() => setI(i + 1)} aria-label="Next slide">›</button>}
            <div className="tl-line" style={{ width: `${((i + 1) / n) * 100}%` }} />
            <div className="tl-num">{i + 1} / {n}</div>
          </div>
        </div>
        {zoom && (
          <div className="tl-zoom" onClick={() => setZoom(null)}>
            <img src={zoom} alt="" />
          </div>
        )}
      </div>
    </ZoomCtx.Provider>
  );
}
