import { useCallback, useEffect, useRef, type RefObject } from "react";
import { TUNED, loudness, quietness } from "./alarms";

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Moves the dial and the ground behind it without rendering, and calls `cross`
 *  with the level, which renders only when an alarm starts or stops. Sweeps once
 *  on load, so the visitor sees what the dial does. */
export function useDial(stage: RefObject<HTMLElement | null>, dial: RefObject<HTMLInputElement | null>, cross: (level: number) => void) {
  const held = useRef(false);
  const crossed = useRef(cross);
  useEffect(() => { crossed.current = cross; }, [cross]);

  const set = useCallback((level: number) => {
    if (!stage.current || !dial.current) return;
    stage.current.style.setProperty("--loud", String(loudness(level)));
    stage.current.style.setProperty("--quiet", String(quietness(level)));
    dial.current.value = String(level * 100);
    crossed.current(level);
  }, [stage, dial]);

  useEffect(() => {
    if (calm()) return;
    const DELAY = 1100, SWEEP = 3200;
    let raf = 0, from = 0, level = TUNED, back = 0, peak = 0;
    const step = (ms: number) => {
      if (held.current) return;
      from ||= ms;
      /* A press or a scroll sends it home early, easing rather than jumping. */
      const t = back ? (ms - back) / 320 : (ms - from - DELAY) / SWEEP;
      if (t >= 1) return set(TUNED);
      if (t > 0) set(level = back ? TUNED + (peak - TUNED) * (1 - t) ** 3 : TUNED + (1 - TUNED) * Math.sin(Math.PI * t) ** 2);
      raf = requestAnimationFrame(step);
    };
    const home = () => { if (!back) { back = performance.now(); peak = level; } };
    raf = requestAnimationFrame(step);
    window.addEventListener("pointerdown", home);
    window.addEventListener("scroll", home, { passive: true });
    return () => { cancelAnimationFrame(raf); window.removeEventListener("pointerdown", home); window.removeEventListener("scroll", home); };
  }, [set]);

  /** The visitor has the dial now. */
  return useCallback((level: number) => { held.current = true; set(level); }, [set]);
}
