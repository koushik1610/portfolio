"use client";

import { useEffect, useRef } from "react";
import { PORTRAITS } from "@/lib/profile";
import { flow, outlineOf, type Outline } from "./wrap";

/* The page of type with the owner standing in it. Move him, by hand or with
   the arrow keys, and every line is set again round his outline. Left alone he
   drifts; with reduced motion he stays where he is put. The type on screen is a
   picture of the sentence beside it, which is what assistive technology reads. */

/** A word between asterisks is set in the second colour. */
export function Flow({ text, label }: { text: string; label: string }) {
  const stage = useRef<HTMLDivElement>(null);
  const copy = useRef<HTMLDivElement>(null);
  const man = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const el = stage.current!, out = copy.current!, me = man.current!;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const words = text.split(/\s+/).map((t) => ({ t: t.replace(/\*/g, ""), hot: t.includes("*") }));
    const ctx = document.createElement("canvas").getContext("2d")!;
    const lines: HTMLElement[] = [];
    let outline: Outline = [];
    let dead = false, raf = 0, seen = true, w = 0, h = 0, pw = 0, ph = 0, size = 20, space = 5;
    let widths = new Float32Array(words.length);
    let x = 0, y = 0, vx = 0, vy = 0, touched = false, held = false, settle = 0, last = 0;
    const home = () => ({ x: (w - pw) / 2, y: h - ph });

    const measure = () => {
      const fresh = w === 0;
      w = el.clientWidth; h = el.clientHeight;
      const s = getComputedStyle(out);
      size = parseFloat(s.fontSize);
      ctx.font = `${s.fontWeight} ${size}px ${s.fontFamily}`;
      (ctx as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = s.letterSpacing;
      widths = Float32Array.from(words, (v) => ctx.measureText(v.t).width);
      space = ctx.measureText(" ").width;
      pw = me.offsetWidth; ph = me.offsetHeight;
      if (fresh || !touched) ({ x, y } = home());
    };
    const clamp = () => {
      x = Math.min(w - pw * 0.45, Math.max(-pw * 0.55, x));
      y = Math.min(h - ph * 0.55, Math.max(-ph * 0.12, y));
    };
    const draw = () => {
      me.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      const lh = Math.round(size * 1.14);
      const runs = flow({ widths, space, width: w, lines: Math.floor(h / lh), lh, box: { x, y, w: pw, h: ph }, outline, pad: size * 0.5, min: size * 3.2 });
      runs.forEach((r, i) => {
        let line = lines[i];
        if (!line) { line = document.createElement("span"); line.className = "fl-line"; out.appendChild(line); lines.push(line); }
        const key = r.words[0] + ":" + r.words.length;
        if (line.dataset.k !== key) {
          line.dataset.k = key;
          line.replaceChildren(...r.words.map((n, j) => {
            const t = (j ? " " : "") + words[n].t;
            if (!words[n].hot) return document.createTextNode(t);
            const b = document.createElement("b");
            b.textContent = t;
            return b;
          }));
        }
        /* Justified, unless that would open rivers: then left ragged. */
        const fill = r.words.length > 1 ? (r.w - r.natural) / (r.words.length - 1) : 0;
        const spare = fill < size * 0.42 ? fill : 0;
        line.style.wordSpacing = `${spare}px`;
        line.style.transform = `translate(${r.x}px, ${r.y}px)`;
        line.hidden = false;
      });
      for (let i = runs.length; i < lines.length; i++) lines[i].hidden = true;
    };

    const tick = (ms: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (ms - (last || ms)) / 1000);
      last = ms;
      if (held) { draw(); return; }
      if (!touched) {
        if (calm) return;
        const t = ms / 1000;
        x = home().x + Math.sin(t * 0.42) * w * 0.2;
        y = home().y + (Math.sin(t * 0.84) * 0.5 + 0.5) * h * 0.1;
        draw();
      } else if (Math.abs(vx) + Math.abs(vy) > 4) {
        x += vx * dt; y += vy * dt;
        const f = Math.exp(-dt * 4);
        vx *= f; vy *= f;
        clamp();
        draw();
      } else if (!settle) { settle = 1; draw(); }
    };
    const sync = () => { cancelAnimationFrame(raf); last = 0; if (seen && !document.hidden) raf = requestAnimationFrame(tick); };

    let px = 0, py = 0, pt = 0;
    const down = (e: PointerEvent) => {
      if (e.button) return;
      held = touched = true; vx = vy = 0; settle = 0;
      px = e.clientX; py = e.clientY; pt = performance.now();
      me.setPointerCapture(e.pointerId);
      me.dataset.held = "";
    };
    const move = (e: PointerEvent) => {
      if (!held) return;
      const now = performance.now(), dt = Math.max(8, now - pt) / 1000;
      const dx = e.clientX - px, dy = e.clientY - py;
      x += dx; y += dy;
      vx = vx * 0.6 + (dx / dt) * 0.4; vy = vy * 0.6 + (dy / dt) * 0.4;
      px = e.clientX; py = e.clientY; pt = now;
      clamp();
    };
    const up = () => {
      if (!held) return;
      held = false;
      delete me.dataset.held;
      if (calm || performance.now() - pt > 90) vx = vy = 0;
      draw();
    };
    const key = (e: KeyboardEvent) => {
      const by: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
      const d = by[e.key];
      if (!d) return;
      e.preventDefault();
      touched = true; vx = vy = 0; settle = 0;
      x += d[0] * w * 0.05; y += d[1] * h * 0.06;
      clamp(); draw();
    };

    let stop = () => {};
    (async () => {
      const img = new Image();
      img.src = PORTRAITS.cutout.src;
      await Promise.all([img.decode(), document.fonts.ready]);
      if (dead) return;
      const c = document.createElement("canvas");
      c.width = 164; c.height = 188;
      const g = c.getContext("2d", { willReadFrequently: true })!;
      g.drawImage(img, 0, 0, 164, 188);
      outline = outlineOf(g.getImageData(0, 0, 164, 188).data, 164, 188);
      measure();
      /* The face may still be on its way: set it again when it lands. */
      const s = getComputedStyle(out);
      document.fonts.load(`${s.fontWeight} 20px ${s.fontFamily}`).then(() => { if (!dead) { measure(); lines.forEach((l) => { l.dataset.k = ""; }); draw(); } }).catch(() => {});
      draw();
      el.dataset.ready = "";
      const ro = new ResizeObserver(() => { measure(); clamp(); draw(); });
      ro.observe(el);
      const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; sync(); });
      io.observe(el);
      document.addEventListener("visibilitychange", sync);
      me.addEventListener("pointerdown", down); me.addEventListener("pointermove", move);
      me.addEventListener("pointerup", up); me.addEventListener("pointercancel", up); me.addEventListener("keydown", key);
      sync();
      stop = () => {
        ro.disconnect(); io.disconnect();
        document.removeEventListener("visibilitychange", sync);
        me.removeEventListener("pointerdown", down); me.removeEventListener("pointermove", move);
        me.removeEventListener("pointerup", up); me.removeEventListener("pointercancel", up); me.removeEventListener("keydown", key);
      };
    })().catch(() => { el.dataset.plain = ""; });
    return () => { dead = true; cancelAnimationFrame(raf); stop(); out.replaceChildren(); };
  }, [text]);

  return (
    <div className="fl-stage" ref={stage}>
      <p className="fl-plain">{text.replace(/\*/g, "")}</p>
      <div className="fl-copy" ref={copy} aria-hidden="true" />
      <button type="button" className="fl-me" ref={man} aria-label={label}>
        {/* eslint-disable-next-line @next/next/no-img-element -- static export, unoptimized images */}
        <img src={PORTRAITS.cutout.src} alt="" width={PORTRAITS.cutout.width} height={PORTRAITS.cutout.height} draggable={false} fetchPriority="high" />
      </button>
    </div>
  );
}
