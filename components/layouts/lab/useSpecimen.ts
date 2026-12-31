import { useEffect, type RefObject } from "react";
import type { Specimen as Cloud, Placed } from "./specimen";
import { between, stateAt, type Layout, type Words } from "./travel";

/* Moves the specimen by the scroll position and by nothing else. Layout is
   measured on load and when it changes; a scroll event reads no layout and asks
   for at most one frame, and a page at rest draws none.
   three.js loads after the page has painted, so the name and the links never
   wait for it. Under reduced motion the shell is drawn once behind the name and
   the pictures stay as they are. Without WebGL the canvas stays empty and the
   page reads the same. */

/* The specimen is drawn at the screen's own resolution. It can afford to be: it
   draws only when the page moves. */
const MAX_DPR = 3;
/** Points in the cloud: enough that the skin has grain and shade, not a solid edge. */
const POINTS = { phone: 150000, wide: 280000 };

/** Every block of words the specimen steps back for. Small blocks, so that the
    points stay in sight between them. */
const WORDS = [
  ".lb-bar__end", ".lb-links", ".lb-name", ".lb-notes--lede", ".lb-notes--hero", ".lb-statement",
  ".lb-own__base > h3", ".lb-own__base > p", ".lb-figures > div", ".lb-notes--own > div", ".lb-rail", ".lb-study__text",
  ".lb-decision__lead", ".lb-decision__body .lb-notes > div", ".lb-more > summary", ".lb-career > h2", ".lb-roles > li",
  ".lb-contact__lead", ".lb-contact__list > li", "#lb-ask", ".lb-footer__line",
].join(", ");

/** The box around the visible words in `el`, in page pixels, or null. */
function wordsBox(el: HTMLElement, sy: number): Words | null {
  let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
  const range = document.createRange();
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!node.textContent?.trim() || node.parentElement?.closest(".visually-hidden")) continue;
    range.selectNodeContents(node);
    for (const r of Array.from(range.getClientRects())) {
      if (!r.width) continue;
      left = Math.min(left, r.left); right = Math.max(right, r.right);
      top = Math.min(top, r.top); bottom = Math.max(bottom, r.bottom);
    }
  }
  return right > left ? { x: left, y: top + sy, w: right - left, h: bottom - top } : null;
}

export function useSpecimen(ref: RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const root = ref.current;
    const canvas = root?.querySelector<HTMLCanvasElement>("[data-lb-canvas]");
    const hero = root?.querySelector<HTMLElement>("[data-lb-hero]");
    const gather = root?.querySelector<HTMLElement>("[data-lb-gather]");
    const base = root?.querySelector<HTMLElement>("[data-lb-base]");
    if (!root || !canvas || !hero || !gather || !base) return;
    /* three.js logs an error when it cannot get a context, so ask first. */
    const probe = document.createElement("canvas").getContext("webgl2");
    if (!probe) return;
    probe.getExtension("WEBGL_lose_context")?.loseContext();

    const pictures = Array.from(root.querySelectorAll<HTMLImageElement>("[data-lb-picture]"));
    const sampled = pictures.map(() => false);
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    let cloud: Cloud | null = null;
    let live = true;
    let frame = 0;
    let layout: Layout | null = null;
    let drawn = Number.NaN;

    const paint = () => {
      frame = 0;
      if (!cloud || !layout) return;
      const scroll = calm.matches ? 0 : window.scrollY;
      drawn = scroll;
      const state = stateAt(layout, scroll);
      /* A picture that has not loaded has no places to go to yet. */
      state.held = state.held.map((k, i) => (sampled[i] && !calm.matches ? k : 0));
      const placed: Placed[] = layout.plates.map((p) => ({ x: p.x, y: p.y - scroll, w: p.w, h: p.h }));
      cloud.draw(state, placed);
      pictures.forEach((img, i) => {
        /* The finished picture takes over from its points as the last ones land. */
        const next = sampled[i] && !calm.matches ? between(state.held[i], 0.8, 1).toFixed(3) : "";
        if (img.style.opacity !== next) img.style.opacity = next;
      });
    };
    const schedule = () => {
      if (!frame && !document.hidden) frame = requestAnimationFrame(paint);
    };
    const onScroll = () => {
      if (!calm.matches && window.scrollY !== drawn) schedule();
    };

    const measure = () => {
      if (!cloud) return;
      root.dataset.lbLive = calm.matches ? "still" : "scroll";
      const sy = window.scrollY;
      const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1;
      const heroH = hero.offsetHeight;
      const wide = window.innerWidth >= 1024;
      /* Wide screens: the shell sits between the two notes and steps back as the
         screen narrows. Below 1024px, where styles.css stacks the notes, it is
         sized and centred in the gap between them: the words take about 290px at
         the top and 125px at the bottom. */
      const framed = wide
        ? 4.2 * Math.max(1, (1.6 * heroH) / w)
        : Math.max(Math.min(7, 3 / Math.max(0.42, w / heroH)), Math.min(9, (3.2 * heroH) / (heroH - 460)));
      const far = framed * (h / heroH);
      const box = gather.getBoundingClientRect();
      const words: Words[] = [];
      for (const el of Array.from(root.querySelectorAll<HTMLElement>(WORDS))) {
        const b = wordsBox(el, sy);
        if (!b) continue;
        if (getComputedStyle(el).position === "sticky" && el.nextElementSibling) {
          const run = el.nextElementSibling.getBoundingClientRect();
          b.stick = { top: parseFloat(getComputedStyle(el).top) || 0, from: run.top + sy, to: run.bottom + sy };
        }
        words.push(b);
      }
      layout = {
        vh: h,
        words,
        insideAt: Math.max(h, base.getBoundingClientRect().top + sy - h * 0.42),
        far,
        heroY: heroH / 2 + (wide ? 6 : 88),
        gatherTop: box.top + sy,
        gatherMid: box.top + sy + box.height / 2,
        plates: pictures.map((img) => {
          const r = (img.parentElement ?? img).getBoundingClientRect();
          return { x: r.left, y: r.top + sy, w: r.width, h: r.height };
        }),
      };
      cloud.resize({ w, h, far, grain: (wide ? 1.7 : 1.15) * Math.min(1.25, Math.max(0.8, heroH / 800)), dpr: Math.min(window.devicePixelRatio || 1, MAX_DPR), edge: wide ? 76 : 34 });
      if (frame) cancelAnimationFrame(frame);
      paint();
    };

    const read = (i: number) => {
      if (!cloud || sampled[i] || !pictures[i].naturalWidth) return;
      sampled[i] = cloud.setPicture(i, pictures[i]);
      schedule();
    };
    const onLoad = pictures.map((img, i) => {
      const fn = () => read(i);
      img.addEventListener("load", fn);
      return fn;
    });

    const sized = new ResizeObserver(measure);
    const onVisible = () => { if (!document.hidden) schedule(); };
    const onLost = (e: Event) => e.preventDefault();

    import("./specimen")
      .then(({ mountSpecimen }) => {
        if (!live) return;
        cloud = mountSpecimen(canvas, window.innerWidth < 640 ? POINTS.phone : POINTS.wide, pictures.length);
        pictures.forEach((img, i) => { if (img.complete) read(i); });
        measure();
        canvas.classList.add("is-ready");
        sized.observe(root);
        sized.observe(canvas);
        window.addEventListener("scroll", onScroll, { passive: true });
        document.addEventListener("visibilitychange", onVisible);
        calm.addEventListener("change", measure);
        canvas.addEventListener("webglcontextlost", onLost);
        canvas.addEventListener("webglcontextrestored", measure);
      })
      .catch(() => {});

    return () => {
      live = false;
      if (frame) cancelAnimationFrame(frame);
      sized.disconnect();
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onVisible);
      calm.removeEventListener("change", measure);
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", measure);
      pictures.forEach((img, i) => { img.removeEventListener("load", onLoad[i]); img.style.opacity = ""; });
      delete root.dataset.lbLive;
      cloud?.dispose();
      cloud = null;
    };
  }, [ref]);
}
