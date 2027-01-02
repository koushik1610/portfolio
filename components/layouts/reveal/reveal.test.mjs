import assert from "node:assert/strict";
import {
  FACE, PHOTO_H, PHOTO_W, INACTIVE_OPACITY, STEP_FULL_VH, STEP_REST_VH, baseCam, between,
  closeInset, closingInsets, faceBox, faceCam, inside, mixCam, projectInsetPct, stepOpacity,
} from "./frame.ts";

const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) <= eps, `${a} != ${b}`);
const covers = (cam, frame) => {
  const img = { x: cam.x, y: cam.y, w: PHOTO_W * cam.k, h: PHOTO_H * cam.k };
  return img.x <= frame.x + 1e-6 && img.y <= frame.y + 1e-6
    && img.x + img.w >= frame.x + frame.w - 1e-6
    && img.y + img.h >= frame.y + frame.h - 1e-6;
};
const centre = (cam) => {
  const b = faceBox(cam);
  return { x: b.x + b.w / 2, y: b.y + b.h / 2 };
};

/* Geometry at 1440x900: container 1440, gutter 32, columns 8 to 12, 12 to 88 svh. */
const W = 1440, H = 900;
const pad = 32, gap = 32, inner = W - pad * 2;
const col = (inner - gap * 11) / 12;
const frame = { x: pad + 7 * (col + gap), y: 0.12 * H, w: 5 * col + 4 * gap, h: 0.76 * H };
const base = baseCam(W, H, 0.5, 0.4);
const cap = base.k * 1.22;
const statement = faceCam(frame, 0.88, Infinity, 0.5, 0.5, cap);
const bio = faceCam(frame, 0.45, Infinity, 0.5, 0.32, cap);
const figures = faceCam(frame, 0.64, Infinity, 0.5, 0.41, cap);

/* The first frame is full screen and the face is whole in it. */
const view = { x: 0, y: 0, w: W, h: H };
assert.ok(inside(faceBox(base), view));
assert.ok(covers(base, view));

/* Every closed step keeps the face whole, the photo covering the frame, and
   the scale under the cap. */
for (const [name, cam] of [["statement", statement], ["bio", bio], ["figures", figures]]) {
  assert.ok(inside(faceBox(cam), frame), `${name}: face must stay inside the frame`);
  assert.ok(covers(cam, frame), `${name}: photo must cover the frame`);
  assert.ok(cam.k <= cap + 1e-9, `${name}: scale must not exceed 1.22 times the cover scale`);
}

/* The three cameras are clearly different: 0.88, 0.45 and 0.64 face width,
   bio centred at 32% height, figures in between. */
near(faceBox(statement).w / frame.w, 0.88, 0.001);
near(faceBox(bio).w / frame.w, 0.45, 0.001);
near(faceBox(figures).w / frame.w, 0.64, 0.001);
near((centre(bio).y - frame.y) / frame.h, 0.32, 0.001);
near((centre(statement).y - frame.y) / frame.h, 0.5, 0.001);
near((centre(figures).y - frame.y) / frame.h, 0.41, 0.001);
assert.ok(faceBox(statement).w > faceBox(figures).w * 1.2, "statement closer than figures");
assert.ok(faceBox(figures).w > faceBox(bio).w * 1.3, "figures closer than bio");
assert.ok(centre(bio).y < centre(statement).y - 20, "bio shifts up to show the shoulders");
assert.ok(centre(figures).y < centre(statement).y && centre(figures).y > centre(bio).y);
assert.ok(Math.abs(statement.k - figures.k) > 0.1 && Math.abs(figures.k - bio.k) > 0.1);

/* While the hero closes, the face stays inside the shrinking clip and the
   photograph covers it at every p. */
for (let n = 0; n <= 20; n++) {
  const p = n / 20;
  const cam = mixCam(base, statement, p);
  const [top, right, bottom, left] = closingInsets(frame, W, H, p);
  const clip = { x: left, y: top, w: W - left - right, h: H - top - bottom };
  assert.ok(inside(faceBox(cam), clip), `face cut at close p=${p}`);
  assert.ok(covers(cam, clip), `gap at close p=${p}`);
}

/* Between the steps the face stays whole and the photo covers the frame. */
for (const [a, b] of [[statement, bio], [bio, figures]]) {
  for (let n = 0; n <= 10; n++) {
    const cam = mixCam(a, b, n / 10);
    assert.ok(inside(faceBox(cam), frame), `face cut between steps t=${n / 10}`);
    assert.ok(covers(cam, frame), `gap between steps t=${n / 10}`);
  }
}

/* A phone frame (390x844, full width 42svh at the top): face height 0.84 at
   the statement, face width 0.45 at the bio, 0.64 at the figures. */
const PW = 390, PH = 844;
const phone = { x: 0, y: 0, w: PW, h: 0.42 * PH };
const basePhone = baseCam(PW, PH, 0.55, 0.5);
const capPhone = basePhone.k * 1.22;
const statementP = faceCam(phone, Infinity, 0.84, 0.5, 0.5, capPhone);
const bioP = faceCam(phone, 0.45, Infinity, 0.5, 0.32, capPhone);
const figuresP = faceCam(phone, 0.64, Infinity, 0.5, 0.41, capPhone);
for (const [name, cam] of [["statement", statementP], ["bio", bioP], ["figures", figuresP]]) {
  assert.ok(inside(faceBox(cam), phone), `phone ${name}: face must stay inside the frame`);
  assert.ok(covers(cam, phone), `phone ${name}: photo must cover the frame`);
  assert.ok(cam.k <= capPhone + 1e-9, `phone ${name}: scale must not exceed the cap`);
}
near(faceBox(statementP).h / phone.h, 0.84, 0.001);
near(faceBox(bioP).w / phone.w, 0.45, 0.001);
near(faceBox(figuresP).w / phone.w, 0.64, 0.001);
near((centre(bioP).y - phone.y) / phone.h, 0.32, 0.005);
assert.ok(Math.abs(statementP.k - bioP.k) > 0.05 && Math.abs(figuresP.k - bioP.k) > 0.1);

/* Projects open from 10 percent inset and are full open when the heading is at 75 percent height. */
near(projectInsetPct(2000, 2480, 2000 - H, H), 10);
near(projectInsetPct(2000, 2480, 2480 - 0.75 * H, H), 0);
assert.equal(projectInsetPct(2000, 2480, 100, H), 10);
assert.equal(projectInsetPct(2000, 2480, 99999, H), 0);

/* Step opacity follows distance to the target line: 1 within 15svh, easing
   to 0.55 at 45svh, smooth and never jumping over 0.1 in 20px at 900px. */
assert.equal(STEP_FULL_VH, 0.15);
assert.equal(STEP_REST_VH, 0.45);
assert.ok(INACTIVE_OPACITY >= 0.45);
assert.equal(stepOpacity(0), 1);
assert.equal(stepOpacity(STEP_FULL_VH), 1);
assert.equal(stepOpacity(-STEP_FULL_VH), 1);
near(stepOpacity(STEP_REST_VH), INACTIVE_OPACITY);
near(stepOpacity(4), INACTIVE_OPACITY);
assert.ok(stepOpacity(0.3) < 1 && stepOpacity(0.3) > INACTIVE_OPACITY);
let prev = stepOpacity(0);
for (let d = 0.01; d <= 0.6; d += 0.01) {
  const v = stepOpacity(d);
  assert.ok(v <= prev + 1e-12, `step opacity must not rise with distance at ${d}`);
  prev = v;
}
const centers = [1300, 1900, 2500];
const sample = (y) => centers.map((c) => stepOpacity(Math.abs(c - (y + 0.5 * H)) / H));
const positions = [];
for (let y = 0; y <= 3300; y += 20) positions.push(y);
const down = positions.map(sample);
let maxDelta = 0;
for (let i = 1; i < down.length; i++) {
  for (let j = 0; j < centers.length; j++) {
    maxDelta = Math.max(maxDelta, Math.abs(down[i][j] - down[i - 1][j]));
  }
}
assert.ok(maxDelta <= 0.1, `step opacity changed by ${maxDelta} in 20px`);
const up = positions.slice().reverse().map(sample).reverse();
assert.deepEqual(up, down);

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
