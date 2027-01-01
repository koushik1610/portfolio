import assert from "node:assert/strict";
import { deckAt, cardPose, wrapIndex, FAN_WIDE, HOLD, DRIFT } from "./deck.ts";

const N = 8;
assert.equal(wrapIndex(-1, N), 7);
assert.equal(wrapIndex(N, N), 0);

assert.deepEqual(deckAt(-1, N), { index: 0, frac: 0, leave: 0, front: 0 });
assert.equal(deckAt(HOLD, N).leave, 0);
assert.equal(deckAt(0.999, N).front, 1);
assert.equal(deckAt(1, N).index, 1);
/* The last card stays: there is nothing behind it. */
assert.equal(deckAt(7.9, N).leave, 0);
assert.equal(deckAt(99, N).index, 7);
assert.ok(HOLD >= 0.5, "a card rests for at least half of its step");

const pose = (card, p) => cardPose(card, deckAt(p, N), FAN_WIDE);

/* It drifts while it rests, then goes, then stays gone. */
assert.equal(pose(0, 0).y, 0);
assert.ok(pose(0, 0.5).y < pose(0, 0.25).y);
assert.equal(pose(0, 0.5).xShare, 0);
assert.ok(pose(0, 0.8).xShare < 0);
assert.equal(pose(0, 1.5).opacity, 0);
assert.ok(pose(0, HOLD).y >= -DRIFT.y);

/* Each step brings the next card to the front, with no jump at the join. */
const near = (a, b) => {
  for (const key of Object.keys(a)) assert.ok(Math.abs(a[key] - b[key]) < 0.01, `${key}: ${a[key]} ${b[key]}`);
};
for (let k = 1; k < N; k++) for (let card = 0; card < N; card++) near(pose(card, k - 1e-6), pose(card, k));

/* The same position gives the same picture, up and down. */
const at = (p) => Array.from({ length: N }, (_, card) => pose(card, p));
const down = [];
for (let i = 0; i <= 40; i++) down.push(at((i * N) / 40));
for (let i = 40; i >= 0; i--) assert.deepEqual(at((i * N) / 40), down[i]);

console.log("card: the deck matches in both scroll directions");
