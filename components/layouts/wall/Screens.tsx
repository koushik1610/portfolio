"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { PORTRAITS } from "@/lib/profile";
import { useScrollStage } from "@/components/layouts/_shared/useScrollStage";
import { COUNT } from "./spread";
import type { Wall } from "./scene";

/* The wall of screens, sticky behind the words. Scrolling runs the attack and
   pushes it back. Clicking any screen, or the button, starts another. Every
   word is ordinary HTML, so the page reads the same with no canvas. */

export function Screens({ children, end }: { children: ReactNode; end: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [hit, setHit] = useState<number | null>(null);
  const [quiet, setQuiet] = useState(true);
  const { mode, actor } = useScrollStage<Wall>(root, stage, async (onLost) => {
    const photo = new Image();
    photo.src = PORTRAITS.cutout.src;
    const [{ createWall }] = await Promise.all([import("./scene"), photo.decode()]);
    if (!canvas.current) throw new Error("gone");
    const room = getComputedStyle(document.documentElement).getPropertyValue("--color-paper").trim();
    return createWall({ canvas: canvas.current, photo, room, onQuiet: () => setQuiet(true), onLost });
  });

  const attack = (cell?: number) => {
    const n = actor.current?.attack(cell);
    if (n) { setHit(n); setQuiet(false); }
  };

  useEffect(() => {
    const el = root.current;
    if (!el || mode !== "live") return;
    const words = (e: Event) => (e.target as Element).closest("a, button, details, .wl-note, .wl-name, .wl-hero__say") !== null;
    const move = (e: PointerEvent) => {
      const a = actor.current;
      if (!a || e.pointerType === "touch") return;
      a.lean((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
      const cell = words(e) ? -1 : a.cellAt(e.clientX, e.clientY);
      a.hover(cell);
      el.style.cursor = cell >= 0 ? "pointer" : "";
    };
    const click = (e: MouseEvent) => {
      if (words(e) || window.getSelection()?.toString()) return;
      const cell = actor.current?.cellAt(e.clientX, e.clientY) ?? -1;
      if (cell >= 0) attack(cell);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("click", click);
    return () => { el.removeEventListener("pointermove", move); el.removeEventListener("click", click); };
  });

  return (
    <div className="wl-ride" ref={root} data-mode={mode}>
      <div className="wl-stage" ref={stage} aria-hidden="true">
        <picture>
          <source media="(max-aspect-ratio: 9/10)" srcSet="/wall/still-tall.webp" />
          <img className="wl-still" src="/wall/still.webp" alt="" width={1600} height={1000} fetchPriority="high" />
        </picture>
        <canvas ref={canvas} className="wl-canvas" />
      </div>
      <div className="wl-stops">
        {children}
        <section id="wl-try" className="wl-stop wl-stop--end" data-stop aria-labelledby="wl-try-h">
          <div className="container wl-end">
            {end}
            {mode === "live" ? (
              <div className="wl-try">
                <button type="button" className="th-btn th-btn--primary" onClick={() => attack()}>Attack a screen</button>
                <p role="status">{hit === null ? "Or click any one of them." : quiet ? `Pushed back. It had taken ${hit} of ${COUNT.toLocaleString("en-US")} screens.` : "It is spreading."}</p>
              </div>
            ) : null}
          </div>
        </section>
      </div>
    </div>
  );
}
