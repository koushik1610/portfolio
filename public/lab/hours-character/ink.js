/* Hours character, ink study. Our own drawing code and our own art.
   Each big stroke is a fully loaded brush: one opaque black mass that lands
   blunt, splits into tapered fingers at the tail, and has thin paper slashes
   cut through it where the hairs parted. A few strokes trail a short dry
   bristle streak at the tail. perfect-freehand (MIT, vendor/) turns each
   stroke into an outline. All randomness is seeded, so every render is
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

const lerp = (a, b, t) => a + (b - a) * t;

/* The points of `line` from index i0 to i1, pushed sideways by shift(t). */
function offsetRun(line, norm, i0, i1, shift) {
  const out = [];
  for (let i = i0; i <= i1; i++) {
    const t = (i - i0) / Math.max(1, i1 - i0);
    const d = shift(t);
    out.push([line[i][0] + norm[i][0] * d, line[i][1] + norm[i][1] * d]);
  }
  return out.filter((_, i, a) => i % 4 === 0 || i === a.length - 1);
}

/* A fully loaded brush dragged along the points: one opaque mass that lands
   blunt and heavy, splits into `fingers` tapered points at the tail, with
   `slashes` thin paper cuts where the hairs parted. `tail` adds a short dry
   bristle streak beyond the tip. */
function load(points, { width, fingers = 3, slashes = 2, tail = 0, cls = "k" }) {
  const rand = seeded(strokeSeed++);
  const line = curve(points, 2);
  const norm = normals(line);
  const n = line.length;
  const split = fingers ? Math.floor(n * (0.6 + rand() * 0.12)) : n - 1;
  const mass = line.slice(0, split + 1).map((p, i) => {
    const t = i / Math.max(1, split);
    return [p[0], p[1], Math.min(1, 0.82 + 0.6 * t) * (1 - 0.3 * t * t)];
  });
  let out = inkPath(cls, outlinePath(getStroke(mass, {
    size: width, thinning: 0.45, smoothing: 0.6, streamline: 0.25, simulatePressure: false,
    start: { taper: width * 0.7, cap: true }, end: { taper: fingers ? width * 0.4 : width * 1.6, cap: true },
  })));
  const from = Math.floor(split * 0.75);
  for (let k = 0; k < fingers; k++) {
    const u = fingers === 1 ? 0 : (k / (fingers - 1) - 0.5) * 0.75;
    const to = n - 1 - Math.floor(rand() * n * 0.16 * (1 - Math.abs(u)));
    const fan = 0.6 + rand() * 0.8;
    const run = offsetRun(line, norm, from, to, (t) => u * width * 0.5 * (1 + fan * t));
    const w = width * (0.42 - Math.abs(u) * 0.2) * (0.75 + rand() * 0.5);
    out += gesture(run, [w, w * 0.9, w * 0.55, 0.6], { cls, taper: [0, w * 3] });
  }
  for (let k = 0; k < tail; k++) {
    const u = (rand() - 0.5) * 0.6;
    const run = offsetRun(line, norm, Math.floor(n * 0.7), n - 1, (t) => u * width * (0.5 + t));
    const last = run.at(-1);
    const prev = run.at(-2);
    run.push([last[0] + (last[0] - prev[0]) * 2.5, last[1] + (last[1] - prev[1]) * 2.5]);
    out += brush(run, { width: width * 0.3, count: 6, dry: 0.55, split: 0.6, ink: 0.9, cls });
  }
  /* Paper slashes, each its own cut: some long and drifting across the
     mass, some short nicks in from an edge, at a spread of angles. */
  for (let k = 0; k < slashes; k++) {
    const nick = rand() < 0.35;
    const u = nick ? (rand() < 0.5 ? -0.5 : 0.5) : (rand() - 0.5) * 0.8;
    const drift = nick ? -Math.sign(u) * (0.15 + rand() * 0.35) : (rand() - 0.5) * 1.6;
    const bend = 0.5 + rand() * 2;
    const len = nick ? 0.06 + rand() * 0.14 : 0.15 + rand() * 0.55;
    const i0 = Math.floor(n * (0.08 + rand() * (0.85 - len) * 0.7));
    const i1 = Math.min(n - 1, i0 + Math.max(4, Math.floor(n * len)));
    const run = offsetRun(line, norm, i0, i1, (t) => width * 0.5 * lerp(u, u + drift, t ** bend));
    if (run.length < 2) continue;
    const w = Math.max(1.2, width * (nick ? 0.04 + rand() * 0.05 : 0.025 + rand() * 0.08));
    const head = rand();
    out += gesture(run, [0.4 + head * w * 0.6, w, w * (0.4 + rand() * 0.5), 0.3], { cls: "neg", taper: [w * (1 + head * 4), w * (4 + rand() * 8)] });
  }
  return out;
}

/* A thin calligraphic line: the pen swells and thins along the way. */
function pen(points, weight = 3) {
  return gesture(points, [0.6, weight, weight * 0.5, weight * 0.9, 0.4], { taper: [6, 14] });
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

const HEAD_SCALE = 0.6;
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

/* Wind lifts the hair: the spikes stretch up and stream back. */
function blown(points, wind) {
  return points.map(([x, y]) => (y < -86 ? [x + (-86 - y) * 0.5 * (wind - 1), -86 + (y + 86) * wind] : [x, y]));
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
function arm(bones, { point = false } = {}) {
  const [s, e] = bones;
  const at = [s[0] + (e[0] - s[0]) * 0.55, s[1] + (e[1] - s[1]) * 0.55];
  return gesture(bones, point ? [30, 24, 15, 1] : [30, 24, 19, 15], { taper: point ? [0, 30] : [0, 0] })
    + (point ? "" : mitten(bones.at(-1), endAngle(bones)))
    + gapLine(transformPoints([[-14, 0], [14, 0]], at, endAngle([s, e]) + Math.PI / 2));
}

function shoe(at, angle, dir = -1) {
  const pts = [[-6, -8], [-8, 6], [-2, 10], [34, 10], [40, 4], [32, -3], [14, -6], [4, -10]].map(([x, y]) => [x * dir, y]);
  return inkPath("k", blob(transformPoints(pts, at, angle)));
}

/* A leg in jeans. A foot of { point: true } stretches the toe to a point. */
function leg(bones, foot) {
  const jean = (w) => gesture(bones, w, { cls: "k" }) + gesture(bones, w.map((x) => x * 0.62), { cls: "jean" });
  if (foot.point) {
    return jean([48, 40, 30, 18])
      + gesture([bones.at(-1), foot.at, foot.tip], [17, 14, 1], { taper: [0, 26] });
  }
  return jean([48, 40, 31, 24]) + shoe(foot.at, foot.angle, foot.dir);
}

/* The tee: the torso shrunk toward its middle and nudged to the chest side,
   so a heavy ink rim stays on the back and a thin one on the front. */
function tee(torso) {
  const cx = torso.reduce((a, p) => a + p[0], 0) / torso.length;
  const cy = torso.reduce((a, p) => a + p[1], 0) / torso.length;
  return torso.map(([x, y]) => [cx + (x - cx) * 0.64 - 8, cy + (y - cy) * 0.84 - 2]);
}

/* far limbs, jeans, the shirt, near limbs, the head, the hem gap, a dry back edge */
function figure({ far, legs, torso, hem, near, rot = 0, wind = 1, back }) {
  return far.join("") + legs.join("")
    + inkPath("k", blob(torso)) + inkPath("tee", blob(tee(torso))) + gapLine(hem)
    + near.join("") + head([0, 0], rot, wind)
    + gesture(back, [6, 12, 8, 1], { taper: [10, 30] });
}

const POSES = {
  /* at the laptop: hips back in the seat, the back rounds, shoulders forward,
     the near forearm on the keys, the far hand resting on the desk edge */
  seated: () => figure({
    far: [arm([[26, 34], [16, 90], [-40, 84]])],
    legs: [
      leg([[44, 132], [-56, 142], [-60, 224]], { at: [-60, 228], angle: 0 }),
      leg([[30, 128], [-44, 136], [-18, 212]], { at: [-16, 216], angle: 0.5 }),
    ],
    torso: [[2, 10], [-14, 32], [-14, 66], [-2, 102], [8, 138], [58, 146], [74, 110], [72, 62], [56, 22], [28, 2]],
    hem: [[8, 132], [36, 140], [60, 138]],
    near: [arm([[10, 38], [8, 96], [-58, 84]])],
    rot: -6,
    back: [[54, 18], [74, 64], [70, 128]],
  }),
  /* tipped over, one arm thrown up, the legs trailing, hair blown up */
  falling: () => figure({
    far: [arm([[16, 28], [62, 4], [108, -30]], { point: true })],
    legs: [
      leg([[16, 128], [48, 190], [80, 252]], { at: [92, 280], tip: [104, 312], point: true }),
      leg([[0, 126], [-30, 190], [-8, 256]], { at: [-6, 260], angle: 1.2, dir: 1 }),
    ],
    torso: [[-6, 10], [-20, 30], [-26, 66], [-30, 98], [-40, 116], [-8, 108], [20, 118], [46, 104], [40, 62], [30, 24], [14, 8]],
    hem: [[-38, 114], [-8, 106], [20, 114], [42, 104]],
    near: [arm([[4, 28], [-22, -28], [-34, -88]])],
    rot: -6,
    wind: 1.8,
    back: [[30, 26], [36, 70], [44, 104]],
  }),
  /* a crouch: front knee up, back knee down, one hand on the ground, one on the knee */
  landing: () => figure({
    far: [arm([[16, 30], [-4, 76], [-26, 92]])],
    legs: [
      leg([[50, 112], [72, 172], [128, 176]], { at: [150, 178], tip: [176, 176], point: true }),
      leg([[40, 110], [-22, 98], [-18, 176]], { at: [-18, 180], angle: 0 }),
    ],
    torso: [[-6, 8], [-16, 26], [-10, 60], [8, 94], [38, 116], [64, 110], [66, 74], [52, 38], [28, 14], [12, 4]],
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
  /* a plain desk: flat top, two legs, a laptop on it; an office chair; one window stroke */
  morning: () => rag(
    load([[688, 120], [684, 280], [678, 420]], { width: 14, fingers: 2, slashes: 2, tail: 2 })
    + load([[296, 562], [420, 557], [520, 558], [596, 562]], { width: 24, fingers: 3, slashes: 3, tail: 1 })
    + load([[318, 566], [316, 630], [312, 684]], { width: 13, fingers: 2, slashes: 1 })
    + load([[478, 568], [480, 630], [484, 684]], { width: 12, fingers: 2, slashes: 1 })
    + load([[470, 550], [512, 549], [560, 551]], { width: 8, fingers: 0, slashes: 0 })
    + load([[478, 548], [466, 510], [454, 476]], { width: 14, fingers: 0, slashes: 0 })
    + load([[684, 512], [690, 560], [678, 604], [636, 606], [588, 602]], { width: 16, fingers: 2, slashes: 2 })
    + load([[630, 612], [631, 646], [632, 672]], { width: 9, fingers: 0, slashes: 0 })
    + load([[586, 680], [632, 674], [682, 682]], { width: 10, fingers: 2, slashes: 0 })
    + pen([[200, 690], [380, 684], [560, 692], [800, 686]], 3))
    + place(588, 488, 0.82, -10, POSES.seated(), "who--seated"),

  /* big curved wind sweeps through an open sky */
  falling: () => rag(
    load([[150, 1020], [250, 760], [300, 480], [380, 160], [470, -20]], { width: 46, fingers: 3, slashes: 3, tail: 2 })
    + load([[860, 1010], [760, 780], [730, 560], [770, 300]], { width: 30, fingers: 3, slashes: 2, tail: 1 })
    + load([[620, 1000], [600, 900], [612, 800]], { width: 14, fingers: 2, slashes: 0 }))
    + `<g class="streaks">${rag(load([[380, 760], [400, 640], [420, 540]], { width: 8, fingers: 0, slashes: 0, tail: 1 })
      + load([[700, 620], [690, 520], [694, 430]], { width: 7, fingers: 0, slashes: 0, tail: 1 })
      + load([[520, 880], [530, 780]], { width: 6, fingers: 0, slashes: 0 }))}</g>`
    + place(516, 470, 0.8, -28, POSES.falling(), "who--falling"),

  /* a light wash sky; one compact rock of loaded strokes sweeping down and right */
  landing: () => `<rect class="night-wash" x="-20" y="-20" width="1040" height="760"/>`
    + `<g filter="url(#ink-wash)">`
    + brush([[-20, 200], [400, 186], [1020, 210]], { width: 60, count: 10, dry: 0.2, split: 0.2, ink: 0.12 })
    + `</g>`
    + `<circle class="moon" cx="636" cy="262" r="34"/>`
    + rag(
      load([[340, 742], [380, 800], [430, 870], [470, 930]], { width: 48, fingers: 3, slashes: 2 })
      + load([[360, 708], [470, 740], [580, 800], [660, 860]], { width: 64, fingers: 4, slashes: 3 })
      + load([[380, 760], [480, 820], [560, 900], [610, 960]], { width: 56, fingers: 3, slashes: 2 })
      + load([[350, 690], [480, 690], [600, 712], [700, 750]], { width: 40, fingers: 3, slashes: 2, tail: 1 })
      + load([[540, 720], [640, 760], [730, 800]], { width: 26, fingers: 3, slashes: 1, tail: 1 })
      + load([[420, 830], [470, 900], [500, 980]], { width: 30, fingers: 2, slashes: 1 })
      + pen([[180, 940], [300, 922], [380, 946], [470, 926], [560, 950]], 3.4)
      + pen([[300, 980], [460, 968], [620, 986], [780, 970]], 2.6)
      + pen([[560, 928], [680, 916], [800, 934]], 2.2))
    + place(470, 542, 0.8, 0, POSES.landing(), "who--landing"),
};

/* each scene starts its own seed, so redrawing one leaves the others as they were */
const SEEDS = { morning: 11, falling: 211, landing: 411 };

for (const svg of document.querySelectorAll("svg[data-scene]")) {
  const draw = SCENES[svg.dataset.scene];
  if (!draw) throw new Error(`hours-character: no scene named "${svg.dataset.scene}"`);
  strokeSeed = SEEDS[svg.dataset.scene];
  svg.innerHTML = draw();
}
