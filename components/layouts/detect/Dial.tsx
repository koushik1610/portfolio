"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { PORTRAITS } from "@/lib/profile";
import { FALSE_ON_HIM, FALSE_ON_PAGE, TRUE_SPOTS, TUNED, letterAt, verdict, type Spot } from "./alarms";

/* The hero. One dial sets how loud the alarm is: quiet finds nothing, tuned
   finds four true things, loud goes off at everything on the page. It sweeps
   once on its own so the visitor sees what it does, unless they got there first
   or asked for less motion. */

interface PageBox { x: number; y: number; w: number; h: number; at: number; text: string }

const place = ([x, y, w, h]: Spot): CSSProperties => ({ left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%` });
const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/** Where the page's own false alarms go: a box per target, and one per letter of the name. */
function measure(stage: HTMLElement): PageBox[] {
  const o = stage.getBoundingClientRect();
  const root = stage.closest(".dt-root")!;
  const box = (r: DOMRect, at: number, text: string): PageBox => ({ x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height, at, text });
  const out: PageBox[] = [];
  for (const { find, at, text } of FALSE_ON_PAGE) {
    const r = root.querySelector(find)?.getBoundingClientRect();
    if (r && r.width > 0) out.push(box(r, at, text));
  }
  const letters: DOMRect[] = [];
  stage.querySelectorAll("h1 span").forEach((s) => {
    const t = s.firstChild as Text;
    for (let i = 0; i < t.length; i++) {
      const range = document.createRange();
      range.setStart(t, i); range.setEnd(t, i + 1);
      const r = range.getBoundingClientRect();
      /* Hug the letter, not its line box, so the two lines do not overlap. */
      letters.push(new DOMRect(r.x, r.y + r.height * 0.2, r.width, r.height * 0.64));
    }
  });
  letters.forEach((r, i) => out.push(box(r, letterAt(i, letters.length), "")));
  return out;
}

export function Dial({ facts, children }: { facts: ReadonlyArray<string>; children: ReactNode }) {
  const stage = useRef<HTMLDivElement>(null);
  const man = useRef<HTMLDivElement>(null);
  const eyes = useRef<HTMLDivElement>(null);
  const touched = useRef(false);
  const [level, setLevel] = useState(TUNED);
  const [page, setPage] = useState<PageBox[]>([]);

  useEffect(() => {
    const el = stage.current!;
    const again = () => setPage(measure(el));
    again();
    document.fonts.ready.then(again);
    const ro = new ResizeObserver(again);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  /* The one sweep. */
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0, from = 0;
    const stop = () => { if (touched.current) return; touched.current = true; cancelAnimationFrame(raf); setLevel(TUNED); };
    const step = (ms: number) => {
      if (touched.current) return;
      if (window.scrollY > 40) return stop();
      if (!from) from = ms;
      const t = (ms - from - 1100) / 3200;
      if (t >= 1) return stop();
      if (t > 0) setLevel(TUNED + (1 - TUNED) * Math.sin(Math.PI * t) ** 2);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    window.addEventListener("pointerdown", stop);
    window.addEventListener("keydown", stop);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("pointerdown", stop); window.removeEventListener("keydown", stop); };
  }, []);

  /* He leans toward the pointer, and the boxes are always a beat behind him. */
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !window.matchMedia("(hover: hover)").matches) return;
    let raf = 0, tx = 0, ty = 0;
    const a = { x: 0, y: 0 }, b = { x: 0, y: 0 };
    const tick = () => {
      a.x += (tx - a.x) * 0.16; a.y += (ty - a.y) * 0.16;
      b.x += (a.x - b.x) * 0.1; b.y += (a.y - b.y) * 0.1;
      man.current!.style.transform = `translate3d(${a.x}px, ${a.y}px, 0)`;
      eyes.current!.style.transform = `translate3d(${b.x}px, ${b.y}px, 0)`;
      raf = Math.abs(tx - b.x) + Math.abs(ty - b.y) > 0.1 ? requestAnimationFrame(tick) : 0;
    };
    const move = (e: PointerEvent) => {
      if (window.scrollY > window.innerHeight) return;
      tx = (e.clientX / window.innerWidth - 0.5) * 44;
      ty = Math.max(0, e.clientY / window.innerHeight - 0.3) * 16;
      if (!raf) raf = requestAnimationFrame(tick);
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => { cancelAnimationFrame(raf); window.removeEventListener("pointermove", move); };
  }, []);

  const real = useMemo(() => TRUE_SPOTS.map((s, i) => ({ ...s, text: facts[i] })), [facts]);
  const on = (at: number) => level >= at;
  const all = [...real, ...FALSE_ON_HIM, ...page];
  const count = all.filter((a) => on(a.at)).length;
  const says = verdict(count, real.length);
  const loud = clamp01((level - TUNED - 0.04) / 0.36), quiet = clamp01((TUNED - 0.04 - level) / 0.4);

  return (
    <div className="dt-stage" ref={stage} style={{ "--loud": loud, "--quiet": quiet, "--level": level } as CSSProperties}>
      <div className="dt-wash dt-wash--loud" aria-hidden="true" />
      <div className="dt-wash dt-wash--quiet" aria-hidden="true" />
      <div className="dt-hero container">
        <div className="dt-say">{children}</div>
        <div className="dt-fig">
          <div className="dt-man" ref={man}>
            {/* eslint-disable-next-line @next/next/no-img-element -- static export, unoptimized images */}
            <img src={PORTRAITS.cutout.src} alt={PORTRAITS.cutout.alt} width={PORTRAITS.cutout.width} height={PORTRAITS.cutout.height} fetchPriority="high" />
          </div>
          <div className="dt-boxes" ref={eyes} aria-hidden="true">
            {FALSE_ON_HIM.filter((f) => on(f.at)).map((f) => <span key={f.text} className="dt-box dt-box--false" data-side={f.side} style={place(f.spot)}><b>{f.text}</b></span>)}
            {real.filter((r) => on(r.at)).map((r) => <span key={r.text} className="dt-box" data-side={r.side} style={place(r.spot)}>{r.side === "in" ? <b><i>{r.text.split(" ")[0]}</i>{r.text.slice(r.text.indexOf(" "))}</b> : <b>{r.text}</b>}</span>)}
          </div>
        </div>
      </div>
      <div className="dt-dial">
        <div className="container dt-dial__in">
          <label htmlFor="dt-range">Turn the alarm up or down</label>
          <output className="dt-says" htmlFor="dt-range" aria-live="off">{says}</output>
          <input id="dt-range" type="range" min={0} max={100} step={1} value={Math.round(level * 100)} aria-valuetext={says}
            onChange={(e) => { touched.current = true; setLevel(Number(e.target.value) / 100); }} />
          <p className="dt-ends" aria-hidden="true"><span>Too quiet</span><span>Just right</span><span>Too loud</span></p>
        </div>
      </div>
      <div className="dt-page" aria-hidden="true">
        {page.map((p, i) => on(p.at) ? <span key={i} className={p.text ? "dt-box dt-box--false" : "dt-box dt-box--false dt-box--letter"} data-side="top" style={{ left: p.x, top: p.y, width: p.w, height: p.h }}>{p.text ? <b>{p.text}</b> : null}</span> : null)}
      </div>
    </div>
  );
}
