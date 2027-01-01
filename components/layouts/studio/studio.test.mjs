import assert from "node:assert/strict";
import {
  SHEET_COUNT, SHEET_RISE_START, SHEET_FALL_END, SHEET_SPAN, SHEET_RATIO,
  TERM_BOX, SHEET_BOX,
  clamp, between, ease, frameAt, progressAtFrame, sheetS, sheetT, frontSheet,
  typedAt, terminalPhase, logProgress, heroAlpha, contactAlpha, closeShift,
  coverOf, mapPoint, mapQuad, quadBox, homography, applyMatrix3d, rectQuad,
  quadContains, sheetUnionBox, mapBox, forwardRect, anchorFrames, stopFrames,
} from "./travel.ts";

const near = (a, b, eps = 1e-6, msg = "") => assert.ok(Math.abs(a - b) <= eps, `${msg} ${a} != ${b}`);

/* 600svh stage gives 500svh of travel. At 25 px per step the frame position must
   advance by more than one frame at both target sizes, so the picture changes on
   every 25 px step in both directions. */
for (const [vw, vh, n] of [[1440, 900, 185], [393, 760, 179]]) {
  const travel = vh * 5;
  const delta = (25 / travel) * (n - 1);
  assert.ok(delta > 1, `${vw}x${vh}: 25px moves ${delta.toFixed(3)} frames`);
}
assert.equal(frameAt(0, 185), 0);
assert.equal(frameAt(1, 185), 184);
assert.equal(frameAt(0.5, 185), 92);
assert.equal(frameAt(-1, 185), 0);
assert.equal(frameAt(2, 185), 184);
assert.equal(progressAtFrame(92, 185), 0.5);
assert.equal(progressAtFrame(184, 185), 1);

/* Sheet timing: first rise starts at the start of the section and the last fall
   ends at the end; no gap where every sheet is on the wall; overlap exists. */
assert.equal(sheetT(0, sheetS(0)), 0);
assert.equal(sheetT(6, sheetS(1)), 0);
for (let i = 0; i < SHEET_COUNT; i++) {
  assert.equal(sheetT(i, i + 0.5), 1, `sheet ${i} holds`);
  assert.equal(sheetT(i, i + SHEET_RISE_START), 0);
  assert.equal(sheetT(i, i + SHEET_FALL_END), 0);
  assert.equal(sheetT(i, i + 0.1), sheetT(i, i + 0.1), "pure");
  assert.ok(sheetT(i, i + 0.2) > 0 && sheetT(i, i + 0.2) < 1);
  assert.ok(sheetT(i, i + 0.85) > 0 && sheetT(i, i + 0.85) < 1);
}
for (let k = 1; k < 1000; k++) {
  const s = sheetS(k / 1000);
  let sum = 0;
  for (let i = 0; i < SHEET_COUNT; i++) sum += sheetT(i, s);
  assert.ok(sum > 0, `no sheet in front at s=${s}`);
  const front = frontSheet(s);
  assert.ok(front >= 0 && front < SHEET_COUNT);
}
let overlaps = 0;
for (let k = 0; k <= 1000; k++) {
  const s = sheetS(k / 1000);
  let on = 0;
  for (let i = 0; i < SHEET_COUNT; i++) if (sheetT(i, s) > 0) on++;
  if (on > 1) overlaps++;
}
assert.ok(overlaps > 0, "next sheet rises while the previous returns");
/* Same position gives the same sheet state up and down. */
const us = Array.from({ length: 401 }, (_, k) => k / 400);
const down = us.map((u) => Array.from({ length: SHEET_COUNT }, (_, i) => sheetT(i, sheetS(u))));
for (let i = us.length - 1; i >= 0; i--) {
  const row = Array.from({ length: SHEET_COUNT }, (_, j) => sheetT(j, sheetS(us[i])));
  row.forEach((v, j) => near(v, down[i][j], 1e-12, `sheet ${j} at u=${us[i]}`));
}

/* Terminal 1: whoami complete at the open stop, all lines complete by terminal. */
for (const l of [0, 1, 2]) assert.equal(typedAt(0, l), 1);
for (const l of [4, 5, 6, 8, 9, 10]) assert.equal(typedAt(0, l), 0);
for (let l = 0; l <= 10; l++) assert.equal(typedAt(36, l), 1);
let last = -1;
for (let f = 0; f <= 36; f += 0.5) {
  const total = [4, 5, 6, 8, 9, 10].reduce((a, l) => a + typedAt(f, l), 0);
  assert.ok(total >= last);
  last = total;
}
const keys = { open: 0, terminal: 36, sheets: 66, "sheets-end": 114, "terminal-2": 148, close: 184 };
assert.equal(terminalPhase(113, keys), 1);
assert.equal(terminalPhase(114, keys), 2);
assert.equal(logProgress(148, keys), 0);
assert.equal(logProgress(184, keys), 1);
assert.equal(logProgress(100, keys), 0);
assert.equal(heroAlpha(0), 1);
assert.equal(heroAlpha(20), 0);
assert.equal(contactAlpha(160, keys), 0);
assert.equal(contactAlpha(184, keys), 1);
assert.equal(closeShift(0, keys, "phone"), 0);
assert.equal(closeShift(184, keys, "phone"), 1);
assert.equal(closeShift(184, keys, "wide"), 0);

/* Cover crop: a 393 by 760 phone shows the whole width and crops the tall
   picture top and bottom; path points map through the same cover as the canvas. */
{
  const c = coverOf(393, 760, 1170, 2532);
  near(c.scale, 393 / 1170);
  near(c.dw, 393);
  assert.ok(c.dh > 760);
  near(c.oy, (760 - c.dh) / 2);
  near(mapPoint([0, 0.5], c)[0], 0);
  near(mapPoint([1, 0.5], c)[0], 393);
  near(mapPoint([0.5, 0.5], c)[1], 380);
  const w = coverOf(1440, 900, 1920, 1200);
  near(w.scale, 0.75);
  near(mapPoint([0.5, 0.25], w)[0], 720);
  near(mapPoint([0.5, 0.25], w)[1], 225);
}

/* Homography maps the logical box corners exactly onto the target quad. */
{
  const quad = [[100, 50], [520, 70], [500, 610], [80, 590]];
  const W = 480, H = 608;
  const m = homography(quad, W, H);
  const corners = [[0, 0], [W, 0], [W, H], [0, H]];
  corners.forEach(([x, y], i) => {
    const [px, py] = applyMatrix3d(m, x, y);
    near(px, quad[i][0], 1e-4, `corner ${i} x`);
    near(py, quad[i][1], 1e-4, `corner ${i} y`);
  });
  const mid = applyMatrix3d(m, W / 2, H / 2);
  const cx = (quad[0][0] + quad[1][0] + quad[2][0] + quad[3][0]) / 4;
  const cy = (quad[0][1] + quad[1][1] + quad[2][1] + quad[3][1]) / 4;
  near(mid[0], cx, 4);
  near(mid[1], cy, 4);
  const rect = rectQuad({ x: 10, y: 20, w: 300, h: 380 });
  assert.ok(quadContains(rect, rect));
  assert.ok(quadContains(rect, [[100, 100], [200, 100], [200, 200], [100, 200]]));
  assert.ok(!quadContains(rect, [[-5, 100], [20, 100], [20, 120], [-5, 120]]));
}

/* Synthetic path with sheets touching the edges on a phone so forwardRect is
   tested on the hard case: it must cover the wall union and stay in viewport. */
{
  const mk = (x0, x1, y0, y1, d) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  const frames = [];
  for (let f = 0; f < 20; f++) {
    const q0 = mk(0.01 + f * 0.002, 0.20, 0.10, 0.40, f);
    const q6 = mk(0.80 - f * 0.002, 0.99, 0.10, 0.40, f);
    frames.push({ screen: mk(0.05, 0.95, 0.2, 0.8), sheets: Array.from({ length: 7 }, (_, i) => i === 0 ? q0 : i === 6 ? q6 : mk(0.3, 0.5, 0.3, 0.6, f)) });
  }
  const path = { size: [1170, 2532], keys: { open: 0, terminal: 2, sheets: 4, "sheets-end": 12, "terminal-2": 16, close: 19 }, frames };
  for (const i of [0, 6]) {
    const ub = sheetUnionBox(path, i);
    assert.ok(ub.x0 < ub.x1 && ub.y0 < ub.y1);
    for (const [vw, vh] of [[393, 760], [375, 667], [430, 932]]) {
      const c = coverOf(vw, vh, 1170, 2532);
      const u = mapBox(ub, c);
      const r = forwardRect("phone", i, vw, vh, u);
      assert.ok(r.x >= -0.01 && r.x + r.w <= vw + 0.01, `x inside ${vw}: ${r.x}..${r.x + r.w}`);
      assert.ok(r.y >= -0.01 && r.y + r.h <= vh + 0.01, `y inside ${vh}: ${r.y}..${r.y + r.h}`);
      near(r.w / r.h, 1 / SHEET_RATIO, 1e-3);
      assert.ok(u.x0 >= r.x - 0.5 && u.x1 <= r.x + r.w + 0.5, `covers x sheet ${i}`);
      assert.ok(u.y0 >= r.y - 0.5 && u.y1 <= r.y + r.h + 0.5, `covers y sheet ${i}`);
    }
  }
  const wide = { size: [1920, 1200], keys, frames };
  for (const [vw, vh] of [[1440, 900], [1280, 800], [768, 1024], [844, 390]]) {
    const c = coverOf(vw, vh, 1920, 1200);
    for (let i = 0; i < 7; i++) {
      const u = mapBox(sheetUnionBox(wide, i), c);
      const r = forwardRect("wide", i, vw, vh, u);
      assert.ok(r.x >= -0.01 && r.x + r.w <= vw + 0.01, `wide ${vw}x${vh} x inside`);
      assert.ok(r.y >= -0.01 && r.y + r.h <= vh + 0.01, `wide ${vw}x${vh} y inside`);
      assert.ok(u.x0 >= r.x - 0.5 && u.x1 <= r.x + r.w + 0.5, `wide ${vw}x${vh} covers x ${i}`);
      assert.ok(u.y0 >= r.y - 0.5 && u.y1 <= r.y + r.h + 0.5, `wide ${vw}x${vh} covers y ${i}`);
    }
  }
  const anchors = anchorFrames(wide);
  assert.ok(anchors.work >= keys.sheets && anchors.work <= keys["sheets-end"]);
  assert.ok(anchors.decision === keys["terminal-2"]);
  assert.ok(anchors.career > keys["terminal-2"] && anchors.career < keys.close);
  assert.equal(anchors.contact, keys.close);
  assert.equal(stopFrames(wide).open, 0);
  assert.equal(stopFrames(wide).close, 184);
}

/* Largest t sheet and typed line counts stay bounded; logical boxes are positive. */
assert.ok(TERM_BOX.wide.w / TERM_BOX.wide.h === 1.6 || Math.abs(TERM_BOX.wide.w / TERM_BOX.wide.h - 1.6) < 1e-9);
assert.ok(TERM_BOX.phone.font * (mapPoint([0.904, 0.5], coverOf(393, 760, 1170, 2532))[0]) / TERM_BOX.phone.w >= 16);
assert.ok(SHEET_BOX.phone.w < SHEET_BOX.phone.h);
assert.equal(clamp(2), 1);
assert.equal(between(5, 5, 5), 1);
assert.equal(ease(-1), 0);

console.log("studio: frames, sheets, terminal, log and homography agree in both directions");
