// Sentenco's loading screen, in the "Open air" look: the logo, three coral dots and one short line.
// page: fills the whole window (lesson players, boards). Default: fills the middle of a page.
// small: just the dots and the line, for a list or panel that is still filling in.
export default function LoadingScreen({ text = "Loading…", page = false, small = false }) {
  return (
    <div className={`ls ${page ? "ls-page" : small ? "ls-small" : "ls-section"}`} role="status" aria-live="polite">
      <style>{CSS}</style>
      {!small && <img className="ls-logo" src="/logo-sentenco.png" alt="" />}
      <div className="ls-dots" aria-hidden="true"><span /><span /><span /></div>
      <p className="ls-text">{text}</p>
    </div>
  );
}

const CSS = `
.ls { display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; gap: 16px; box-sizing: border-box; font-family: Figtree, system-ui, sans-serif; }
.ls-page { min-height: 100vh; background: #fff; padding: 24px; }
.ls-section { min-height: 50vh; padding: 48px 24px; }
.ls-small { gap: 10px; padding: 24px 16px; }
.ls-logo { width: 56px; height: 56px; border-radius: 16px; }
.ls-dots { display: flex; gap: 8px; }
.ls-small .ls-dots { gap: 6px; }
.ls-dots span { width: 10px; height: 10px; border-radius: 50%; background: #D4421F; animation: ls-b 1s ease-in-out infinite; }
.ls-small .ls-dots span { width: 8px; height: 8px; }
.ls-dots span:nth-child(2) { animation-delay: .15s; }
.ls-dots span:nth-child(3) { animation-delay: .3s; }
.ls-text { margin: 0; font-size: 16px; font-weight: 600; color: #4A5470; }
.ls-small .ls-text { font-size: 14px; }
@keyframes ls-b { 0%, 80%, 100% { transform: translateY(0); opacity: .35; } 40% { transform: translateY(-8px); opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .ls-dots span { animation: none; opacity: .7; } }
`;
