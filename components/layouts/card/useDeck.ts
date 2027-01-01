import { useCallback, useLayoutEffect, useRef, useState, type FocusEvent, type RefObject } from "react";
import { between, cardPose, deckAt, ease, wrapIndex, DRIFT, FAN_NARROW, FAN_WIDE, type DeckState } from "./deck";

/* Moves the deck by the page's scroll position and by nothing else. Layout is
   measured on load and when it changes; a scroll event reads no layout and
   schedules at most one frame. Reduced motion clears every inline style, and
   the stylesheet puts the cards in normal flow. */

interface Plan { top: number; step: number; dx: number; dy: number; narrow: boolean }

export function useDeck(ref: RefObject<HTMLElement | null>, total: number) {
  const [front, setFront] = useState(0);
  const plan = useRef<Plan | null>(null);
  const frontRef = useRef(0);

  useLayoutEffect(() => {
    const track = ref.current;
    const stage = track?.querySelector<HTMLElement>("[data-cd='stage']");
    const wrap = track?.querySelector<HTMLElement>("[data-cd='wrap']");
    const side = track?.querySelector<HTMLElement>("[data-cd='side']");
    if (!track || !stage || !wrap || !side) return;
    const cards = Array.from(track.querySelectorAll<HTMLElement>("[data-cd='card']"));
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const narrow = window.matchMedia("(max-width: 720px)");
    let frame = 0;
    let painted = Number.NaN;

    const measure = (): Plan => ({
      top: track.getBoundingClientRect().top + window.scrollY - (parseFloat(getComputedStyle(stage).top) || 0),
      step: Math.max(1, (track.offsetHeight - stage.offsetHeight) / total),
      /* How far the deck sits from the middle of the stage. It goes there as the
         first card leaves and the words beside it move out. */
      dx: stage.clientWidth / 2 - (wrap.offsetLeft + wrap.offsetWidth / 2),
      dy: stage.clientHeight / 2 - (wrap.offsetTop + wrap.offsetHeight / 2),
      narrow: narrow.matches,
    });

    const draw = (state: DeckState, at: Plan) => {
      const fan = at.narrow ? FAN_NARROW : FAN_WIDE;
      cards.forEach((card, i) => {
        const pose = cardPose(i, state, fan);
        card.style.transform = `translate3d(calc(${(pose.xShare * 100).toFixed(2)}% + ${pose.x.toFixed(2)}px), ${pose.y.toFixed(2)}px, 0) rotate(${pose.r.toFixed(3)}deg)`;
        card.style.opacity = pose.opacity.toFixed(3);
        card.toggleAttribute("data-front", i === state.front);
      });

      const first = state.index === 0 ? state.leave : 1;
      const move = ease(between(first, 0.3, 1));
      wrap.style.transform = `translate3d(${(at.dx * move).toFixed(1)}px, ${(at.dy * move).toFixed(1)}px, 0)`;
      /* The words drift with the card beside them, then leave with it. */
      const drift = state.index === 0 ? DRIFT.y * state.frac : DRIFT.y;
      const gone = between(first, 0, 0.45);
      side.style.transform = `translate3d(0, ${(at.narrow ? 120 * gone : -drift - 80 * gone).toFixed(2)}px, 0)`;
      side.style.opacity = (1 - gone).toFixed(3);
      side.toggleAttribute("data-gone", gone >= 0.5);
    };

    const paint = () => {
      frame = 0;
      const at = plan.current;
      if (!at) return;
      const p = (window.scrollY - at.top) / at.step;
      const state = deckAt(p, total);
      const key = Math.min(total, Math.max(0, p));
      if (key === painted) return;
      painted = key;
      draw(state, at);
      if (state.front !== frontRef.current) {
        frontRef.current = state.front;
        setFront(state.front);
      }
    };

    const schedule = () => { if (plan.current && !frame) frame = window.requestAnimationFrame(paint); };
    const layout = () => {
      painted = Number.NaN;
      if (reduced.matches) {
        plan.current = null;
        for (const node of [wrap, side, ...cards]) node.removeAttribute("style");
        side.removeAttribute("data-gone");
        return;
      }
      plan.current = measure();
      paint();
    };

    layout();
    const resized = new ResizeObserver(layout);
    resized.observe(stage);
    resized.observe(wrap);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", layout, { passive: true });
    reduced.addEventListener("change", layout);
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      resized.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", layout);
      reduced.removeEventListener("change", layout);
    };
  }, [ref, total]);

  const scrollToCard = useCallback((index: number, behavior: ScrollBehavior) => {
    const at = plan.current;
    if (at) window.scrollTo({ top: Math.ceil(at.top + index * at.step), behavior });
  }, []);

  /** Previous and next: scroll the page to the card before or after the front one. */
  const go = useCallback(
    (delta: 1 | -1) => scrollToCard(wrapIndex(frontRef.current + delta, total), "smooth"),
    [scrollToCard, total]
  );

  /** Keyboard focus on something the scroll has not reached brings it into view. */
  const reveal = useCallback(
    (index: number) => (e: FocusEvent<HTMLElement>) => {
      const hidden = index !== frontRef.current || e.currentTarget.hasAttribute("data-gone");
      if (hidden && e.target.matches(":focus-visible")) scrollToCard(index, "instant");
    },
    [scrollToCard]
  );

  return { front, go, reveal };
}
