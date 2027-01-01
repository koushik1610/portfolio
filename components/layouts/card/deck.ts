/* ─────────────────────────────────────────────────────────────────────────────
   CARD: THE DECK AS A FUNCTION OF SCROLL POSITION.

   `p` counts steps: one step of scroll for each card. Card i is in front while
   p runs from i to i + 1. It rests, drifting slowly, for the first HOLD of the
   step and leaves during the rest. The last card has no card behind it, so it
   rests for its whole step. Nothing here reads the DOM or a clock: the same
   position gives the same picture, in both directions. The unit test imports
   this file.
   ───────────────────────────────────────────────────────────────────────────── */

export const HOLD = 0.55;

/** How far the front card drifts up across its step, in pixels, and turns, in degrees. */
export const DRIFT = { y: 30, r: 1.2 } as const;

export const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
export const between = (v: number, a: number, b: number): number => clamp01((v - a) / (b - a));
export const ease = (t: number): number => t * t * (3 - 2 * t);
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;

export const wrapIndex = (index: number, total: number): number => ((index % total) + total) % total;

export interface DeckState {
  /** The card whose step this is. */
  index: number;
  /** 0 to 1 through that step. */
  frac: number;
  /** 0 while it rests, 1 when it has gone. */
  leave: number;
  /** The card a visitor would call the front one. */
  front: number;
}

export function deckAt(p: number, total: number): DeckState {
  const clamped = p < 0 ? 0 : p > total ? total : p;
  const index = Math.min(total - 1, Math.floor(clamped));
  const frac = clamped - index;
  const leave = index === total - 1 ? 0 : between(frac, HOLD, 1);
  return { index, frac, leave, front: leave > 0.5 ? index + 1 : index };
}

export interface Fan { x: number; y: number; r: number }

/* Resting pose by depth: front, then the three cards that show behind it. */
export const FAN_WIDE: readonly Fan[] = [
  { x: 0, y: 0, r: -2 }, { x: 26, y: 8, r: 3.5 }, { x: 48, y: 18, r: 7.2 }, { x: -22, y: 14, r: -5.5 },
];
export const FAN_NARROW: readonly Fan[] = [
  { x: 0, y: 0, r: -1 }, { x: 7, y: 5, r: 1.8 }, { x: 13, y: 10, r: 3.8 }, { x: -4, y: 11, r: -2.2 },
];

export interface CardPose {
  /** Share of the card's width, for the card that leaves. */
  xShare: number;
  x: number;
  y: number;
  r: number;
  opacity: number;
}

export function cardPose(card: number, state: DeckState, fan: readonly Fan[]): CardPose {
  const { index, frac, leave } = state;
  if (card < index) return { xShare: -1.15, x: 0, y: -DRIFT.y - 20, r: -18, opacity: 0 };
  const drift = { y: 0 - DRIFT.y * frac, r: 0 - DRIFT.r * frac };

  if (card === index) {
    const t = ease(leave);
    return {
      xShare: 0 - 1.15 * t,
      x: 0,
      y: drift.y - 20 * t,
      r: mix(fan[0].r + drift.r, -18, t),
      opacity: 1 - between(leave, 0.55, 1),
    };
  }

  const depth = card - index - ease(leave);
  const rest: Fan = { x: 0, y: 0, r: fan[0].r };
  const at = (d: number): Fan => fan[d] ?? rest;
  const low = Math.floor(depth);
  const a = at(low);
  const b = at(low + 1);
  const t = depth - low;
  return { xShare: 0, x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), r: mix(a.r, b.r, t), opacity: clamp01(4 - depth) };
}
