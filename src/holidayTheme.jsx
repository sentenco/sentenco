// Homeroom holiday touches: string lights under the top bar, falling snow,
// snow caps on a few cards and a snowdrift at the bottom of the feed.
// Only shows in the holiday season (Dec 1 to Jan 6), so it switches itself
// off in January with no code change.

export function isHolidaySeason(d = new Date()) {
  const m = d.getMonth();
  return m === 11 || (m === 0 && d.getDate() <= 6);
}

const LIGHT_COLORS = ["#E5502F", "#F2C75C", "#3F9E6B", "#5B8FE0"];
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
              style={{ background: b.c, boxShadow: `0 0 9px 2px ${b.c}8C`, animationDelay: `${b.d}s` }}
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

export function SnowDrift() {
  return <div className="hol-drift" aria-hidden="true" />;
}

export const HOLIDAY_CSS = `
@keyframes hol-twinkle { 0%, 100% { opacity: 1; } 50% { opacity: 0.35; } }
@keyframes hol-fall { 0% { transform: translate(0, -12px); } 50% { transform: translate(10px, 50vh); } 100% { transform: translate(-4px, 102vh); } }

.hol-garland { position: absolute; left: 34px; right: 34px; top: 100%; height: 26px; display: flex; pointer-events: none; z-index: 2; }
.hol-swag { flex: 1; position: relative; height: 14px; border-bottom: 1.5px solid #3C5A4E; border-radius: 0 0 50% 50% / 0 0 14px 14px; }
.hol-bulb { position: absolute; width: 7px; height: 10px; border-radius: 50% 50% 50% 50% / 60% 60% 40% 40%; animation: hol-twinkle 3s ease-in-out infinite; }
.hol-bulb--0 { left: 50%; top: 13px; margin-left: -4px; width: 8px; height: 11px; }
.hol-bulb--1 { left: 22%; top: 8px; }
.hol-bulb--2 { right: 22%; top: 8px; }

.hol-cap { position: absolute; top: -9px; left: 26px; right: 26px; height: 16px; pointer-events: none; z-index: 2;
  background: radial-gradient(circle at 50% 100%, #fff 62%, transparent 64%) 0 0 / 34px 16px repeat-x,
              radial-gradient(circle at 50% 100%, #fff 62%, transparent 64%) 17px 5px / 52px 16px repeat-x;
  filter: drop-shadow(0 -1px 1px rgba(27,42,74,0.10)); }
.hol-cap--left { left: 30px; right: 55%; }
.hol-cap--right { left: 52%; right: 26px; }
.hol-capwrap { position: relative; }

.hol-snow { position: fixed; inset: 0; z-index: 60; pointer-events: none; overflow: hidden; }
.hol-snow i { position: absolute; top: -12px; border-radius: 50%; background: #fff; box-shadow: 0 0 4px rgba(27,42,74,0.18); animation: hol-fall linear infinite; }

.hol-drift { height: 70px; margin-top: 10px; pointer-events: none;
  background: radial-gradient(circle at 50% 100%, #fff 58%, transparent 60%) 0 0 / 140px 70px repeat-x,
              radial-gradient(circle at 50% 100%, #F8FAFD 58%, transparent 60%) 70px 22px / 180px 70px repeat-x; }

/* Room for the lights to hang between the top bar and the second bar */
.gc-band.has-garland .gc-navbar { margin-top: 22px; }
.gc-band.has-garland .gc-topbar { position: relative; }
.gc-sec-tab .hol-dot { display: inline-block; width: 7px; height: 7px; border-radius: 50%; background: #E5502F; margin-right: 6px; vertical-align: 1px;
  box-shadow: 0 0 8px 2px rgba(229,80,47,0.55); animation: hol-twinkle 3s ease-in-out infinite; }

@media (max-width: 720px) {
  .hol-garland { left: 18px; right: 18px; }
  .hol-swag:nth-child(n+7) { display: none; }
  .hol-snow i:nth-child(2n) { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  .hol-snow { display: none; }
  .hol-bulb, .gc-sec-tab .hol-dot { animation: none; }
}
`;
