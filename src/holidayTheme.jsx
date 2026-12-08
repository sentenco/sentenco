// Homeroom holiday touches: string lights under the top bar, falling snow,
// a snow cap on the Teacher's Desk, and peppermint touches on the feed
// (photo rings, a moving candy stripe on the composer, a candy-striped liked
// heart, Tip/Question tags shaped like gift tags on a string).
// Only shows in the holiday season (Dec 1 to Jan 6), so it switches itself
// off in January with no code change.

export function isHolidaySeason(d = new Date()) {
  const m = d.getMonth();
  return m === 11 || (m === 0 && d.getDate() <= 6);
}

const LIGHT_COLORS = ["#FF2E2E", "#FFC21A", "#16C45A", "#2E9BFF"];
const SWAGS = Array.from({ length: 10 }, (_, i) => [
  { c: LIGHT_COLORS[i % 4], d: ((i * 0.7) % 3).toFixed(1) },
  { c: LIGHT_COLORS[(i + 1) % 4], d: ((i * 1.1) % 3).toFixed(1) },
  { c: LIGHT_COLORS[(i + 2) % 4], d: ((i * 0.4) % 3).toFixed(1) },
]);
const FLAKES = Array.from({ length: 34 }, (_, i) => ({
  left: (i * 37) % 100,
  size: 3 + (i % 4),
  op: 0.75 + (i % 4) * 0.06,
  dur: 16 + ((i * 5) % 12),
  delay: (i * 1.9) % 22,
}));

/** Swag string lights; place inside a position:relative top bar. */
export function HolidayGarland() {
  return (
    <div className="hol-garland" aria-hidden="true">
      {SWAGS.map((bulbs, i) => (
        <span className="hol-swag" key={i}>
          {bulbs.map((b, j) => (
            <i
              key={j}
              className={`hol-bulb hol-bulb--${j}`}
              style={{ background: `radial-gradient(circle at 35% 30%, #fff 0 14%, ${b.c} 42%)`, boxShadow: `0 0 8px 3px ${b.c}, 0 0 22px 8px ${b.c}77`, animationDelay: `${b.d}s` }}
            />
          ))}
        </span>
      ))}
    </div>
  );
}

/** Snow cap that sits on the top edge of the nearest position:relative box. */
export function SnowCap({ className = "" }) {
  return <span className={`hol-cap ${className}`} aria-hidden="true" />;
}

/** Light snow falling over the whole window. Clicks pass straight through. */
export function HolidaySnow() {
  return (
    <div className="hol-snow" aria-hidden="true">
      {FLAKES.map((f, i) => (
        <i
          key={i}
          style={{
            left: `${f.left}%`,
            width: f.size,
            height: f.size,
            opacity: f.op,
            animationDuration: `${f.dur}s`,
            animationDelay: `-${f.delay.toFixed(1)}s`,
          }}
        />
      ))}
    </div>
  );
}


export const HOLIDAY_CSS = `
@keyframes hol-twinkle { 0%, 100% { opacity: 1; } 50% { opacity: 0.65; } }
@keyframes hol-fall { 0% { transform: translate(0, -12px); } 50% { transform: translate(10px, 50vh); } 100% { transform: translate(-4px, 102vh); } }

.hol-garland { position: absolute; left: 34px; right: 34px; top: 100%; height: 26px; display: flex; pointer-events: none; z-index: 2; }
.hol-swag { flex: 1; position: relative; height: 14px; border-bottom: 2px solid #24483A; border-radius: 0 0 50% 50% / 0 0 14px 14px; }
.hol-bulb { position: absolute; width: 10px; height: 14px; border-radius: 50% 50% 50% 50% / 60% 60% 40% 40%; animation: hol-twinkle 3s ease-in-out infinite; }
.hol-bulb--0 { left: 50%; top: 13px; margin-left: -5px; width: 11px; height: 15px; }
.hol-bulb--1 { left: 22%; top: 8px; }
.hol-bulb--2 { right: 22%; top: 8px; }

.hol-cap { position: absolute; top: -9px; left: 26px; right: 26px; height: 16px; pointer-events: none; z-index: 2;
  background: radial-gradient(circle at 50% 100%, #fff 62%, transparent 64%) 0 0 / 34px 16px repeat-x,
              radial-gradient(circle at 50% 100%, #fff 62%, transparent 64%) 17px 5px / 52px 16px repeat-x;
  filter: drop-shadow(0 -1px 1px rgba(27,42,74,0.10)); }
.hol-capwrap { position: relative; }

.hol-snow { position: fixed; inset: 0; z-index: 40; pointer-events: none; overflow: hidden; }
.hol-snow i { position: absolute; top: -12px; border-radius: 50%; background: #fff; box-shadow: 0 0 4px rgba(27,42,74,0.18); animation: hol-fall linear infinite; }


/* Room for the lights to hang between the top bar and the second bar */
.gc-band.has-garland .gc-navbar { margin-top: 22px; }
.gc-band.has-garland .gc-topbar { position: relative; }
.gc-sec-tab .hol-dot { display: inline-block; width: 7px; height: 7px; border-radius: 50%; background: #E5502F; margin-right: 6px; vertical-align: 1px;
  box-shadow: 0 0 8px 2px rgba(229,80,47,0.55); animation: hol-twinkle 3s ease-in-out infinite; }

/* Peppermint touches on the Homeroom feed (CommunityFeed adds .cm-holiday) */
@keyframes hol-candy { from { background-position: 0 0, 0 0; } to { background-position: 0 0, 28.28px 0; } }
.cm-holiday .cm-composer::before { display: block; height: 5px; z-index: 1;
  background: linear-gradient(180deg, rgba(255,255,255,0.45), rgba(255,255,255,0) 55%, rgba(120,10,30,0.10)),
              repeating-linear-gradient(-45deg, #C8304B 0 5px, #fff 5px 10px);
  animation: hol-candy 2.4s linear infinite; }
.hol-pep { display: inline-flex; flex-shrink: 0; padding: 2.5px; border-radius: 50%;
  background: repeating-conic-gradient(#C8304B 0 22.5deg, #fff 22.5deg 45deg); box-shadow: 0 1px 3px rgba(200,48,75,0.25); }
.hol-pep > .cm-avatar { width: 36px; height: 36px; }
.cm-holiday .cm-action-btn.is-liked { border: 2px solid transparent; padding: 4px 10px; color: #C8304B;
  background: linear-gradient(#FBE3E7, #FBE3E7) padding-box, repeating-linear-gradient(-45deg, #C8304B 0 4px, #fff 4px 8px) border-box; }
.cm-holiday .hol-twine { margin-left: auto; align-self: flex-start; margin-top: 4px; width: 13px; height: 9px; flex-shrink: 0;
  border: 1.2px solid #C9A27A; border-right: none; border-bottom: none; border-radius: 9px 0 0 0; }
.cm-holiday .hol-twine + .cm-post-tag { margin-left: -4px; border-radius: 0 6px 6px 0; padding: 3px 11px 3px 17px;
  clip-path: polygon(7px 0, 100% 0, 100% 100%, 7px 100%, 0 50%);
  background-image: radial-gradient(circle at 9px 50%, #fff 2px, transparent 2.6px); }

/* Official Sentenco posts in the season: a peppermint ribbon on top, a warm tint, a red Official tag. */
.cm-holiday .cm-post--brand { background: linear-gradient(180deg, #FFF6F3 0%, #fff 60%); box-shadow: 0 0 0 1.5px #F4C9D0, 0 12px 30px -18px rgba(200,48,75,0.45); }
.cm-holiday .cm-post--brand::before { content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none;
  background: repeating-linear-gradient(-45deg, #C8304B 0 5px, #fff 5px 10px);
  -webkit-mask: linear-gradient(#000 0 0) top / 100% 5px no-repeat; mask: linear-gradient(#000 0 0) top / 100% 5px no-repeat; }
.cm-holiday .cm-post--brand .cm-official-tag { background: #C8304B; }

@media (max-width: 720px) {
  .hol-garland { left: 18px; right: 18px; }
  .hol-swag:nth-child(n+7) { display: none; }
  .hol-snow i:nth-child(2n) { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  .hol-snow { display: none; }
  .hol-bulb, .gc-sec-tab .hol-dot, .cm-holiday .cm-composer::before { animation: none; }
}
`;
