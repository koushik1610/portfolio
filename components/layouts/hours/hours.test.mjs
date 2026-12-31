/* The Hours sheet is a pure function of scroll progress. These pin the scene
   boundaries, the two wipes, the falling travel, and that the same position
   gives the same picture going down and coming back up. Run with `npm test`. */
import assert from "node:assert/strict";
import { SCENE_LABEL, WIPE, sceneAt } from "./scene.ts";

const near = (a, b, message) => assert.ok(Math.abs(a - b) < 1e-9, `${message}: got ${a}, wanted ${b}`);

/* Scene: day below 0.30, evening from 0.30, night from 0.70. */
const scenes = [
  [0, "day"],
  [0.18, "day"],
  [0.2999, "day"],
  [0.3, "evening"],
  [0.42, "evening"],
  [0.58, "evening"],
  [0.6999, "evening"],
  [0.7, "night"],
  [0.82, "night"],
  [1, "night"],
];
for (const [p, scene] of scenes) {
  assert.equal(sceneAt(p).scene, scene, `scene at p ${p}`);
}
assert.deepEqual(
  [SCENE_LABEL.day, SCENE_LABEL.evening, SCENE_LABEL.night],
  ["Working hours", "Evening", "Late night"],
);

/* Standing wipes in from the bottom edge from 0.18 to 0.42; falling wipes in
   from the top edge from 0.58 to 0.82. Both are linear with p. */
for (const p of [0, 0.18, 0.179, -0.2]) near(sceneAt(p).standingWipe, 0, `standing hidden at ${p}`);
for (const p of [0.18, 0.24, 0.3, 0.36, 0.42]) near(sceneAt(p).standingWipe, (p - 0.18) / 0.24, `standing linear at ${p}`);
for (const p of [0.42, 0.5, 0.58, 0.7, 1, 1.2]) near(sceneAt(p).standingWipe, 1, `standing whole at ${p}`);

for (const p of [0, 0.18, 0.42, 0.58, 0.579]) near(sceneAt(p).fallingWipe, 0, `falling hidden at ${p}`);
for (const p of [0.58, 0.64, 0.7, 0.76, 0.82]) near(sceneAt(p).fallingWipe, (p - 0.58) / 0.24, `falling linear at ${p}`);
for (const p of [0.82, 0.9, 1, 1.5]) near(sceneAt(p).fallingWipe, 1, `falling whole at ${p}`);

/* Falling moves during its own part (0.58 to 1), tied to p. The others do not
   move: their transform values are not part of the state at all. */
for (const p of [0, 0.3, 0.58]) near(sceneAt(p).fallMove, 0, `falling still at ${p}`);
for (const p of [0.58, 0.7, 0.82, 0.9, 1]) near(sceneAt(p).fallMove, (p - 0.58) / (1 - 0.58), `falling move at ${p}`);
for (const p of [1, 1.4]) near(sceneAt(p).fallMove, 1, `falling settled at ${p}`);

/* Both directions: walking p down gives exactly the frame walking p up gave. */
const steps = Array.from({ length: 101 }, (_, i) => i / 100);
const up = new Map(steps.map((p) => [p, sceneAt(p)]));
for (const p of [...steps].reverse()) {
  assert.deepEqual(sceneAt(p), up.get(p), `reverse p ${p}`);
  assert.deepEqual(sceneAt(p), sceneAt(p), `repeat p ${p}`);
}

/* Out of range and broken input clamp to the nearest end, never NaN. */
assert.deepEqual(sceneAt(-1), sceneAt(0));
assert.deepEqual(sceneAt(2), sceneAt(1));
assert.deepEqual(sceneAt(Number.NaN), sceneAt(0));
assert.equal(WIPE.standingStart, 0.18);
assert.equal(WIPE.fallingEnd, 0.82);

console.log("hours: scene and wipes match in both scroll directions");
