"use client";

import { useEffect, useRef, useState } from "react";
import { PORTRAITS } from "@/lib/profile";
import { aimAt, follow, idle, type Aim } from "./gaze";
import { createPrint, type Print } from "./print";

/* He looks at whatever you do: the pointer, a finger, or the control the
   keyboard is on. Until something moves he looks around. Reduced motion, no
   WebGL or no script all leave the plain photograph. */
export function Portrait() {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const c = canvas.current, b = box.current;
    if (!c || !b || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let dead = false, raf = 0, print: Print | null = null, last = 0, seen = true;
    let target: [number, number] | null = null;
    let lens: [number, number] = [0, 0];
    let over = false, reach = 0, t = 0, moved = -9;
    let head: Aim = { yaw: 0, pitch: 0 }, eyes: Aim = head;
    const off = new AbortController();
    const on = <K extends keyof WindowEventMap>(k: K, f: (e: WindowEventMap[K]) => void) => window.addEventListener(k, f, { passive: true, signal: off.signal });

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now; t += dt;
      const r = c.getBoundingClientRect();
      const want = target ? aimAt(target[0], target[1], r.left + r.width * 0.47, r.top + r.height * 0.26, window.innerWidth, window.innerHeight) : idle(t);
      head = follow(head, want, dt, 4.5);
      eyes = follow(eyes, want, dt, 13);
      reach += ((over && t - moved < 2.5 ? Math.min(120, r.width * 0.17) : 0) - reach) * (1 - Math.exp(-dt * 9));
      if (target) lens = [target[0] - r.left, target[1] - r.top];
      print?.draw({ head: [head.yaw, head.pitch], eyes: [eyes.yaw, eyes.pitch], lens, reach: reach < 1 ? 0 : reach });
    };
    const sync = () => { cancelAnimationFrame(raf); if (print && seen && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } };

    on("pointermove", (e) => { moved = t; target = [e.clientX, e.clientY]; const r = b.getBoundingClientRect(); over = e.pointerType !== "touch" && e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom; });
    on("pointerdown", (e) => { target = [e.clientX, e.clientY]; });
    on("focusin", (e) => { const el = e.target as HTMLElement; if (!el.matches?.(":focus-visible")) return; const r = el.getBoundingClientRect(); target = [r.left + r.width / 2, r.top + r.height / 2]; over = false; });
    document.documentElement.addEventListener("pointerleave", () => { target = null; over = false; }, { signal: off.signal });
    document.addEventListener("visibilitychange", sync, { signal: off.signal });
    const ro = new ResizeObserver(() => print?.resize());
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; sync(); });

    const load = async (src: string) => { const i = new Image(); i.src = src; await i.decode(); return i; };
    Promise.all([load(PORTRAITS.cutout.src), load("/follow/face.webp")]).then(([photo, face]) => {
      if (dead) return;
      const css = getComputedStyle(b);
      print = createPrint({ canvas: c, photo, face, ink: css.getPropertyValue("--color-dots"), shirt: css.getPropertyValue("--color-shirt") });
      c.addEventListener("webglcontextlost", () => { cancelAnimationFrame(raf); setLive(false); }, { signal: off.signal });
      ro.observe(c); io.observe(c);
      print.draw({ head: [0, 0], eyes: [0, 0], lens, reach: 0 });
      setLive(true);
      sync();
    }).catch((err) => { if (process.env.NODE_ENV !== "production") console.warn(err); });

    return () => { dead = true; off.abort(); cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); };
  }, []);

  return (
    <div className="fw-portrait" ref={box} data-live={live || undefined}>
      {/* eslint-disable-next-line @next/next/no-img-element -- static export, unoptimized images */}
      <img src={PORTRAITS.cutout.src} alt={PORTRAITS.cutout.alt} width={PORTRAITS.cutout.width} height={PORTRAITS.cutout.height} fetchPriority="high" decoding="async" />
      <canvas ref={canvas} aria-hidden="true" />
    </div>
  );
}
