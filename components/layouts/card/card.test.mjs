import assert from "node:assert/strict";
import { clampTilt, shouldFlick, wrapIndex } from "./deck.ts";

assert.equal(wrapIndex(0, 8), 0);
assert.equal(wrapIndex(-1, 8), 7);
assert.equal(wrapIndex(8, 8), 0);

assert.equal(clampTilt(0), 0);
assert.equal(clampTilt(500), 16);
assert.equal(clampTilt(-500), -16);

assert.equal(shouldFlick(80, 0), true);
assert.equal(shouldFlick(10, 0.5), true);
assert.equal(shouldFlick(10, 0.1), false);

console.log("card: deck helpers pass");
