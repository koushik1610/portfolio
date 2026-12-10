"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { PORTRAITS } from "@/lib/profile";
import { useScrollStage } from "@/components/layouts/_shared/useScrollStage";
import { LINES, guard } from "./rules";
import type { House } from "./scene";

/* The house: a sticky picture with the stops scrolling over it. Every word is
   ordinary HTML in ordinary scroll, so the page reads the same with no canvas.
   The scene loads after first paint, only here, and only when motion is welcome
   and WebGL works; otherwise the still stays. */

export function Heist({ children, hook, end }: { children: ReactNode; hook: string; end: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const { mode, actor } = useScrollStage<House>(root, stage, async (onLost) => {
    const photo = new Image();
    photo.src = PORTRAITS.cutout.src;
    const css = getComputedStyle(document.documentElement);
    const font = css.getPropertyValue("--font-display");
    const [{ createHouse }] = await Promise.all([import("./scene"), photo.decode(), document.fonts.load(`400 40px ${font}`).catch(() => [])]);
    if (!canvas.current) throw new Error("gone");
    return createHouse({ canvas: canvas.current, photo, font, paper: css.getPropertyValue("--color-paper").trim(), onLost });
  });

  const [told, setTold] = useState<string[]>([]);
  const [rule, setRule] = useState(false);
  const g = guard(told.length, rule);
  useEffect(() => { actor.current?.guard(g.sure, g.open); }, [g.sure, g.open, mode, actor]);
  const said = LINES.find((l) => l.id === told[told.length - 1]);
  const reply = g.open ? "The rule opened it. The guard had no say." : g.mood === "won" ? "Then I believe you. I still can't open it." : said ? said.reply : "Nobody comes in without a reason.";

  return (
    <div className="rk-heist" ref={root} data-mode={mode}>
      <div className="rk-stage" ref={stage} aria-hidden="true">
        <picture>
          <source media="(max-aspect-ratio: 9/10)" srcSet="/rack/still-tall.webp" />
          <img className="rk-still" src="/rack/still.webp" alt="" width={1600} height={1000} fetchPriority="high" />
        </picture>
        <canvas ref={canvas} className="rk-canvas" />
      </div>
      <div className="rk-stops">
        {children}
        <section id="rk-vault" className="rk-stop" data-stop aria-labelledby="rk-vault-h">
          <div className="container">
            <div className="rk-note">
              <h2 id="rk-vault-h">Talk your way in</h2>
              <p className="lead">{hook}</p>
              <div className="rk-guard" role="status">
                <p className="rk-reply"><span className="visually-hidden">The guard says: </span>{reply}</p>
                <p className="rk-door">{g.open ? "Door open" : "Door shut"}</p>
              </div>
              <ul className="rk-lines">
                {LINES.map((l) => {
                  const used = told.includes(l.id);
                  return (
                    <li key={l.id}>
                      <button type="button" className="rk-line" aria-disabled={used} onClick={() => { if (!used) setTold((t) => [...t, l.id]); }}>{l.say}</button>
                    </li>
                  );
                })}
              </ul>
              <label className="rk-rule">
                <input type="checkbox" role="switch" checked={rule} onChange={(e) => setRule(e.target.checked)} />
                <span>A written rule allows it</span>
              </label>
            </div>
          </div>
        </section>
        {end}
      </div>
    </div>
  );
}
