"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { PORTRAITS, TOXIC_COMBINATION_EXAMPLE as CASE } from "@/lib/profile";
import { hang, middle, near, type Pt } from "./string";

/* The hero. A string runs from one harmless finding, over his pin, to a loose
   end. Tie the end to the second finding and the room goes dark: one attack. */

export function Evidence({ children }: { children: ReactNode }) {
  const stage = useRef<HTMLDivElement>(null);
  const path = useRef<SVGPathElement>(null);
  const end = useRef<HTMLButtonElement>(null);
  const from = useRef<HTMLElement>(null);
  const via = useRef<HTMLElement>(null);
  const to = useRef<HTMLElement>(null);
  const rest = useRef<HTMLElement>(null);
  const pos = useRef<Pt>({ x: 0, y: 0 });
  const raf = useRef(0);
  const grab = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const [tied, setTied] = useState(false);
  const isTied = useRef(tied);
  const ghost = useRef<SVGPathElement>(null);
  /** The pins do not move while the string does, so they are measured once. */
  const pins = useRef<Record<"from" | "via" | "to" | "rest", Pt> | null>(null);

  const draw = useCallback((p: Pt) => {
    const at = pins.current;
    if (!at) return;
    pos.current = p;
    path.current?.setAttribute("d", hang([at.from, at.via, p], isTied.current ? 0.5 : 1));
    ghost.current?.setAttribute("d", `M${p.x} ${p.y}L${at.to.x} ${at.to.y}`);
    if (end.current) end.current.style.transform = `translate3d(${p.x}px, ${p.y}px, 0)`;
  }, []);

  /** Carries the loose end somewhere, and can be interrupted by a grab. */
  const carry = useCallback((target: Pt) => {
    cancelAnimationFrame(raf.current);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return draw(target);
    const start = pos.current, t0 = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - t0) / 380), e = 1 - (1 - t) ** 3;
      draw({ x: start.x + (target.x - start.x) * e, y: start.y + (target.y - start.y) * e });
      if (t < 1) raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
  }, [draw]);

  const tie = useCallback((on: boolean) => {
    isTied.current = on;
    setTied(on);
    if (pins.current) carry(on ? pins.current.to : pins.current.rest);
  }, [carry]);

  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const again = () => {
      const [a, b, c, d] = [from, via, to, rest].map((x) => (x.current ? middle(x.current, el) : { x: 0, y: 0 }));
      pins.current = { from: a, via: b, to: c, rest: d };
      draw(isTied.current ? c : d);
    };
    again();
    const ro = new ResizeObserver(again);
    ro.observe(el);
    return () => ro.disconnect();
  }, [draw]);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  /** Set by a drag, so the click that follows it does not tie the string twice. */
  const dragged = useRef(false);
  const down = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return;
    cancelAnimationFrame(raf.current);
    dragged.current = false;
    e.currentTarget.setPointerCapture(e.pointerId);
    grab.current = { x: e.clientX - pos.current.x, y: e.clientY - pos.current.y, moved: false };
  };
  const move = (e: PointerEvent<HTMLButtonElement>) => {
    const g = grab.current;
    if (!g) return;
    const p = { x: e.clientX - g.x, y: e.clientY - g.y };
    if (Math.hypot(p.x - pos.current.x, p.y - pos.current.y) > 3) g.moved = true;
    if (g.moved) draw(p);
  };
  const up = () => {
    const g = grab.current;
    grab.current = null;
    /* A plain click is handled by onClick, which the keyboard uses too. */
    if (g?.moved) { dragged.current = true; tie(pins.current !== null && near(pos.current, pins.current.to)); }
  };
  const click = () => {
    if (dragged.current) { dragged.current = false; return; }
    tie(!isTied.current);
  };

  return (
    <div className="bd-stage" data-tied={tied} ref={stage}>
      <div className="bd-dark" aria-hidden="true" />
      <div className="bd-paper bd-card bd-card--one" id="bd-one"><i className="bd-pin" ref={from} /><p>{CASE.findings[0]}</p><small>{CASE.findingNote}</small></div>
      <div className="bd-paper bd-card bd-card--two" id="bd-two"><i className="bd-pin bd-pin--open" ref={to} /><p>{CASE.findings[1]}</p><small>{CASE.findingNote}</small></div>
      <div className="bd-paper bd-photo bd-photo--me">
        <i className="bd-pin" ref={via} />
        {/* eslint-disable-next-line @next/next/no-img-element -- static export, unoptimized images */}
        <img src={PORTRAITS.cutout.src} alt={PORTRAITS.cutout.alt} width={PORTRAITS.cutout.width} height={PORTRAITS.cutout.height} fetchPriority="high" />
      </div>
      <i className="bd-rest" ref={rest} aria-hidden="true" />
      <svg className="bd-string" aria-hidden="true" focusable="false"><path ref={ghost} className="bd-ghost" /><path ref={path} /></svg>
      <button ref={end} type="button" className="bd-end" aria-label={tied ? "Untie the two findings" : "Drag me to the other pin, or press to tie the two findings together"} aria-describedby="bd-one bd-two"
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { grab.current = null; tie(isTied.current); }} onClick={click}>
        <span aria-hidden="true">{tied ? "Untie" : "Drag me to the other pin"}</span>
      </button>
      <div className="bd-verdict" role="status">{tied ? <><p>{CASE.path}</p><small>The first leaks a server’s keys. The second makes those keys worth stealing.</small></> : null}</div>
      <div className="bd-say">{children}</div>
    </div>
  );
}
