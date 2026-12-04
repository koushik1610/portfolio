import { useEffect, useRef } from "react";
import { REST, coast, moving, impulse, scrollImpulse, stillTurn, dragTurn, drag, type Spin } from "./physics";

/* The DOM side of the ribbon. The physics is pure, in ./physics.ts; this wires it to
   the pointer, the scroll, the Turn and Pause buttons and the reduced-motion setting,
   and writes one custom property (--hx-boost, a phase in degrees) per frame. */
export function useRibbon(paused: boolean) {
  const stageRef = useRef<HTMLDivElement>(null);
  const kick = useRef<(deg: number) => void>(() => {});
  const pausedRef = useRef(paused);
  const halt = useRef<() => void>(() => {});

  /* Pause holds everything: the CSS wave (data-paused) and any coasting boost (halt). */
  useEffect(() => {
    pausedRef.current = paused;
    if (paused) halt.current();
  }, [paused]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    let still = query.matches;
    let spin: Spin = REST;
    let raf = 0;
    let last = 0;
    let visible = true;
    let held: { id: number; x: number; y: number; t: number } | null = null;

    const write = () => stage.style.setProperty("--hx-boost", `${spin.phase.toFixed(2)}deg`);
    /* A drag can fire several pointer events a frame; its write waits for the next one. */
    let dragRaf = 0;
    const writeSoon = () => {
      if (!dragRaf) dragRaf = requestAnimationFrame(() => { dragRaf = 0; write(); });
    };
    const blocked = () => !visible || document.hidden || still || pausedRef.current;

    const frame = (t: number) => {
      /* The first frame after a start only sets the clock; motion begins on the next. */
      spin = coast(spin, last ? (t - last) / 1000 : 0);
      last = t;
      write();
      if (moving(spin) && !blocked()) raf = requestAnimationFrame(frame);
      else { spin = { ...spin, vel: 0 }; raf = 0; }
    };
    const run = () => {
      if (raf || blocked()) return;
      last = 0;
      raf = requestAnimationFrame(frame);
    };
    const stop = () => { cancelAnimationFrame(raf); raf = 0; spin = { ...spin, vel: 0 }; };
    /* Pause also lets go of a drag in progress, so unpausing never resumes a stale one. */
    halt.current = () => { stop(); endDrag(); };

    const endDrag = () => {
      if (held && stage.hasPointerCapture(held.id)) stage.releasePointerCapture(held.id);
      held = null;
      stage.classList.remove("is-dragging");
    };

    /* Reduced motion can turn on mid-drag: the drag ends and nothing coasts. */
    const onMotionPref = () => {
      still = query.matches;
      if (still) { endDrag(); stop(); }
    };

    kick.current = (deg: number) => {
      if (pausedRef.current) return;
      if (still) { spin = stillTurn(spin, deg); write(); return; }
      spin = impulse(spin, deg);
      run();
    };

    const onDown = (e: PointerEvent) => {
      if (pausedRef.current) return;
      held = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() };
      stage.setPointerCapture(e.pointerId);
      stage.classList.add("is-dragging");
    };
    const onMove = (e: PointerEvent) => {
      if (!held || e.pointerId !== held.id || pausedRef.current) return;
      const now = performance.now();
      spin = drag(spin, dragTurn(e.clientX - held.x, e.clientY - held.y), (now - held.t) / 1000, still);
      held = { ...held, x: e.clientX, y: e.clientY, t: now };
      writeSoon();
    };
    const onUp = (e: PointerEvent) => {
      if (!held || e.pointerId !== held.id) return;
      endDrag();
      run();
    };

    let lastY = window.scrollY;
    const onScroll = () => {
      const dy = window.scrollY - lastY;
      lastY = window.scrollY;
      if (!dy || blocked()) return;
      spin = impulse(spin, scrollImpulse(dy));
      run();
    };

    /* Off screen the CSS wave pauses (class) and any coasting stops. */
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      stage.classList.toggle("is-offscreen", !visible);
      if (!visible) stop();
    });
    io.observe(stage);
    const onVis = () => { if (document.hidden) stop(); };

    stage.addEventListener("pointerdown", onDown);
    stage.addEventListener("pointermove", onMove);
    stage.addEventListener("pointerup", onUp);
    stage.addEventListener("pointercancel", onUp);
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("visibilitychange", onVis);
    query.addEventListener("change", onMotionPref);

    return () => {
      stop();
      cancelAnimationFrame(dragRaf);
      endDrag();
      io.disconnect();
      stage.removeEventListener("pointerdown", onDown);
      stage.removeEventListener("pointermove", onMove);
      stage.removeEventListener("pointerup", onUp);
      stage.removeEventListener("pointercancel", onUp);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onVis);
      query.removeEventListener("change", onMotionPref);
      kick.current = () => {};
      halt.current = () => {};
    };
  }, []);

  return { stageRef, kick };
}
