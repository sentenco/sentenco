// Makes a light copy of a heavy PDF: every page becomes one JPEG picture, 1920 pixels on its long side.
// The player only shows pages as pictures, so a lesson looks the same in class. LIB is pdf.js.
const LONG = 1920, QUALITY = 0.86;

// A page is drawn in small steps while the window is in view, so the player stays quick. A hidden window gets no such
// steps, so there the page is drawn in one go. If the window is hidden halfway, the page starts again.
async function picture(page, scale) {
  const viewport = page.getViewport({ scale }), c = document.createElement("canvas");
  c.width = Math.round(viewport.width); c.height = Math.round(viewport.height);
  for (;;) {
    const task = page.render({ canvasContext: c.getContext("2d"), viewport, intent: document.hidden ? "print" : "display" });
    const stop = () => { if (document.hidden) task.cancel(); };
    document.addEventListener("visibilitychange", stop);
    try { await task.promise; break; }
    catch (e) { if (e?.name !== "RenderingCancelledException") throw e; }
    finally { document.removeEventListener("visibilitychange", stop); }
  }
  const jpeg = await new Promise((ok) => c.toBlob(ok, "image/jpeg", QUALITY));
  const made = { jpeg, w: c.width, h: c.height };
  c.width = c.height = 0;
  if (!jpeg) throw new Error("no picture");
  return made;
}

// pages: [{ jpeg, w, h, pw, ph }], where pw and ph are the page's size in points.
function build(pages) {
  const parts = [], at = [];
  let size = 0;
  const add = (x) => { parts.push(x); size += x.size ?? x.length; };
  const obj = (n, ...body) => { at[n] = size; add(`${n} 0 obj\n`); body.forEach(add); add("\nendobj\n"); };
  add("%PDF-1.4\n");
  obj(1, "<</Type/Catalog/Pages 2 0 R>>");
  obj(2, `<</Type/Pages/Count ${pages.length}/Kids[${pages.map((_, i) => `${3 + i * 3} 0 R`).join(" ")}]>>`);
  pages.forEach((p, i) => {
    const n = 3 + i * 3, w = +p.pw.toFixed(2), h = +p.ph.toFixed(2), draw = `q ${w} 0 0 ${h} 0 0 cm /I Do Q`;
    obj(n, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${w} ${h}]/Resources<</XObject<</I ${n + 2} 0 R>>>>/Contents ${n + 1} 0 R>>`);
    obj(n + 1, `<</Length ${draw.length}>>\nstream\n${draw}\nendstream`);
    obj(n + 2, `<</Type/XObject/Subtype/Image/Width ${p.w}/Height ${p.h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${p.jpeg.size}>>\nstream\n`, p.jpeg, "\nendstream");
  });
  const start = size, rows = at.slice(1).map((x) => `${String(x).padStart(10, "0")} 00000 n \n`).join("");
  add(`xref\n0 ${at.length}\n0000000000 65535 f \n${rows}trailer\n<</Size ${at.length}/Root 1 0 R>>\nstartxref\n${start}\n%%EOF\n`);
  return new Blob(parts, { type: "application/pdf" });
}

// onPage(page, pages) is called before each page. Returning false stops the work, and then there is no copy (null).
export async function lightPdf(LIB, file, onPage) {
  const loading = LIB.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false });
  try {
    const pdf = await loading.promise, pages = [];
    for (let i = 1; i <= pdf.numPages; i++) {
      if (onPage(i, pdf.numPages) === false) return null;
      const page = await pdf.getPage(i), { width: pw, height: ph } = page.getViewport({ scale: 1 });
      pages.push({ ...await picture(page, LONG / Math.max(pw, ph)), pw, ph });
      page.cleanup();
    }
    return build(pages);
  } finally { loading.destroy(); }
}
