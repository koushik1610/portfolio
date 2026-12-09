import test from "node:test";
import assert from "node:assert/strict";
import { LAYERS, POSES, STOPS, between, createPulses, gateOpen, GATE_AT, litAt, offsetAt, stepPulses } from "./machine.ts";

test("every stop poses every layer", () => {
  for (const pose of POSES) for (const l of LAYERS) assert.equal(pose[l].length, 3);
});
test("a whole stop is exactly its pose, so a jump and a slow scroll agree", () => {
  for (let i = 0; i < STOPS; i++) for (const l of LAYERS) assert.deepEqual(offsetAt(l, i), [...POSES[i][l]]);
});
test("the machine is shut at the first stop and the last", () => {
  for (const l of LAYERS) { assert.deepEqual(offsetAt(l, 0), [0, 0, 0]); assert.deepEqual(offsetAt(l, STOPS - 1), [0, 0, 0]); }
});
test("layers never pass through each other on the way up", () => {
  for (let at = 0; at <= STOPS - 1; at += 0.05) {
    const y = (l) => offsetAt(l, at)[1];
    assert.ok(y("board") <= y("memory") + 1e-9 && y("memory") <= y("accelerators") + 1e-9 && y("accelerators") <= y("lid") + 1e-9, `at ${at}`);
  }
});
test("out-of-range scroll holds at the ends", () => {
  assert.deepEqual(between(-3), { i: 0, f: 0 });
  assert.deepEqual(between(99), { i: STOPS - 2, f: 1 });
});
test("a layer is lit at its own stop only", () => {
  assert.equal(litAt("memory", 2), 1);
  assert.equal(litAt("memory", 3), 0);
  assert.equal(litAt("lid", 3), 0);
});
test("the gate reads the rule and never the model's confidence", () => {
  for (const sure of [0, 0.5, 1]) {
    assert.equal(gateOpen({ sure, ruleAllows: false }), false);
    assert.equal(gateOpen({ sure, ruleAllows: true }), true);
  }
});
test("a shut gate lets nothing through however sure the model is, and an open one does", () => {
  const p = createPulses();
  for (let i = 0; i < 3000; i++) stepPulses(p, 1 / 60, false, 1);
  assert.equal(p.through, 0);
  for (const lane of p.lanes) { assert.ok(lane.length > 1, "a queue forms"); for (const x of lane) assert.ok(x < GATE_AT); }
  for (let i = 0; i < 600; i++) stepPulses(p, 1 / 60, true, 0);
  assert.ok(p.through > 0);
});
test("queued requests keep their spacing", () => {
  const p = createPulses();
  for (let i = 0; i < 3000; i++) stepPulses(p, 1 / 60, false, 1);
  for (const lane of p.lanes) for (let k = 1; k < lane.length; k++) assert.ok(lane[k - 1] - lane[k] > 0.08);
});
