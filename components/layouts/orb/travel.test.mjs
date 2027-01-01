import assert from "node:assert/strict";
import { FRAME_COUNT, pageProgress, frameAt, zoomAt, coverRect } from "./travel.ts";

assert.equal(pageProgress(-50, 1000), 0);
assert.equal(pageProgress(500, 1000), 0.5);
assert.equal(pageProgress(1200, 1000), 1);
assert.equal(pageProgress(10, 0), 0);

assert.equal(frameAt(0), 0);
assert.equal(frameAt(1), FRAME_COUNT - 1);
assert.equal(frameAt(2), FRAME_COUNT - 1);

/* Same offset, same picture, whichever way the visitor came. */
const down = [], up = [];
for (let y = 0; y <= 4000; y += 100) down.push([frameAt(pageProgress(y, 4000)), zoomAt(pageProgress(y, 4000))]);
for (let y = 4000; y >= 0; y -= 100) up.unshift([frameAt(pageProgress(y, 4000)), zoomAt(pageProgress(y, 4000))]);
assert.deepEqual(down, up);

/* Every 25px step changes the frame or the zoom. */
for (let y = 25; y <= 4600; y += 25) assert.ok(zoomAt(pageProgress(y, 4600)) > zoomAt(pageProgress(y - 25, 4600)));

/* The frame always covers the box. */
for (const [w, h] of [[1440, 900], [393, 760], [844, 390]]) {
  const r = coverRect(w, h, 1920, 1080, 1);
  assert.ok(r.x <= 0 && r.y <= 0 && r.x + r.w >= w - 1e-6 && r.y + r.h >= h - 1e-6);
}
console.log("orb travel: ok");
