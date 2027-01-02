import assert from "node:assert/strict";
import {
  KEYS, STOP_KEYS, TRAVEL_SVH, SHEET_COUNT, SHEET_BOX, SHEET_RISE_START, SHEET_FALL_END,
  segments, sceneAt, svhAtFrame, anchorsSvh, sheetS, sheetT, typedAt, heroAlpha, liftAt, firstAlpha, logAlpha,
  coverOf, mapBox, homography, applyMatrix3d, rectQuad, turnedQuad,
  sheetUnionBox, forwardRect, fitPoints, geomAt, wallPoints,
} from "./travel.ts";

const near = (a, b, eps, msg) => assert.ok(Math.abs(a - b) <= eps, `${msg}: ${a} is not ${b}`);

/* Scroll to frame: every stop is reached, the camera never stops or turns back,
   and the whole scene is shorter than 1000svh. */
assert.ok(TRAVEL_SVH + 100 < 1000);
for (const kind of ["wide", "phone"]) {
  const keys = KEYS[kind];
  assert.equal(segments(keys).reduce((a, s) => a + s.len, 0), TRAVEL_SVH);
  assert.equal(sceneAt(0, keys).frame, 0);
  assert.equal(sceneAt(1, keys).frame, keys.close);
  for (const k of STOP_KEYS) near(sceneAt(svhAtFrame(keys[k], keys) / TRAVEL_SVH, keys).frame, keys[k], 1e-6, `${kind} ${k}`);
  let was = -1;
  for (let i = 0; i <= 4000; i++) {
    const s = sceneAt(i / 4000, keys);
    assert.ok(s.frame > was, `${kind}: the camera stands still at ${i}`);
    was = s.frame;
  }
  const at = anchorsSvh(keys);
  assert.ok(at.terminal < at.work && at.work < at.decision && at.decision < at.career && at.career < TRAVEL_SVH);
  /* The Work link lands on the first sheet while it is fully in front. */
  assert.equal(sheetT(0, sheetS(sceneAt(at.work / TRAVEL_SVH, keys).u)), 1);
}

/* Sheets: one is always up, never more than two, and each rests long enough to read. */
assert.equal(sheetT(0, sheetS(0)), 0);
assert.equal(sheetT(SHEET_COUNT - 1, sheetS(1)), 0);
for (let i = 0; i < SHEET_COUNT; i++) {
  assert.equal(sheetT(i, i + 0.5), 1);
  assert.equal(sheetT(i, i + SHEET_RISE_START), 0);
  assert.equal(sheetT(i, i + SHEET_FALL_END), 0);
}
let rest = 0;
for (let k = 1; k < 2000; k++) {
  const s = sheetS(k / 2000);
  const up = Array.from({ length: SHEET_COUNT }, (_, i) => sheetT(i, s)).filter((t) => t > 0);
  assert.ok(up.length >= 1 && up.length <= 2, `${up.length} sheets up at ${s}`);
  if (sheetT(3, s) === 1) rest++;
}
assert.ok((rest / 2000) * 430 > 35, "a sheet rests for at least 35svh");

/* Words: whoami is complete before any scroll, all lines at the terminal, and the
   transcript has gone before the log starts. */
for (const l of [0, 1, 2]) assert.equal(typedAt(0, l), 1);
for (const l of [4, 5, 6, 8, 9, 10]) { assert.equal(typedAt(0, l), 0); assert.equal(typedAt(36, l), 1); }
assert.equal(heroAlpha(0), 1);
assert.equal(heroAlpha(5), 0);
assert.equal(liftAt(0), 1);
assert.equal(liftAt(20), 0);
for (let f = 0; f <= 184; f += 0.25) assert.ok(firstAlpha(f, KEYS.wide) * logAlpha(f, KEYS.wide) === 0);

/* The homography puts the corners of a box exactly on the corners of a quad. */
{
  const quad = [[100, 50], [520, 70], [500, 610], [80, 590]];
  const m = homography(quad, 480, 608);
  [[0, 0], [480, 0], [480, 608], [0, 608]].forEach(([x, y], i) => {
    const [px, py] = applyMatrix3d(m, x, y);
    near(px, quad[i][0], 1e-4, `corner ${i} x`);
    near(py, quad[i][1], 1e-4, `corner ${i} y`);
  });
  const r = { x: 10, y: 20, w: 300, h: 380 };
  turnedQuad(r, 0).flat().forEach((v, i) => near(v, rectQuad(r).flat()[i], 1e-9, "no turn"));
}

/* Between two frames, the moved frame meets the wall to a fraction of a pixel. */
{
  const q = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  const frame = (k, dx) => ({ screen: q(0.1 * k + dx, 0.2 * k, 0.5 * k, 0.5 * k), sheets: Array.from({ length: SHEET_COUNT }, (_, i) => q((0.6 + i * 0.1) * k + dx, 0.2 * k, 0.08 * k, 0.2 * k)) });
  const path = { size: [1920, 1200], keys: KEYS.wide, frames: [frame(1, 0), frame(1.01, -0.008)] };
  const to = wallPoints(geomAt(path, 0.5));
  const fit = fitPoints(wallPoints(path.frames[0]), to);
  wallPoints(path.frames[0]).forEach(([x, y], i) => {
    near((fit.k * x + fit.tx) * 1920, to[i][0] * 1920, 0.05, "x");
    near((fit.k * y + fit.ty) * 1200, to[i][1] * 1200, 0.05, "y");
  });
}

/* Sheets in front: on screen, in their own shape, on every size. */
{
  const q = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  const frames = Array.from({ length: 185 }, () => ({ screen: q(0.05, 0.95, 0.2, 0.8), sheets: [q(0, 0.27, 0.42, 0.58), q(0.3, 0.46, 0.2, 0.52), q(0.5, 0.66, 0.2, 0.5), q(0.3, 0.46, 0.6, 0.9), q(0.4, 0.6, 0.2, 0.5), q(0.6, 0.76, 0.2, 0.5), q(0.73, 1, 0.5, 0.66)] }));
  for (const [shape, kind, iw, ih, sizes] of [
    ["phone", "phone", 1170, 2532, [[393, 760], [375, 667], [430, 932], [768, 1024]]],
    ["wide", "wide", 1920, 1200, [[1440, 900], [1280, 720], [1920, 1080]]],
    ["short", "wide", 1920, 1200, [[844, 390], [932, 430]]],
  ]) for (const [vw, vh] of sizes) for (let i = 0; i < SHEET_COUNT; i++) {
    const path = { size: [iw, ih], keys: KEYS[kind], frames };
    const cover = coverOf(vw, vh, iw, ih);
    const r = forwardRect(shape, i, vw, vh, mapBox(sheetUnionBox(path, i), cover));
    assert.ok(r.x >= 0 && r.x + r.w <= vw + 0.01 && r.y >= 0 && r.y + r.h <= vh + 0.01, `${vw}x${vh} sheet ${i} leaves the screen`);
    near(r.w / r.h, SHEET_BOX[shape].w / SHEET_BOX[shape].h, 1e-6, "shape");
  }
}
console.log("studio: scroll, sheets, words and geometry agree");
