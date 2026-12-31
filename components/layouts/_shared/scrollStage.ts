/* Scroll progress for a theme that moves a picture with the scroll position. It
   mirrors a CSS view-timeline range (coverProgress, watchCover). No dependency
   and no timers: the scroll position is the only input.

   Scroll and resize listeners are passive. A scroll event schedules a frame only
   when the progress changed, and a burst of events shares one frame, so an idle
   page schedules none. onProgress runs once immediately, so a page loaded
   part-way down paints its resting state before the first frame.

   Returns a cleanup that removes every listener and cancels a pending frame. */
export type StageProgress = (progress: number) => void;

/* Cover-range progress for an element entering and leaving the viewport. This
   is the JavaScript counterpart of a CSS view timeline, so a scroll-linked
   picture works in browsers without `animation-timeline`.

   `top` is the element's top relative to the viewport, `height` its height and
   `viewport` the viewport height. Cover 0 is the element's top at the viewport
   bottom; cover 1 is its bottom at the viewport top. `start` and `end` choose
   the part of that cover range mapped to 0 and 1: start 0, end 0.55 matches
   CSS `animation-range: entry 0% cover 55%`. Values clamp to 0..1. */
export function coverProgress(top: number, height: number, viewport: number, start = 0, end = 1): number {
  const span = viewport + height;
  if (!(span > 0)) return 0;
  const cover = (viewport - top) / span;
  if (!(end > start)) return cover >= end ? 1 : 0;
  const value = (cover - start) / (end - start);
  return value < 0 ? 0 : value > 1 ? 1 : value;
}

/** Watches an element across the viewport once per changed frame.
   Use it for motion that follows a
   CSS view-timeline range where scroll timelines are not supported. */
export function watchCover(el: HTMLElement, onProgress: StageProgress, start = 0, end = 1): () => void {
  let frame = 0;
  let last = Number.NaN;
  let top = 0;
  let height = 0;
  let viewport = 0;

  const measure = () => {
    const box = el.getBoundingClientRect();
    top = box.top + window.scrollY;
    height = box.height;
    viewport = window.innerHeight;
  };

  const value = (): number => coverProgress(top - window.scrollY, height, viewport, start, end);

  const run = () => {
    frame = 0;
    const next = value();
    if (next === last) return;
    last = next;
    onProgress(next);
  };

  const onScroll = () => {
    if (frame) return;
    if (value() === last) return;
    frame = window.requestAnimationFrame(run);
  };

  const onResize = () => {
    measure();
    onScroll();
  };

  measure();
  last = value();
  onProgress(last);
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onResize, { passive: true });

  return () => {
    if (frame) window.cancelAnimationFrame(frame);
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("resize", onResize);
  };
}
