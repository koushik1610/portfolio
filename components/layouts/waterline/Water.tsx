"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { PORTRAITS } from "@/lib/profile";
import { splash, step, surface } from "./wave";

/* The hero. He stands in the water, and the pointer makes the waves. The canvas
   draws everything below the surface: the water, and him seen through it. */

const GRAIN = 7;

export function Water({ children }: { children: ReactNode }) {
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const me = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const el = stage.current, cv = canvas.current, img = me.current;
    const g = cv?.getContext("2d");
    if (!el || !cv || !img || !g) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const token = (n: string) => getComputedStyle(el).getPropertyValue(n).trim();
    const top = token("--color-shallow"), deep = token("--color-water"), foam = token("--color-foam");
    let w = 0, h = 0, line = 0, raf = 0, last = 0, clock = 0, seen = true;
    let s = surface(2);
    let box = { x: 0, y: 0, w: 0, h: 0 };

    const level = (x: number) => {
      const i = Math.min(s.y.length - 1, Math.max(0, x / GRAIN)), a = Math.floor(i), b = Math.min(s.y.length - 1, a + 1);
      return line + s.y[a] + (s.y[b] - s.y[a]) * (i - a) + Math.sin(x * 0.011 + clock * 1.1) * 4 + Math.sin(x * 0.027 - clock * 1.7) * 2;
    };
    const draw = () => {
      g.clearRect(0, 0, w, h);
      const under = () => {
        g.beginPath();
        g.moveTo(0, level(0));
        for (let x = GRAIN; x <= w + GRAIN; x += GRAIN) g.lineTo(x, level(x));
        g.lineTo(w, h); g.lineTo(0, h); g.closePath();
      };
      g.save();
      under(); g.clip();
      const fill = g.createLinearGradient(0, line, 0, h);
      fill.addColorStop(0, top); fill.addColorStop(1, deep);
      g.fillStyle = fill; g.fillRect(0, line - 120, w, h - line + 120);
      /* Him, bent by the water: the picture in thin strips, each a little aside. */
      if (img.complete && img.naturalWidth) {
        const k = img.naturalHeight / box.h;
        g.globalAlpha = 0.5;
        for (let y = Math.max(0, Math.round(line - 120 - box.y)); y < box.h; y += 3) {
          const dip = Math.max(0, box.y + y - line);
          const dx = Math.sin(y * 0.055 + clock * 2) * Math.min(9, 2 + dip * 0.05) + s.y[Math.min(s.y.length - 1, Math.floor((box.x + box.w / 2) / GRAIN))] * 0.4;
          g.drawImage(img, 0, y * k, img.naturalWidth, 3 * k, box.x + dx - box.w * 0.02, box.y + y, box.w * 1.04, 3);
        }
        g.globalAlpha = 1;
        const veil = g.createLinearGradient(0, line, 0, Math.min(h, box.y + box.h));
        veil.addColorStop(0, `${deep}00`); veil.addColorStop(1, deep);
        g.fillStyle = veil; g.fillRect(0, line, w, h - line);
      }
      g.restore();
      g.beginPath();
      for (let x = 0; x <= w + GRAIN; x += GRAIN) g[x ? "lineTo" : "moveTo"](x, level(x));
      g.strokeStyle = foam; g.lineWidth = 3; g.stroke();
    };
    const size = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = el.clientWidth; h = el.clientHeight; line = h * Number(token("--line"));
      cv.width = w * dpr; cv.height = h * dpr;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const r = img.getBoundingClientRect(), o = el.getBoundingClientRect();
      box = { x: r.left - o.left, y: Math.round(r.top - o.top), w: r.width, h: r.height };
      s = surface(Math.ceil(w / GRAIN) + 2);
      draw();
    };
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      let dt = Math.min(0.05, (now - (last || now)) / 1000);
      last = now; clock += dt;
      for (; dt > 0; dt -= 1 / 60) step(s);
      draw();
    };
    const sync = () => {
      cancelAnimationFrame(raf); last = 0;
      if (!calm && seen && !document.hidden) raf = requestAnimationFrame(tick);
    };

    let py: number | null = null;
    const at = (e: PointerEvent) => { const o = el.getBoundingClientRect(); return { x: e.clientX - o.left, y: e.clientY - o.top }; };
    const move = (e: PointerEvent) => {
      const p = at(e), was = py;
      py = p.y;
      if (was === null || Math.abs(p.y - line) > 130) return;
      splash(s, p.x / GRAIN, Math.max(-9, Math.min(9, (p.y - was) * 0.3 + Math.abs(e.movementX) * 0.05)), 4);
    };
    const drop = (e: PointerEvent) => {
      if ((e.target as Element).closest("a, button")) return;
      splash(s, at(e).x / GRAIN, 22, 6);
    };
    const leave = () => { py = null; };

    size();
    if (!img.complete) img.addEventListener("load", size, { once: true });
    const ro = new ResizeObserver(size);
    ro.observe(el);
    const io = new IntersectionObserver(([x]) => { seen = x.isIntersecting; sync(); });
    io.observe(el);
    document.addEventListener("visibilitychange", sync);
    /* One splash on arrival, under him, so it is plainly water. */
    const hello = window.setTimeout(() => splash(s, (box.x + box.w / 2) / GRAIN, 16, 9), 700);
    if (!calm) {
      el.addEventListener("pointermove", move);
      el.addEventListener("pointerdown", drop);
      el.addEventListener("pointerleave", leave);
    }
    return () => {
      cancelAnimationFrame(raf); clearTimeout(hello); ro.disconnect(); io.disconnect();
      img.removeEventListener("load", size);
      document.removeEventListener("visibilitychange", sync);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerdown", drop);
      el.removeEventListener("pointerleave", leave);
    };
  }, []);

  return (
    <div className="wt-stage" ref={stage}>
      {/* eslint-disable-next-line @next/next/no-img-element -- static export, unoptimized images */}
      <img ref={me} className="wt-me" src={PORTRAITS.cutout.src} alt={PORTRAITS.cutout.alt} width={PORTRAITS.cutout.width} height={PORTRAITS.cutout.height} fetchPriority="high" />
      <canvas ref={canvas} className="wt-canvas" aria-hidden="true" />
      {children}
    </div>
  );
}
