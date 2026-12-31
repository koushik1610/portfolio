import assert from "node:assert/strict";
import { rimAngle } from "./route.ts";
import { coverProgress } from "../_shared/scrollStage.ts";

assert.equal(rimAngle(0, 4, 54), -27);
assert.equal(rimAngle(1, 4, 54), -9);
assert.equal(rimAngle(3, 4, 54), 27);
assert.equal(rimAngle(0, 1, 54), 0);

/* Horizon's disc runs from entry 0% to cover 55% of the view timeline:
   cover 0 when the dawn top meets the viewport bottom, cover 1 when the dawn
   bottom meets the viewport top. The range maps to 0..1 and clamps outside. */
const near = (a, b, message) => assert.ok(Math.abs(a - b) < 1e-9, `${message}: got ${a}, wanted ${b}`);
const viewport = 900;
const height = 540;
near(coverProgress(viewport, height, viewport, 0, 0.55), 0, "below the stage");
near(coverProgress(viewport - 0.275 * (viewport + height), height, viewport, 0, 0.55), 0.5, "halfway through the range");
near(coverProgress(viewport - 0.55 * (viewport + height), height, viewport, 0, 0.55), 1, "end of the range");
near(coverProgress(0, height, viewport, 0, 0.55), 1, "past the range clamps");
near(coverProgress(-height, height, viewport, 0, 0.55), 1, "after cover clamps");
near(coverProgress(viewport + 100, height, viewport, 0, 0.55), 0, "before entry clamps");
near(coverProgress(viewport, height, viewport), 0, "full cover start");
near(coverProgress(viewport - 0.5 * (viewport + height), height, viewport), 0.5, "full cover middle");
near(coverProgress(-height, height, viewport), 1, "full cover end");
assert.equal(coverProgress(0, height, viewport, 0.3, 0.3), 1);
assert.equal(coverProgress(100, 0, 0, 0, 1), 0);
for (let i = 0; i <= 20; i++) {
  const t = i / 20;
  const top = viewport - t * (viewport + height);
  const up = coverProgress(top, height, viewport, 0, 0.55);
  assert.equal(coverProgress(top, height, viewport, 0, 0.55), up, `same position, same value at ${t}`);
  if (i > 0) assert.ok(up >= coverProgress(viewport - ((i - 1) / 20) * (viewport + height), height, viewport, 0, 0.55), `monotonic at ${t}`);
}

console.log("horizon: rim angles and cover range pass");
