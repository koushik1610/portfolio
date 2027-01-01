/* Pure perspective projection and frame-driven board visibility for the desktop
   hall. All positions are computed from the drawn frame index and the view
   box dimensions using the exact cover crop of drawCover. */

export const WIDE_WIDTH = 1920;
export const WIDE_HEIGHT = 1200;
export const WIDE_FRAME_MAX = 244;

export type BoardEntry = readonly [
  number, number,
  number, number,
  number, number,
  number, number,
  number,
];

export interface BoardsData {
  readonly boards: ReadonlyArray<string>;
  readonly frames: ReadonlyArray<ReadonlyArray<BoardEntry | null>>;
}

export const BOARD_DIMENSIONS: ReadonlyArray<{ readonly width: number; readonly height: number }> = [
  { width: 600, height: 380 }, // bulletins
  { width: 600, height: 380 }, // triage
  { width: 600, height: 380 }, // analysis
  { width: 600, height: 354 }, // human-review
  { width: 600, height: 380 }, // draft
];

const SEEN_MIN = 0.98;
const EDGE_MARGIN = 0.03;
const TOP_EDGE_MIN_PX = 220;
const FADE_FRAMES = 5;

/** Project a normalized coordinate in the 1920x1200 picture into CSS pixels
 *  inside a view box of size vw x vh using the same center cover crop as
 *  drawCover. */
export function coverPoint(nx: number, ny: number, vw: number, vh: number): [number, number] {
  const scale = Math.max(vw / WIDE_WIDTH, vh / WIDE_HEIGHT);
  return [
    vw / 2 + (nx - 0.5) * WIDE_WIDTH * scale,
    vh / 2 + (ny - 0.5) * WIDE_HEIGHT * scale,
  ];
}

/** Return true when a board satisfies all visibility rules at the given frame
 *  and viewport size. */
export function isBoardEligible(
  entry: BoardEntry | null | undefined,
  vw: number,
  vh: number,
): entry is BoardEntry {
  if (!entry) return false;
  const [x1, y1, x2, y2, x3, y3, x4, y4, seen] = entry;
  if (seen < SEEN_MIN) return false;
  const coords = [x1, y1, x2, y2, x3, y3, x4, y4];
  for (let i = 0; i < coords.length; i++) {
    if (coords[i] < -EDGE_MARGIN || coords[i] > 1 + EDGE_MARGIN) return false;
  }
  const [px1, py1] = coverPoint(x1, y1, vw, vh);
  const [px2, py2] = coverPoint(x2, y2, vw, vh);
  return Math.hypot(px2 - px1, py2 - py1) >= TOP_EDGE_MIN_PX;
}

/** Compute opacity in [0, 1] as a pure function of the drawn frame index,
 *  ramping between full and zero over 5 frames at visibility boundaries. */
export function boardOpacity(
  frames: BoardsData["frames"],
  boardIndex: number,
  frame: number,
  vw: number,
  vh: number,
): number {
  const maxFrame = frames.length - 1;
  if (frame < 0 || frame > maxFrame) return 0;
  if (!isBoardEligible(frames[frame]?.[boardIndex], vw, vh)) return 0;

  let back = 0;
  while (back < FADE_FRAMES - 1 && frame - back - 1 >= 0 && isBoardEligible(frames[frame - back - 1]?.[boardIndex], vw, vh)) {
    back++;
  }
  let fwd = 0;
  while (fwd < FADE_FRAMES - 1 && frame + fwd + 1 <= maxFrame && isBoardEligible(frames[frame + fwd + 1]?.[boardIndex], vw, vh)) {
    fwd++;
  }

  const inOpacity = frame - back === 0 ? 1 : Math.min(1, (back + 1) / FADE_FRAMES);
  const outOpacity = frame + fwd === maxFrame ? 1 : Math.min(1, (fwd + 1) / FADE_FRAMES);
  return Math.min(inOpacity, outOpacity);
}

/** Compute a CSS matrix3d string mapping (0,0), (w,0), (w,h), (0,h) to the
 *  four screen-space corners [p0, p1, p2, p3]. */
export function boardMatrix3d(
  p0: readonly [number, number],
  p1: readonly [number, number],
  p2: readonly [number, number],
  p3: readonly [number, number],
  w: number,
  h: number,
): string | null {
  const [x0, y0] = p0;
  const [x1, y1] = p1;
  const [x2, y2] = p2;
  const [x3, y3] = p3;

  const dx1 = x1 - x2;
  const dx2 = x3 - x2;
  const dx3 = x0 - x1 + x2 - x3;
  const dy1 = y1 - y2;
  const dy2 = y3 - y2;
  const dy3 = y0 - y1 + y2 - y3;

  const det = dx1 * dy2 - dx2 * dy1;
  if (Math.abs(det) < 1e-6) return null;

  const g = (dx3 * dy2 - dx2 * dy3) / det;
  const hh = (dx1 * dy3 - dx3 * dy1) / det;

  const a = x1 - x0 + g * x1;
  const b = x3 - x0 + hh * x3;
  const c = x0;
  const d = y1 - y0 + g * y1;
  const e = y3 - y0 + hh * y3;
  const f = y0;

  const m = [
    a / w, d / w, 0, g / w,
    b / h, e / h, 0, hh / h,
    0, 0, 1, 0,
    c, f, 0, 1,
  ];
  return `matrix3d(${m.map((v) => v.toFixed(8)).join(",")})`;
}

const PHONE_BANDS: ReadonlyArray<readonly [number, number]> = [
  [42, 66],   // bulletins (at 36) -> triage (at 72)
  [78, 102],  // triage (at 72) -> analysis (at 108)
  [114, 138], // analysis (at 108) -> human-review (at 144..168)
  [174, 198], // human-review -> draft (at 204)
];

function smoothstep01(t: number): number {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
}

/** Continuous cell index in [0, 4] for the portrait phone text strip as a
 *  function of the phone frame in [0, 204]. */
export function phoneStripIndex(frame: number): number {
  let pos = 0;
  for (const [start, end] of PHONE_BANDS) {
    if (frame <= start) break;
    if (frame >= end) {
      pos += 1;
    } else {
      pos += smoothstep01((frame - start) / (end - start));
      break;
    }
  }
  return pos;
}

