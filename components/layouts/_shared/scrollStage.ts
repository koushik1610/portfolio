/* Scroll progress for a pinned stage, shared by themes that move a picture
   with the scroll position. No dependency and no timers: the scroll position is
   the only input.

   Progress is 0 while the stage's top is at the top of the viewport and 1 when
   the stage's end has reached the bottom of the sticky child (the point where
   the stage unpins). Below or above the stage the value is clamped to 0 or 1.

   Scroll and resize listeners are passive. A scroll event only schedules a
   requestAnimationFrame when the progress value actually changed, and a burst
   of events shares one frame, so an idle page schedules none. onProgress runs
   once immediately so a page loaded part-way down paints its resting state
   before the first frame.

   Returns a cleanup that removes every listener and cancels a pending frame. */
export type StageProgress = (progress: number) => void;

const clamp01 = (value: number): number => (value < 0 ? 0 : value > 1 ? 1 : value);

export function watchStage(el: HTMLElement, onProgress: StageProgress): () => void {
  let frame = 0;
  let last = Number.NaN;
  let top = 0;
  let range = 0;

  const measure = () => {
    const box = el.getBoundingClientRect();
    const sticky = el.firstElementChild;
    const viewport = sticky instanceof HTMLElement ? sticky.offsetHeight : window.innerHeight;
    top = box.top + window.scrollY;
    range = Math.max(0, box.height - viewport);
  };

  const value = (): number => {
    if (range <= 0) return window.scrollY >= top ? 1 : 0;
    return clamp01((window.scrollY - top) / range);
  };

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
