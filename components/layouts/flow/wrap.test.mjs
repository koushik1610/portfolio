import test from "node:test";
import assert from "node:assert/strict";
import { ROWS, flow, gaps, outlineOf } from "./wrap.ts";

const block = Array.from({ length: ROWS }, () => [0.25, 0.75]);
const box = { x: 100, y: 0, w: 200, h: 480 };

test("type never enters the figure", () => {
  const runs = flow({ widths: [40, 60, 25, 90], space: 8, width: 600, lines: 20, lh: 24, box, outline: block, pad: 10, min: 50 });
  for (const r of runs) {
    assert.ok(r.natural <= r.w);
    assert.ok(r.x + r.w <= 150 - 10 + 1e-9 || r.x >= 250 + 10 - 1e-9 || r.y >= 480);
  }
});
test("words keep their order, left of the figure then right", () => {
  const runs = flow({ widths: Array(500).fill(30), space: 6, width: 600, lines: 6, lh: 24, box, outline: block, pad: 10, min: 50 });
  assert.deepEqual(runs.flatMap((r) => r.words), runs.flatMap((r) => r.words).map((_, i) => i));
});
test("a band clear of the figure is one full line", () => {
  assert.deepEqual(gaps(600, 900, 24, box, block, 10), [[0, 600]]);
});
test("a figure hanging off the edge leaves one side", () => {
  assert.equal(gaps(600, 10, 24, { ...box, x: -120 }, block, 10).length, 1);
});
test("the outline finds the solid pixels", () => {
  const w = 10, h = ROWS, a = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 3; x < 7; x++) a[(y * w + x) * 4 + 3] = 255;
  assert.deepEqual(outlineOf(a, w, h)[5], [0.3, 0.7]);
});
