import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { COLORS, DRAWS, POINTERS, SHAPES, STAMPS, STEPS, WIDTHS } from "./inkEngine.js";

// The writing tools of the Just Talk Boards (A1-A2, B1-B2 and C1-C2), the same as the Sentenco Player's:
// useInk (useInk.js) makes the tools for one board, InkRail is the bar on the left and InkLayer is the canvas on the sheet.
// The drawing itself is in inkEngine.js. The menus and the bar over what you chose open over the board, at full size.

const Ms = ({ n }) => <span className={`ms${/^(star|favorite)$/.test(n) ? " fill" : ""}`} aria-hidden="true">{n}</span>;
const iconOf = (list, k) => (list.find((x) => x[0] === k) || list[0])[2];

// pageKey: the slide on screen. Each slide keeps its own writing.
export function InkLayer({ ink, height, pageKey }) {
  const ref = useRef(null);
  const { api } = ink;
  useEffect(() => api.attach(ref.current), [api]);
  useEffect(() => { api.setKey(pageKey); }, [api, pageKey]);
  useEffect(() => { api.resize(); }, [api, height]);
  return <canvas ref={ref} className="ink" style={{ height }} />;
}

export function InkRail({ ink, onPicture }) {
  const { api, s, badges, accent } = ink;
  const [menu, setMenu] = useState(null);
  const menuRef = useRef(null);
  const setBar = useCallback((el) => api.setBar(el), [api]);
  const open = (m, e) => setMenu(menu?.m === m ? null : { m, el: e.currentTarget });
  const close = () => setMenu(null);

  // A menu opens beside its button and closes when you press anywhere else.
  useLayoutEffect(() => {
    const el = menuRef.current;
    if (!menu || !el) return;
    const a = menu.el.getBoundingClientRect(), w = el.offsetWidth, h = el.offsetHeight;
    let left = a.right + 10;
    if (left + w > innerWidth - 8) left = Math.max(8, a.left - w - 10);
    el.style.left = left + "px";
    el.style.top = Math.max(8, Math.min(innerHeight - h - 8, a.top + a.height / 2 - h / 2)) + "px";
  });
  useEffect(() => {
    if (!menu) return undefined;
    const down = (e) => { if (!e.target.closest?.(".ink-menu") && !menu.el.contains(e.target)) close(); };
    const key = (e) => { if (e.key === "Escape") close(); };
    window.addEventListener("pointerdown", down, true);
    window.addEventListener("keydown", key, true);
    window.addEventListener("blur", close);
    return () => { window.removeEventListener("pointerdown", down, true); window.removeEventListener("keydown", key, true); window.removeEventListener("blur", close); };
  }, [menu]);

  const t = s.tool;
  const tl = (on, icon, label, onClick, extra = {}) => (
    <button type="button" className={`tl${on ? " on" : ""}${extra.mn ? " mn" : ""}`} aria-pressed={on} aria-expanded={extra.mn ? menu?.m === extra.mn : undefined} title={extra.tip || label} onClick={onClick}>
      {extra.dot ? <span className="ink-fdot" style={{ "--c": extra.dot }} aria-hidden="true" /> : <Ms n={icon} />}{label}
    </button>
  );
  const pick = (fn) => () => { fn(); close(); };
  const row = (icon, label, on, fn, cls = "") => <button type="button" className={`row ${cls}`} aria-pressed={!!on} onClick={fn}><Ms n={icon} /><span>{label}</span></button>;
  const tile = (icon, label, on, fn, color) => <button type="button" className="tile" aria-pressed={!!on} title={label} aria-label={label} style={color ? { color } : undefined} onClick={fn}><Ms n={icon} /></button>;
  const seg = (prop, vals, cur) => (
    <div className="seg">{["Small", "Medium", "Big"].map((n, i) => <button type="button" key={n} aria-pressed={cur === vals[i]} onClick={() => api.size(prop, vals[i])}>{n}</button>)}</div>
  );

  function body(m) {
    if (m === "draw") return DRAWS.map(([k, n, i]) => <div key={k}>{row(i, n, t === k, pick(() => api.tool(k)))}</div>);
    if (m === "shape") return <>
      <div className="tiles">{SHAPES.map(([k, n, i]) => <span key={k}>{tile(i, n, t === "shape" && s.shape === k, pick(() => api.pick("shape", k)))}</span>)}</div>
      <hr />{row("crop_square", "Filled shapes", s.fill, () => api.toggle("fill"))}
    </>;
    if (m === "stamp") return <>
      <div className="tiles">{STAMPS.map(([k, n, i, c]) => <span key={k}>{tile(i, n, t === "stamp" && s.stamp === k, pick(() => api.pick("stamp", k)), c)}</span>)}</div>
      {badges.length > 0 && <><hr />{badges.map((b) => <button type="button" key={b[0]} className="badge-row" aria-pressed={t === "badge" && s.badge?.[0] === b[0]} onClick={pick(() => api.pick("badge", b))}><span style={{ background: b[1] }}>{b[0]}</span></button>)}</>}
    </>;
    if (m === "point") return POINTERS.map(([k, n, i]) => <div key={k}>{row(i, n, t === k, pick(() => api.tool(k)))}</div>);
    if (m === "clr") return <>
      {row("delete_sweep", "Clear this slide", false, pick(() => api.wipe(false)))}
      {row("delete_forever", "Clear all slides", false, pick(() => api.wipe(true)), "red")}
    </>;
    // Color and size: for what you chose, or else for the tool in your hand.
    const f = s.kind, now = s.sel ? s.selColor : s.fmt;
    return <>
      {(s.sel || f !== "stamp") && <h4>Color</h4>}
      {(s.sel || f !== "stamp") && <div className="cols">{COLORS.map(([n, c]) => <button type="button" key={c} className="c" style={{ "--c": c }} title={n} aria-label={n} aria-pressed={now === c} onClick={() => api.color(c)} />)}</div>}
      {!s.sel && WIDTHS[f] && <><h4>Thickness</h4><div className="thick"><input type="range" min={WIDTHS[f][0]} max={WIDTHS[f][1]} step=".5" value={s.width[f]} aria-label="Thickness" onChange={(e) => api.width(+e.target.value)} /><u style={{ "--w": s.width[f] }} /></div></>}
      {!s.sel && f === "text" && <><h4>Text size</h4>{seg("tsize", STEPS.text, s.tsize)}{row("format_bold", "Bold", s.bold, () => api.toggle("bold"))}</>}
      {!s.sel && f === "stamp" && <><h4>Stamp size</h4>{seg("ssize", STEPS.stamp, s.ssize)}</>}
    </>;
  }
  const drawOn = t === "pen" || t === "mark", pointOn = t === "laser" || t === "spot" || t === "focus";
  const stampIcon = t === "badge" ? "verified" : iconOf(STAMPS, s.stamp);
  return (
    <>
      <style>{INK_CSS}</style>
      {tl(t === "hand", "arrow_selector_tool", "Select", () => { close(); api.tool("hand"); }, { tip: "Select (V)" })}
      {tl(t === "text", "title", "Text", () => { close(); api.tool("text"); }, { tip: "Text (T)" })}
      {tl(drawOn, iconOf(DRAWS, s.draw), "Draw", (e) => { if (menu?.m !== "draw") api.tool(s.draw); open("draw", e); }, { mn: "draw", tip: "Draw (P)" })}
      {tl(t === "shape", iconOf(SHAPES, s.shape), "Shapes", (e) => { if (menu?.m !== "shape") api.tool("shape"); open("shape", e); }, { mn: "shape", tip: "Shapes (S)" })}
      {tl(t === "stamp" || t === "badge", stampIcon, "Stamps", (e) => { if (menu?.m !== "stamp") api.tool(t === "badge" && s.badge ? "badge" : "stamp"); open("stamp", e); }, { mn: "stamp" })}
      {tl(pointOn, iconOf(POINTERS, s.point), "Pointer", (e) => { if (menu?.m !== "point") api.tool(s.point); open("point", e); }, { mn: "point", tip: "Pointer (L)" })}
      {tl(t === "erase", "ink_eraser", "Eraser", () => { close(); api.tool("erase"); }, { tip: "Eraser (E)" })}
      <hr />
      {tl(false, "", "Color", (e) => open("fmt", e), { mn: "fmt", dot: s.sel ? s.selColor || s.fmt : s.kind === "stamp" ? STAMPS.find((x) => x[0] === s.stamp)?.[3] : s.fmt, tip: "Color and size" })}
      <label className="tl" title="Add a picture"><Ms n="add_photo_alternate" />Picture<input type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) onPicture(f); }} /></label>
      <hr />
      <div className="ink-ur">
        <button type="button" className="tl" disabled={!s.undo} onClick={api.undo} title="Undo" aria-label="Undo"><Ms n="undo" /></button>
        <button type="button" className="tl" disabled={!s.redo} onClick={api.redo} title="Redo" aria-label="Redo"><Ms n="redo" /></button>
      </div>
      {tl(false, "delete_sweep", "Clear", (e) => open("clr", e), { mn: "clr" })}
      {menu && createPortal(<div ref={menuRef} className={`ink-menu${menu.m === "fmt" ? " fmt" : ""}`} role="dialog" aria-label="Tool options" style={{ "--icon": accent }}>{body(menu.m)}</div>, document.body)}
      {createPortal(
        <div ref={setBar} className="ink-sel" role="toolbar" aria-label="What you chose" style={{ "--icon": accent }}>
          {s.selPaint && <>
            {COLORS.filter((c) => /Navy|Red|Yellow|Green|Blue/.test(c[0])).map(([n, c]) => <button type="button" key={c} className="c" style={{ "--c": c }} title={n} aria-label={n} aria-pressed={s.selColor === c} onClick={() => api.recolor(c)} />)}
            <hr />
          </>}
          {s.selSize && <button type="button" title="Thinner or thicker" aria-label="Thinner or thicker" onClick={api.reweigh}><Ms n="line_weight" /></button>}
          <button type="button" title="Copy (Ctrl D)" aria-label="Copy" onClick={api.dupSel}><Ms n="content_copy" /></button>
          <button type="button" title="Bring to front" aria-label="Bring to front" onClick={api.frontSel}><Ms n="flip_to_front" /></button>
          <button type="button" className="red" title="Delete" aria-label="Delete" onClick={api.delSel}><Ms n="delete" /></button>
        </div>, document.body)}
    </>
  );
}

// The menus and the bar over what you chose sit outside the board, so they are styled here.
const INK_CSS = `
.rail .tl.mn { position: relative; }
.rail .tl.mn::after { content: ""; position: absolute; right: 5px; bottom: 5px; border: 3.5px solid transparent; border-right-color: currentColor; border-bottom-color: currentColor; opacity: .55; }
.rail .tl:disabled { opacity: .35; cursor: default; background: none; }
.rail .ink-fdot { width: 20px; height: 20px; border-radius: 50%; background: var(--c); box-shadow: inset 0 0 0 1.5px rgba(27,42,74,.18); }
.rail .ink-ur { display: grid; grid-template-columns: 1fr 1fr; gap: 1px; }
.rail .ink-ur .tl { padding: 7px 0; }
.ink { touch-action: none; }
[data-ink=focus] { cursor: zoom-in; }
[data-ink=laser], [data-ink=laser] *, [data-ink=spot], [data-ink=spot] * { cursor: none !important; }
[data-ink=pen] .ink, [data-ink=mark] .ink, [data-ink=shape] .ink { cursor: crosshair; }
[data-ink=text] .ink { cursor: text; }
[data-ink=stamp] .ink, [data-ink=badge] .ink { cursor: copy; }
[data-ink=erase] .ink { cursor: cell; }
.ink-ed { position: absolute; z-index: 7; margin: 0; padding: 0; border: 0; outline: 1.5px dashed #2563EB; outline-offset: 4px; background: transparent; resize: none; overflow: hidden; line-height: 1.3; white-space: pre; }
.ink-menu, .ink-sel { position: fixed; z-index: 1000; font-family: 'Outfit', system-ui, sans-serif; color: #1B2A4A; background: #fff; box-shadow: 0 1px 2px #1b2a4a14, 0 12px 36px #1b2a4a2e; }
.ink-menu .ms, .ink-sel .ms { font-family: 'Material Symbols Rounded'; font-weight: normal; font-style: normal; line-height: 1; white-space: nowrap; direction: ltr; display: inline-block; -webkit-font-smoothing: antialiased; font-variation-settings: 'FILL' 0; }
.ink-menu .ms.fill { font-variation-settings: 'FILL' 1; }
.ink-menu button, .ink-sel button { font: inherit; color: inherit; background: none; border: 0; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; padding: 0; }
.ink-menu { display: grid; gap: 2px; padding: 8px; border-radius: 18px; min-width: 200px; max-width: calc(100vw - 16px); }
.ink-menu.fmt { width: 252px; padding: 6px 14px 14px; box-sizing: border-box; }
.ink-menu .row { justify-content: flex-start; gap: 12px; height: 42px; padding: 0 16px 0 10px; border-radius: 12px; font-size: 15px; font-weight: 600; width: 100%; }
.ink-menu .row .ms { font-size: 22px; color: var(--icon); }
.ink-menu :is(.row, .tile, .badge-row):hover { background: #F1F3F8; }
.ink-menu :is(.row, .tile, .badge-row)[aria-pressed=true] { background: #F1F3F8; box-shadow: inset 0 0 0 1.5px var(--icon); }
.ink-menu .row.red, .ink-menu .row.red .ms { color: #C8321F; }
.ink-menu .tiles { display: flex; gap: 2px; }
.ink-menu .tile { width: 44px; height: 44px; border-radius: 12px; }
.ink-menu .tile .ms { font-size: 26px; }
.ink-menu .badge-row { width: 100%; height: 44px; border-radius: 12px; justify-content: flex-start; padding: 0 10px; }
.ink-menu .badge-row span { color: #fff; font-weight: 700; font-size: 14px; padding: 6px 14px; border-radius: 999px; }
.ink-menu hr { border: 0; height: 1px; background: #1b2a4a1a; margin: 4px 2px; }
.ink-menu h4 { margin: 10px 2px 8px; font-size: 12px; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; color: #6B7590; }
.ink-menu .cols { display: grid; grid-template-columns: repeat(6, 1fr); gap: 4px 2px; justify-items: center; }
.ink-menu .c, .ink-sel .c { width: 34px; height: 34px; border-radius: 50%; }
.ink-menu .c::before, .ink-sel .c::before { content: ""; width: 24px; height: 24px; border-radius: 50%; background: var(--c); box-shadow: inset 0 0 0 1.5px rgba(27,42,74,.16); }
.ink-menu .c[aria-pressed=true], .ink-sel .c[aria-pressed=true] { box-shadow: inset 0 0 0 2px #1B2A4A; }
.ink-menu .thick { display: flex; align-items: center; gap: 12px; }
.ink-menu input[type=range] { flex: 1; accent-color: var(--icon); margin: 0; height: 28px; }
.ink-menu .thick u { width: 28px; display: grid; place-items: center; }
.ink-menu .thick u::before { content: ""; width: min(28px, calc(var(--w) * 1px + 2px)); height: min(28px, calc(var(--w) * 1px + 2px)); border-radius: 50%; background: #1B2A4A; }
.ink-menu .seg { display: flex; background: #F1F3F8; border-radius: 12px; padding: 3px; gap: 2px; margin-bottom: 6px; }
.ink-menu .seg button { flex: 1; height: 34px; border-radius: 9px; font-size: 14px; font-weight: 600; }
.ink-menu .seg [aria-pressed=true] { background: #fff; box-shadow: 0 1px 3px #1b2a4a26; }
.ink-sel { display: flex; align-items: center; gap: 1px; padding: 4px 6px; border-radius: 99px; }
.ink-sel[hidden] { display: none; }
.ink-sel button { width: 36px; height: 36px; border-radius: 50%; }
.ink-sel button:hover { background: #F1F3F8; }
.ink-sel .ms { font-size: 21px; }
.ink-sel .c { width: 30px; height: 30px; }
.ink-sel .c::before { width: 20px; height: 20px; }
.ink-sel hr { width: 1px; height: 20px; border: 0; background: #1b2a4a24; margin: 0 4px; }
.ink-sel .red { color: #C8321F; }
`;
