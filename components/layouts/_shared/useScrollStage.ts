"use client";

import { useEffect, useRef, useState, type RefObject } from "react";

/* A 3D scene in a sticky stage, driven by ordinary scroll (line, rack). The
   page's [data-stop] sections are the script: the scene hears a stop number,
   0 at the first and rising by one at the middle of each. The scene loads after
   first paint, pauses off-screen, and is thrown away on the way out. Reduced
   motion, no WebGL or a missing chunk all end in "still". */

export interface StageActor {
  scrollTo(stop: number, jump?: boolean): void;
  resize(): void;
  play(on: boolean): void;
  /** Draws n frames now, before the canvas fades in. */
  settle(n: number): void;
  dispose(): void;
}
export type StageMode = "loading" | "live" | "still";

export function useScrollStage<A extends StageActor>(
  root: RefObject<HTMLElement | null>,
  stage: RefObject<HTMLElement | null>,
  create: (onLost: () => void) => Promise<A>,
): { mode: StageMode; actor: RefObject<A | null> } {
  const [mode, setMode] = useState<StageMode>(() => (window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "still" : "loading"));
  const actor = useRef<A | null>(null);
  const make = useRef(create);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let dead = false;
    let cleanup = () => {};
    const start = async () => {
      try {
        const a = await make.current(() => setMode("still"));
        if (dead || !root.current || !stage.current) return a.dispose();
        actor.current = a;
        const stops = [...root.current.querySelectorAll<HTMLElement>("[data-stop]")];
        let mids: number[] = [];
        const measure = () => { mids = stops.map((s) => { const r = s.getBoundingClientRect(); return r.top + window.scrollY + r.height / 2; }); };
        const place = (jump = false) => {
          const y = window.scrollY + window.innerHeight / 2;
          let i = 0;
          while (i < mids.length - 2 && y > mids[i + 1]) i++;
          a.scrollTo(i + (y - mids[i]) / (mids[i + 1] - mids[i]), jump);
        };
        const onScroll = () => place();
        const ro = new ResizeObserver(() => { a.resize(); measure(); place(); });
        ro.observe(stage.current);
        ro.observe(root.current);
        let seen = true;
        const sync = () => a.play(seen && !document.hidden);
        const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; sync(); });
        io.observe(stage.current);
        window.addEventListener("scroll", onScroll, { passive: true });
        document.addEventListener("visibilitychange", sync);
        measure();
        place(true);
        a.settle(2);
        sync();
        setMode("live");
        cleanup = () => {
          window.removeEventListener("scroll", onScroll);
          document.removeEventListener("visibilitychange", sync);
          ro.disconnect();
          io.disconnect();
          a.dispose();
          actor.current = null;
        };
      } catch {
        /* No WebGL, or the chunk did not arrive. */
        if (!dead) setMode("still");
      }
    };
    const id = window.setTimeout(start, 60);
    return () => { dead = true; window.clearTimeout(id); cleanup(); };
  }, [root, stage]);

  return { mode, actor };
}
