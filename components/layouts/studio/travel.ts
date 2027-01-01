/* ─────────────────────────────────────────────────────────────────────────────
   STUDIO: the scroll position as a pure path through the room.

   Every value the scene uses comes from a scroll fraction or a frame number in
   path.json. Nothing here reads the DOM, a clock or a random source, so the same
   scroll position gives the same picture and text in both directions. The unit
   test imports this file.
   ───────────────────────────────────────────────────────────────────────────── */

export type StopKey = "open" | "terminal" | "sheets" | "sheets-end" | "terminal-2" | "close";
export type Pt = [number, number];
export type Quad = [Pt, Pt, Pt, Pt]; // top left, top right, bottom right, bottom left
export type Kind = "wide" | "phone";

export interface FrameGeom {
  screen: Quad;
  sheets: Quad[];
}
export interface StudioPath {
  size: [number, number];
  keys: Record<StopKey, number>;
  frames: FrameGeom[];
}
export interface Rect { x: number; y: number; w: number; h: number }
export interface Box { x0: number; x1: number; y0: number; y1: number }

export const STOP_KEYS: ReadonlyArray<StopKey> = ["open", "terminal", "sheets", "sheets-end", "terminal-2", "close"];
export const SHEET_COUNT = 7;
export const SHEET_RISE_START = -0.06;
export const SHEET_RISE_END = 0.36;
export const SHEET_FALL_START = 0.64;
export const SHEET_FALL_END = 1.06;
export const SHEET_RAMP = SHEET_RISE_END - SHEET_RISE_START; // 0.42
export const SHEET_SPAN = SHEET_COUNT - 1 + SHEET_FALL_END - SHEET_RISE_START; // 7.12
export const TERM_ASPECT = 1.6; // logical terminal box is W by W / 1.6

/* Logical page boxes, in CSS pixels before the homography. The sheet box keeps
   the same 480 by 608 shape as the wall card in the render, so wall and forward
   views share one undistorted sheet. */
export const TERM_BOX: Record<Kind, { w: number; h: number; font: number; padX: number; padY: number }> = {
  wide: { w: 760, h: 760 / TERM_ASPECT, font: 26, padX: 28, padY: 24 },
  phone: { w: 520, h: 520 / TERM_ASPECT, font: 23.5, padX: 8, padY: 6 },
};
export const SHEET_BOX: Record<Kind, { w: number; h: number }> = {
  wide: { w: 480, h: 608 },
  phone: { w: 320, h: 405 },
};
export const SHEET_RATIO = 608 / 480;

export const clamp = (x: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const between = (x: number, a: number, b: number) => (b > a ? clamp((x - a) / (b - a)) : x >= b ? 1 : 0);
export const ease = (t: number) => { const u = clamp(t); return u * u * (3 - 2 * u); };

/* Linear frame mapping: the stop frame numbers in path.json are frame positions
   on this line, so keys line up with rendered frames exactly. */
export const frameAt = (p: number, n: number) => clamp(p) * Math.max(0, n - 1);
export const progressAtFrame = (frame: number, n: number) => (n <= 1 ? 0 : clamp(frame / (n - 1)));

/* Sheet window along the sheets section. u runs 0..1 from keys.sheets to
   keys["sheets-end"]; s shifts it so the first rise starts and the last fall
   ends at the ends of that section. */
export const sheetS = (u: number) => SHEET_RISE_START + clamp(u) * SHEET_SPAN;

export const sheetT = (i: number, s: number): number => {
  if (i < 0 || i >= SHEET_COUNT) return 0;
  const start = i + SHEET_RISE_START;
  const end = i + SHEET_FALL_END;
  if (s <= start || s >= end) return 0;
  const riseEnd = i + SHEET_RISE_END;
  const fallStart = i + SHEET_FALL_START;
  if (s < riseEnd) return ease((s - start) / SHEET_RAMP);
  if (s <= fallStart) return 1;
  return 1 - ease((s - fallStart) / SHEET_RAMP);
};

/* Index of the sheet in front: the one with the largest t, lower index first. */
export const frontSheet = (s: number): number => {
  let best = 0;
  let bestT = -1;
  for (let i = 0; i < SHEET_COUNT; i++) {
    const t = sheetT(i, s);
    if (t > bestT) { best = i; bestT = t; }
  }
  return best;
};

/* Terminal 1 line reveal windows in frame numbers from keys.open. The whoami
   command and answer are complete at the open stop. Every line is complete at
   keys.terminal. Line indexes match the transcript below (blank rows have no
   reveal and are always painted). */
export const TERM1_TIMINGS: ReadonlyArray<{ line: number; a: number; b: number }> = [
  { line: 4, a: 1, b: 7 },
  { line: 5, a: 7, b: 12 },
  { line: 6, a: 12, b: 17 },
  { line: 8, a: 18, b: 23 },
  { line: 9, a: 23, b: 28 },
  { line: 10, a: 28, b: 34 },
];

export const typedAt = (frame: number, line: number): number => {
  const r = TERM1_TIMINGS.find((x) => x.line === line);
  if (!r) return 1;
  if (r.b <= r.a) return frame >= r.b ? 1 : 0;
  return between(frame, r.a, r.b);
};

export const terminalPhase = (frame: number, keys: Record<StopKey, number>): 1 | 2 =>
  frame >= keys["sheets-end"] ? 2 : 1;

/* The decision and career log scrolls while the camera leaves the terminal. */
export const logProgress = (frame: number, keys: Record<StopKey, number>): number =>
  between(frame, keys["terminal-2"], keys.close);

export const heroAlpha = (frame: number): number => 1 - ease(between(frame, 2, 12));

export const contactAlpha = (frame: number, keys: Record<StopKey, number>): number =>
  ease(between(frame, keys.close - 14, keys.close - 4));

/* On a phone the room slides up a little at the close stop so the contact panel
   sits below the drawing and its text never covers the owner. The scene wrapper
   (picture and all overlays) moves as one, so the terminal stays in its screen. */
export const closeShift = (frame: number, keys: Record<StopKey, number>, kind: Kind): number =>
  kind === "phone" ? ease(between(frame, keys.close - 12, keys.close - 3)) : 0;

/* ── Path geometry ────────────────────────────────────────────────────────── */

export interface Cover {
  scale: number; ox: number; oy: number; dw: number; dh: number;
}

export const coverOf = (vw: number, vh: number, iw: number, ih: number): Cover => {
  const scale = Math.max(vw / iw, vh / ih);
  const dw = iw * scale;
  const dh = ih * scale;
  return { scale, ox: (vw - dw) / 2, oy: (vh - dh) / 2, dw, dh };
};

export const mapPoint = (p: Pt, cover: Cover): Pt => [cover.ox + p[0] * cover.dw, cover.oy + p[1] * cover.dh];

export const mapQuad = (q: Quad, cover: Cover): Quad => [mapPoint(q[0], cover), mapPoint(q[1], cover), mapPoint(q[2], cover), mapPoint(q[3], cover)];

export const quadBox = (q: Quad): Box => {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const [x, y] of q) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return { x0, x1, y0, y1 };
};

export const lerpQuad = (a: Quad, b: Quad, t: number): Quad => [
  [lerp(a[0][0], b[0][0], t), lerp(a[0][1], b[0][1], t)],
  [lerp(a[1][0], b[1][0], t), lerp(a[1][1], b[1][1], t)],
  [lerp(a[2][0], b[2][0], t), lerp(a[2][1], b[2][1], t)],
  [lerp(a[3][0], b[3][0], t), lerp(a[3][1], b[3][1], t)],
];

export const rectQuad = (r: Rect): Quad => [
  [r.x, r.y], [r.x + r.w, r.y], [r.x + r.w, r.y + r.h], [r.x, r.y + r.h],
];

/* Homography from a logical W by H box to a viewport quad. Returns the CSS
   matrix3d arguments for transform-origin 0 0. */
export const homography = (q: Quad, w: number, h: number): string => {
  const [p0, p1, p2, p3] = q;
  const dx1 = p1[0] - p2[0], dx2 = p3[0] - p2[0], dx3 = p0[0] - p1[0] + p2[0] - p3[0];
  const dy1 = p1[1] - p2[1], dy2 = p3[1] - p2[1], dy3 = p0[1] - p1[1] + p2[1] - p3[1];
  const den = dx1 * dy2 - dx2 * dy1;
  if (Math.abs(den) < 1e-9) {
    const sx = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) / w;
    const sy = Math.hypot(p3[0] - p0[0], p3[1] - p0[1]) / h;
    return `matrix3d(${sx},0,0,0, 0,${sy},0,0, 0,0,1,0, ${p0[0]},${p0[1]},0,1)`;
  }
  const g = (dx3 * dy2 - dx2 * dy3) / den;
  const hh = (dx1 * dy3 - dx3 * dy1) / den;
  const a = p1[0] - p0[0] + g * p1[0];
  const b = p3[0] - p0[0] + hh * p3[0];
  const c = p0[0];
  const d = p1[1] - p0[1] + g * p1[1];
  const e = p3[1] - p0[1] + hh * p3[1];
  const f = p0[1];
  return `matrix3d(${a / w},${d / w},0,${g / w}, ${b / h},${e / h},0,${hh / h}, 0,0,1,0, ${c},${f},0,1)`;
};

/* Apply a CSS matrix3d from homography() to a logical point, for tests. */
export const applyMatrix3d = (m: string, x: number, y: number): Pt => {
  const v = m.slice("matrix3d(".length, -1).split(",").map(Number);
  const X = v[0] * x + v[4] * y + v[12];
  const Y = v[1] * x + v[5] * y + v[13];
  const W = v[3] * x + v[7] * y + v[15];
  return [X / W, Y / W];
};

export const pointInQuad = (q: Quad, p: Pt, eps = 0.6): boolean => {
  const cross = (a: Pt, b: Pt) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
  const s0 = cross(q[0], q[1]), s1 = cross(q[1], q[2]), s2 = cross(q[2], q[3]), s3 = cross(q[3], q[0]);
  const pos = s0 >= -eps && s1 >= -eps && s2 >= -eps && s3 >= -eps;
  const neg = s0 <= eps && s1 <= eps && s2 <= eps && s3 <= eps;
  return pos || neg;
};

export const quadContains = (outer: Quad, inner: Quad, eps = 0.6): boolean => inner.every((p) => pointInQuad(outer, p, eps));

/* Normalised bounding box of one wall sheet over every frame where its forward
   t can be above zero. Used to place the readable page so it covers the baked
   wall card beneath it, on every frame, in both directions. */
export const sheetUnionBox = (path: StudioPath, i: number): Box => {
  const keys = path.keys;
  const span = keys["sheets-end"] - keys.sheets;
  const f0 = keys.sheets + ((i + SHEET_RISE_START - SHEET_RISE_START) / SHEET_SPAN) * span;
  const f1 = keys.sheets + ((i + SHEET_FALL_END - SHEET_RISE_START) / SHEET_SPAN) * span;
  const lo = Math.max(0, Math.floor(f0) - 1);
  const hi = Math.min(path.frames.length - 1, Math.ceil(f1) + 1);
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (let f = lo; f <= hi; f++) {
    const q = path.frames[f]?.sheets?.[i];
    if (!q) continue;
    const b = quadBox(q);
    if (b.x0 < x0) x0 = b.x0; if (b.x1 > x1) x1 = b.x1;
    if (b.y0 < y0) y0 = b.y0; if (b.y1 > y1) y1 = b.y1;
  }
  return { x0, x1, y0, y1 };
};

export const mapBox = (b: Box, cover: Cover): Box => ({
  x0: cover.ox + b.x0 * cover.dw,
  x1: cover.ox + b.x1 * cover.dw,
  y0: cover.oy + b.y0 * cover.dh,
  y1: cover.oy + b.y1 * cover.dh,
});

/* Readable page rectangle for sheet i. It always contains the wall union box,
   stays inside the viewport, and keeps the sheet's 480:608 aspect so glyphs are
   never stretched. Desktop sizes and sides vary per index; on a phone the page
   is near full width and slides left, centre or right to cover its wall card. */
export const forwardRect = (kind: Kind, i: number, vw: number, vh: number, union: Box): Rect => {
  const ratio = SHEET_RATIO;
  /* Only the visible part of the wall card needs covering. */
  const u: Box = {
    x0: clamp(union.x0, 0, vw),
    x1: clamp(union.x1, 0, vw),
    y0: clamp(union.y0, 0, vh),
    y1: clamp(union.y1, 0, vh),
  };
  const uw = Math.max(0, u.x1 - u.x0);
  const uh = Math.max(0, u.y1 - u.y0);

  let w: number;
  if (kind === "phone") {
    w = Math.min(vw * 0.9, 430);
    w = Math.min(w, Math.max(120, vh - 20) / ratio, vw);
  } else {
    const frac = [0.34, 0.32, 0.34, 0.33, 0.32, 0.34, 0.32][i] ?? 0.33;
    w = clamp(vw * frac, 420, 540);
    w = Math.min(w, Math.max(120, vw - 32), Math.max(120, vh - 48) / ratio);
  }
  w = Math.max(120, w);
  if (w < uw || w * ratio < uh) {
    w = Math.min(Math.max(w, uw, uh / ratio), Math.max(120, vw), Math.max(120, (vh - 4) / ratio));
  }
  w = Math.max(120, w);
  const h = w * ratio;

  const place = (preferred: number, lo: number, hi: number, viewLo: number, viewHi: number) => {
    const a = Math.max(lo, viewLo);
    const b = Math.min(hi, viewHi);
    if (a <= b) return clamp(preferred, a, b);
    return clamp(preferred, Math.min(lo, viewHi), Math.max(hi, viewLo));
  };

  const prefX = (u.x0 + u.x1) / 2 - w / 2;
  const x = place(prefX, u.x1 - w, u.x0, 0, Math.max(0, vw - w));
  const prefY = kind === "phone"
    ? vh * (0.47 + (i % 3 - 1) * 0.015) - h / 2
    : vh * 0.5 - h / 2;
  const y = place(prefY, u.y1 - h, u.y0, 0, Math.max(0, vh - h));
  return { x, y, w, h };
};

/* Nav anchor frame for each section inside the pinned travel. */
export const anchorFrames = (path: StudioPath): Record<"work" | "decision" | "career" | "contact" | "ask", number> => {
  const k = path.keys;
  const span = k["sheets-end"] - k.sheets;
  const work = Math.round(k.sheets + ((0.5 - SHEET_RISE_START) / SHEET_SPAN) * span);
  const decision = k["terminal-2"];
  const career = Math.round(k["terminal-2"] + (k.close - k["terminal-2"]) * 0.45);
  return { work, decision, career, contact: k.close, ask: k.close };
};

/* Static stop frame numbers, one per path key. */
export const stopFrames = (path: StudioPath): Record<StopKey, number> => ({
  open: path.keys.open,
  terminal: path.keys.terminal,
  sheets: path.keys.sheets,
  "sheets-end": path.keys["sheets-end"],
  "terminal-2": path.keys["terminal-2"],
  close: path.keys.close,
});
