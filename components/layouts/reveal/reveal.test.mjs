import assert from "node:assert/strict";
import {
  FACE, PHOTO_H, PHOTO_W, INACTIVE_OPACITY, baseCam, between, closeInset, closingInsets, faceBox, faceCam,
  inside, mixCam, nearestStep, projectInsetPct, stepOpacity,
} from "./frame.ts";

const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) <= eps, `${a} != ${b}`);

/* Geometry at 1440x900: container 1440, gutter 32, columns 8 to 12, 12 to 88 svh. */
const W = 1440, H = 900;
const pad = 32, gap = 32, inner = W - pad * 2;
const col = (inner - gap * 11) / 12;
const frame = { x: pad + 7 * (col + gap), y: 0.12 * H, w: 5 * col + 4 * gap, h: 0.76 * H };
const base = baseCam(W, H, 0.5, 0.4);
const cap = base.k * 1.22;
const statement = faceCam(frame, 0.76, 0.6, 0.5, 0.42, cap);
const bio = faceCam(frame, 0.62, 0.5, 0.5, 0.32, cap);

/* The first frame is full screen and the face is whole in it. */
const screenBox = (cam) => faceBox(cam);
const view = { x: 0, y: 0, w: W, h: H };
assert.ok(inside(screenBox(base), view));

/* Every closed step keeps the face whole inside the frame. */
for (const cam of [statement, bio]) {
  const b = faceBox(cam);
  assert.ok(inside(b, frame), "face must stay inside the frame");
  assert.ok(cam.k <= cap + 1e-9, "scale must not exceed 1.22 times the cover scale");
}

/* While the hero closes, the face stays inside the shrinking clip at every p. */
for (let n = 0; n <= 20; n++) {
  const p = n / 20;
  const cam = mixCam(base, statement, p);
  const [top, right, bottom, left] = closingInsets(frame, W, H, p);
  const clip = { x: left, y: top, w: W - left - right, h: H - top - bottom };
  assert.ok(inside(screenBox(cam), clip), `face cut at close p=${p}`);
}

/* The photograph covers the clip while closing. */
for (let n = 0; n <= 20; n++) {
  const p = n / 20;
  const cam = mixCam(base, statement, p);
  const [top, right, bottom, left] = closingInsets(frame, W, H, p);
  const clip = { x: left, y: top, w: W - left - right, h: H - top - bottom };
  const img = { x: cam.x, y: cam.y, w: PHOTO_W * cam.k, h: PHOTO_H * cam.k };
  assert.ok(img.x <= clip.x + 1e-6 && img.y <= clip.y + 1e-6 && img.x + img.w >= clip.x + clip.w - 1e-6 && img.y + img.h >= clip.y + clip.h - 1e-6, `gap at p=${p}`);
}

/* Moving to the shoulder keeps the face whole and moves it up in the frame. */
assert.ok(inside(screenBox(bio), frame));
assert.ok(faceBox(bio).y < faceBox(statement).y - 20, "camera moves down toward the shoulder");

/* Projects open from 10 percent inset and are full open when the heading is at 75 percent height. */
near(projectInsetPct(2000, 2480, 2000 - H, H), 10);
near(projectInsetPct(2000, 2480, 2480 - 0.75 * H, H), 0);
assert.equal(projectInsetPct(2000, 2480, 100, H), 10);
assert.equal(projectInsetPct(2000, 2480, 99999, H), 0);

/* Nearest step and opacity: the middle step gets 1, the others at least 0.45. */
const centers = [1300, 1900, 2500];
assert.equal(nearestStep(centers, 800, 1000, 0.5), 0);
assert.equal(nearestStep(centers, 1400, 1000, 0.5), 1);
assert.equal(nearestStep(centers, 2000, 1000, 0.5), 2);
assert.equal(stepOpacity(1, 1), 1);
assert.ok(INACTIVE_OPACITY >= 0.45);
assert.equal(stepOpacity(0, 1), INACTIVE_OPACITY);

/* Close clip opens upward (top inset falls from 100 to 0) and clamps. */
assert.equal(closeInset(0), 100);
assert.equal(closeInset(1), 0);
assert.equal(closeInset(0.25), 75);
assert.equal(closeInset(-1), 100);
assert.equal(closeInset(2), 0);

/* Face fractions match the measured grid. */
near(FACE.w * PHOTO_W, 550, 1);
near(FACE.h * PHOTO_H, 717, 1);

/* Between and clamp helpers behave at the edges. */
assert.equal(between(5, 10, 20), 0);
assert.equal(between(15, 10, 20), 0.5);
assert.equal(between(25, 10, 20), 1);
near(baseCam(390, 844, 0.55, 0.5).k, 844 / PHOTO_H);

console.log("reveal: camera, clip, projects and steps match in both directions");
