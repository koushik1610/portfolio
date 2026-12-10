"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { PORTRAITS } from "@/lib/profile";
import { TRAIL, createLens, scanPicture, type Word } from "./scan";

/* The hero. A pointer drags a liquid lens over it, and scrolling floods the
   whole screen with the view underneath. With no pointer the lens wanders on
   its own. Reduced motion, or no WebGL, gets one still opening. */

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

export function Unmask({ first, last, say, see }: { first: string; last: string; say: ReactNode; see: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const me = useRef<HTMLImageElement>(null);
  const sayRef = useRef<HTMLDivElement>(null);
  const seeRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<"loading" | "live" | "still">("loading");

  useEffect(() => {
    const el = stage.current!, cv = canvas.current!, img = me.current!, wrap = root.current!;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let dead = false, raf = 0, seen = true, w = 1, h = 1, eye: [number, number] = [0, 0], flood = 0, floodAt = 0;
    let lens: ReturnType<typeof createLens>;
    const css = getComputedStyle(document.documentElement);
    const token = (n: string) => css.getPropertyValue(n).trim();
    const colors = { dark: token("--color-dark"), line: token("--color-line"), fill: token("--color-dark-2"), dim: token("--color-dim"), hot: token("--color-hot") };
    const points = new Float32Array(TRAIL * 3);
    const trail: { x: number; y: number; born: number }[] = [];
    let lastMove = -1e9, lastDrop = 0;

    const paint = () => {
      const r = cv.getBoundingClientRect();
      w = r.width; h = r.height;
      const words: Word[] = [...el.querySelectorAll<HTMLElement>("[data-word]")].map((s) => {
        const b = s.getBoundingClientRect();
        return { text: (s.textContent ?? "").toUpperCase(), x: b.left - r.left, y: b.top - r.top, w: b.width, h: b.height, size: parseFloat(getComputedStyle(s).fontSize) };
      });
      const b = img.getBoundingClientRect();
      const box = { x: b.left - r.left, y: b.top - r.top, w: b.width, h: b.height };
      eye = [box.x + box.w * 0.46, box.y + box.h * 0.26];
      lens.paint(scanPicture({ w, h, ratio: Math.min(window.devicePixelRatio || 1, 1.75), words, me: box, img, font: token("--font-display"), weight: "850", body: token("--font-body"), colors }), w, h);
    };
    const size = () => Math.min(w, h) * (w < 700 ? 0.13 : 0.105);

    function frame(ms: number, only?: boolean) {
      if (!only) raf = requestAnimationFrame(frame);
      const now = ms / 1000;
      const scroll = calm ? 0 : clamp01(-wrap.getBoundingClientRect().top / Math.max(1, wrap.offsetHeight - h));
      floodAt = scroll;
      flood += (floodAt - flood) * (only ? 1 : 0.14);
      if (!calm && now - lastMove > 2.2 && now - lastDrop > 0.05) {
        /* Nobody is steering, so it looks around his face and along his name. */
        lastDrop = now;
        const a = now * 0.75;
        trail.push({ x: eye[0] + Math.sin(a) * w * 0.2 + Math.sin(a * 2.3) * w * 0.05, y: eye[1] + h * 0.06 + Math.cos(a * 1.4) * h * 0.2, born: now });
      }
      while (trail.length > TRAIL) trail.shift();
      points.fill(0);
      const R = size();
      if (calm) {
        [[0.1, 0.02, 1.75], [0.16, 0.22, 1.35], [0.07, 0.4, 1.1]].forEach(([dx, dy, s], i) => points.set([eye[0] + dx * w * 0.6, eye[1] + dy * h, R * s], i * 3));
      } else trail.forEach((p, i) => {
        const life = clamp01(1 - (now - p.born) / 1.5);
        points.set([p.x, p.y, R * Math.sqrt(life) * 0.62], i * 3);
      });
      const f = clamp01(flood / 0.62);
      lens.draw(points, [eye[0], eye[1], f > 0.001 ? f * f * Math.hypot(w, h) * 1.1 : 0], calm ? 0 : now);
      if (!calm) {
        sayRef.current!.style.opacity = String(clamp01(1 - flood * 5));
        sayRef.current!.style.visibility = flood > 0.2 ? "hidden" : "visible";
        const shown = clamp01((flood - 0.5) / 0.18);
        seeRef.current!.style.opacity = String(shown);
        seeRef.current!.style.transform = `translateY(${(1 - shown) * 24}px)`;
      }
    }
    const sync = () => { cancelAnimationFrame(raf); if (!calm && seen && !document.hidden) raf = requestAnimationFrame(frame); };
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      if (y < 0 || y > r.height) return;
      const now = performance.now() / 1000;
      lastMove = now;
      const p = trail[trail.length - 1];
      if (!p || Math.hypot(p.x - x, p.y - y) > 12) trail.push({ x, y, born: now }); else { p.born = now; p.x = x; p.y = y; }
    };
    let stop = () => {};
    const start = async () => {
      try {
        await Promise.all([img.decode(), document.fonts.load(`850 40px ${token("--font-display")}`).catch(() => [])]);
        if (dead) return;
        const px = document.createElement("canvas").getContext("2d")!;
        px.fillStyle = colors.line; px.fillRect(0, 0, 1, 1);
        const [a, b, c] = px.getImageData(0, 0, 1, 1).data;
        lens = createLens(cv, [a / 255, b / 255, c / 255], () => { cancelAnimationFrame(raf); setMode("still"); });
        paint();
        setMode(calm ? "still" : "live");
        if (calm) requestAnimationFrame((t) => { paint(); frame(t, true); });
        let due = 0;
        const ro = new ResizeObserver(() => { window.clearTimeout(due); due = window.setTimeout(() => { paint(); if (calm) frame(0, true); }, 120); });
        ro.observe(el);
        const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; sync(); });
        io.observe(el);
        document.addEventListener("visibilitychange", sync);
        window.addEventListener("pointermove", move, { passive: true });
        sync();
        stop = () => {
          window.clearTimeout(due);
          ro.disconnect(); io.disconnect();
          document.removeEventListener("visibilitychange", sync);
          window.removeEventListener("pointermove", move);
          lens.dispose();
        };
      } catch { if (!dead) setMode("still"); }
    };
    const id = window.setTimeout(start, 60);
    return () => { dead = true; window.clearTimeout(id); cancelAnimationFrame(raf); stop(); };
  }, []);

  return (
    <div className="un-wrap" ref={root} data-mode={mode}>
      <div className="un-stage" ref={stage}>
        <h1 className="un-name">
          <span className="un-first" data-word="">{first}</span>{" "}
          <span className="un-last" data-word="">{last}</span>
        </h1>
        {/* eslint-disable-next-line @next/next/no-img-element -- static export, unoptimized images */}
        <img ref={me} className="un-me" src={PORTRAITS.cutout.src} alt={PORTRAITS.cutout.alt} width={PORTRAITS.cutout.width} height={PORTRAITS.cutout.height} fetchPriority="high" />
        <canvas ref={canvas} className="un-lens" aria-hidden="true" />
        <div className="un-say container" ref={sayRef}>{say}</div>
        <div className="un-see" ref={seeRef}>{see}</div>
      </div>
    </div>
  );
}
