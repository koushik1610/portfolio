"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { PIPELINE_STAGES, PORTRAITS } from "@/lib/profile";
import { MAX_UNITS, START_UNITS, STATIONS, findBottleneck, setUnits, warmSim, type State, type StationId, type Units } from "./sim";
import type { Miniature } from "./scene";

/* The ride: a sticky picture of the line with the stops scrolling over it. The
   stops are ordinary HTML in ordinary scroll, so the page reads the same with no
   canvas. The canvas loads after first paint, only here, and only when motion
   is welcome and WebGL works; otherwise the still stays. */

const NAME = Object.fromEntries(PIPELINE_STAGES.map((s) => [s.id, s.plate])) as Record<StationId, string>;
const UNIT_LABEL: Record<StationId, string> = { triage: "Triage models", analysis: "Analysis models", review: "Reviewers" };
const STATE_LABEL: Record<State, string> = { working: "Working", waiting: "Waiting for work", blocked: "Blocked" };
const PLATES = PIPELINE_STAGES.map((s) => s.plate);

export function Ride({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const mini = useRef<Miniature | null>(null);
  const sim = useMemo(() => warmSim(), []);
  /* "still" is a layout of its own: one picture behind the hero, then the stops close up. */
  const [mode, setMode] = useState<"loading" | "live" | "still">(() => (window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "still" : "loading"));
  const live = mode === "live";
  const [units, setUnitsState] = useState<Units>(START_UNITS);
  const [states, setStates] = useState<State[]>(() => sim.stations.map((s) => s.state));
  const bottleneck = useMemo(() => findBottleneck(units), [units]);

  useEffect(() => { mini.current?.setBottleneck(bottleneck); }, [bottleneck, live]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let dead = false;
    let cleanup = () => {};
    const start = async () => {
      const photo = new Image();
      photo.src = PORTRAITS.cutout.src;
      const css = getComputedStyle(document.documentElement);
      const font = css.getPropertyValue("--font-display");
      try {
        const [{ createMiniature }] = await Promise.all([import("./scene"), photo.decode(), document.fonts.load(`400 40px ${font}`).catch(() => [])]);
        if (dead || !canvas.current || !root.current || !stage.current) return;
        let beat = 0;
        const m = createMiniature({
          canvas: canvas.current, sim, font, photo,
          paper: css.getPropertyValue("--color-paper").trim(),
          plates: PLATES,
          /* The panel reads the line four times a second, not every frame. */
          onFrame: () => {
            if (performance.now() - beat < 250) return;
            beat = performance.now();
            setStates((was) => (sim.stations.every((s, i) => s.state === was[i]) ? was : sim.stations.map((s) => s.state)));
          },
          onLost: () => setMode("still"),
        });
        mini.current = m;

        /* Scroll to stop number: how far the middle of the screen is between the
           middles of the stops either side of it. */
        const stops = [...root.current.querySelectorAll<HTMLElement>("[data-stop]")];
        let mids: number[] = [];
        const measure = () => { mids = stops.map((s) => { const r = s.getBoundingClientRect(); return r.top + window.scrollY + r.height / 2; }); };
        const place = (jump = false) => {
          const y = window.scrollY + window.innerHeight / 2;
          let i = 0;
          while (i < mids.length - 2 && y > mids[i + 1]) i++;
          m.scrollTo(i + (y - mids[i]) / (mids[i + 1] - mids[i]), jump);
        };
        const onScroll = () => place();
        const ro = new ResizeObserver(() => { m.resize(); measure(); place(); });
        ro.observe(stage.current);
        ro.observe(root.current);
        let seen = true;
        const sync = () => m.play(seen && !document.hidden);
        const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; sync(); });
        io.observe(stage.current);
        window.addEventListener("scroll", onScroll, { passive: true });
        document.addEventListener("visibilitychange", sync);
        measure();
        place(true);
        m.settle(2);
        sync();
        setMode("live");
        if (process.env.NODE_ENV !== "production") (window as unknown as { __line: Miniature }).__line = m;
        cleanup = () => {
          window.removeEventListener("scroll", onScroll);
          document.removeEventListener("visibilitychange", sync);
          ro.disconnect();
          io.disconnect();
          m.dispose();
          mini.current = null;
        };
      } catch {
        /* No WebGL, or the chunk did not arrive. */
        if (!dead) setMode("still");
      }
    };
    const id = window.setTimeout(start, 60);
    return () => { dead = true; window.clearTimeout(id); cleanup(); };
  }, [sim]);

  const change = (id: StationId, by: number) => {
    const n = Math.min(MAX_UNITS, Math.max(1, units[id] + by));
    setUnits(sim, id, n);
    setUnitsState((u) => ({ ...u, [id]: n }));
  };

  return (
    <div className="ln-ride" ref={root} data-mode={mode}>
      <div className="ln-stage" ref={stage} aria-hidden="true">
        <picture>
          <source media="(max-width: 40rem)" srcSet="/line-still-tall.webp" />
          <img className="ln-still" src="/line-still.webp" alt="" width={1600} height={900} fetchPriority="high" />
        </picture>
        <canvas ref={canvas} className="ln-canvas" />
      </div>
      <div className="ln-stops">
        {children}
        <section className="ln-stop ln-stop--panel" data-stop aria-labelledby="ln-try-h">
          <div className="ln-card container">
            <div className="ln-card__in">
              <h2 id="ln-try-h">Move the bottleneck</h2>
              <p className="ln-bottleneck" role="status">Bottleneck: <strong>{NAME[bottleneck]}</strong></p>
              <ul className="ln-panel">
                {STATIONS.map((id, i) => (
                  <li key={id} className="ln-row" data-hot={bottleneck === id || undefined}>
                    <div>
                      <p className="ln-row__name" id={`ln-u-${id}`}>{UNIT_LABEL[id]}</p>
                      <p className="ln-row__state">{live ? STATE_LABEL[states[i]] : bottleneck === id ? "Everything waits here" : "Keeping up"}</p>
                    </div>
                    <div className="ln-step" role="group" aria-labelledby={`ln-u-${id}`}>
                      <button type="button" onClick={() => change(id, -1)} aria-disabled={units[id] === 1} aria-label={`One fewer, ${UNIT_LABEL[id]}`}>
                        <svg viewBox="0 0 24 24" className="ic" aria-hidden="true"><path d="M6 12h12" /></svg>
                      </button>
                      <span className="num">{units[id]}<span className="visually-hidden"> of {MAX_UNITS}</span></span>
                      <button type="button" onClick={() => change(id, 1)} aria-disabled={units[id] === MAX_UNITS} aria-label={`One more, ${UNIT_LABEL[id]}`}>
                        <svg viewBox="0 0 24 24" className="ic" aria-hidden="true"><path d="M6 12h12M12 6v12" /></svg>
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
              <p className="ln-note">You can add reviewers. You cannot remove the last one. A model with illustrative timings.</p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
