"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { PORTRAITS } from "@/lib/profile";
import { useScrollStage } from "@/components/layouts/_shared/useScrollStage";
import { ROUNDS } from "./plant";
import type { Plant } from "./scene";

/* The factory: a sticky picture of the plant with the stops scrolling over it.
   Every word is ordinary HTML in ordinary scroll, so the page reads the same
   with no canvas. The scene loads after first paint, only here, and only when
   motion is welcome and WebGL works; otherwise the still stays. */

export function Factory({ children, sky, checks }: { children: ReactNode; sky: ReactNode; checks: string }) {
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const { mode, actor } = useScrollStage<Plant>(root, stage, async (onLost) => {
    const photo = new Image();
    photo.src = PORTRAITS.cutout.src;
    const font = getComputedStyle(document.documentElement).getPropertyValue("--font-display");
    const [{ createPlant }] = await Promise.all([import("./scene"), photo.decode(), document.fonts.load(`800 40px ${font}`).catch(() => [])]);
    if (!canvas.current) throw new Error("gone");
    return createPlant({ canvas: canvas.current, font, photo, onLost });
  });

  const [round, setRound] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [caught, setCaught] = useState(0);
  const [done, setDone] = useState(false);
  useEffect(() => { actor.current?.bench(round, picked); }, [round, picked, mode, actor]);

  const r = ROUNDS[round];
  const pick = (i: number) => {
    if (picked !== null) return;
    setPicked(i);
    if (i === r.broken) setCaught((c) => c + 1);
  };
  const next = () => {
    setPicked(null);
    if (round < ROUNDS.length - 1) return setRound(round + 1);
    if (!done) return setDone(true);
    setDone(false); setRound(0); setCaught(0);
  };

  return (
    <div className="ln-plant" ref={root} data-mode={mode}>
      <div className="ln-stage" ref={stage} aria-hidden="true">
        <picture>
          <source media="(max-aspect-ratio: 9/10)" srcSet="/line-still-tall.webp" />
          <img className="ln-still" src="/line-still.webp" alt="" width={1600} height={1000} fetchPriority="high" />
        </picture>
        <canvas ref={canvas} className="ln-canvas" />
      </div>
      <div className="ln-stops">
        {children}
        <section id="ln-play" className="ln-stop" data-stop aria-labelledby="ln-play-h">
          <div className="container">
            <div className="ln-card ln-card--play">
              <h2 id="ln-play-h">{done ? `You caught ${caught} of ${ROUNDS.length}` : "Which one is broken?"}</h2>
              {done ? <p>{caught === ROUNDS.length ? `Good eye. Now do ${checks} checks, on every account, all day.` : `They look fine until you read the settings. That is why I have ${checks} checks reading them.`}</p> : (
                <ul className="ln-choices">
                  {r.choices.map((c, i) => (
                    <li key={`${round}-${c.name}`}>
                      <button type="button" className="ln-choice" onClick={() => pick(i)} aria-pressed={picked === i} aria-disabled={picked !== null} data-result={picked === null ? undefined : i === r.broken ? "broken" : "fine"}>
                        <strong>{c.name}</strong>
                        <span>{c.says}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <p className="ln-verdict" role="status">{done || picked === null ? "" : `${picked === r.broken ? "You beat the scanner." : "That one is fine."} ${r.why}`}</p>
              {picked !== null || done ? <button type="button" className="th-btn ln-next" onClick={next}>{done ? "Play again" : round < ROUNDS.length - 1 ? "Next three" : "See how you did"}</button> : null}
            </div>
          </div>
        </section>
        {sky}
      </div>
    </div>
  );
}
