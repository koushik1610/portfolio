"use client";

import { useEffect, useRef } from "react";
import { drawMarble, createMarble } from "./shader";

/* The slow marbled ground. It draws only while it is on screen and the tab is
   visible, holds one still frame under reduced motion, and caps its pixel
   ratio. Without WebGL2 the canvas stays hidden and the gradient behind it
   (styles.css) stands in. */

const MAX_DPR = 1.25;
const FRAME_MS = 1000 / 30;

export function Marble({ className }: { className: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    let marble = createMarble(canvas);
    if (!marble) return;

    let raf = 0;
    let last = 0;
    let time = 0;
    let onScreen = true;

    const draw = () => {
      if (!marble) return;
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      drawMarble(marble, dpr, time);
      canvas.dataset.live = "true";
    };
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (now - last < FRAME_MS - 1) return;
      /* A long gap (a hidden tab) must not jump the pattern. */
      time += Math.min(now - last, 100) / 1000;
      last = now;
      draw();
    };
    const sync = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      const moving = Boolean(marble) && onScreen && !document.hidden && !calm.matches;
      canvas.dataset.moving = String(moving);
      if (moving) raf = requestAnimationFrame(tick);
    };

    const seen = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      sync();
    });
    seen.observe(canvas);
    const sized = new ResizeObserver(draw);
    sized.observe(canvas);

    const onLost = (e: Event) => {
      e.preventDefault();
      marble = null;
      delete canvas.dataset.live;
      sync();
    };
    const onRestored = () => {
      marble = createMarble(canvas);
      draw();
      sync();
    };
    canvas.addEventListener("webglcontextlost", onLost);
    canvas.addEventListener("webglcontextrestored", onRestored);
    document.addEventListener("visibilitychange", sync);
    calm.addEventListener("change", sync);
    draw();
    sync();

    return () => {
      cancelAnimationFrame(raf);
      seen.disconnect();
      sized.disconnect();
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      document.removeEventListener("visibilitychange", sync);
      calm.removeEventListener("change", sync);
    };
  }, []);

  return <canvas ref={ref} className={className} aria-hidden="true" />;
}
