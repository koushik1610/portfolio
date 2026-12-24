import assert from "node:assert/strict";
import { clampTilt, lockAxis, shouldFlick, throwDirection, wrapIndex } from "./deck.ts";

assert.equal(wrapIndex(0, 8), 0);
assert.equal(wrapIndex(-1, 8), 7);
assert.equal(wrapIndex(8, 8), 0);

assert.equal(clampTilt(0), 0);
assert.equal(clampTilt(500), 16);
assert.equal(clampTilt(-500), -16);

assert.equal(shouldFlick(80, 0), true);
assert.equal(shouldFlick(10, 0.5), true);
assert.equal(shouldFlick(10, 0.1), false);

assert.equal(throwDirection(160, -0.06), 1);
assert.equal(throwDirection(-160, 0.06), -1);
assert.equal(throwDirection(10, 0.5), 1);
assert.equal(throwDirection(-10, -0.5), -1);

assert.equal(lockAxis(3, 3), null);
assert.equal(lockAxis(0, 12), "y");
assert.equal(lockAxis(8, 7), "y");
assert.equal(lockAxis(12, 6), "x");

console.log("card: deck helpers pass");
