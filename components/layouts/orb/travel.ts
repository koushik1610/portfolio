/* Orb's scroll maths. The scroll offset is the only input, so the same offset
   gives the same picture in both directions. */

export const FRAME_COUNT = 160;
/* The camera pushes in a little over the whole page, so a scroll step that stays
   on one frame still moves the picture. */
const PUSH = 0.08;

export const clamp = (v: number, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);

/** 0 at the top of the page, 1 at the bottom. */
export const pageProgress = (scrollY: number, scrollable: number) => (scrollable > 0 ? clamp(scrollY / scrollable) : 0);

export const frameAt = (progress: number) => Math.round(clamp(progress) * (FRAME_COUNT - 1));

export const zoomAt = (progress: number) => 1 + PUSH * clamp(progress);

/** Where a frame lands on a box it must cover, scaled about the centre. */
export function coverRect(boxW: number, boxH: number, imgW: number, imgH: number, zoom: number) {
  const scale = Math.max(boxW / imgW, boxH / imgH) * zoom;
  const w = imgW * scale, h = imgH * scale;
  return { x: (boxW - w) / 2, y: (boxH - h) / 2, w, h };
}
