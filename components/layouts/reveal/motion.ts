import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

/* Reveal's motion: the scroll stage.

   On wide screens with a mouse the hero sticks for one screen of scroll
   (CSS sticky, not a GSAP pin, so the h1 keeps the focus that "Next theme"
   gives it) while Lenis smooths it: the background drifts and darkens, the
   person comes toward you, the two names slide apart at different speeds and
   the small type leaves first. On phones and tablets the same planes drift at
   a smaller scale with no pin.

   There is no preloader. The page as written in the markup is the first frame
   and the resting state: the photograph, name, sentence and figure are all in
   place on load. Nothing here runs under reduced motion, and if this file
   fails they stay in place. */

gsap.registerPlugin(ScrollTrigger);

const WIDE = "(prefers-reduced-motion: no-preference) and (min-width: 1024px) and (pointer: fine)";
const NARROW = "(prefers-reduced-motion: no-preference) and (not ((min-width: 1024px) and (pointer: fine)))";

const part = <T extends Element = HTMLElement>(root: HTMLElement, key: string): T => {
  const el = root.querySelector<T>(`[data-rv="${key}"]`);
  if (!el) throw new Error(`reveal: no [data-rv="${key}"] in the page`);
  return el;
};
const parts = (root: HTMLElement, key: string) => Array.from(root.querySelectorAll<HTMLElement>(`[data-rv="${key}"]`));

/** Starts the motion for the page under `root`. Returns the cleanup. */
export function startReveal(root: HTMLElement): () => void {
  const mm = gsap.matchMedia(root);
  mm.add(WIDE, () => scrollStage(root, true));
  mm.add(NARROW, () => scrollStage(root, false));
  return () => mm.revert();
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
