import test from "node:test";
import assert from "node:assert/strict";
import { BACK, COUNT, HOLD, LANDSCAPE, LEVELS, OUT, PORTRAIT, attackAt, levelAt, spread } from "./spread.ts";

test("both walls are exactly 1,400 screens", () => {
  for (const g of [LANDSCAPE, PORTRAIT]) assert.equal(g.cols * g.rows, COUNT);
});

test("an attack takes every screen once, starting where it started", () => {
  for (const g of [LANDSCAPE, PORTRAIT]) {
    const o = spread(g, 700, 3);
    assert.equal(o[700], 0);
    assert.deepEqual([...o].sort((a, b) => a - b), Array.from({ length: COUNT }, (_, i) => i));
  }
});

test("it only ever reaches a screen next to one it already has", () => {
  const { cols, rows } = LANDSCAPE;
  const o = spread(LANDSCAPE, 333, 9);
  for (let i = 0; i < COUNT; i++) {
    if (i === 333) continue;
    const x = i % cols, y = (i / cols) | 0;
    const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [x + a, y + b]).filter(([a, b]) => a >= 0 && b >= 0 && a < cols && b < rows);
    assert.ok(near.some(([a, b]) => o[b * cols + a] < o[i]));
  }
});

test("the same attack always spreads the same way", () => {
  assert.deepEqual(spread(LANDSCAPE, 12, 5), spread(LANDSCAPE, 12, 5));
});

test("the wall breaks once, then every project pushes it back to whole", () => {
  assert.equal(levelAt(0), 0);
  assert.equal(levelAt(LEVELS.length - 1), 0);
  for (let s = 1.2; s < LEVELS.length - 1; s += 0.05) assert.ok(levelAt(s + 0.05) <= levelAt(s) + 1e-9);
});

test("a visitor's attack always ends", () => {
  assert.equal(attackAt(0), 0);
  assert.equal(attackAt(OUT + HOLD / 2), 1);
  assert.equal(attackAt(OUT + HOLD + BACK), 0);
});
