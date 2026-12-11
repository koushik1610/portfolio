import { useEffect, useState, type RefObject } from "react";
import { FALSE_ON_PAGE, letterAt } from "./alarms";

export interface PageBox { x: number; y: number; w: number; h: number; at: number; text: string; end: boolean }

/** One box round each target, and one round each letter of the name. */
function measure(stage: HTMLElement): PageBox[] {
  const o = stage.getBoundingClientRect();
  const root = stage.closest(".dt-root") ?? stage;
  const box = (r: DOMRect, at: number, text: string): PageBox =>
    ({ x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height, at, text, end: r.left - o.left > o.width * 0.8 });
  const out: PageBox[] = [];
  for (const { find, at, text } of FALSE_ON_PAGE) {
    const r = root.querySelector(find)?.getBoundingClientRect();
    if (r && r.width > 0) out.push(box(r, at, text));
  }
  const letters: DOMRect[] = [];
  const range = document.createRange();
  for (const span of stage.querySelectorAll("h1 span")) {
    const t = span.firstChild;
    if (!(t instanceof Text)) continue;
    for (let i = 0; i < t.length; i++) {
      range.setStart(t, i); range.setEnd(t, i + 1);
      const r = range.getBoundingClientRect();
      /* Hug the letter, not its line box, so the two lines do not overlap. */
      letters.push(new DOMRect(r.x, r.y + r.height * 0.2, r.width, r.height * 0.64));
    }
  }
  letters.forEach((r, i) => out.push(box(r, letterAt(i, letters.length), "")));
  return out;
}

export function usePageBoxes(stage: RefObject<HTMLElement | null>): PageBox[] {
  const [boxes, setBoxes] = useState<PageBox[]>([]);
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const again = () => setBoxes(measure(el));
    let gone = false;
    document.fonts.ready.then(() => { if (!gone) again(); });
    const ro = new ResizeObserver(again);
    ro.observe(el);
    return () => { gone = true; ro.disconnect(); };
  }, [stage]);
  return boxes;
}
