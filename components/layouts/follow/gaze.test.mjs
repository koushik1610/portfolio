import test from "node:test";
import assert from "node:assert/strict";
import { aimAt, follow, idle } from "./gaze.ts";

test("looking straight at the eyes is no turn", () => assert.deepEqual(aimAt(100, 50, 100, 50, 1000, 800), { yaw: 0, pitch: 0 }));
test("left is negative, right positive, down positive, and never past one", () => {
  const a = aimAt(-9999, 9999, 500, 300, 1000, 800);
  assert.ok(a.yaw < -0.99 && a.yaw >= -1 && a.pitch > 0.99 && a.pitch <= 1);
  assert.ok(aimAt(900, 0, 500, 300, 1000, 800).yaw > 0);
});
test("the eyes get there before the head, and neither overshoots", () => {
  const zero = { yaw: 0, pitch: 0 }, one = { yaw: 1, pitch: 1 };
  const head = follow(zero, one, 0.1, 5), eyes = follow(zero, one, 0.1, 14);
  assert.ok(eyes.yaw > head.yaw && eyes.yaw < 1 && head.yaw > 0);
});
test("the idle look stays gentle", () => { for (let t = 0; t < 60; t += 0.1) { const a = idle(t); assert.ok(Math.abs(a.yaw) <= 0.7 && Math.abs(a.pitch) <= 0.3); } });
