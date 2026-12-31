import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

/* Reveal's motion: the scroll stage.

   The hero sticks for one screen of scroll at every size when motion is
   allowed (CSS sticky, not a GSAP pin, so the h1 keeps the focus that "Next
   theme" gives it). The background drifts and darkens, the person comes
   toward you, the two names slide apart and the small type leaves first. On
   wide screens with a mouse Lenis smooths the scroll; touch screens keep
   native scrolling and get the same planes without it.

   There is no preloader. The page as written in the markup is the first frame
   and the resting state: the photograph, name, sentence and figure are all in
   place on load. Nothing here runs under reduced motion, and if this file
   fails they stay in place. */

gsap.registerPlugin(ScrollTrigger);

const MOTION = "(prefers-reduced-motion: no-preference)";
const WIDE = `${MOTION} and (min-width: 1024px) and (pointer: fine)`;
const SIDEWAYS = `${MOTION} and (max-width: 1023px) and (max-height: 499px)`;
const NARROW = `${MOTION} and (not ((min-width: 1024px) and (pointer: fine))) and (not ((max-width: 1023px) and (max-height: 499px)))`;

type StageMode = "wide" | "narrow" | "sideways";

const part = <T extends Element = HTMLElement>(root: HTMLElement, key: string): T => {
  const el = root.querySelector<T>(`[data-rv="${key}"]`);
  if (!el) throw new Error(`reveal: no [data-rv="${key}"] in the page`);
  return el;
};
const parts = (root: HTMLElement, key: string) => Array.from(root.querySelectorAll<HTMLElement>(`[data-rv="${key}"]`));

/** Starts the motion for the page under `root`. Returns the cleanup. */
export function startReveal(root: HTMLElement): () => void {
  const mm = gsap.matchMedia(root);
  mm.add(WIDE, () => scrollStage(root, "wide"));
  mm.add(SIDEWAYS, () => scrollStage(root, "sideways"));
  mm.add(NARROW, () => scrollStage(root, "narrow"));
  return () => mm.revert();
}

/* The planes, slowest to fastest: background, name, person, small type.
   Wide screens with a mouse smooth the scroll with Lenis; touch screens keep
   native scrolling. A phone held sideways (under 500px tall) keeps the face
   whole in the short frame, so its person plane grows less. */
function scrollStage(root: HTMLElement, mode: StageMode) {
  const wide = mode === "wide";
  const sideways = mode === "sideways";
  const [first, last] = parts(root, "line");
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
  gsap
    .timeline({
      defaults: { ease: "none" },
      scrollTrigger: { trigger: stage, start: "top top", end: "bottom bottom", scrub: true },
    })
    .to(part(root, "plate"), { scale: 1.12, yPercent: 6, opacity: 0.45 }, 0)
    .to(part(root, "subject"), { scale: sideways ? 1 : wide ? 1.22 : 1.16, yPercent: sideways ? 0 : -3 }, 0)
    .to(first, { xPercent: wide ? -28 : -14, yPercent: -30 }, 0)
    .to(last, { xPercent: wide ? 22 : 14, yPercent: -55 }, 0)
    .to(part(root, "hud"), { opacity: 0, yPercent: -60, duration: 0.45 }, 0);
  return () => {
    if (tick) gsap.ticker.remove(tick);
    gsap.ticker.lagSmoothing(500, 33);
    lenis?.destroy();
  };
}
