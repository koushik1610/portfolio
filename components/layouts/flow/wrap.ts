/* Setting type around a person. Pure, so a test can run it: no DOM, no canvas. */

/** The figure's outline: for each of ROWS equal bands down the picture, the
 *  leftmost and rightmost solid column, 0 to 1, or null where there is nothing. */
export type Outline = ReadonlyArray<readonly [number, number] | null>;
export const ROWS = 48;

export function outlineOf(alpha: Uint8ClampedArray, w: number, h: number): Outline {
  const rows: ([number, number] | null)[] = [];
  for (let r = 0; r < ROWS; r++) {
    let lo = w, hi = -1;
    for (let y = Math.floor((r / ROWS) * h); y < Math.floor(((r + 1) / ROWS) * h); y++) for (let x = 0; x < w; x++) if (alpha[(y * w + x) * 4 + 3] > 110) { if (x < lo) lo = x; if (x > hi) hi = x; }
    rows.push(hi < 0 ? null : [lo / w, (hi + 1) / w]);
  }
  return rows;
}

export interface Box { x: number; y: number; w: number; h: number }
export interface Run { words: number[]; x: number; y: number; w: number; natural: number }

/** The room left for type in the band from y to y + lh. */
export function gaps(width: number, y: number, lh: number, box: Box, outline: Outline, pad: number): [number, number][] {
  let lo = Infinity, hi = -Infinity;
  const from = Math.floor(((y - box.y) / box.h) * ROWS), to = Math.floor(((y + lh - box.y) / box.h) * ROWS);
  for (let r = Math.max(0, from); r <= Math.min(ROWS - 1, to); r++) {
    const o = outline[r];
    if (o) { lo = Math.min(lo, box.x + o[0] * box.w); hi = Math.max(hi, box.x + o[1] * box.w); }
  }
  if (lo > hi) return [[0, width]];
  const out: [number, number][] = [];
  if (lo - pad > 0) out.push([0, Math.min(width, lo - pad)]);
  if (hi + pad < width) out.push([Math.max(0, hi + pad), width]);
  return out;
}

/** Fill the block, line by line, left of the figure and then right of it. Words
 *  repeat from the start when they run out, so the block is always full. */
export function flow(o: { widths: ArrayLike<number>; space: number; width: number; lines: number; lh: number; box: Box; outline: Outline; pad: number; min: number }): Run[] {
  const runs: Run[] = [];
  const n = o.widths.length;
  let k = 0;
  for (let line = 0; line < o.lines; line++) {
    const y = line * o.lh;
    for (const [a, b] of gaps(o.width, y, o.lh, o.box, o.outline, o.pad)) {
      const room = b - a;
      if (room < o.min) continue;
      const words: number[] = [];
      let natural = 0;
      while (words.length < 60) {
        const add = o.widths[k % n] + (words.length ? o.space : 0);
        if (natural + add > room) break;
        natural += add;
        words.push(k % n);
        k++;
      }
      if (words.length) runs.push({ words, x: a, y, w: room, natural });
    }
  }
  return runs;
}
