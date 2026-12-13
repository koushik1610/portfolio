import { gsap } from "gsap";
import { SplitText } from "gsap/SplitText";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

/* Reveal's motion, in two parts.

   1. The entrance, on load. The name builds letter by letter: each letter's
      top half drops in and its bottom half rises to meet it (after Telha
      Clarke). A slit of a frame opens on the page and grows into the graded
      photograph while the photograph inside holds its size, so only the frame
      seems to grow (after CoMinVi). Then the sentence and the buttons settle.
   2. The scroll stage, on wide screens with a mouse. The hero pins for a short
      run while the frame grows toward the full height and the name steps back
      (after Telha Clarke). Lenis smooths the scroll.

   Every value animated is a transform or an opacity. The page as written in
   the markup is the revealed state: nothing here runs under reduced motion,
   and if this file fails the name and the photograph are already in place.
   Timings were measured from captures of both references at 1280 by 800. */

gsap.registerPlugin(SplitText, ScrollTrigger);

const MOTION_OK = "(prefers-reduced-motion: no-preference)";
const SCROLL_OK = "(prefers-reduced-motion: no-preference) and (min-width: 1024px) and (pointer: fine)";
/* The frame starts as a dot, opens to a slit this size in CSS px, then grows. */
const SLIT = { w: 132, h: 40 };
const DOT = 0.02;
const FONT_WAIT_MS = 900;

const part = <T extends Element = HTMLElement>(root: HTMLElement, key: string): T => {
  const el = root.querySelector<T>(`[data-rv="${key}"]`);
  if (!el) throw new Error(`reveal: no [data-rv="${key}"] in the page`);
  return el;
};

/** Starts the motion for the page under `root`. Returns the cleanup. */
export function startReveal(root: HTMLElement): () => void {
  const mm = gsap.matchMedia(root);
  mm.add(MOTION_OK, () => entrance(root));
  mm.add(SCROLL_OK, () => scrollStage(root));
  return () => mm.revert();
}

function buildName(name: HTMLElement) {
  const split = SplitText.create(name, { type: "words,chars", wordsClass: "rv-w", charsClass: "rv-c" });
  for (const c of split.chars) c.setAttribute("data-l", c.textContent ?? "");
  name.classList.add("is-split");
  const undo = () => {
    split.revert();
    name.classList.remove("is-split");
  };
  const tween = gsap.fromTo(
    split.chars,
    { "--t": "-105%", "--b": "105%" },
    { "--t": "0%", "--b": "0%", duration: 0.8, stagger: 0.05, ease: "expo.out", onComplete: undo },
  );
  return { tween, undo };
}

/* The frame and the layer inside it scale in opposite directions, so the
   photograph keeps its size while the window onto it opens. */
function openFrame(frame: HTMLElement, inner: HTMLElement): gsap.core.Timeline {
  const box = frame.getBoundingClientRect();
  const slit = { x: Math.min(1, SLIT.w / box.width), y: Math.min(1, SLIT.h / box.height) };
  const scale = { x: DOT, y: DOT };
  const apply = () => {
    gsap.set(frame, { scaleX: scale.x, scaleY: scale.y });
    gsap.set(inner, { scaleX: 1 / scale.x, scaleY: 1 / scale.y });
  };
  apply();
  return gsap
    .timeline({ onUpdate: apply })
    .fromTo(frame, { opacity: 0 }, { opacity: 1, duration: 0.2, ease: "none" }, 0)
    .to(scale, { x: slit.x, y: slit.y, duration: 0.5, ease: "expo.out" }, 0)
    .to(scale, { x: 1, y: 1, duration: 1.2, ease: "power2.inOut" }, 0.9);
}

function entrance(root: HTMLElement) {
  const frame = part(root, "frame");
  const inner = part(root, "frame-in");
  const name = buildName(part(root, "name"));
  const says = root.querySelectorAll('[data-rv="say"]');
  const tl = gsap
    .timeline({ paused: true })
    .from(part(root, "bar"), { opacity: 0, duration: 0.6, ease: "expo.out" }, 0)
    .add(name.tween, 0.1)
    .add(openFrame(frame, inner), 0.6)
    .from(part(root, "photo"), { scale: 1.2, duration: 2, ease: "expo.out" }, 1.5)
    .from(says, { opacity: 0, y: 18, duration: 0.8, stagger: 0.08, ease: "expo.out" }, 2.3);
  /* Start once the display face is in, so the letters do not build in the
     fallback face and then jump. */
  let live = true;
  Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, FONT_WAIT_MS))]).then(() => {
    if (live) tl.play();
  });
  return () => {
    live = false;
    tl.kill();
    name.undo();
    gsap.set([frame, inner], { clearProps: "transform,opacity" });
  };
}

function scrollStage(root: HTMLElement) {
  const lenis = new Lenis({ autoRaf: false });
  const tick = (time: number) => lenis.raf(time * 1000);
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);
  gsap
    .timeline({ scrollTrigger: { trigger: part(root, "hero"), start: "top top", end: "+=60%", pin: true, scrub: true } })
    .to(part(root, "lift"), { scale: 1.3, ease: "none" }, 0)
    .to(part(root, "name"), { yPercent: -35, scale: 0.86, opacity: 0.4, ease: "none" }, 0);
  return () => {
    gsap.ticker.remove(tick);
    gsap.ticker.lagSmoothing(500, 33);
    lenis.destroy();
  };
}
