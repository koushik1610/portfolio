/* ─────────────────────────────────────────────────────────────────────────────
   THRESHOLD: the scroll position as a walk through five open doors.

   One number, s, is the distance walked in metres. World k runs from 20k to
   20(k + 1), and a door stands at its far end. The camera never turns, so a
   point (X, Y, Z) is always at cx + f (X - x) / (Y - s) on the screen. The
   pictures, the words and the shader all use that one line.

   Nothing here reads the DOM, a clock or a random source: the same scroll
   position gives the same picture in both directions. The unit test imports
   this file. The renderer (path.py) has the same numbers.
   ───────────────────────────────────────────────────────────────────────────── */

export type Kind = "wide" | "phone";

export const ROOM = 20;
export const EYE = 1.52;
export const DOOR_W = 1.16;
export const DOOR_H = 2.32;
export const START = 11.2;
export const END = 109;
export const DOORS = [20, 40, 60, 80, 100, 120, 140] as const;
/** The land in each world. The last one is the first again. */
export const LANDS = ["water", "sand", "snow", "meadow", "night", "water"] as const;
export type Land = (typeof LANDS)[number];

export const clamp = (x: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
export const ease = (t: number) => { const u = clamp(t); return u * u * (3 - 2 * u); };
export const between = (x: number, a: number, b: number) => clamp((x - a) / (b - a));

export const worldAt = (s: number) => clamp(Math.floor(s / ROOM), 0, LANDS.length - 1);

/* ── The walk bends a little to each side, so a door is never dead ahead while
   there is something to read beside it, and is always dead ahead to go through. */
const SWAY: Record<Kind, number> = { wide: 1.15, phone: 0.16 };
export const swayAt = (kind: Kind, s: number): number => {
  const k = Math.floor(s / ROOM), y = s - k * ROOM, a = SWAY[kind];
  if (k <= 0) return -a * (kind === "wide" ? 1.12 : 1) * (1 - ease((y - 11.5) / 7.5));
  if (k >= 5) return -a * ease(y / 7);
  return y < 19 ? -a * Math.sin((2 * Math.PI * y) / 19) * ease(y / 3) * ease((19 - y) / 3) : 0;
};

/* ── What stands beside the path ──────────────────────────────────────────────
   at: where it stands. It is read from REST metres away, where the page sets it
   at its true size. side: which side of the path. */
export const REST = 5.4;
export interface Spot { at: number; side: "left" | "right" }
export const SPOTS: ReadonlyArray<Spot> = [
  { at: 28, side: "left" }, { at: 36.4, side: "right" },
  { at: 48, side: "left" }, { at: 56.4, side: "right" },
  { at: 68, side: "left" }, { at: 76.4, side: "right" },
  { at: 88, side: "left" }, { at: 96.4, side: "right" },
  { at: 113.4, side: "left" },
];
export const HERO_AT = START + REST;

/* ── Scroll to distance ───────────────────────────────────────────────────────
   PACE is svh of scroll for each metre. It rises where there is something to
   read and close to a door, where a metre changes the picture most. It never
   reaches zero, so every step of the scroll moves the camera. */
const STEP = 0.05;
const READ = 64; // svh spent at each spot
const READ_SPAN = 2.4; // metres
const bump = (d: number) => (Math.abs(d) < READ_SPAN / 2 ? (READ / READ_SPAN) * (1 + Math.cos((2 * Math.PI * d) / READ_SPAN)) : 0);
export const paceAt = (s: number): number => {
  let p = 4.2;
  for (const door of DOORS) {
    const d = door - s;
    if (d >= 0 && d < 7) p += 13 / (d + 0.55) - 13 / 7.55;
    else if (d < 0 && d > -1.2) p += (13 / 0.55 - 13 / 7.55) * (1 + d / 1.2);
  }
  for (const spot of SPOTS) p += bump(s - (spot.at - REST));
  p += bump(s - START); // the opening words
  return p;
};
const TABLE: number[] = [0];
for (let i = 1; i <= Math.round((END - START) / STEP); i++) TABLE.push(TABLE[i - 1] + STEP * paceAt(START + (i - 0.5) * STEP));
/** Length of the pinned walk, in svh. */
export const TRAVEL_SVH = Math.round(TABLE[TABLE.length - 1]);

/** p is 0 to 1 over the walk. */
export const walkAt = (p: number): number => {
  const want = clamp(p) * TABLE[TABLE.length - 1];
  let lo = 0, hi = TABLE.length - 1;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (TABLE[mid] <= want) lo = mid; else hi = mid; }
  const span = TABLE[hi] - TABLE[lo];
  return START + (lo + (span > 0 ? (want - TABLE[lo]) / span : 0)) * STEP;
};
/** Where on the page the camera has walked s metres, in svh from the top. */
export const svhAt = (s: number): number => TABLE[clamp(Math.round((s - START) / STEP), 0, TABLE.length - 1)];

/* ── Lens ─────────────────────────────────────────────────────────────────── */
export interface Path { size: [number, number]; f: number; cx: number; cy: number; s: number[]; x: number[] }
export interface Lens { f: number; cx: number; cy: number; scale: number; ox: number; oy: number }

/** The picture covers the screen, and its horizon stays as low as it was drawn. */
export const lensOf = (vw: number, vh: number, path: Path): Lens => {
  const [w, h] = path.size;
  const scale = Math.max(vw / w, vh / h);
  const oy = clamp(vh * path.cy - h * scale * path.cy, vh - h * scale, 0);
  const ox = (vw - w * scale) / 2;
  return { f: path.f * w * scale, cx: ox + path.cx * w * scale, cy: oy + path.cy * h * scale, scale, ox, oy };
};

export interface Move { k: number; x: number; y: number; d: number }
/* Something laid out on the screen as it looks from REST metres away, moved to
   where it is from here. The result scales about the screen's own origin. */
export const moveOf = (kind: Kind, at: number, s: number, lens: Lens, rest = REST): Move => {
  const d = Math.max(0.05, at - s);
  const k = rest / d;
  const shift = (lens.f * (swayAt(kind, at - rest) - swayAt(kind, s))) / d;
  return { k, x: (1 - k) * lens.cx + shift, y: (1 - k) * lens.cy, d };
};

/** The open doorway on the screen: left, top, right, bottom. */
export const doorway = (kind: Kind, door: number, s: number, lens: Lens): [number, number, number, number] => {
  const d = Math.max(0.05, door - s), x = swayAt(kind, s);
  return [
    lens.cx + (lens.f * (-DOOR_W / 2 - x)) / d, lens.cy - (lens.f * (DOOR_H - EYE)) / d,
    lens.cx + (lens.f * (DOOR_W / 2 - x)) / d, lens.cy + (lens.f * EYE) / d,
  ];
};

/** How clearly words at this distance show: they come out of the haze and are
    gone before they reach the edge of the eye. */
export const clarity = (kind: Kind, d: number): number =>
  ease(between(d, 13, 9.4)) * ease(kind === "wide" ? between(d, 1.5, 2.5) : between(d, 2.7, 3.7));

/** The two frames around s, and how far it is from the first to the second. */
export const framesAt = (frames: ReadonlyArray<number>, s: number): { a: number; b: number; t: number } => {
  let lo = 0, hi = frames.length - 1;
  if (s <= frames[0]) return { a: 0, b: 0, t: 0 };
  if (s >= frames[hi]) return { a: hi, b: hi, t: 0 };
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (frames[mid] <= s) lo = mid; else hi = mid; }
  return { a: lo, b: hi, t: (s - frames[lo]) / (frames[hi] - frames[lo]) };
};
