// The writing tools of the Just Talk Boards, the same as the Sentenco Player's (pdfBoard.js):
// Select picks up anything you wrote (a handwritten word moves as one piece), drag to move, corners to resize;
// pen and highlighter, shapes, stamps, text, pictures, a laser pointer and a spotlight, an eraser, undo and Clear.
// Everything is measured in board pixels and drawn on one canvas. Each slide (a key) has its own writing and its own undo.
// Nothing is saved: the board starts clean every time it opens.

export const COLORS = [["Navy", "#1B2A4A"], ["Black", "#000000"], ["White", "#FFFFFF"], ["Gray", "#8A8FA8"], ["Red", "#E0362C"], ["Orange", "#FF7A2F"], ["Yellow", "#FFD400"], ["Green", "#16803C"], ["Teal", "#14A3A3"], ["Blue", "#2563EB"], ["Purple", "#7C4DDB"], ["Pink", "#E0458F"]];
// The thickness slider goes from the first to the second number. STEPS are Small, Medium and Big.
export const WIDTHS = { pen: [1, 16], mark: [6, 48], shape: [1, 16] };
export const STEPS = { pen: [2, 4, 8], mark: [12, 20, 32], shape: [2, 4, 7], text: [18, 26, 40], stamp: [28, 40, 60], badge: [13, 18, 26] };
export const DRAWS = [["pen", "Pen", "edit"], ["mark", "Highlighter", "ink_highlighter"]];
export const SHAPES = [["line", "Line", "horizontal_rule"], ["arrow", "Arrow", "arrow_right_alt"], ["arrow2", "Double arrow", "sync_alt"], ["box", "Box", "crop_square"], ["oval", "Circle", "circle"]];
export const STAMPS = [["check", "Check", "check", "#16803C"], ["x", "Cross", "close", "#E0362C"], ["star", "Star", "star", "#F5A700"], ["heart", "Heart", "favorite", "#E0362C"], ["q", "Question mark", "question_mark", "#1B2A4A"], ["arrow", "Arrow", "arrow_forward", "#2563EB"]];
export const POINTERS = [["laser", "Laser pointer", "flare"], ["spot", "Spotlight", "highlight"], ["focus", "Focus a card", "center_focus_strong"]];
// Stamps are drawn from the Material icon outlines (24 by 24), so they look the same whatever fonts have loaded.
const GLYPH = {
  check: "M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z", x: "M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z",
  star: "M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z", heart: "M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z",
  q: "M11.07 12.85c.77-1.39 2.25-2.21 3.11-3.44.91-1.29.4-3.7-2.18-3.7-1.69 0-2.52 1.28-2.87 2.34L6.54 6.96C7.25 4.83 9.18 3 11.99 3c2.35 0 3.96 1.07 4.78 2.41.7 1.15 1.11 3.3.03 4.9-1.2 1.77-2.35 2.31-2.97 3.45-.25.46-.35.76-.35 2.24h-2.89c-.01-.78-.13-2.05.48-3.15zM14 20c0 1.1-.9 2-2 2s-2-.9-2-2 .9-2 2-2 2 .9 2 2z", arrow: "M12 4l-1.41 1.41L16.17 11H4v2h12.17l-5.58 5.59L12 20l8-8z",
};
const DRAWING = new Set(["pen", "mark", "text", "shape", "stamp", "badge", "erase"]);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const fix = (v) => +v.toFixed(1);
const NONE = Object.freeze([]);

// look: how the board's word stamps ("Great sentence!") look: corner radius, tilt, font weight and size.
export function createInk({ ink = "#1B2A4A", look = { r: 999, rot: -7, w: 700, s: 18 }, onChange = () => {} } = {}) {
  const STAMP = Object.fromEntries(STAMPS.map(([k, , n, c]) => [k, { n, c, d: new Path2D(GLYPH[k]) }]));
  const S = { tool: "hand", draw: "pen", shape: "arrow", stamp: "check", badge: null, point: "laser", color: { pen: ink, mark: "#FFD400", text: ink, shape: "#E0362C" }, width: { pen: 4, mark: 20, shape: 4 }, tsize: 26, ssize: 40, bold: true, fill: false };
  let c = null, host = null, bar = null, key = "", family = "system-ui, sans-serif", stop = null;
  const data = new Map(), hist = new Map();
  const items = (k = key) => data.get(k) || NONE;
  const setItems = (k, v) => { if (v.length) data.set(k, v); else data.delete(k); };
  const emit = () => onChange();

  /* ---- drawing ----
     Lines {k:"pen"|"mark",c,w,p,g}, shapes {k:"shape",t,c,w,a:[x1,y1,x2,y2],f}, stamps {k:"stamp",t,s,x,y,c},
     word stamps {k:"badge",t,bg,s,x,y}, text {k:"text",c,s,x,y,t,b} and pictures {k:"img",src,x,y,w,h}. */
  const paths = new WeakMap(), pics = new Map(), meas = document.createElement("canvas").getContext("2d");
  const font = (s, b, w) => `${w || (b ? 700 : 500)} ${s}px ${family}`;
  let Z = 1, tick = 0;
  function pic(src) {
    let im = pics.get(src);
    if (!im) { im = new Image(); im.onload = () => { tick++; ask(); }; im.src = src; pics.set(src, im); }
    return im;
  }
  function path(it) {
    let o = paths.get(it); if (o && o.n === it.p.length) return o.d;
    const p = it.p, d = new Path2D(); d.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length - 2; i += 2) d.quadraticCurveTo(p[i], p[i + 1], (p[i] + p[i + 2]) / 2, (p[i + 1] + p[i + 3]) / 2);
    d.lineTo(p[p.length - 2] + (p.length === 2 ? 0.01 : 0), p[p.length - 1]); paths.set(it, { n: p.length, d }); return d;
  }
  function tbox(it) { meas.font = font(it.s, it.b); const l = it.t.split("\n"); return [it.x, it.y, Math.max(...l.map((t) => meas.measureText(t).width)), l.length * it.s * 1.3]; }
  function badgeBox(it) { meas.font = font(it.s, 0, look.w); const w = meas.measureText(it.t).width + it.s * 1.8, h = it.s * 2.2; return [it.x - w / 2, it.y - h / 2, w, h]; }
  const arrowy = (it) => it.k === "shape" && /arrow/.test(it.t), head = (it) => Math.max(it.w * 3.2, 10);
  // The outline of anything on a slide: [left, top, right, bottom].
  function bb(it) {
    if (it.k === "text") { const [a, b, w, h] = tbox(it); return [a, b, a + w, b + h]; }
    if (it.k === "badge") { const [a, b, w, h] = badgeBox(it), p = h * 0.2; return [a - p, b - p, a + w + p, b + h + p]; }
    if (it.k === "img") return [it.x, it.y, it.x + it.w, it.y + it.h];
    if (it.k === "stamp") return [it.x - it.s / 2, it.y - it.s / 2, it.x + it.s / 2, it.y + it.s / 2];
    const p = it.k === "shape" ? it.a : it.p, r = arrowy(it) ? head(it) : it.w / 2; let a = Infinity, b = Infinity, cc = -Infinity, d = -Infinity;
    for (let i = 0; i < p.length; i += 2) { a = Math.min(a, p[i]); cc = Math.max(cc, p[i]); b = Math.min(b, p[i + 1]); d = Math.max(d, p[i + 1]); }
    return [a - r, b - r, cc + r, d + r];
  }
  function shapePath(it) {
    const [a, b, cc, d] = it.a, g = new Path2D();
    if (it.t === "box") { g.rect(Math.min(a, cc), Math.min(b, d), Math.abs(cc - a), Math.abs(d - b)); return g; }
    if (it.t === "oval") { g.ellipse((a + cc) / 2, (b + d) / 2, Math.abs(cc - a) / 2, Math.abs(d - b) / 2, 0, 0, Math.PI * 2); return g; }
    g.moveTo(a, b); g.lineTo(cc, d); if (Math.hypot(cc - a, d - b) < 1) return g;
    const h = head(it), tip = (x, y, fx, fy) => { const t = Math.atan2(y - fy, x - fx); for (const s of [-1, 1]) { g.moveTo(x, y); g.lineTo(x - h * Math.cos(t + s * 0.5), y - h * Math.sin(t + s * 0.5)); } };
    if (it.t !== "line") tip(cc, d, a, b); if (it.t === "arrow2") tip(a, b, cc, d); return g;
  }
  function drawItem(x, it) {
    if (it.k === "text") { x.fillStyle = it.c; x.font = font(it.s, it.b); it.t.split("\n").forEach((t, i) => x.fillText(t, it.x, it.y + it.s * (1.3 * i + 1))); return; }
    if (it.k === "stamp") {
      const s = STAMP[it.t]; if (!s) return; const k = it.s / 24; x.save(); x.translate(it.x - it.s / 2, it.y - it.s / 2); x.scale(k, k);
      x.strokeStyle = "#fff"; x.lineWidth = 2.2; x.lineJoin = "round"; x.stroke(s.d); x.fillStyle = it.c || s.c; x.fill(s.d); x.restore(); return;
    }
    if (it.k === "badge") {
      const [, , w, h] = badgeBox(it), r = Math.min(look.r * it.s / look.s, h / 2); x.save(); x.translate(it.x, it.y); x.rotate(look.rot * Math.PI / 180);
      x.shadowColor = "rgba(40,30,30,.25)"; x.shadowBlur = it.s * 0.9 * Z; x.shadowOffsetY = it.s * 0.4 * Z; x.fillStyle = it.bg; x.beginPath(); x.roundRect(-w / 2, -h / 2, w, h, r); x.fill();
      x.shadowColor = "transparent"; x.fillStyle = "#fff"; x.font = font(it.s, 0, look.w); x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(it.t, 0, it.s * 0.05); x.restore(); return;
    }
    if (it.k === "img") {
      const im = pic(it.src), p = Math.min(8, it.w * 0.04); x.save(); x.shadowColor = "rgba(40,30,30,.18)"; x.shadowBlur = 22 * Z; x.shadowOffsetY = 8 * Z; x.fillStyle = "#fff";
      x.beginPath(); x.roundRect(it.x, it.y, it.w, it.h, 6); x.fill(); x.restore();
      if (im.complete && im.naturalWidth) x.drawImage(im, it.x + p, it.y + p, it.w - 2 * p, it.h - 2 * p); return;
    }
    if (it.k === "shape") { const g = shapePath(it); x.strokeStyle = it.c; x.lineWidth = it.w; if (it.f && /box|oval/.test(it.t)) { x.globalAlpha = 0.3; x.fillStyle = it.c; x.fill(g); x.globalAlpha = 1; } x.stroke(g); return; }
    x.globalAlpha = it.k === "mark" ? 0.38 : 1; x.strokeStyle = it.c; x.lineWidth = it.w; x.stroke(path(it)); x.globalAlpha = 1;
  }
  // Moves or resizes anything with f, a function from a point to its new place. k is how much bigger it gets.
  function warp(it, f, k = 1) {
    const m = (a) => { const o = []; for (let i = 0; i < a.length; i += 2) { const [x, y] = f(a[i], a[i + 1]); o.push(fix(x), fix(y)); } return o; };
    if (it.k === "img") { const [x, y] = f(it.x, it.y), w = Math.max(40, it.w * k); return { ...it, x: fix(x), y: fix(y), w: fix(w), h: fix(w * it.h / it.w) }; }
    if (it.k === "text" || it.k === "stamp" || it.k === "badge") { const [x, y] = f(it.x, it.y); return { ...it, x: fix(x), y: fix(y), s: Math.max(8, fix(it.s * k)) }; }
    return it.k === "shape" ? { ...it, a: m(it.a) } : { ...it, p: m(it.p) };
  }
  const shift = (it, dx, dy) => warp(it, (x, y) => [x + dx, y + dy]);

  // The canvas keeps a picture of what is already on the slide (base), so while you write only the new line is drawn on top.
  let base = null, made = null, hidden = null, queued = false, qlive = null;
  const setup = (x) => { x.setTransform(Z, 0, 0, Z, 0, 0); x.lineCap = x.lineJoin = "round"; x.textBaseline = "alphabetic"; x.textAlign = "left"; };
  const onePx = () => (c ? c.offsetWidth / (c.getBoundingClientRect().width || 1) : 1);
  function paint(live) {
    if (!c) return; const W = c.offsetWidth, H = c.offsetHeight; if (!W || !H) return;
    const r = c.getBoundingClientRect(), z = Math.min((r.width / W) * (window.devicePixelRatio || 1), 4096 / W, 8192 / H), w = Math.round(W * z), h = Math.round(H * z);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } Z = z;
    const list = items(), ed = editing?.it || null, mk = [list, w, h, ed, hidden, tick, key];
    if (!base || !made || made.some((v, i) => v !== mk[i])) {
      base ??= document.createElement("canvas"); if (base.width !== w || base.height !== h) { base.width = w; base.height = h; }
      const y = base.getContext("2d"); y.setTransform(1, 0, 0, 1, 0, 0); y.clearRect(0, 0, w, h); setup(y);
      for (const it of list) if (it !== ed && !hidden?.has(it)) drawItem(y, it); made = mk;
    }
    const x = c.getContext("2d"); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, h); x.drawImage(base, 0, 0); setup(x);
    if (live) for (const it of [].concat(live)) drawItem(x, it);
    over(x, live); placeSel();
  }
  function ask(live) { qlive = live; if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; paint(qlive); }); }

  /* ---- choosing (the Select tool) ---- */
  let sel = null, marq = null, trail = [], dot = null, spot = null;
  const chosen = () => (sel ? items().filter((i) => sel.has(i)) : []);
  const union = (l) => l.map(bb).reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]);
  const pad = (r, p) => [r[0] - p, r[1] - p, r[2] + p, r[3] + p], corners = (r) => [[r[0], r[1]], [r[2], r[1]], [r[0], r[3]], [r[2], r[3]]];
  const team = (l, it) => (it.g ? l.filter((i) => i.g === it.g) : [it]);
  const topAt = (l, x, y, r) => { for (let i = l.length - 1; i >= 0; i--) if (hit(l[i], x, y, r)) return l[i]; return null; };
  const meets = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1], inBox = (r, x, y) => x > r[0] && x < r[2] && y > r[1] && y < r[3];
  function cornerAt(x, y) { const s = chosen(); if (!s.length || S.tool !== "hand") return -1; const px = onePx(); return corners(pad(union(s), 6 * px)).findIndex(([a, b]) => Math.abs(x - a) < 10 * px && Math.abs(y - b) < 10 * px); }
  function choose(l) { sel = l.length ? new Set(l) : null; ask(); emit(); }
  function unselect() { if (!sel) return; sel = null; if (bar) bar.hidden = true; ask(); emit(); }
  // Changes everything chosen with f, in one step you can undo.
  function editSel(f) {
    if (!sel) return; const m = new Map(), next = items().map((i) => { if (!sel.has(i)) return i; const n = f(i); m.set(i, n); return n; });
    if (!m.size) return unselect(); change(next); sel = new Set(m.values()); ask(); emit();
  }
  const sizeKey = (i) => (i.k === "text" || i.k === "stamp" || i.k === "badge" ? "s" : "w");
  function recolor(v) { editSel((i) => (i.k === "img" ? i : i.k === "badge" ? { ...i, bg: v } : { ...i, c: v })); }
  function reweigh() {
    const l = chosen().filter((i) => STEPS[i.k]); if (!l.length) return; const f = l[0], st = STEPS[f.k], n = Math.max(0, st.findIndex((v) => v > f[sizeKey(f)] + 0.01));
    editSel((i) => (STEPS[i.k] ? { ...i, [sizeKey(i)]: STEPS[i.k][n] } : i));
  }
  function delSel() { if (!sel) return; change(items().filter((i) => !sel.has(i))); sel = null; if (bar) bar.hidden = true; ask(); emit(); }
  function dupSel() {
    if (!sel) return; const g = new Map(), copies = chosen().map((i) => shift({ ...i, g: i.g && (g.get(i.g) || g.set(i.g, uid()).get(i.g)) }, 20, 20));
    change([...items(), ...copies]); sel = new Set(copies); ask(); emit();
  }
  function frontSel() { if (!sel) return; const l = items(); change([...l.filter((i) => !sel.has(i)), ...l.filter((i) => sel.has(i))]); ask(); }
  // The small bar over what you chose: color, size, copy, to the front, delete.
  function placeSel() {
    if (!bar) return; const l = chosen();
    if (!l.length || S.tool !== "hand" || hidden || editing || !c) { bar.hidden = true; return; }
    const r = c.getBoundingClientRect(), q = r.width / (c.offsetWidth || 1), [a, t, cc, d] = union(l); bar.hidden = false;
    const bw = bar.offsetWidth, bh = bar.offsetHeight; let top = r.top + t * q - bh - 14; if (top < 8) top = Math.min(innerHeight - bh - 8, r.top + d * q + 14);
    bar.style.left = clamp(r.left + (a + cc) / 2 * q - bw / 2, 8, Math.max(8, innerWidth - bw - 8)) + "px"; bar.style.top = top + "px";
  }
  // What is drawn on top and never kept: the chosen box, the selection rectangle, the laser and the spotlight.
  function over(x, live) {
    const px = onePx(), s = S.tool !== "hand" ? [] : hidden ? (live ? [].concat(live) : []) : chosen();
    if (s.length) {
      const r = pad(union(s), 6 * px); x.save(); x.strokeStyle = "#2563EB"; x.lineWidth = 1.5 * px; x.setLineDash([5 * px, 4 * px]); x.strokeRect(r[0], r[1], r[2] - r[0], r[3] - r[1]); x.setLineDash([]); x.fillStyle = "#fff";
      for (const [a, b] of corners(r)) { x.beginPath(); x.rect(a - 5 * px, b - 5 * px, 10 * px, 10 * px); x.fill(); x.stroke(); } x.restore();
    }
    if (marq) { const [a, b, cc, d] = marq; x.save(); x.fillStyle = "#2563EB14"; x.strokeStyle = "#2563EB"; x.lineWidth = 1.5 * px; x.setLineDash([5 * px, 4 * px]); x.fillRect(a, b, cc - a, d - b); x.strokeRect(a, b, cc - a, d - b); x.restore(); }
    if (trail.length > 1) {
      const now = performance.now(); x.save(); x.strokeStyle = "#FF2D2D";
      for (let i = 1; i < trail.length; i++) { x.globalAlpha = Math.max(0, 1 - (now - trail[i].t) / LASER) * 0.7; x.lineWidth = (2 + 3 * (i / trail.length)) * px; x.beginPath(); x.moveTo(trail[i - 1].x, trail[i - 1].y); x.lineTo(trail[i].x, trail[i].y); x.stroke(); }
      x.restore();
    }
    if (S.tool === "laser" && dot) { const [a, b] = dot; x.save(); x.fillStyle = "#FF2D2D"; x.globalAlpha = 0.22; x.beginPath(); x.arc(a, b, 14 * px, 0, 7); x.fill(); x.globalAlpha = 1; x.beginPath(); x.arc(a, b, 6.5 * px, 0, 7); x.fill(); x.restore(); }
    if (spot) {
      const [a, b] = spot, R = 110 * px * Z, cx = a * Z, cy = b * Z, g = x.createRadialGradient(cx, cy, R * 0.82, cx, cy, R); x.save(); x.setTransform(1, 0, 0, 1, 0, 0);
      g.addColorStop(0, "rgba(15,22,40,0)"); g.addColorStop(1, "rgba(15,22,40,.55)"); x.fillStyle = g; x.fillRect(0, 0, x.canvas.width, x.canvas.height); x.restore();
    }
  }
  // The laser line fades out by itself.
  const LASER = 700; let beaming = false;
  function beam() { if (beaming) return; beaming = true; requestAnimationFrame(fade); }
  function fade() { const now = performance.now(); trail = trail.filter((p) => now - p.t < LASER); paint(); if (trail.length && c) requestAnimationFrame(fade); else beaming = false; }

  /* ---- undo: each slide has its own ---- */
  const hs = (k = key) => { let o = hist.get(k); if (!o) hist.set(k, (o = { past: [], future: [] })); return o; };
  function did(op) { const o = hs(); o.past.push(op); if (o.past.length > 200) o.past.shift(); o.future = []; emit(); }
  function change(after, k = key) { const before = items(k); setItems(k, after); did({ undo: () => setItems(k, before), redo: () => setItems(k, after) }); }
  function step(back) { endText(); sel = null; const o = hs(), op = (back ? o.past : o.future).pop(); if (!op) return; op[back ? "undo" : "redo"](); (back ? o.future : o.past).push(op); ask(); emit(); }
  function wipe(all) {
    endText(); sel = null;
    if (!all) { if (items().length) change([]); }
    else { const before = new Map(data); if (!before.size) return; data.clear(); did({ undo: () => { data.clear(); for (const [k, v] of before) data.set(k, v); }, redo: () => data.clear() }); }
    ask(); emit();
  }

  /* ---- pen, highlighter, shapes, stamps, pointer, eraser, text ---- */
  let editing = null, lastInk = null, clicked = null;
  const at = (e) => { const r = c.getBoundingClientRect(), k = r.width / (c.offsetWidth || 1); return [(e.clientX - r.left) / k, (e.clientY - r.top) / k]; };
  const segNear = (x, y, ax, ay, bx, by, R) => { const dx = bx - ax, dy = by - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(x - ax - t * dx, y - ay - t * dy) < R; };
  function hit(it, x, y, r) {
    if (it.k === "text" || it.k === "stamp" || it.k === "badge" || it.k === "img") { const [a, b, cc, d] = bb(it); return x > a - r && x < cc + r && y > b - r && y < d + r; }
    const R = r + it.w / 2;
    if (it.k === "shape") {
      const [a, b, cc, d] = it.a, l = Math.min(a, cc), t = Math.min(b, d), R2 = Math.max(a, cc), B = Math.max(b, d);
      if (it.t === "box") return (it.f && x > l && x < R2 && y > t && y < B) || segNear(x, y, l, t, R2, t, R) || segNear(x, y, R2, t, R2, B, R) || segNear(x, y, R2, B, l, B, R) || segNear(x, y, l, B, l, t, R);
      if (it.t === "oval") { const rx = (R2 - l) / 2 || 1, ry = (B - t) / 2 || 1, q = Math.hypot((x - l - rx) / rx, (y - t - ry) / ry); return (it.f && q < 1) || Math.abs(q - 1) * Math.min(rx, ry) < R; }
      return segNear(x, y, a, b, cc, d, R + (arrowy(it) ? 4 : 0));
    }
    const p = it.p; for (let i = 0; i < p.length; i += 2) if (segNear(x, y, p[i], p[i + 1], p[i + 2] ?? p[i], p[i + 3] ?? p[i + 1], R)) return true; return false;
  }
  // Follows one press until it lets go.
  function track(e, move, up) {
    const id = e.pointerId, mv = (ev) => { if (ev.pointerId !== id) return; const l = ev.getCoalescedEvents?.(); for (const q of l?.length ? l : [ev]) { const [a, b] = at(q); move(a, b, q); } },
      end = (ev) => { if (ev.pointerId !== id) return; for (const [n, f] of L) window.removeEventListener(n, f, true); up(ev); }, L = [["pointermove", mv], ["pointerup", end], ["pointercancel", end]];
    for (const [n, f] of L) window.addEventListener(n, f, true);
  }
  // Lines written one right after the other, close together, are one piece: a word moves as a word.
  function groupOf(live, t) {
    const l = lastInk; lastInk = { key, t: performance.now() };
    if (l && l.key === key && t - l.t < 1200) { const mates = items().filter((i) => i.g === l.g && i.k === live.k); if (mates.length && meets(pad(union(mates), 40), bb(live))) { lastInk.g = l.g; return l.g; } }
    return (lastInk.g = uid());
  }
  // Shift keeps lines straight (every 45 degrees) and boxes and circles even.
  function bend(it, x, y, a, b, even) {
    if (!even) return [a, b];
    if (/box|oval/.test(it.t)) { const d = Math.max(Math.abs(a - x), Math.abs(b - y)); return [x + Math.sign(a - x || 1) * d, y + Math.sign(b - y || 1) * d]; }
    const r = Math.hypot(a - x, b - y), t = Math.round(Math.atan2(b - y, a - x) / (Math.PI / 4)) * Math.PI / 4; return [x + r * Math.cos(t), y + r * Math.sin(t)];
  }
  function inkDown(e) {
    if (e.button || !DRAWING.has(S.tool) || !e.isPrimary) return; e.preventDefault(); e.stopPropagation();
    if (editing) { endText(); if (S.tool === "text") return; }
    document.activeElement?.blur?.();
    const t = S.tool, k = key, start = items(), [x, y] = at(e), down = performance.now(); let live = null, moved = false;
    try { c.setPointerCapture(e.pointerId); } catch { /* not available in this browser */ }
    if (t === "stamp") { change([...start, { k: "stamp", t: S.stamp, s: S.ssize, x: fix(x), y: fix(y) }]); ask(); return; }
    if (t === "badge" && S.badge) { change([...start, { k: "badge", t: S.badge[0], bg: S.badge[1], s: look.s, x: fix(x), y: fix(y) }]); ask(); return; }
    const found = t === "text" ? start.findLast((i) => i.k === "text" && hit(i, x, y, 6)) : null;
    if (t === "pen" || t === "mark") { live = { k: t, c: S.color[t], w: S.width[t], p: [fix(x), fix(y)] }; ask(live); }
    if (t === "shape") { live = { k: "shape", t: S.shape, c: S.color.shape, w: S.width.shape, a: [fix(x), fix(y), fix(x), fix(y)] }; if (S.fill && /box|oval/.test(S.shape)) live.f = 1; }
    let last = [x, y];
    // Check the whole way from the last point, so a fast swipe doesn't jump over anything.
    const rub = (a, b) => {
      const [u, v0] = last, n = Math.ceil(Math.hypot(a - u, b - v0) / 6) || 1; last = [a, b];
      const v = items(k), keep = v.filter((i) => { for (let j = 0; j <= n; j++) if (hit(i, u + (a - u) * j / n, v0 + (b - v0) * j / n, 8)) return false; return true; });
      if (keep.length < v.length) { setItems(k, keep); ask(); }
    };
    if (t === "erase") rub(x, y);
    track(e, (a, b, q) => {
      if (live?.p) { const p = live.p; if (Math.hypot(a - p[p.length - 2], b - p[p.length - 1]) > 0.5) p.push(fix(a), fix(b)); }
      else if (live) { const [m, n] = bend(live, x, y, a, b, q.shiftKey); live.a = [live.a[0], live.a[1], fix(m), fix(n)]; }
      else if (t === "erase") rub(a, b);
      else if (found && (moved || Math.hypot(a - x, b - y) > 4)) { moved = true; setItems(k, start.map((i) => (i === found ? { ...found, x: fix(found.x + a - x), y: fix(found.y + b - y) } : i))); ask(); }
      if (live) ask(live);
    }, (ev) => {
      if (k !== key) return;
      const now = items();
      if (live?.p) { live.g = groupOf(live, down); change([...now, live]); }
      else if (live) { const [a, b, m, n] = live.a; if (Math.hypot(m - a, n - b) > 3) change([...now, live]); }
      else if (now !== start) { setItems(k, start); change(now); }
      else if (t === "text" && ev.type === "pointerup") startText(found, x, y);
      ask();
    });
  }
  function startText(it, x, y) {
    const s = it?.s ?? S.tsize, col = it?.c ?? S.color.text, b = it ? it.b : S.bold, a = document.createElement("textarea"); unselect();
    x = it?.x ?? x; y = it?.y ?? y - s * 0.65; editing = { k: key, it, a, x, y, s, c: col, b }; a.className = "ink-ed"; a.setAttribute("aria-label", "Type here"); a.value = it?.t || "";
    a.oninput = fitText; a.onblur = endText; a.onkeydown = (e) => { if (e.key === "Escape") endText(); }; host.append(a); fitText(); a.focus(); ask();
  }
  function fitText() {
    const { a, x, y, s, c: col, b } = editing, [, , w, h] = tbox({ x, y, s, b, t: a.value || "Type" });
    Object.assign(a.style, { left: x + "px", top: y + "px", fontSize: s + "px", fontFamily: family, fontWeight: b ? 700 : 500, color: col, width: w + s + "px", height: h + 2 + "px" });
  }
  function endText() {
    if (!editing) return; const { k, it, a, x, y, s, c: col, b } = editing, t = a.value.trimEnd(); editing = null; a.onblur = null; a.remove();
    const v = items(k), n = t.trim() ? { ...it, k: "text", c: col, s, x: fix(x), y: fix(y), t, b: b ? 1 : undefined } : null;
    if (it ? it.t !== t : n) change(it ? v.flatMap((i) => (i === it ? (n ? [n] : []) : [i])) : [...v, n], k);
    ask(); emit();
  }

  /* ---- the Select tool ----
     Press on anything you wrote to choose it, then drag it, or drag a corner to make it bigger or smaller.
     Press on an empty spot and drag to choose everything in a box. Shift adds to what is chosen; Alt takes one line of a word.
     The board's own buttons still work: only a press on your writing is taken. */
  function selDown(e) {
    if (S.tool !== "hand" || e.button || !e.isPrimary || !c || e.target.closest?.(".ink-ed")) return;
    const l = items(); if (!l.length && !sel) return;
    const [x, y] = at(e), px = onePx(), cn = cornerAt(x, y), s = chosen(); let mode = "";
    const plain = !e.target.closest?.("button, a, input, select, textarea, label, summary, [contenteditable], [role=button], .tr-btn");
    if (cn >= 0) mode = "size";
    else {
      const it = topAt(l, x, y, 6 * px);
      if (it) { if (!sel?.has(it)) { const t = e.altKey ? [it] : team(l, it); choose(e.shiftKey ? [...s, ...t] : t); } mode = "move"; }
      else if (s.length && inBox(pad(union(s), 6 * px), x, y)) mode = "move";
      else if (plain && l.length) { mode = "box"; if (!e.shiftKey) unselect(); }
      else return unselect();
    }
    e.preventDefault(); e.stopPropagation(); endText();
    // Letting go also counts as a click; that click must not reach the board.
    const no = (ev) => { ev.stopPropagation(); ev.preventDefault(); }; window.addEventListener("click", no, true);
    const from = chosen(), r0 = from.length ? union(from) : null, keep = e.shiftKey ? new Set(from) : null; let out = null, moved = false;
    track(e, (a, b) => {
      if (!moved && Math.hypot(a - x, b - y) < 3 * px) return; moved = true;
      if (mode === "box") { marq = [Math.min(x, a), Math.min(y, b), Math.max(x, a), Math.max(y, b)]; ask(); return; }
      hidden = new Set(from); if (bar) bar.hidden = true;
      if (mode === "move") out = from.map((i) => shift(i, a - x, b - y));
      else { const [ox, oy] = corners(r0)[3 - cn], [cx, cy] = corners(r0)[cn], k = Math.max(0.08, ((a - ox) * (cx - ox) + (b - oy) * (cy - oy)) / ((cx - ox) ** 2 + (cy - oy) ** 2 || 1)); out = from.map((i) => warp(i, (p, q) => [ox + (p - ox) * k, oy + (q - oy) * k], k)); }
      ask(out);
    }, () => {
      setTimeout(() => window.removeEventListener("click", no, true));
      hidden = null;
      if (mode === "box") { const m = marq; marq = null; if (m) { const l2 = items(), got = l2.filter((i) => meets(bb(i), m)).flatMap((i) => team(l2, i)); choose([...new Set([...(keep || []), ...got])]); } else ask(); return; }
      if (moved && out) { const m = new Map(from.map((i, n) => [i, out[n]])); change(items().map((i) => m.get(i) || i)); sel = new Set(out); clicked = null; emit(); }
      else if (mode === "move" && from.length === 1 && from[0].k === "text") { if (clicked?.it === from[0] && performance.now() - clicked.t < 450) { clicked = null; startText(from[0]); } else clicked = { it: from[0], t: performance.now() }; }
      ask();
    });
  }
  // The laser and the spotlight follow the mouse without a click, and the board's buttons still work under them.
  function hostMove(e) {
    if (!c || S.tool !== "laser" && S.tool !== "spot") return; if (e.pointerType === "touch" && !e.buttons) return;
    if (S.tool === "spot") { spot = at(e); ask(); return; }
    const l = e.getCoalescedEvents?.(), now = performance.now(); for (const q of l?.length ? l : [e]) { const [a, b] = at(q); trail.push({ x: a, y: b, t: now }); dot = [a, b]; } beam();
  }
  function hostLeave() { if (spot || dot) { spot = null; dot = null; trail = []; ask(); } }

  function tool(t) {
    endText(); if (t === "pen" || t === "mark") S.draw = t; if (t === "laser" || t === "spot" || t === "focus") S.point = t;
    S.tool = t; if (t !== "hand") { sel = null; if (bar) bar.hidden = true; } spot = null; dot = null; trail = [];
    if (c) { c.style.pointerEvents = DRAWING.has(t) ? "auto" : "none"; host.dataset.ink = t; }
    ask(); emit();
  }
  const fkind = () => (["pen", "mark", "text", "shape", "stamp"].includes(S.tool) ? S.tool : S.draw);

  function keys(e) {
    if (e.target.closest?.("input, textarea, select, [contenteditable]")) return;
    const cmd = e.metaKey || e.ctrlKey, k = e.key.toLowerCase(), done = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if (cmd && k === "z") { done(); return step(!e.shiftKey); }
    if (e.key === "Escape") { if (sel) return unselect(); if (S.tool !== "hand") tool("hand"); return; }
    if (sel && S.tool === "hand") {
      if (e.key === "Delete" || e.key === "Backspace") { done(); return delSel(); }
      if (cmd && k === "d") { done(); return dupSel(); }
      const n = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[k];
      if (n && !cmd) { done(); const s = e.shiftKey ? 10 : 2; return editSel((i) => shift(i, n[0] * s, n[1] * s)); }
    }
    if (cmd || e.altKey) return;
    const t = { v: "hand", p: "pen", h: "mark", t: "text", e: "erase", s: "shape", l: "laser" }[k];
    if (t) { done(); tool(t); }
  }

  return {
    // The board's window listens for the keys while the board is open.
    mount() { const ac = new AbortController(); window.addEventListener("keydown", keys, { capture: true, signal: ac.signal }); window.addEventListener("resize", () => { made = null; ask(); }, { signal: ac.signal }); document.fonts?.ready.then(() => { made = null; ask(); }); return () => ac.abort(); },
    attach(el) {
      stop?.abort(); c = el; host = el.parentElement; const ac = new AbortController(), o = { signal: ac.signal }; stop = ac;
      family = getComputedStyle(host).getPropertyValue("--disp").trim() || family; made = null;
      el.addEventListener("pointerdown", inkDown, o); host.addEventListener("pointerdown", selDown, { ...o, capture: true });
      host.addEventListener("pointermove", hostMove, o); host.addEventListener("pointerleave", hostLeave, o);
      document.fonts?.addEventListener?.("loadingdone", () => { made = null; ask(); }, o);
      tool(S.tool);
      return () => { ac.abort(); endText(); if (c === el) c = null; };
    },
    setBar(el) { bar = el; if (el) { el.hidden = true; placeSel(); } },
    setKey(k) { if (k === key) return; endText(); sel = null; lastInk = null; key = k; spot = null; dot = null; trail = []; made = null; ask(); emit(); },
    drop(k) { data.delete(k); hist.delete(k); },
    // How many of one kind are on the slides whose key passes test, e.g. the word stamps of the lesson.
    count(test, kind) { let n = 0; for (const [k, v] of data) if (test(k)) n += v.filter((i) => i.k === kind).length; return n; },
    resize() { made = null; ask(); },
    snap() {
      const o = hs(), s = chosen(), f = fkind();
      return { ...S, undo: !!o.past.length, redo: !!o.future.length, any: !!items().length || data.size > 0, kind: f, fmt: S.color[f], sel: s.length, selColor: s.length ? s[0].c || s[0].bg || STAMP[s[0].t]?.c : "", selSize: s.some((i) => STEPS[i.k]), selPaint: s.some((i) => i.k !== "img") };
    },
    tool,
    pick(prop, v) { S[prop] = v; if (prop === "shape") tool("shape"); else if (prop === "stamp") tool("stamp"); else if (prop === "badge") tool("badge"); else emit(); },
    toggle(prop) { S[prop] = !S[prop]; if (prop === "fill" && S.tool !== "shape") tool("shape"); else if (prop === "bold" && S.tool !== "text") tool("text"); else emit(); },
    color(v) { if (sel && S.tool === "hand" && chosen().length) return recolor(v); const f = fkind(); S.color[f] = v; if (S.tool !== f) tool(f); else emit(); },
    width(v) { const f = fkind(); if (!WIDTHS[f]) return; S.width[f] = v; if (S.tool !== f) tool(f); else emit(); },
    size(prop, v) { S[prop] = v; const t = prop === "tsize" ? "text" : "stamp"; if (S.tool !== t) tool(t); else emit(); },
    addImage(src) {
      const im = pic(src), put = () => {
        const w = Math.min(300, (c?.offsetWidth || 600) * 0.6), h = w * (im.naturalHeight / (im.naturalWidth || 1) || 0.75), top = (host?.scrollTop || 0) + 60;
        const it = { k: "img", src, x: fix(((c?.offsetWidth || 600) - w) / 2), y: fix(top), w: fix(w), h: fix(h) };
        change([...items(), it]); tool("hand"); choose([it]);
      };
      if (im.complete && im.naturalWidth) put(); else im.addEventListener("load", put, { once: true });
    },
    undo: () => step(true), redo: () => step(false), wipe,
    recolor, reweigh, dupSel, frontSel, delSel,
  };
}
