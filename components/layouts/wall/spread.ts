/* How an attack crosses the wall, apart from three.js so a test can run it.
   A cell is a column and a row; an attack is the order the cells fall in. */

export interface Grid { cols: number; rows: number }
/** Both are exactly 1,400 screens. */
export const LANDSCAPE: Grid = { cols: 50, rows: 28 };
export const PORTRAIT: Grid = { cols: 35, rows: 40 };
export const COUNT = 1400;

/** Small, repeatable random numbers. */
export function random(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The order in which an attack starting at `from` takes the cells: order[cell] is
 *  0 for the first and 1,399 for the last. It only ever moves to a neighbour. */
export function spread({ cols, rows }: Grid, from: number, seed: number): Uint16Array {
  const n = cols * rows;
  const r = random(seed);
  const order = new Uint16Array(n).fill(65535);
  const best = new Float32Array(n).fill(Infinity);
  const heap: [number, number][] = [[0, from]];
  best[from] = 0;
  let taken = 0;
  const push = (c: number, cell: number) => {
    heap.push([c, cell]);
    for (let i = heap.length - 1; i > 0;) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; }
  };
  const pop = () => {
    const top = heap[0], end = heap.pop()!;
    if (heap.length) {
      heap[0] = end;
      for (let i = 0; ;) { let m = i; for (const k of [2 * i + 1, 2 * i + 2]) if (k < heap.length && heap[k][0] < heap[m][0]) m = k; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; }
    }
    return top;
  };
  while (heap.length) {
    const [cost, cell] = pop();
    if (order[cell] !== 65535) continue;
    order[cell] = taken++;
    const x = cell % cols, y = (cell / cols) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const X = x + dx, Y = y + dy;
      if (X < 0 || Y < 0 || X >= cols || Y >= rows) continue;
      const k = Y * cols + X;
      const c = cost + 0.35 + r() * 1.5;
      if (c < best[k]) { best[k] = c; push(c, k); }
    }
  }
  return order;
}

/** How much of the wall is red at each stop: whole, broken, then pushed back by
 *  one project at a time until it is whole again. */
export const LEVELS = [0, 0.74, 0.5, 0.3, 0.16, 0.06, 0] as const;

export function levelAt(stop: number): number {
  const s = Math.min(LEVELS.length - 1, Math.max(0, stop));
  const i = Math.min(LEVELS.length - 2, Math.floor(s));
  const f = Math.min(1, Math.max(0, (s - i - 0.15) / 0.7));
  return LEVELS[i] + (LEVELS[i + 1] - LEVELS[i]) * f * f * (3 - 2 * f);
}

/** A visitor's attack over its lifetime: out, held, then driven back. 0 to 1. */
export const OUT = 1.7, HOLD = 0.5, BACK = 1.8;
export function attackAt(t: number): number {
  if (t <= 0 || t >= OUT + HOLD + BACK) return 0;
  if (t < OUT) { const f = t / OUT; return 1 - (1 - f) * (1 - f); }
  if (t < OUT + HOLD) return 1;
  const f = 1 - (t - OUT - HOLD) / BACK;
  return f * f * (3 - 2 * f);
}
