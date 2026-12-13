import { gsap } from "gsap";
import { SplitText } from "gsap/SplitText";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

/* Reveal's motion, in two parts.

   1. The entrance, on load. The name builds letter by letter on black: each
      letter's top half drops in and its bottom half rises to meet it (after
      CoMinVi). Then a slit opens in the dark and grows to the full screen,
      with the photograph behind the name and the person in front of it
      (after Telha Clarke). The window grows while the picture inside holds
      its size, and the person settles a beat after the background.
   2. The scroll stage. On wide screens with a mouse the hero sticks for one
      screen of scroll (CSS sticky, not a GSAP pin, so the h1 keeps the
      focus that "Next theme" gives it) while Lenis smooths it: the background drifts and
      darkens, the person comes toward you, the two names slide apart at
      different speeds and the small type leaves first. On phones and
      tablets the same planes drift at a smaller scale with no pin.

   Every value animated is a transform or an opacity. The page as written in
   the markup is the revealed state: nothing here runs under reduced motion,
   and if this file fails the name and the photograph are already in place. */

gsap.registerPlugin(SplitText, ScrollTrigger);

const MOTION_OK = "(prefers-reduced-motion: no-preference)";
const WIDE = "(prefers-reduced-motion: no-preference) and (min-width: 1024px) and (pointer: fine)";
const NARROW = "(prefers-reduced-motion: no-preference) and (not ((min-width: 1024px) and (pointer: fine)))";
/* The window starts as a dot, opens to a slit this size in CSS px, then grows. */
const SLIT = { w: 160, h: 44 };
const DOT = 0.02;
const FONT_WAIT_MS = 900;

const part = <T extends Element = HTMLElement>(root: HTMLElement, key: string): T => {
  const el = root.querySelector<T>(`[data-rv="${key}"]`);
  if (!el) throw new Error(`reveal: no [data-rv="${key}"] in the page`);
  return el;
};
const parts = (root: HTMLElement, key: string) => Array.from(root.querySelectorAll<HTMLElement>(`[data-rv="${key}"]`));

/** Starts the motion for the page under `root`. Returns the cleanup. */
export function startReveal(root: HTMLElement): () => void {
  const mm = gsap.matchMedia(root);
  mm.add(MOTION_OK, () => entrance(root));
  mm.add(WIDE, () => scrollStage(root, true));
  mm.add(NARROW, () => scrollStage(root, false));
  return () => mm.revert();
}

/* Splits each line of the name on its own, so reverting the split leaves the
   line elements (which the scroll stage moves) in place. */
function buildName(lines: HTMLElement[], name: HTMLElement) {
  const split = SplitText.create(lines, { type: "chars", charsClass: "rv-c" });
  for (const c of split.chars) c.setAttribute("data-l", c.textContent ?? "");
  name.classList.add("is-split");
  const undo = () => {
    split.revert();
    name.classList.remove("is-split");
  };
  const tween = gsap.fromTo(
    split.chars,
    { "--t": "-105%", "--b": "105%" },
    { "--t": "0%", "--b": "0%", duration: 0.9, stagger: 0.045, ease: "expo.out", onComplete: undo },
  );
  return { tween, undo };
}

/* Each plane's window and the layer inside it scale in opposite directions,
   so the picture keeps its size while the window onto it opens. Both planes
   share one scale, so the person and the background stay in register. */
function openFrames(frames: HTMLElement[], inners: HTMLElement[]): gsap.core.Timeline {
  const box = frames[0].getBoundingClientRect();
  const slit = { x: Math.min(1, SLIT.w / box.width), y: Math.min(1, SLIT.h / box.height) };
  const scale = { x: DOT, y: DOT };
  const apply = () => {
    gsap.set(frames, { scaleX: scale.x, scaleY: scale.y });
    gsap.set(inners, { scaleX: 1 / scale.x, scaleY: 1 / scale.y });
  };
  apply();
  return gsap
    .timeline({ onUpdate: apply })
    .fromTo(frames, { opacity: 0 }, { opacity: 1, duration: 0.2, ease: "none" }, 0)
    .to(scale, { x: slit.x, y: slit.y, duration: 0.55, ease: "expo.out" }, 0)
    .to(scale, { y: 1, duration: 0.9, ease: "expo.out" }, 0.75)
    .to(scale, { x: 1, duration: 1.1, ease: "expo.out" }, 0.95);
}

function entrance(root: HTMLElement) {
  const frames = parts(root, "frame");
  const inners = parts(root, "frame-in");
  const nameEl = part(root, "name");
  const name = buildName(parts(root, "line"), nameEl);
  const tl = gsap
    .timeline({ paused: true })
    .from(part(root, "bar"), { opacity: 0, duration: 0.6, ease: "expo.out" }, 0)
    .add(name.tween, 0.1)
    .add(openFrames(frames, inners), 0.8)
    /* The images, not their wrappers: the scroll stage owns the wrappers. */
    .from(part(part(root, "plate"), "photo"), { scale: 1.3, duration: 2.4, ease: "expo.out" }, 1.4)
    .from(part(part(root, "subject"), "photo"), { scale: 1.45, yPercent: 4, duration: 2.8, ease: "expo.out" }, 1.4)
    .from(parts(root, "say"), { opacity: 0, y: 24, duration: 0.9, stagger: 0.08, ease: "expo.out" }, 2.4);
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
    gsap.set([...frames, ...inners], { clearProps: "transform,opacity" });
  };
}

/* The planes, slowest to fastest: background, name, person, small type. */
function scrollStage(root: HTMLElement, wide: boolean) {
  const hero = part(root, "hero");
  const [first, last] = parts(root, "line");
  const k = wide ? 1 : 0.5;
  let lenis: Lenis | null = null;
  let tick: ((time: number) => void) | null = null;
  if (wide) {
    const smooth = new Lenis({ autoRaf: false });
    lenis = smooth;
    tick = (time: number) => smooth.raf(time * 1000);
    smooth.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
  }
  const stage = part(root, "stage");
  if (wide) stage.setAttribute("data-staged", "");
  gsap
    .timeline({
      defaults: { ease: "none" },
      scrollTrigger: wide
        ? { trigger: stage, start: "top top", end: "bottom bottom", scrub: true }
        : { trigger: hero, start: "top top", end: "bottom top", scrub: true },
    })
    .to(part(root, "plate"), { scale: 1 + 0.12 * k, yPercent: 6 * k, opacity: 1 - 0.55 * k }, 0)
    .to(part(root, "subject"), { scale: 1 + 0.22 * k, yPercent: -3 * k }, 0)
    .to(first, { xPercent: -28 * k, yPercent: -30 * k }, 0)
    .to(last, { xPercent: 22 * k, yPercent: -55 * k }, 0)
    .to(part(root, "hud"), { opacity: 0, yPercent: -60, duration: 0.45 }, 0);
  return () => {
    stage.removeAttribute("data-staged");
    if (tick) gsap.ticker.remove(tick);
    gsap.ticker.lagSmoothing(500, 33);
    lenis?.destroy();
  };
}
