"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { PORTRAITS } from "@/lib/profile";
import { useScrollStage } from "@/components/layouts/_shared/useScrollStage";
import type { Wall } from "./scene";

/* The flight: a sticky tunnel of screens. Each stop that scrolls past takes one
   project off the wall. The stops are ordinary HTML. */
export function Flight({ children, pictures }: { children: ReactNode; pictures: string[] }) {
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const { mode, actor } = useScrollStage<Wall>(root, stage, async (onLost) => {
    const load = async (src: string) => { const i = new Image(); i.src = src; await i.decode(); return i; };
    const [{ createWall }, photo, ...shots] = await Promise.all([import("./scene"), load(PORTRAITS.cutout.src), ...pictures.map(load)]);
    if (!canvas.current) throw new Error("gone");
    return createWall({ canvas: canvas.current, photo, pictures: shots, onLost });
  });

  useEffect(() => {
    if (mode !== "live" || !window.matchMedia("(hover: hover)").matches) return;
    const move = (e: PointerEvent) => actor.current?.look((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, [mode, actor]);

  return (
    <div className="wl-flight" ref={root} data-mode={mode}>
      <div className="wl-stage" ref={stage} aria-hidden="true">
        <picture>
          <source media="(max-aspect-ratio: 9/10)" srcSet="/wall/still-tall.webp" />
          <img className="wl-still" src="/wall/still.webp" alt="" width={1600} height={1000} fetchPriority="high" />
        </picture>
        <canvas ref={canvas} className="wl-canvas" />
      </div>
      <div className="wl-stops">{children}</div>
    </div>
  );
}
