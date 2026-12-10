/* The flight's maths, apart from three.js so a test can run it.
   Stop 0 is the hero, 1 to 7 are the projects, 8 is the person at the end. */

export const SHOWS = 7;
export const END = SHOWS + 1;
export const RING_GAP = 5.2;
export const RINGS = 13;

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
export const smooth = (n: number) => { const t = clamp01(n); return t * t * (3 - 2 * t); };

/** How far screen i (1 to SHOWS) is off the wall: 0 on it, 1 held up to the visitor. */
export const pull = (i: number, stop: number) => smooth((0.6 - Math.abs(stop - i)) / 0.38);

/** Camera depth. Straight down the tunnel, easing off at each screen. */
export function camZ(stop: number): number {
  const s = Math.min(END, Math.max(0, stop));
  const eased = Math.floor(s) + smooth(s - Math.floor(s)) * 0.65 + (s - Math.floor(s)) * 0.35;
  return 6 - eased * RING_GAP;
}

/** The person: close in the hero, far down the tunnel during the work, close again at the end. */
export function personAhead(stop: number): number {
  const out = smooth(stop / 0.9);
  const back = smooth((stop - SHOWS - 0.15) / 0.8);
  return 12 + (out - back) * 34;
}

/* The gates: one after each stop, all on the tunnel's axis. */
export const GATES = END;
export const gateZ = (i: number) => camZ(i) - 9;
/** How far gate i is open: shut until the visitor has read stop i, open before they reach it. */
export const gateOpen = (i: number, stop: number) => smooth((stop - i + 0.45) / 0.7);
