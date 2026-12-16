/* Hours character, ink study. Our own drawing code and our own art.
   Each big stroke is a bundle of thin bristle strokes laid across the brush
   width. Every bristle has its own pressure curve, opacity and dropouts, so
   paper shows through in dry streaks. Ink is heavy where the brush lands,
   the outer hairs split away and fade at the tail, and the core pools a
   little where the stroke stops. perfect-freehand (MIT, vendor/) turns each
   bristle into an outline. All randomness is seeded, so every render is
   identical.

   The owner is a solid silhouette in profile with no face. The likeness is
   in the shape: the swept-back comb-over with spikes lifting off it, the
   tight faded sides, the short beard on the jaw, the build and the posture.
   This module only draws. All motion is CSS (transform and opacity). */
import { getStroke } from "./vendor/perfect-freehand.mjs";

const fmt = (n) => Math.round(n * 10) / 10;

function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
let strokeSeed = 11;

/* Smooth 1D value noise in [0, 1]. */
function noise1(rand) {
  const knots = Array.from({ length: 64 }, rand);
  return (x) => {
    const i = Math.floor(x);
    const f = x - i;
    const a = knots[((i % 64) + 64) % 64];
    const b = knots[(((i + 1) % 64) + 64) % 64];
    return a + (b - a) * f * f * (3 - 2 * f);
  };
}

/* Catmull-Rom through the points, then resampled to an even spacing. */
function curve(points, spacing = 3) {
  const padded = [points[0], ...points, points[points.length - 1]];
  const dense = [];
  for (let i = 1; i < padded.length - 2; i++) {
    const [p0, p1, p2, p3] = padded.slice(i - 1, i + 3);
    for (let s = 0; s < 16; s++) {
      const t = s / 16;
      dense.push([0, 1].map((k) => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t
        + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t
        + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t * t * t)));
    }
  }
  dense.push(points[points.length - 1]);
  const out = [dense[0]];
  let carry = 0;
  for (let i = 1; i < dense.length; i++) {
    const [ax, ay] = dense[i - 1];
    const [bx, by] = dense[i];
    carry += Math.hypot(bx - ax, by - ay);
    if (carry >= spacing) {
      out.push([bx, by]);
      carry = 0;
    }
  }
  if (out.length < 2) out.push(dense.at(-1));
  return out;
}

function normals(line) {
  return line.map((_, i) => {
    const a = line[Math.max(0, i - 1)];
    const b = line[Math.min(line.length - 1, i + 1)];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [-(b[1] - a[1]) / len, (b[0] - a[0]) / len];
  });
}

function outlinePath(outline) {
  if (outline.length < 3) return "";
  let d = `M${fmt(outline[0][0])} ${fmt(outline[0][1])}Q`;
  outline.forEach(([x0, y0], i) => {
    const [x1, y1] = outline[(i + 1) % outline.length];
    d += `${fmt(x0)} ${fmt(y0)} ${fmt((x0 + x1) / 2)} ${fmt((y0 + y1) / 2)} `;
  });
  return `${d}Z`;
}

const inkPath = (cls, d, opacity = 1) => (d ? `<path class="${cls}"${opacity < 1 ? ` fill-opacity="${Math.round(opacity * 100) / 100}"` : ""} d="${d}"/>` : "");

/* One bristle run: each point carries its own pressure. */
function bristle(run, size, taper) {
  return outlinePath(getStroke(run, {
    size,
    thinning: 0.7,
    smoothing: 0.6,
    streamline: 0.3,
    simulatePressure: false,
    start: { taper: taper[0], cap: true },
    end: { taper: taper[1], cap: true },
  }));
}

/* A loaded brush dragged along the points, as a bundle of bristles.
   width: brush width. count: bristles. dry: how much paper breaks through.
   split: how far the outer hairs fan out at the tail. ink: overall density. */
function brush(points, { width, count = 14, dry = 0.3, split = 0.5, ink = 1, cls = "k" }) {
  const rand = seeded(strokeSeed++);
  const line = curve(points, Math.max(1.5, width / 10));
  const norm = normals(line);
  const n = line.length;
  let out = "";
  for (let b = 0; b < count; b++) {
    const u = count === 1 ? 0 : b / (count - 1) - 0.5;
    const edge = Math.abs(u) * 2;
    const offset = u * width * (0.8 + rand() * 0.3);
    const size = (width / count) * (1.4 + rand() * 1.8);
    const lands = edge * rand() * 0.08;
    const lifts = 1 - edge * (0.08 + rand() * 0.3) * (0.5 + split);
    const opacity = Math.min(1, (0.5 + rand() * 0.5) * ink * (1.15 - edge * 0.35));
    const wobble = noise1(rand);
    const gaps = noise1(rand);
    const gapScale = 0.12 + rand() * 0.25;
    let run = [];
    const flush = () => {
      if (run.length > 2) out += inkPath(cls, bristle(run, size, [size * 1.5, size * 4]), opacity);
      run = [];
    };
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      if (t < lands || t > lifts) {
        flush();
        continue;
      }
      const dryness = dry * (0.25 + 1.6 * t * t) * (0.45 + edge);
      if (gaps(i * gapScale) < dryness) {
        flush();
        continue;
      }
      const fan = 1 + split * t * t * 1.4 * edge;
      const shift = offset * fan + (wobble(i * 0.08) - 0.5) * width * 0.1;
      const pool = edge < 0.5 && t > lifts - 0.06 ? 0.25 : 0;
      const pressure = Math.min(1, Math.max(0.08, 1 - 0.6 * t + pool));
      run.push([line[i][0] + norm[i][0] * shift, line[i][1] + norm[i][1] * shift, pressure]);
    }
    flush();
  }
  return out;
}

/* A solid tapering gesture: the width follows `widths` along the bones. */
function gesture(bones, widths, { cls = "k", taper = [0, 0] } = {}) {
  const line = curve(bones, 2);
  const max = Math.max(...widths);
  const n = line.length;
  const run = line.map((p, i) => {
    const pos = (i / (n - 1)) * (widths.length - 1);
    const seg = Math.min(widths.length - 2, Math.floor(pos));
    const w = widths[seg] + (widths[seg + 1] - widths[seg]) * (pos - seg);
    return [p[0], p[1], w / max];
  });
  return inkPath(cls, outlinePath(getStroke(run, {
    size: max / 2, thinning: 1, smoothing: 0.5, streamline: 0.2, simulatePressure: false,
    easing: (t) => t, start: { taper: taper[0], cap: true }, end: { taper: taper[1], cap: true },
  })));
}

function blob(points) {
  const line = curve([...points, points[0]], 2);
  return `M${line.map(([x, y]) => `${fmt(x)} ${fmt(y)}`).join("L")}Z`;
}

function transformPoints(points, origin, angle) {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return points.map(([x, y]) => [origin[0] + x * c - y * s, origin[1] + x * s + y * c]);
}

/* A flat paper gap, for a sleeve or a hem. */
const gapLine = (points) => inkPath("neg", outlinePath(getStroke(points, { size: 2.8, thinning: 0, simulatePressure: false })));

/* ---- the figure; it faces left and (0, 0) is the chin ---- */

const HEAD_SCALE = 0.5;
const HEAD = {
  /* profile in a 100-unit grid: forehead, nose, the beard bulk on the jaw, a tight skull */
  skin: [[14, 40], [10, 16], [2, 8], [-9, 2], [-14, -8], [-12, -18], [-14, -25], [-10, -31], [-20, -38], [-13, -46], [-10, -53], [-14, -60], [-12, -74], [-4, -84], [30, -90], [50, -78], [52, -62], [46, -44], [38, -30], [42, 40]],
  /* the comb-over: a low mass swept back over the top */
  mass: [[-14, -80], [-6, -94], [12, -104], [36, -104], [54, -94], [58, -80], [52, -70], [36, -78], [14, -86], [-4, -84]],
  /* spikes lifting off the sweep, back and up */
  spikes: [
    [[-14, -84], [4, -104], [30, -118], [56, -126]],
    [[-6, -90], [12, -112], [26, -132], [34, -146]],
    [[6, -96], [28, -114], [54, -136], [70, -146]],
    [[22, -100], [46, -110], [74, -118]],
    [[-16, -82], [-10, -100], [2, -122]],
  ],
  /* the faded side: a dry edge where the hair meets the tight skull */
  fade: [[56, -84], [58, -70], [54, -56]],
};

function blown(points, wind) {
  return points.map(([x, y]) => (y < -96 ? [x - (wind - 1) * 10, -96 + (y + 96) * wind] : [x, y]));
}

function head(at, rot = 0, wind = 1) {
  return `<g transform="translate(${at[0]} ${at[1]}) rotate(${rot}) scale(${HEAD_SCALE})">`
    + inkPath("k", blob(HEAD.skin))
    + inkPath("k", blob(HEAD.mass))
    + HEAD.spikes.map((s) => gesture(blown(s, wind), [16, 14, 8, 1], { taper: [0, 18] })).join("")
    + brush(HEAD.fade, { width: 10, count: 8, dry: 0.6, split: 0.8 })
    + `</g>`;
}

function mitten(at, angle) {
  return inkPath("k", blob(transformPoints([[-2, -6], [11, -7], [19, -5], [22, 0], [19, 6], [9, 7], [-2, 6]], at, angle)))
    + inkPath("k", blob(transformPoints([[3, -5], [8, -11], [13, -9], [11, -3]], at, angle)));
}

const endAngle = (bones) => {
  const [a, b] = bones.slice(-2);
  return Math.atan2(b[1] - a[1], b[0] - a[0]);
};

/* An arm as one tapering gesture, a short-sleeve gap, a mitten. */
function arm(bones) {
  const [s, e] = bones;
  const at = [s[0] + (e[0] - s[0]) * 0.55, s[1] + (e[1] - s[1]) * 0.55];
  return gesture(bones, [22, 18, 15, 12])
    + mitten(bones.at(-1), endAngle(bones))
    + gapLine(transformPoints([[-12, 0], [12, 0]], at, endAngle([s, e]) + Math.PI / 2));
}

function shoe(at, angle, dir = -1) {
  const pts = [[-6, -8], [-8, 6], [-2, 10], [34, 10], [40, 4], [32, -3], [14, -6], [4, -10]].map(([x, y]) => [x * dir, y]);
  return inkPath("k", blob(transformPoints(pts, at, angle)));
}

function leg(bones, foot) {
  return gesture(bones, [36, 30, 24, 19], { cls: "jean" }) + shoe(foot.at, foot.angle, foot.dir);
}

/* far limbs, jeans, the shirt, near limbs, the head, the hem gap, a dry back edge */
function figure({ far, legs, torso, hem, near, rot = 0, wind = 1, back }) {
  return far.join("") + legs.join("")
    + inkPath("k", blob(torso)) + gapLine(hem)
    + near.join("") + head([0, 0], rot, wind)
    + brush(back, { width: 12, count: 9, dry: 0.5, split: 0.6 });
}

const POSES = {
  /* at the laptop, both hands forward on the keys */
  seated: () => figure({
    far: [arm([[12, 28], [8, 82], [-40, 76]])],
    legs: [
      leg([[18, 128], [-70, 138], [-64, 222]], { at: [-64, 226], angle: 0 }),
      leg([[6, 124], [-82, 130], [-84, 220]], { at: [-84, 225], angle: 0 }),
    ],
    torso: [[-6, 10], [-16, 28], [-18, 62], [-14, 100], [-10, 132], [26, 138], [32, 100], [32, 56], [28, 22], [14, 8]],
    hem: [[-12, 128], [8, 134], [28, 132]],
    near: [arm([[4, 30], [-4, 86], [-50, 82]])],
    rot: 8,
    back: [[30, 24], [34, 70], [28, 126]],
  }),
  /* tipped over, one arm thrown up, the legs trailing, hair blown up */
  falling: () => figure({
    far: [arm([[16, 28], [58, 8], [96, -18]])],
    legs: [
      leg([[14, 128], [40, 194], [62, 262]], { at: [64, 266], angle: 1.6, dir: 1 }),
      leg([[0, 126], [-30, 190], [-8, 256]], { at: [-6, 260], angle: 1.2, dir: 1 }),
    ],
    torso: [[-6, 10], [-18, 30], [-22, 66], [-28, 98], [-40, 116], [-8, 108], [20, 116], [44, 104], [32, 62], [28, 24], [14, 8]],
    hem: [[-38, 114], [-8, 106], [20, 114], [42, 104]],
    near: [arm([[4, 28], [-22, -28], [-34, -88]])],
    rot: -6,
    wind: 1.5,
    back: [[30, 26], [36, 70], [44, 104]],
  }),
  /* a crouch: front knee up, back knee down, one hand on the ground, one on the knee */
  landing: () => figure({
    far: [arm([[16, 30], [-4, 76], [-26, 92]])],
    legs: [
      leg([[52, 112], [66, 178], [122, 176]], { at: [124, 179], angle: 0.9, dir: 1 }),
      leg([[40, 110], [-22, 98], [-18, 176]], { at: [-18, 180], angle: 0 }),
    ],
    torso: [[-6, 8], [-14, 26], [-8, 60], [6, 92], [36, 114], [62, 110], [60, 76], [46, 40], [26, 16], [12, 4]],
    hem: [[8, 96], [36, 112], [60, 108]],
    near: [arm([[0, 32], [-12, 100], [-34, 168]])],
    rot: 2,
    back: [[28, 18], [50, 44], [62, 90]],
  }),
};

/* ---- the three compositions, each in a 1000 x 1000 box ---- */
const place = (x, y, s, r, body, cls) => `<g class="who ${cls}" transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><g filter="url(#ink-rag)">${body}</g></g>`;
const rag = (body) => `<g filter="url(#ink-rag)">${body}</g>`;

const SCENES = {
  /* a window and a desk implied by loose strokes, a heavy floor sweep */
  morning: () => rag(
    brush([[706, 170], [700, 300], [696, 450]], { width: 26, count: 14, dry: 0.55, split: 0.6, ink: 0.7 })
    + brush([[500, 214], [640, 200], [800, 196]], { width: 16, count: 11, dry: 0.6, split: 0.7, ink: 0.6 })
    + brush([[160, 576], [380, 552], [620, 540]], { width: 30, count: 18, dry: 0.3, split: 0.6 })
    + brush([[228, 584], [224, 630], [220, 666]], { width: 12, count: 8, dry: 0.6, split: 0.4, ink: 0.8 })
    + brush([[432, 544], [418, 500], [404, 470]], { width: 10, count: 8, dry: 0.3, split: 0.3 })
    + brush([[592, 604], [630, 602], [672, 598]], { width: 14, count: 10, dry: 0.4, split: 0.3 })
    + brush([[662, 608], [666, 640], [668, 664]], { width: 9, count: 7, dry: 0.5, split: 0.3 })
    + brush([[90, 680], [400, 664], [700, 668], [930, 656]], { width: 34, count: 20, dry: 0.4, split: 0.7 })
    + brush([[260, 716], [540, 706], [820, 714]], { width: 14, count: 12, dry: 0.6, split: 0.8, ink: 0.8 }))
    + place(612, 488, 0.8, 0, POSES.seated(), "who--seated"),

  /* big curved wind sweeps through an open sky */
  falling: () => rag(
    brush([[150, 1020], [250, 760], [300, 480], [380, 160], [470, -20]], { width: 46, count: 20, dry: 0.45, split: 0.8 })
    + brush([[860, 1010], [760, 780], [730, 560], [770, 300]], { width: 30, count: 16, dry: 0.5, split: 0.8, ink: 0.9 })
    + brush([[620, 1000], [600, 900], [612, 800]], { width: 14, count: 10, dry: 0.6, split: 0.7, ink: 0.7 }))
    + `<g class="streaks">${rag(brush([[380, 760], [400, 640], [420, 540]], { width: 8, count: 6, dry: 0.6, split: 0.6, ink: 0.7 })
      + brush([[700, 620], [690, 520], [694, 430]], { width: 7, count: 6, dry: 0.6, split: 0.6, ink: 0.6 })
      + brush([[520, 880], [530, 780]], { width: 6, count: 5, dry: 0.6, split: 0.6, ink: 0.6 }))}</g>`
    + place(516, 470, 0.8, -28, POSES.falling(), "who--falling"),

  /* a dark wash sky fading to the ground, a ground mass of layered dry strokes */
  landing: () => `<rect class="night-wash" x="-20" y="-20" width="1040" height="760"/>`
    + `<g filter="url(#ink-wash)">`
    + brush([[-20, 180], [400, 166], [1020, 190]], { width: 70, count: 10, dry: 0.2, split: 0.2, ink: 0.18 })
    + brush([[-20, 380], [520, 370], [1020, 396]], { width: 60, count: 10, dry: 0.3, split: 0.2, ink: 0.12 })
    + `</g>`
    + `<circle class="moon" cx="700" cy="270" r="34"/>`
    + rag(
      brush([[120, 694], [420, 684], [700, 690], [900, 704]], { width: 26, count: 16, dry: 0.35, split: 0.6 })
      + brush([[60, 730], [380, 716], [760, 726], [980, 744]], { width: 44, count: 20, dry: 0.25, split: 0.6 })
      + brush([[140, 772], [460, 760], [820, 776]], { width: 50, count: 20, dry: 0.3, split: 0.7 })
      + brush([[40, 820], [360, 806], [700, 820], [960, 836]], { width: 54, count: 20, dry: 0.35, split: 0.7 })
      + brush([[200, 872], [520, 860], [880, 878]], { width: 40, count: 18, dry: 0.45, split: 0.8 })
      + brush([[80, 920], [420, 912], [760, 926]], { width: 30, count: 16, dry: 0.55, split: 0.8, ink: 0.9 })
      + brush([[260, 962], [520, 958], [700, 968]], { width: 12, count: 9, dry: 0.6, split: 0.9, ink: 0.8 })
      + brush([[600, 660], [760, 664], [900, 676]], { width: 8, count: 7, dry: 0.5, split: 0.8, ink: 0.8 }))
    + place(470, 542, 0.8, 0, POSES.landing(), "who--landing"),
};

for (const svg of document.querySelectorAll("svg[data-scene]")) {
  const draw = SCENES[svg.dataset.scene];
  if (!draw) throw new Error(`hours-character: no scene named "${svg.dataset.scene}"`);
  svg.innerHTML = draw();
}
