"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { PORTRAITS } from "@/lib/profile";
import { useScrollStage } from "@/components/layouts/_shared/useScrollStage";
import { gateOpen } from "./machine";
import type { Machine } from "./scene";

/* The teardown: a sticky machine that comes apart as the stops scroll past it,
   and a gate at the end that the visitor works. The stops are ordinary HTML. */

const mood = (sure: number) => (sure >= 0.95 ? "certain" : sure >= 0.7 ? "confident" : sure >= 0.4 ? "fairly sure" : "guessing");

export function Teardown({ hero, children, hook }: { hero: ReactNode; children: ReactNode; hook: string }) {
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [sure, setSure] = useState(0.6);
  const [ruleAllows, setRule] = useState(false);
  const { mode, actor } = useScrollStage<Machine>(root, stage, async (onLost) => {
    const photo = new Image();
    photo.src = PORTRAITS.cutout.src;
    const [{ createMachine }] = await Promise.all([import("./scene"), photo.decode()]);
    if (!canvas.current) throw new Error("gone");
    return createMachine({ canvas: canvas.current, photo, onLost });
  });
  const open = gateOpen({ sure, ruleAllows });

  useEffect(() => { actor.current?.request(open, sure); }, [open, sure, mode, actor]);
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") (window as unknown as { __rack: Machine | null }).__rack = actor.current;
  }, [mode, actor]);

  return (
    <div className="rk-ride" ref={root} data-mode={mode}>
      <div className="rk-stage" ref={stage} aria-hidden="true">
        <picture>
          <source media="(max-aspect-ratio: 9/10)" srcSet="/rack/still-tall.webp" />
          <img className="rk-still" src="/rack/still.webp" alt="" width={1600} height={1000} fetchPriority="high" />
        </picture>
        <canvas ref={canvas} className="rk-canvas" />
      </div>
      <div className="rk-stops">
        {hero}
        {children}
        <section className="rk-stop rk-stop--gate" data-stop aria-labelledby="rk-gate-h">
          <div className="container">
            <div className="rk-note">
              <h2 id="rk-gate-h">The gate is not a model</h2>
              <p className="lead">{hook}</p>
              <div className="rk-try">
                <p className="rk-verdict" role="status" data-open={open || undefined}>{open ? "Gate open" : "Gate shut"}</p>
                <div className="rk-field">
                  <label htmlFor="rk-sure">The model says yes. It is <strong>{mood(sure)}</strong>.</label>
                  <input id="rk-sure" type="range" min={0} max={100} step={5} value={Math.round(sure * 100)} onChange={(e) => setSure(Number(e.target.value) / 100)} aria-valuetext={mood(sure)} />
                </div>
                <label className="rk-rule">
                  <input type="checkbox" role="switch" checked={ruleAllows} onChange={(e) => setRule(e.target.checked)} />
                  <span>A written rule allows it</span>
                </label>
                <p className="rk-aside">{open ? "The rule opened it. How sure the model is made no difference." : sure >= 0.95 ? "Certain, and the gate still has not asked." : "Try making the model more sure."}</p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
