/* The machine's maths, with no three.js in it: where every layer sits at each
   stop of the scroll, and what the gate lets through. One input (the stop
   number, 0 to 5) poses everything, so scrolling back undoes scrolling down. */

export const LAYERS = ["chassis", "fans", "board", "memory", "accelerators", "controller", "lid"] as const;
export type Layer = (typeof LAYERS)[number];
export type Offset = readonly [x: number, y: number, z: number];

const CLOSED: Record<Layer, Offset> = {
  chassis: [0, 0, 0], fans: [0, 0, 0], board: [0, 0, 0], memory: [0, 0, 0],
  accelerators: [0, 0, 0], controller: [0, 0, 0], lid: [0, 0, 0],
};
const TOWER: Record<Layer, Offset> = {
  chassis: [0, 0, 0], fans: [-1.9, 0.7, 0], board: [0, 2.5, 0], memory: [0, 3.9, 0],
  accelerators: [0, 5.4, 0], controller: [1.2, 4.3, 1.5], lid: [0, 8.6, 0],
};

/** The pose of the machine at each stop: hero, chassis, memory, accelerators, controller, gate. */
export const POSES: ReadonlyArray<Record<Layer, Offset>> = [
  CLOSED,
  TOWER,
  { ...TOWER, memory: [0, 4.5, 0], accelerators: [0, 10, 0], lid: [0, 14, 0] },
  { ...TOWER, accelerators: [0, 6.4, 0], lid: [0, 12.5, 0] },
  { ...TOWER, chassis: [0, -4.5, 0], fans: [-1.9, -4, 0], board: [0, -3.6, 0], memory: [0, -2.9, 0], controller: [1.9, 7.6, 2.2], accelerators: [0, 14, 0], lid: [0, 18, 0] },
  CLOSED,
];
/** The layer each stop is about. */
export const FOCUS: ReadonlyArray<Layer | null> = [null, "chassis", "memory", "accelerators", "controller", null];
export const STOPS = POSES.length;

export const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
/** Eased blend between two whole stops, flat near each so a stop holds still. */
export function between(at: number): { i: number; f: number } {
  const a = Math.min(STOPS - 1, Math.max(0, at));
  const i = Math.min(STOPS - 2, Math.floor(a));
  const t = clamp01((a - i - 0.14) / 0.72);
  return { i, f: t * t * (3 - 2 * t) };
}
export function offsetAt(layer: Layer, at: number): [number, number, number] {
  const { i, f } = between(at);
  const a = POSES[i][layer];
  const b = POSES[i + 1][layer];
  return [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * f) as [number, number, number];
}
/** How lit a layer is, 0 to 1: full at its own stop, dark a whole stop away. */
export const litAt = (layer: Layer, at: number): number => {
  const i = FOCUS.indexOf(layer);
  return i < 0 ? 0 : clamp01(1 - Math.abs(at - i) * 1.6);
};

/* ── The gate ────────────────────────────────────────────────────────────── */

/** The whole rule. How sure the model is goes in and is not read: that is the point. */
export function gateOpen(request: { sure: number; ruleAllows: boolean }): boolean {
  return request.ruleAllows;
}

export const LANES = 3;
export const GATE_AT = 0.5;
const GAP = 0.085;
const SPEED = 0.3;
export interface Pulses { lanes: number[][]; due: number; turn: number; through: number }
export const createPulses = (): Pulses => ({ lanes: Array.from({ length: LANES }, () => []), due: 0, turn: 0, through: 0 });

/** Requests run along the bus from 0 to 1. A shut gate holds them at GATE_AT, in a queue. */
export function stepPulses(p: Pulses, dt: number, open: boolean, sure: number): void {
  p.due -= dt;
  if (p.due <= 0) {
    p.due = 1.1 - 0.75 * clamp01(sure);
    const lane = p.lanes[p.turn++ % LANES];
    if (!lane.length || lane[lane.length - 1] > GAP) lane.push(0);
  }
  for (const lane of p.lanes) {
    let ahead = Infinity;
    for (let k = 0; k < lane.length; k++) {
      const x = lane[k];
      let max = ahead - GAP;
      if (!open && x <= GATE_AT - GAP / 2) max = Math.min(max, GATE_AT - GAP / 2);
      lane[k] = Math.max(x, Math.min(x + SPEED * dt, max));
      ahead = lane[k];
    }
    while (lane.length && lane[0] >= 1) { lane.shift(); p.through++; }
  }
}
