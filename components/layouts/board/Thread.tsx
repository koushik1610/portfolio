"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { hang, middle, type Pt } from "./string";

/** Strings the pins inside it together, a row at a time. */
export function Thread({ className, children }: { className?: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const path = useRef<SVGPathElement>(null);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const draw = () => {
      /* One string to a row: a line back across the page would cross the text. */
      const rows: Pt[][] = [];
      for (const pin of el.querySelectorAll(".bd-pin")) {
        const p = middle(pin, el), row = rows.at(-1);
        if (row && p.x > row[row.length - 1].x + 40) row.push(p); else rows.push([p]);
      }
      path.current?.setAttribute("d", rows.map((r) => hang(r, 0.6)).join(""));
    };
    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div className={className ? `bd-thread ${className}` : "bd-thread"} ref={box}>
      {children}
      <svg className="bd-string" aria-hidden="true" focusable="false"><path ref={path} /></svg>
    </div>
  );
}
