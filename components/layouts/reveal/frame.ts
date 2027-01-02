/* Reveal's picture geometry as pure functions of scroll and layout.
   No DOM and no clock here, so the unit test checks every camera and clip at
   fixed positions in both directions. Screen is viewport pixels; the image is
   1448 by 2172 source pixels and every transform is screen = source * k + (x, y). */

export const PHOTO_W = 1448;
export const PHOTO_H = 2172;

/* The whole face in the photograph, as shares of its width and height:
   hairline to chin and ear to ear, measured on a 5 percent grid. */
export const FACE = { cx: 0.53, cy: 0.47, w: 0.38, h: 0.33 } as const;

export const INACTIVE_OPACITY = 0.55;

export interface Rect { x: number; y: number; w: number; h: number }
export interface Cam { k: number; x: number; y: number }

export const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);
export const clamp01 = (v: number): number => clamp(v, 0, 1);
export const ease = (t: number): number => t * t * (3 - 2 * t);
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const between = (v: number, a: number, b: number): number =>
  b > a ? clamp01((v - a) / (b - a)) : v >= b ? 1 : 0;

/** Cover framing for the first frame: CSS object-fit cover and object-position fx fy. */
export function baseCam(W: number, H: number, fx: number, fy: number): Cam {
  const k = Math.max(W / PHOTO_W, H / PHOTO_H);
  return { k, x: (W - PHOTO_W * k) * fx, y: (H - PHOTO_H * k) * fy };
}

/** Shift a camera the least amount that makes the photograph cover `frame`. */
export function coverCam(cam: Cam, frame: Rect): Cam {
  const k = Math.max(cam.k, frame.w / PHOTO_W, frame.h / PHOTO_H);
  const w = PHOTO_W * k, h = PHOTO_H * k;
  return {
    k,
    x: clamp(cam.x, frame.x + frame.w - w, frame.x),
    y: clamp(cam.y, frame.y + frame.h - h, frame.y),
  };
}

export function mixCam(a: Cam, b: Cam, t: number): Cam {
  return { k: lerp(a.k, b.k, t), x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) };
}

/** A camera that keeps the face whole inside `frame`.
 *  fwFrac and fhFrac are the largest face width and height as shares of the
 *  frame, cxFrac and cyFrac where the face centre sits in the frame, and maxK
 *  the scale ceiling (1.22 times today's cover scale). */
export function faceCam(
  frame: Rect, fwFrac: number, fhFrac: number, cxFrac: number, cyFrac: number, maxK: number,
): Cam {
  const fw = FACE.w * PHOTO_W, fh = FACE.h * PHOTO_H;
  let k = Math.min((fwFrac * frame.w) / fw, (fhFrac * frame.h) / fh, maxK);
  k = Math.max(k, frame.w / PHOTO_W, frame.h / PHOTO_H);
  const cam: Cam = {
    k,
    x: frame.x + cxFrac * frame.w - FACE.cx * PHOTO_W * k,
    y: frame.y + cyFrac * frame.h - FACE.cy * PHOTO_H * k,
  };
  return coverCam(cam, frame);
}

export function faceBox(cam: Cam): Rect {
  const x = cam.x + (FACE.cx - FACE.w / 2) * PHOTO_W * cam.k;
  const y = cam.y + (FACE.cy - FACE.h / 2) * PHOTO_H * cam.k;
  return { x, y, w: FACE.w * PHOTO_W * cam.k, h: FACE.h * PHOTO_H * cam.k };
}

export function inside(box: Rect, frame: Rect, slack = 0): boolean {
  return box.x >= frame.x + slack && box.y >= frame.y + slack
    && box.x + box.w <= frame.x + frame.w - slack
    && box.y + box.h <= frame.y + frame.h - slack;
}

/** Clip insets (top, right, bottom, left) in pixels for a frame closing from
 *  the full viewport into `frame` at progress p. */
export function closingInsets(frame: Rect, W: number, H: number, p: number): [number, number, number, number] {
  const t = clamp01(p);
  return [
    frame.y * t,
    (W - (frame.x + frame.w)) * t,
    (H - (frame.y + frame.h)) * t,
    frame.x * t,
  ];
}

/** 10 percent inset at p = 0, fully open at p = 1 (a project picture). */
export function projectInsetPct(shotTop: number, headingTop: number, scrollY: number, vh: number): number {
  const start = shotTop - vh;
  const end = headingTop - 0.75 * vh;
  return 10 * (1 - between(scrollY, start, end));
}

/** Index of the step whose centre is nearest the target line in the viewport. */
export function nearestStep(centers: number[], scrollY: number, vh: number, targetFrac: number): number {
  const target = vh * targetFrac;
  let best = 0, bestD = Infinity;
  centers.forEach((c, i) => {
    const d = Math.abs(c - scrollY - target);
    if (d < bestD - 1e-6) { bestD = d; best = i; }
  });
  return best;
}

/** Step opacity: full for the nearest step, the resting level for the rest. */
export function stepOpacity(index: number, active: number): number {
  return index === active ? 1 : INACTIVE_OPACITY;
}

/** Close photograph clip: 100 percent top inset at p = 0, open at p = 1,
 *  revealed from the bottom edge upward. */
export function closeInset(p: number): number {
  return 100 * (1 - clamp01(p));
}
