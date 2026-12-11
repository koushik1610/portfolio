"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { PORTRAITS } from "@/lib/profile";
import { sunk, type Sunk } from "./sunk";
import { height, splash, step, surface, swell } from "./wave";

/* The hero. He stands in the water, and the pointer makes the waves. The canvas
   draws everything below the surface: the water, and him seen through it. */

/* Pixels between springs, and the height of one strip of him under the water. */
const GRAIN = 7, STRIP = 4;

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
    let w = 0, h = 0, line = 0, raf = 0, last = 0, clock = 0, seen = true, odd = false;
    let s = surface(2);
    let box = { x: 0, y: 0, w: 0, h: 0 };
    /* Made once per size: the colour of the water, and him below it. */
    let dpr = 1, under: Sunk | null = null;
    let fill: CanvasGradient | string = top;

    const level = (x: number) => line + height(s, x / GRAIN) + swell(x, clock);
    const draw = () => {
      g.clearRect(0, 0, w, h);
      const edge = () => {
        g.beginPath();
        for (let x = 0; x <= w + GRAIN; x += GRAIN) g.lineTo(x, level(x));
      };
      g.save();
      edge(); g.lineTo(w, h); g.lineTo(0, h); g.closePath(); g.clip();
      g.fillStyle = fill; g.fillRect(0, line - 120, w, h - line + 120);
      g.globalAlpha = 0.5;
      const push = height(s, (box.x + box.w / 2) / GRAIN) * 0.4;
      for (let y = 0; under && y < box.h - under.cut; y += STRIP) {
        const at = box.y + under.cut + y, dip = Math.max(0, at - line);
        const dx = Math.sin(y * 0.055 + clock * 2) * Math.min(9, 2 + dip * 0.05) + push;
        g.drawImage(under.picture, 0, y * dpr, under.picture.width, STRIP * dpr, box.x + dx, at, box.w, STRIP);
      }
      g.globalAlpha = 1;
      g.restore();
      edge();
      g.strokeStyle = foam; g.lineWidth = 3; g.stroke();
    };
    const size = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = el.clientWidth; h = el.clientHeight; line = h * Number(token("--line"));
      cv.width = w * dpr; cv.height = h * dpr;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const r = img.getBoundingClientRect(), o = el.getBoundingClientRect();
      box = { x: r.left - o.left, y: Math.round(r.top - o.top), w: r.width, h: r.height };
      const g2 = g.createLinearGradient(0, line, 0, h);
      g2.addColorStop(0, top); g2.addColorStop(1, deep);
      fill = g2;
      under = sunk(img, box, line, h, dpr);
      /* A phone's address bar changes the height: keep the waves for that. */
      const n = Math.ceil(w / GRAIN) + 2;
      if (n !== s.y.length) s = surface(n);
      draw();
    };
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      let dt = Math.min(0.05, (now - (last || now)) / 1000);
      last = now; clock += dt;
      for (; dt > 0; dt -= 1 / 60) step(s);
      /* Every other frame on a phone: the swell is slow enough. */
      odd = !odd;
      if (w > 700 || odd) draw();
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
      el.dataset.wet = "true";
      splash(s, p.x / GRAIN, Math.max(-9, Math.min(9, (p.y - was) * 0.3 + Math.abs(e.movementX) * 0.05)), 4);
    };
    const drop = (e: PointerEvent) => {
      if ((e.target as Element).closest("a, button")) return;
      el.dataset.wet = "true";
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
      <p className="wt-hint" aria-hidden="true">Touch the water</p>
      {children}
    </div>
  );
}
