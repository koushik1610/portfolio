import assert from "node:assert/strict";
import { heldAt, INSIDE, INSIDE_LIGHT, stateAt, wordsAt } from "./travel.ts";

const vh = 844;
const plates = Array.from({ length: 7 }, (_, i) => ({ x: 16, y: 2200 + i * 560, w: 358, h: 224 }));
const layout = {
  vh, far: 6.4, insideAt: 1200, heroY: 510, gatherTop: 7100, gatherMid: 7522, plates,
  words: [{ x: 16, y: 1000, w: 340, h: 130 }, { x: 0, y: 2000, w: 200, h: 200, stick: { top: 40, from: 2000, to: 5000 } }],
};
const max = 8600 - vh;

/* The same scroll position gives the same state, going down and coming up. */
const stops = Array.from({ length: 41 }, (_, i) => (max * i) / 40);
const down = stops.map((s) => stateAt(layout, s));
const up = [...stops].reverse().map((s) => stateAt(layout, s)).reverse();
assert.deepEqual(down, up);

/* The first screen: the whole shell, lit, with every point in it. */
const first = stateAt(layout, 0);
assert.equal(first.dist, layout.far);
assert.equal(first.light, 1);
assert.equal(first.y, layout.heroY);
assert.ok(first.held.every((k) => k === 0));
assert.deepEqual(stateAt(layout, -80), first, "a bounce past the top changes nothing");

/* The view only moves inward on the way in, and it is inside when it says so. */
for (let s = 0; s < layout.insideAt; s += 20) assert.ok(stateAt(layout, s + 20).dist <= stateAt(layout, s).dist + 1e-9);
assert.ok(Math.abs(stateAt(layout, layout.insideAt).dist - INSIDE) < 1e-9);
assert.ok(Math.abs(stateAt(layout, layout.insideAt).light - INSIDE_LIGHT) < 1e-9);

/* No jump anywhere: 4px of scroll never moves the pose by much. */
for (let s = 0; s < max; s += 4) {
  const a = stateAt(layout, s), b = stateAt(layout, s + 4);
  for (const k of ["rx", "ry", "rz"]) assert.ok(Math.abs(a[k] - b[k]) < 0.05, `${k} is smooth at ${s}`);
  assert.ok(Math.abs(Math.log(a.dist / b.dist)) < 0.05, `distance is smooth at ${s}`);
  assert.ok(Math.abs(a.y - b.y) < 12, `position is smooth at ${s}`);
}

/* Each picture is empty as it enters, whole by the middle of the screen, and lets go above the top. */
for (const p of plates) {
  assert.equal(heldAt(p, p.y - vh, vh), 0);
  assert.equal(heldAt(p, p.y - vh * 0.42, vh), 1);
  assert.equal(heldAt(p, p.y, vh), 1);
  assert.equal(heldAt(p, p.y + p.h + vh * 0.5, vh), 0);
}
assert.equal(heldAt({ x: 0, y: 0, w: 0, h: 0 }, 0, vh), 0, "a filtered study holds no points");

/* Before the contact the shell is whole again and moves with the page. */
const end = layout.gatherMid - vh / 2;
const whole = stateAt(layout, end);
assert.ok(Math.abs(whole.dist - layout.far) < 1e-9);
assert.ok(Math.abs(whole.y - vh / 2) < 1e-9);
assert.ok(whole.held.every((k) => k === 0));
assert.ok(Math.abs(stateAt(layout, end + 100).y - (vh / 2 - 100)) < 1e-9);

/* Words: plain blocks move with the page, a sticky one stops at its place and leaves with its section. */
assert.equal(wordsAt(layout.words[0], 900).y, 100);
assert.equal(wordsAt(layout.words[1], 1500).y, 500);
assert.equal(wordsAt(layout.words[1], 3000).y, 40);
assert.equal(wordsAt(layout.words[1], 4900).y, -100);

console.log("lab: the specimen, the pictures and the words match in both scroll directions");
