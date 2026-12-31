/* ─────────────────────────────────────────────────────────────────────────────
   HOURS: THE FALL AS A FUNCTION OF SCROLL POSITION.

   The page is one path. Each stop says where the figure is, in viewport pixels,
   when the page has scrolled to `at`. Between two stops the pose is eased, so
   the figure slows down beside a sheet of paper and moves faster between two.
   Nothing here reads the DOM or a clock: the same scroll position always gives
   the same picture, in both directions. The unit test imports this file.
   ───────────────────────────────────────────────────────────────────────────── */

export interface Pose {
  /** Centre of the figure, in viewport pixels. */
  x: number;
  y: number;
  /** Degrees, clockwise. */
  r: number;
  /** 1 is the size at the moment of the fall. */
  s: number;
}

export interface Stop extends Pose {
  /** Scroll position in pixels. Stops are sorted by it. */
  at: number;
}

export type Daypart = "day" | "evening" | "night";

export const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
export const between = (v: number, a: number, b: number): number => (b > a ? clamp01((v - a) / (b - a)) : v >= b ? 1 : 0);
export const ease = (t: number): number => t * t * (3 - 2 * t);
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;

export function poseAt(stops: readonly Stop[], scroll: number): Pose {
  const first = stops[0];
  const last = stops[stops.length - 1];
  if (scroll <= first.at) return first;
  if (scroll >= last.at) return last;
  const i = stops.findIndex((stop) => stop.at > scroll);
  const a = stops[i - 1];
  const b = stops[i];
  const t = ease(between(scroll, a.at, b.at));
  return { x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), r: mix(a.r, b.r, t), s: mix(a.s, b.s, t) };
}

/* The pinned part: he stands up, the statement fills in, he goes over. */
export const STAND = { riseEnd: 0.2, wordsStart: 0.06, wordsEnd: 0.62, tipStart: 0.68, tipEnd: 0.94, tipDegrees: 67 } as const;

export interface StandState {
  /** 0 below the ground line, 1 on his feet. */
  rise: number;
  /** 0 no words filled, 1 all of them. */
  words: number;
  /** Degrees he has tipped. The fall starts at STAND.tipDegrees. */
  tip: number;
  fallen: boolean;
}

export function standAt(p: number): StandState {
  const t = between(p, STAND.tipStart, STAND.tipEnd);
  return {
    rise: ease(between(p, 0, STAND.riseEnd)),
    words: between(p, STAND.wordsStart, STAND.wordsEnd),
    tip: STAND.tipDegrees * t * t,
    fallen: p >= STAND.tipEnd,
  };
}

/** Light across the fall: 0 day, 1 dusk at its fullest, 2 night. */
export function lightAt(p: number): { dusk: number; night: number; part: Daypart } {
  const dusk = ease(between(p, 0, 0.5));
  const night = ease(between(p, 0.45, 1));
  return { dusk, night, part: night > 0.5 ? "night" : dusk > 0.5 ? "evening" : "day" };
}
