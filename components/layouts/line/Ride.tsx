"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { PIPELINE_STAGES, PORTRAITS } from "@/lib/profile";
import { MAX_UNITS, START_UNITS, STATIONS, findBottleneck, setUnits, warmSim, type State, type StationId, type Units } from "./sim";
import { useScrollStage } from "@/components/layouts/_shared/useScrollStage";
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
  const sim = useMemo(() => warmSim(), []);
  /* "still" is a layout of its own: one picture behind the hero, then the stops close up. */
  const { mode, actor: mini } = useScrollStage<Miniature>(root, stage, async (onLost) => {
    const photo = new Image();
    photo.src = PORTRAITS.cutout.src;
    const css = getComputedStyle(document.documentElement);
    const font = css.getPropertyValue("--font-display");
    const [{ createMiniature }] = await Promise.all([import("./scene"), photo.decode(), document.fonts.load(`400 40px ${font}`).catch(() => [])]);
    if (!canvas.current) throw new Error("gone");
    let beat = 0;
    return createMiniature({
      canvas: canvas.current, sim, font, photo, onLost,
      paper: css.getPropertyValue("--color-paper").trim(),
      plates: PLATES,
      /* The panel reads the line four times a second, not every frame. */
      onFrame: () => {
        if (performance.now() - beat < 250) return;
        beat = performance.now();
        setStates((was) => (sim.stations.every((s, i) => s.state === was[i]) ? was : sim.stations.map((s) => s.state)));
      },
    });
  });
  const live = mode === "live";
  const [units, setUnitsState] = useState<Units>(START_UNITS);
  const [states, setStates] = useState<State[]>(() => sim.stations.map((s) => s.state));
  const bottleneck = useMemo(() => findBottleneck(units), [units]);

  useEffect(() => { mini.current?.setBottleneck(bottleneck); }, [bottleneck, live, mini]);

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
