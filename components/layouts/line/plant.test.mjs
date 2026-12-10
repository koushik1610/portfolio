import test from "node:test";
import assert from "node:assert/strict";
import { FLIGHT, GAP, ROUNDS, SPEED, X, isBroken, itemsAt, kindOf, seed } from "./plant.ts";

test("an item keeps its kind and its fault all the way along", () => {
  for (const t of [40, 41.7, 55]) for (const it of itemsAt(t)) {
    assert.equal(it.kind, kindOf(it.n));
    assert.equal(it.broken, isBroken(it.n));
  }
});

test("nothing broken reaches the sky", () => {
  for (let t = 60; t < 120; t += 0.37) for (const it of itemsAt(t)) if (it.flight > 0 && it.broken) assert.ok(it.fixed);
});

test("the belt is never empty and stays evenly spaced", () => {
  const on = itemsAt(200).filter((i) => i.flight === 0);
  assert.ok(on.length >= Math.floor((X.launch - X.start) / GAP));
  for (let i = 1; i < on.length; i++) assert.ok(Math.abs(on[i - 1].x - on[i].x - GAP) < 1e-6);
});

test("an item is dropped once it lands", () => {
  for (const it of itemsAt(300)) assert.ok(it.flight <= 1 + GAP / SPEED / FLIGHT);
});

test("the 1,400 lights stay inside the circle and apart", () => {
  const p = Array.from({ length: 1400 }, (_, i) => seed(i, 1400));
  assert.ok(p.every(([x, y]) => Math.hypot(x, y) <= 1));
  let near = 1;
  for (let i = 0; i < 1400; i++) for (let j = i + 1; j < 1400; j++) near = Math.min(near, Math.hypot(p[i][0] - p[j][0], p[i][1] - p[j][1]));
  assert.ok(near > 0.02);
});

test("each round has three different things and one that is broken", () => {
  assert.equal(ROUNDS.length, 3);
  for (const r of ROUNDS) { assert.equal(new Set(r.choices.map((c) => c.kind)).size, 3); assert.ok(r.choices[r.broken]); }
  assert.equal(new Set(ROUNDS.map((r) => r.broken)).size, 3);
});
