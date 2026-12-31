/* ─────────────────────────────────────────────────────────────────────────────
   LAB: WHERE THE SPECIMEN IS, AS A FUNCTION OF SCROLL POSITION.

   One cloud of points serves the whole page. It opens as a hollow shell behind
   the name. Scrolling flies in through its opening, so the page is read from
   inside it. As each study arrives, a share of the points leaves the shell and
   settles into that study's picture, and goes back when the picture has left.
   Before the contact the view backs out and the shell is whole again.

   Nothing here reads the DOM or a clock: the same scroll position always gives
   the same state, in both directions. The unit test imports this file.
   ───────────────────────────────────────────────────────────────────────────── */

/** A picture's box in page pixels. A width of 0 means it is filtered out. */
export interface Plate { x: number; y: number; w: number; h: number }

/** A block of words. The specimen goes quiet behind it. A block that sticks to
    the screen carries the page range it moves through. */
export interface Words extends Plate { stick?: { top: number; from: number; to: number } }

export interface Layout {
  /** Height of the fixed canvas in CSS pixels. */
  vh: number;
  /** Camera distance that frames the shell in the hero, and at the end. */
  far: number;
  /** Scroll position where the flight into the shell ends. */
  insideAt: number;
  /** Middle of the shell on the first screen, in page pixels. */
  heroY: number;
  /** The empty stretch before the contact where the shell comes back together. */
  gatherTop: number;
  gatherMid: number;
  plates: Plate[];
  words: Words[];
}

export interface State {
  /** Camera distance from the middle of the shell. */
  dist: number;
  rx: number;
  ry: number;
  rz: number;
  /** Middle of the shell on the canvas, in pixels from its top. */
  y: number;
  /** 1 for the shell from outside, INSIDE_LIGHT from inside. */
  light: number;
  /** Per study: 0 in the shell, 1 settled in the picture. */
  held: number[];
  /** Blocks of words on the screen now, in canvas pixels. */
  quiet: Plate[];
}

/** Camera distance while the page is read from inside the shell. */
export const INSIDE = 1.15;
/** How lit the inside is. It faces the reader, so it has no bright rim and needs more light. */
export const INSIDE_LIGHT = 1.3;
/** The pose that turns the opening to the reader. */
const FACE = { rx: 0.42, ry: 0.1, rz: -0.18 };
const THROUGH = { rx: 0.52, ry: 0.42, rz: 0.75 };
/** Turn of the inside per screen of scroll, before it is rounded to whole turns. */
const DRIFT = 0.34;

export const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);
export const between = (v: number, a: number, b: number): number => (b > a ? clamp((v - a) / (b - a), 0, 1) : v >= b ? 1 : 0);
export const ease = (t: number): number => t * t * (3 - 2 * t);
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
/** Distances mix by ratio, so the approach looks even from start to end. */
const zoom = (a: number, b: number, t: number): number => a * Math.pow(b / a, t);

/** How settled a picture is. It fills while it rises through the lower half of
    the screen and is whole by the middle; it empties once it is off the top. */
export function heldAt(plate: Plate, scroll: number, vh: number): number {
  if (plate.w <= 0) return 0;
  const top = plate.y - scroll;
  const arrive = 1 - between(top, vh * 0.42, vh * 0.98);
  const leave = 1 - between(top + plate.h, -vh * 0.5, 0);
  return ease(arrive) * (1 - ease(leave));
}

/** Where a block of words is on the canvas. */
export function wordsAt(w: Words, scroll: number): Plate {
  const y = w.stick ? clamp(scroll + w.stick.top, w.stick.from, Math.max(w.stick.from, w.stick.to - w.h)) : w.y;
  return { x: w.x, y: y - scroll, w: w.w, h: w.h };
}

export function stateAt(l: Layout, scroll: number): State {
  const s = Math.max(0, scroll);
  const inside = Math.max(1, l.insideAt);
  const enter = between(s, 0, inside);
  const outFrom = Math.max(inside, l.gatherTop - l.vh * 0.86);
  const outTo = Math.max(outFrom + 1, l.gatherMid - l.vh * 0.5);
  const out = between(s, outFrom, outTo);

  /* The inside turns upward with the text. The turn is stretched to a whole
     number of turns, so the opening faces the reader again at the end. */
  const span = Math.max(1, (outTo - inside) / l.vh);
  const turns = Math.max(1, Math.round((span * DRIFT) / (Math.PI * 2)));
  const drift = between(s, inside, outTo) * Math.PI * 2 * turns;
  const e = ease(enter);
  const o = ease(out);
  const after = Math.max(0, s - outTo) / l.vh;

  return {
    dist: out > 0 ? zoom(INSIDE, l.far, o) : zoom(l.far, INSIDE, mix(enter, e, 0.6)),
    rx: mix(mix(FACE.rx, THROUGH.rx, e), FACE.rx, o) + drift,
    ry: mix(mix(FACE.ry, THROUGH.ry, enter), FACE.ry, o) + after * 0.5,
    rz: mix(mix(FACE.rz, THROUGH.rz, enter), FACE.rz + Math.PI * 2, o) + after * 0.3,
    y: out > 0 ? mix(l.vh / 2, l.gatherMid - s, o) : mix(l.heroY, l.vh / 2, e),
    light: out > 0 ? mix(INSIDE_LIGHT, 1, o) : mix(1, INSIDE_LIGHT, e),
    held: l.plates.map((p) => heldAt(p, s, l.vh)),
    quiet: l.words.map((w) => wordsAt(w, s)).filter((w) => w.w > 0 && w.y < l.vh + 60 && w.y + w.h > -60),
  };
}
