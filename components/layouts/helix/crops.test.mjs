/* Tests for the helix ribbon's tile run (./crops.ts). No framework.
   Run from the repo root:
     node --no-warnings components/layouts/helix/crops.test.mjs
   Node 22.18 or later strips the TypeScript types itself. Exits 1 on a failure. */

import assert from "node:assert/strict";
import { TILES, FACE_CROPS, PLAIN_CROPS, FACE_EVERY, FACE_FROM } from "./crops.ts";

let failed = 0;
const test = (name, fn) => {
  try {
    fn();
    console.log(`ok   ${name}`);
  } catch (e) {
    failed++;
    console.log(`FAIL ${name}\n     ${e.message}`);
  }
};

const isFace = (c) => FACE_CROPS.includes(c);
const faceAt = TILES.flatMap((c, i) => (isFace(c) ? [i] : []));

test("the run is 21 tiles", () => assert.equal(TILES.length, 21));
test("every face crop appears exactly once", () => {
  assert.equal(faceAt.length, FACE_CROPS.length);
  for (const f of FACE_CROPS) assert.equal(TILES.filter((c) => c === f).length, 1);
});
test("faces follow the 4th, 11th and 18th plain tile", () => assert.deepEqual(faceAt, [4, 12, 20]));
test("faces are spread FACE_EVERY plain tiles apart", () => {
  const plainBefore = faceAt.map((i) => i - faceAt.indexOf(i));
  assert.deepEqual(plainBefore, [FACE_FROM + 1, FACE_FROM + 1 + FACE_EVERY, FACE_FROM + 1 + 2 * FACE_EVERY]);
});
test("plain tiles are the plain crops, then the first seven again", () => {
  const plain = TILES.filter((c) => !isFace(c));
  assert.deepEqual(plain, [...PLAIN_CROPS, ...PLAIN_CROPS.slice(0, 7)]);
});
test("no two face tiles are neighbours", () => {
  for (let k = 1; k < faceAt.length; k++) assert.ok(faceAt[k] - faceAt[k - 1] > 1);
});

if (failed) process.exit(1);
