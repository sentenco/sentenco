import { useEffect, useRef, useState } from "react";

// Shrinks a step that is taller than the sheet, so a Just Talk board never scrolls.
export default function FitBox({ children }) {
  const outer = useRef(null);
  const inner = useRef(null);
  const [k, setK] = useState(1);
  useEffect(() => {
    const o = outer.current, i = inner.current;
    if (!o || !i) return undefined;
    const measure = () => { const h = i.scrollHeight, H = o.clientHeight; setK(h > H + 1 ? Math.max(0.5, H / h) : 1); };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(o); ro.observe(i);
    return () => ro.disconnect();
  }, []);
  return <div ref={outer} className="fitbox"><div ref={inner} className="fit-in" style={{ transform: k < 1 ? `scale(${k})` : undefined }}>{children}</div></div>;
}
