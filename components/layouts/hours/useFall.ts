import { useEffect, useLayoutEffect, type RefObject } from "react";
import { between, ease, lightAt, poseAt, standAt, STAND, type Stop } from "./travel";

/* Moves the page by its scroll position and by nothing else. Layout is measured
   on load and when it changes; a scroll event reads no layout and schedules at
   most one frame. Every moving layer uses transform, opacity or clip-path. */

const SCROLL_KEY = "hours-scroll";
/* Where the feet are in the standing drawing, and how far the middle of the
   falling body sits from the middle of its picture, as shares of the picture. */
const FEET = { x: 0.54, y: 0.965 };
const FALL_RATIO = 627 / 1015;
/* His feet slide out as he goes over, as a share of his height. */
const SLIDE = 0.26;
const TAU = Math.PI / 180;

interface Row { el: HTMLElement; top: number; tilt: number }
interface Plan {
  own: number; pin: number; stops: Stop[]; land: number; vh: number; vw: number;
  width: number; slide: number; lightFrom: number; lightTo: number; rows: Row[]; careerFrom: number; careerTo: number;
}

const one = (root: HTMLElement, key: string) => {
  const el = root.querySelector<HTMLElement>(`[data-hr="${key}"]`);
  if (!el) throw new Error(`hours: no element for ${key}`);
  return el;
};

export function useFall(ref: RefObject<HTMLDivElement | null>) {
  /* The static export starts at one screen tall, so the browser's own scroll
     restoration on reload or Back clamps to the top. Remember the position. */
  useEffect(() => {
    const save = () => {
      try { sessionStorage.setItem(SCROLL_KEY, String(Math.round(window.scrollY))); } catch { /* Storage blocked: opens at the top. */ }
    };
    window.addEventListener("pagehide", save);
    return () => window.removeEventListener("pagehide", save);
  }, []);

  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    const doc = document.documentElement;

    /* A fragment link or a restored reload lands in its place before paint. */
    try {
      if (window.location.hash.length > 1) {
        document.getElementById(decodeURIComponent(window.location.hash.slice(1)))?.scrollIntoView({ block: "start" });
      } else {
        const saved = sessionStorage.getItem(SCROLL_KEY);
        const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
        if (saved !== null && nav && (nav.type === "reload" || nav.type === "back_forward")) window.scrollTo(0, Number(saved) || 0);
      }
      sessionStorage.removeItem(SCROLL_KEY);
    } catch { /* Blocked storage or a malformed hash: the page still follows the scroll. */ }

    const el = {
      name: one(root, "name"), own: one(root, "own"), pin: one(root, "pin"), stand: one(root, "stand"), body: one(root, "body"),
      shade: one(root, "shade"), words: one(root, "words"), faller: one(root, "faller"), work: one(root, "work"), career: one(root, "career"),
      line: one(root, "line"), desk: one(root, "desk"), dusk: one(root, "dusk"), night: one(root, "night"), sun: one(root, "sun"), moon: one(root, "moon"),
    };
    const slots = Array.from(root.querySelectorAll<HTMLElement>("[data-r]"));
    const sheets = Array.from(root.querySelectorAll<HTMLElement>("[data-tilt]"));
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let plan: Plan | null = null;
    let frame = 0;

    const measure = (): Plan => {
      const scroll = window.scrollY;
      const box = (node: HTMLElement) => {
        const r = node.getBoundingClientRect();
        return { top: r.top + scroll, left: r.left, width: r.width, height: r.height };
      };
      const vw = doc.clientWidth;
      const vh = window.innerHeight;
      const own = box(el.own);
      const pin = Math.max(1, own.height - el.pin.offsetHeight);
      /* The slot keeps the size of the drawing; only the drawing inside it turns. */
      const slot = { x: el.stand.offsetLeft, y: el.stand.offsetTop, w: el.stand.offsetWidth, h: el.stand.offsetHeight };
      const width = slot.h * 1.37;
      const turn = STAND.tipDegrees * TAU;
      const reach = slot.h * 0.47;
      const stops: Stop[] = [{
        at: own.top + pin * STAND.tipEnd,
        x: slot.x + slot.w * FEET.x - slot.h * SLIDE + reach * Math.sin(turn) + width * 0.036,
        y: slot.y + slot.h * FEET.y - reach * Math.cos(turn) - width * 0.022,
        r: 0, s: 1,
      }];
      const push = (stop: Stop) => { if (stop.at > stops[stops.length - 1].at + 40) stops.push(stop); };
      for (const node of slots) {
        const b = box(node);
        push({ at: b.top + b.height / 2 - vh / 2, x: b.left + b.width / 2, y: vh / 2, r: Number(node.dataset.r), s: b.width / width });
      }
      const desk = box(el.desk);
      const land = Math.min(desk.top + desk.height * 0.5 - vh * 0.56, box(root).top + root.offsetHeight - vh - 4);
      push({ at: land, x: desk.left + desk.width * 0.6, y: desk.top + desk.height * 0.42 - land, r: 0, s: (desk.width * 0.62) / width });
      const work = box(el.work);
      const career = box(el.career);
      return {
        own: own.top, pin, stops, land, vh, vw, width, slide: slot.h * SLIDE,
        lightFrom: work.top, lightTo: career.top - vh * 0.95,
        rows: sheets.map((sheet) => ({ el: sheet, top: box(sheet.parentElement ?? sheet).top, tilt: Number(sheet.dataset.tilt) })),
        careerFrom: career.top - vh * 0.5, careerTo: career.top + career.height - vh * 0.6,
      };
    };

    const paint = () => {
      frame = 0;
      if (!plan) return;
      const y = window.scrollY;
      const { vh, vw, width } = plan;

      el.name.style.transform = `translate3d(0, ${(Math.min(y, vh) * 0.34).toFixed(1)}px, 0)`;

      const p = between(y, plan.own, plan.own + plan.pin);
      const stand = standAt(p);
      el.words.style.setProperty("--fill", stand.words.toFixed(4));
      el.stand.style.visibility = stand.rise > 0 && !stand.fallen ? "visible" : "hidden";
      el.stand.style.clipPath = stand.rise < 1 ? "inset(-10% -100% 0 -100%)" : "none";
      el.body.style.transform = `translate3d(${(-plan.slide * stand.tip / STAND.tipDegrees).toFixed(1)}px, ${((1 - stand.rise) * 101).toFixed(2)}%, 0) rotate(${stand.tip.toFixed(2)}deg)`;
      el.shade.style.opacity = (stand.rise * (1 - between(stand.tip, 6, 50))).toFixed(3);

      const pose = poseAt(plan.stops, y);
      const gone = between(y, plan.land - vh * 0.2, plan.land - vh * 0.08);
      el.faller.style.visibility = stand.fallen && gone < 1 ? "visible" : "hidden";
      el.faller.style.opacity = (1 - gone).toFixed(3);
      el.faller.style.transform = `translate3d(${(pose.x - width / 2).toFixed(1)}px, ${(pose.y - (width * FALL_RATIO) / 2).toFixed(1)}px, 0) rotate(${pose.r.toFixed(2)}deg) scale(${pose.s.toFixed(4)})`;

      const back = ease(between(y, plan.land - vh * 0.13, plan.land));
      (el.desk.firstElementChild as HTMLElement).style.transform = `translate3d(0, ${((1 - back) * 101).toFixed(2)}%, 0)`;

      const l = between(y, plan.lightFrom, plan.lightTo);
      const light = lightAt(l);
      el.dusk.style.opacity = light.dusk.toFixed(3);
      el.night.style.opacity = light.night.toFixed(3);
      if (doc.dataset.daypart !== light.part) doc.dataset.daypart = light.part;
      el.sun.style.transform = `translate3d(${(vw * 0.86).toFixed(1)}px, ${(vh * (-0.3 + 0.36 * between(y, plan.own + plan.pin, plan.lightFrom + vh * 0.2) + 1.1 * between(l, 0.04, 0.6))).toFixed(1)}px, 0)`;
      el.moon.style.transform = `translate3d(${(vw * 0.86).toFixed(1)}px, ${(vh * (1.15 - 1.05 * ease(between(l, 0.6, 1)))).toFixed(1)}px, 0)`;

      for (const row of plan.rows) {
        const e = ease(between(y, row.top - vh * 1.02, row.top - vh * 0.42));
        row.el.style.transform = `translate3d(0, ${((1 - e) * 110).toFixed(1)}px, 0) rotate(${(row.tilt * (4.5 - 3.5 * e)).toFixed(3)}deg)`;
      }
      el.line.style.setProperty("--drawn", between(y, plan.careerFrom, plan.careerTo).toFixed(4));
    };

    const schedule = () => { if (plan && !frame) frame = window.requestAnimationFrame(paint); };
    const layout = () => {
      if (reduced.matches) return;
      plan = measure();
      el.faller.style.width = `${plan.width.toFixed(1)}px`;
      paint();
    };
    const start = () => {
      if (!reduced.matches) return layout();
      plan = null;
      doc.dataset.daypart = "day";
      for (const node of [el.name, el.stand, el.body, el.shade, el.faller, el.desk, el.desk.firstElementChild as HTMLElement, ...sheets]) node.removeAttribute("style");
      el.words.style.setProperty("--fill", "1");
      el.line.style.setProperty("--drawn", "1");
    };

    start();
    const resized = new ResizeObserver(layout);
    resized.observe(root);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", layout, { passive: true });
    reduced.addEventListener("change", start);
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      resized.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", layout);
      reduced.removeEventListener("change", start);
    };
  }, [ref]);
}
