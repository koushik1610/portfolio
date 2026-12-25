import assert from "node:assert/strict";
import { rimAngle } from "./route.ts";

assert.equal(rimAngle(0, 4, 54), -27);
assert.equal(rimAngle(1, 4, 54), -9);
assert.equal(rimAngle(3, 4, 54), 27);
assert.equal(rimAngle(0, 1, 54), 0);

console.log("horizon: rim angles pass");
