import { SUPPORT_EMAIL } from "./siteConfig.js";

// Sentenco's own error pages, in the "Open air" look: a white page, the picture in the middle, words and buttons under it.
// "notfound" is a wrong or old link, "crash" is a page that broke, "update" is a tab that was open during a release
// and can't load the new files. Plain links and window.location only, so it still works when the app around it has broken.
const PAGES = {
  notfound: {
    pic: "/errors/not-found.jpg", alt: "A student looking at a map", eyebrow: "Page not found",
    title: "We can't find that page.",
    body: "The link may be old, or the page moved. Your lessons and saved work are safe.",
    buttons: [["Go to Homeroom", () => window.location.assign("/library")], ["Go back", () => (window.history.length > 1 ? window.history.back() : window.location.assign("/library"))]],
  },
  crash: {
    pic: "/errors/something-wrong.jpg", alt: "A teacher picking up papers", eyebrow: "Something went wrong",
    title: "This page stopped working.",
    body: "That's our mistake, not yours. Reload the page and you'll be right back where you were.",
    buttons: [["Reload page", () => window.location.reload()], ["Go to Homeroom", () => window.location.assign("/library")]],
  },
  update: {
    pic: "/errors/new-version.jpg", alt: "An open gift box", eyebrow: "New version",
    title: "Sentenco just got better.",
    body: "We added something new while this page was open. Reload to get the newest version. Nothing is lost.",
    buttons: [["Reload now", () => window.location.reload()]],
  },
};

export default function ErrorPage({ kind = "notfound" }) {
  const p = PAGES[kind] || PAGES.notfound;
  return (
    <div className="ep">
      <style>{CSS}</style>
      <header className="ep-top">
        <a href="/library" className="ep-brand"><img src="/logo-sentenco.png" alt="" />Sentenco</a>
      </header>
      <main className="ep-main">
        <img className="ep-pic" src={p.pic} alt={p.alt} />
        <span className="ep-eyebrow">{p.eyebrow}</span>
        <h1>{p.title}</h1>
        <p>{p.body}</p>
        <div className="ep-btns">
          {p.buttons.map(([label, go], i) => (
            <button key={label} type="button" className={i === 0 ? "ep-main-btn" : "ep-soft-btn"} onClick={go}>{label}</button>
          ))}
        </div>
      </main>
      <p className="ep-help">Need help? <a href={`mailto:${SUPPORT_EMAIL}`}>Help and support</a></p>
    </div>
  );
}

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,700&family=Figtree:wght@400;600;700;800&display=swap');
.ep { min-height: 100vh; box-sizing: border-box; background: #fff; color: #1B2A4A; font-family: Figtree, system-ui, sans-serif; display: flex; flex-direction: column; padding: 22px 28px 28px; }
.ep-top { display: flex; }
.ep-brand { display: inline-flex; align-items: center; gap: 10px; font-size: 19px; font-weight: 800; color: #1B2A4A; text-decoration: none; }
.ep-brand img { width: 34px; height: 34px; border-radius: 10px; }
.ep-main { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; gap: 14px; padding: 12px 0 24px; }
.ep-pic { height: min(290px, 38vh); width: auto; max-width: 100%; }
.ep-eyebrow { font-size: 13px; font-weight: 800; letter-spacing: 0.12em; text-transform: uppercase; color: #B5381C; }
.ep h1 { margin: 0; max-width: 520px; font-family: Fraunces, Georgia, serif; font-size: clamp(32px, 6vw, 46px); line-height: 1.06; letter-spacing: -0.02em; text-wrap: balance; }
.ep-main > p { margin: 0; max-width: 440px; font-size: 17px; line-height: 1.55; color: #4A5470; text-wrap: pretty; }
.ep-btns { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; padding-top: 8px; }
.ep-btns button { min-height: 48px; padding: 0 24px; border: none; border-radius: 999px; font: 700 16px Figtree, system-ui, sans-serif; cursor: pointer; }
.ep-main-btn { background: #D4421F; color: #fff; }
.ep-main-btn:hover { background: #BF3A1A; }
.ep-soft-btn { background: #F5EFEA; color: #1B2A4A; }
.ep-soft-btn:hover { background: #EDE4DC; }
.ep-btns button:focus-visible, .ep a:focus-visible { outline: 3px solid rgba(212,66,31,0.35); outline-offset: 2px; }
.ep-help { margin: 0; text-align: center; font-size: 13px; color: #6B7290; }
.ep-help a { color: #1B2A4A; font-weight: 700; }
`;
