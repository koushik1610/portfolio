"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { PORTRAITS } from "@/lib/profile";
import { FALSE_ON_HIM, TRUE_ALARMS, TUNED, verdict, type Fact, type Spot } from "./alarms";
import { useDial } from "./useDial";
import { useLean } from "./useLean";
import { usePageBoxes } from "./usePageBoxes";

/* The hero. One dial sets how loud the alarm is: quiet finds nothing, the mark
   finds four true things, loud goes off at everything on the page. */

/** A true alarm's words: the figure alone, then the rest. */
export type Facts = Readonly<Record<Fact, readonly [big: string, rest: string]>>;

const place = ([x, y, w, h]: Spot): CSSProperties => ({ left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%` });

/** Says the verdict once the dial has been still for a moment, so a screen
 *  reader hears where it landed and not every step on the way. */
function useSettled(text: string): string {
  const [settled, setSettled] = useState("");
  const first = useRef(text);
  useEffect(() => {
    const id = window.setTimeout(() => setSettled(text === first.current ? "" : text), 700);
    return () => window.clearTimeout(id);
  }, [text]);
  return settled;
}

export function Dial({ facts, children }: { facts: Facts; children: ReactNode }) {
  const stage = useRef<HTMLDivElement>(null);
  const man = useRef<HTMLDivElement>(null);
  const boxes = useRef<HTMLDivElement>(null);
  const dial = useRef<HTMLInputElement>(null);
  const page = usePageBoxes(stage);
  const [level, setLevel] = useState(TUNED);

  const on = (at: number, l = level) => l >= at;
  const countAt = useCallback((l: number) => [...TRUE_ALARMS, ...FALSE_ON_HIM, ...page].filter((a) => l >= a.at).length, [page]);
  const cross = useCallback((l: number) => setLevel((was) => (countAt(was) === countAt(l) ? was : l)), [countAt]);
  const take = useDial(stage, dial, cross);
  useLean(man, boxes);

  const says = verdict(countAt(level), TRUE_ALARMS.length);
  const settled = useSettled(says);

  return (
    <div className="dt-stage" ref={stage}>
      <div className="dt-wash dt-wash--loud" aria-hidden="true" />
      <div className="dt-wash dt-wash--quiet" aria-hidden="true" />
      <div className="dt-hero container">
        <div className="dt-say">{children}</div>
        <div className="dt-fig">
          <div className="dt-man" ref={man}>
            {/* eslint-disable-next-line @next/next/no-img-element -- static export, unoptimized images */}
            <img src={PORTRAITS.cutout.src} alt={PORTRAITS.cutout.alt} width={PORTRAITS.cutout.width} height={PORTRAITS.cutout.height} fetchPriority="high" />
          </div>
          <div className="dt-boxes" ref={boxes} aria-hidden="true">
            {FALSE_ON_HIM.filter((f) => on(f.at)).map((f) => <span key={f.text} className="dt-box dt-box--false" data-wide={f.wide} data-side={f.side} style={place(f.spot)}><b>{f.text}</b></span>)}
            {TRUE_ALARMS.filter((r) => on(r.at)).map((r) => <span key={r.fact} className="dt-box" data-side={r.side} style={place(r.spot)}><b><i>{facts[r.fact][0]}</i> {facts[r.fact][1]}</b></span>)}
          </div>
        </div>
      </div>
      <div className="dt-dial">
        <div className="container dt-dial__in">
          <label htmlFor="dt-range">Turn the alarm up or down</label>
          <p className="dt-says">{says}</p>
          <input ref={dial} id="dt-range" type="range" min={0} max={100} step="any" defaultValue={TUNED * 100} aria-valuetext={says} aria-describedby="dt-about"
            onChange={(e) => take(Number(e.target.value) / 100)}
            onKeyDown={(e) => {
              /* step="any" keeps a drag smooth, but makes the arrow keys crawl. */
              const by = { ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5 }[e.key];
              if (!by) return;
              e.preventDefault();
              take(Math.min(100, Math.max(0, Number(e.currentTarget.value) + by)) / 100);
            }} />
          <p className="dt-ends" aria-hidden="true"><span>Too quiet</span><span>Just right</span><span>Too loud</span></p>
          <p id="dt-about" className="visually-hidden">Too quiet, and the alarm finds nothing. Too loud, and it goes off at everything on this page. In the middle it finds four true things about me.</p>
          <p className="visually-hidden" role="status">{settled}</p>
        </div>
      </div>
      <div className="dt-page" aria-hidden="true">
        {page.map((p, i) => on(p.at) ? <span key={i} className="dt-box dt-box--false" data-end={p.end} style={{ left: p.x, top: p.y, width: p.w, height: p.h }}>{p.text ? <b>{p.text}</b> : null}</span> : null)}
      </div>
    </div>
  );
}
