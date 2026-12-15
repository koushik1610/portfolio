/* Hours character, ink study. Our own drawing code and our own art.
   The owner is a near-solid ink silhouette in profile, small inside a large
   composition of a few sweeping brush strokes. The likeness is in the shape
   alone: the spiky comb-over, the tight faded sides, the short beard along
   the jaw, the build and the posture. The face has no features.
   Every stroke is a tapered polygon from a few hand-placed points. SVG
   filters in index.html break the edges into dry brush. This script only
   draws. All motion is CSS (transform and opacity) in style.css. */
"use strict";

(() => {
  const fmt = (n) => Math.round(n * 10) / 10;
  const pt = (p) => `${fmt(p[0])} ${fmt(p[1])}`;

  function seeded(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }
  let strokeSeed = 7;

  /* Catmull-Rom through the points, `steps` samples per segment. */
  function spline(points, steps = 8) {
    const padded = [points[0], ...points, points[points.length - 1]];
    const out = [];
    for (let i = 1; i < padded.length - 2; i++) {
      const [p0, p1, p2, p3] = padded.slice(i - 1, i + 3);
      for (let s = 0; s < steps; s++) {
        const t = s / steps;
        out.push([0, 1].map((k) => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t
          + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t
          + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t * t * t)));
      }
    }
    out.push(points[points.length - 1]);
    return out;
  }

  function normalAt(line, i) {
    const a = line[Math.max(0, i - 1)];
    const b = line[Math.min(line.length - 1, i + 1)];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [-(b[1] - a[1]) / len, (b[0] - a[0]) / len];
  }

  /* Brush pressure: lands thin, swells, pools slightly at the lift. */
  function pressure(t, land, pool) {
    if (t < 0.3) return land + (1 - land) * Math.sin((t / 0.3) * Math.PI / 2);
    if (t > 0.8) return 1 + (pool - 1) * ((t - 0.8) / 0.2);
    return 1;
  }

  /* Offset both edges of a centre line. `widthAt(t, i)` gives the full width. */
  function edges(line, widthAt) {
    const left = [];
    const right = [];
    line.forEach((p, i) => {
      const [nx, ny] = normalAt(line, i);
      const half = widthAt(i / (line.length - 1), i) / 2;
      left.push([p[0] + nx * half, p[1] + ny * half]);
      right.push([p[0] - nx * half, p[1] - ny * half]);
    });
    return { left, right };
  }

  /* One tapered brush stroke with round ends, as a path `d`. */
  function stroke(points, width, { land = 0.25, pool = 1.2 } = {}) {
    const rand = seeded(strokeSeed++);
    const line = spline(points);
    const swell = 0.6 + rand() * 0.9;
    const phase = rand() * Math.PI * 2;
    const { left, right } = edges(line, (t) => width * pressure(t, land, pool) * (1 + 0.2 * Math.sin(t * Math.PI * 2 * swell + phase)));
    const endR = Math.hypot(left.at(-1)[0] - right.at(-1)[0], left.at(-1)[1] - right.at(-1)[1]) / 2;
    const startR = Math.hypot(left[0][0] - right[0][0], left[0][1] - right[0][1]) / 2;
    return `M${left.map(pt).join("L")}A${fmt(endR)} ${fmt(endR)} 0 0 0 ${pt(right.at(-1))}`
      + `L${right.reverse().map(pt).join("L")}A${fmt(startR)} ${fmt(startR)} 0 0 0 ${pt(left[0])}Z`;
  }

  /* A closed smooth shape through the points (a wash or an ink mass). */
  function blob(points) {
    const closed = [...points, points[0]];
    return `M${spline(closed, 6).map(pt).join("L")}Z`;
  }

  const poly = (points) => `M${points.map(pt).join("L")}Z`;
  const path = (cls, d) => `<path class="${cls}" d="${d}"/>`;
  const group = (filter, body) => `<g filter="url(#${filter})">${body}</g>`;

  /* A limb along its bones. Widths spread evenly along the length. */
  function limb(bones, widths) {
    const line = spline(bones);
    const widthAt = (t) => {
      const pos = t * (widths.length - 1);
      const seg = Math.min(widths.length - 2, Math.floor(pos));
      return widths[seg] + (widths[seg + 1] - widths[seg]) * (pos - seg);
    };
    return { line, ...edges(line, widthAt) };
  }

  const slice = (points, from, to) => points.slice(Math.floor(from * (points.length - 1)), Math.ceil(to * (points.length - 1)) + 1);
  const outline = (shape, from = 0, to = 1) => poly([...slice(shape.left, from, to), ...slice(shape.right, from, to).reverse()]);

  function transformPoints(points, origin, angle, flip = 1) {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    return points.map(([x, y]) => [origin[0] + x * flip * c - y * s, origin[1] + x * flip * s + y * c]);
  }

  const angleOf = (line) => {
    const a = line.at(-3);
    const b = line.at(-1);
    return Math.atan2(b[1] - a[1], b[0] - a[0]);
  };
  const k = (points, w, opts) => path("k", stroke(points, w, opts));
  const gap = (points, w = 2.4) => path("neg", stroke(points, w, { land: 0.5, pool: 0.8 }));

  /* ---- the silhouette parts; the figure faces left, (0, 0) is the chin ---- */

  /* The head in a 100-unit grid, traced in profile from the owner's photo. */
  const HEAD_SCALE = 0.5;
  const HEAD = {
    /* the profile, with the beard as bulk on the chin and jaw */
    skin: [[14, 40], [10, 16], [2, 8], [-9, 2], [-14, -8], [-12, -18], [-14, -25], [-10, -31], [-20, -38], [-13, -46], [-10, -53], [-14, -60], [-12, -74], [-4, -84], [30, -88], [50, -74], [50, -58], [44, -42], [38, -30], [42, 40]],
    /* comb-over: a tight crown, then tapered spikes swept toward the face */
    crown: [[50, -72], [56, -88], [46, -100], [20, -104], [-10, -100], [-24, -92], [-16, -84], [-4, -79], [20, -84], [40, -78]],
    spikes: [[[44, -92], [38, -106], [30, -118]], [[28, -96], [18, -114], [6, -132]], [[10, -94], [-2, -116], [-18, -136]], [[-6, -90], [-20, -106], [-40, -116]], [[-12, -84], [-26, -90], [-44, -92]]],
  };

  /* Wind stretches the spikes up and stands them straighter. */
  function blown(points, wind) {
    return points.map(([x, y]) => (y < -90 ? [x + (wind - 1) * 6, -90 + (y + 90) * wind] : [x, y]));
  }

  function head(at, rot = 0, wind = 1) {
    const place = `translate(${at[0]} ${at[1]}) rotate(${rot}) scale(${HEAD_SCALE})`;
    return `<g transform="${place}">`
      + path("k", blob(HEAD.skin))
      + path("k", blob(HEAD.crown))
      + HEAD.spikes.map((sp) => path("k", stroke(blown(sp, wind), 24, { land: 1, pool: 0.04 }))).join("")
      + `</g>`;
  }

  function mitten(at, angle) {
    return path("k", blob(transformPoints([[-2, -6], [11, -7], [19, -5], [22, 0], [19, 6], [9, 7], [-2, 6]], at, angle)))
      + path("k", blob(transformPoints([[3, -5], [8, -11], [13, -9], [11, -3]], at, angle)));
  }

  /* A bare arm under a short sleeve: one silhouette, a paper gap at the hem. */
  function arm(bones, widths, sleeve = 0.45) {
    const shape = limb(bones, widths);
    const sleeveShape = limb(slice(shape.line, 0, sleeve), [widths[0] + 6, widths[0] + 5]);
    return path("k", outline(shape))
      + mitten(shape.line.at(-1), angleOf(shape.line))
      + path("k", outline(sleeveShape))
      + gap([sleeveShape.left.at(-1), sleeveShape.right.at(-1)]);
  }

  function shoe(at, angle, dir) {
    return path("k", blob(transformPoints([[-6, -8], [-8, 6], [-2, 10], [34, 10], [40, 4], [32, -3], [14, -6], [4, -10]], at, angle, dir)));
  }

  function leg(bones, widths, foot) {
    return path("jean", outline(limb(bones, widths))) + shoe(foot.at, foot.angle, foot.dir ?? -1);
  }

  /* The figure: far limbs, jeans, the shirt, near limbs, head, then gaps. */
  function figure({ back = [], legs, torso, hem, arms, headAt = [0, 0], rot = 0, wind = 1, gaps = [] }) {
    return back.join("") + legs.join("")
      + path("k", blob(torso)) + gap(hem, 2.8)
      + arms.join("") + head(headAt, rot, wind)
      + gaps.map((g) => gap(g)).join("");
  }

  const POSES = {
    seated: () => figure({
      back: [arm([[12, 30], [-2, 82], [-50, 78]], [20, 17, 13])],
      legs: [
        leg([[18, 130], [-70, 140], [-62, 222]], [34, 27, 20], { at: [-62, 226], angle: 0 }),
        leg([[8, 126], [-80, 132], [-82, 220]], [36, 28, 20], { at: [-82, 225], angle: 0 }),
      ],
      torso: [[-6, 10], [-16, 28], [-18, 62], [-14, 100], [-10, 132], [26, 138], [32, 100], [32, 56], [28, 22], [14, 8]],
      hem: [[-12, 128], [8, 134], [28, 132]],
      arms: [arm([[4, 30], [-14, 80], [-40, 46]], [22, 18, 14])
        + path("k", poly([[-62, 24], [-40, 24], [-42, 50], [-60, 50]]))
        + `<g class="steam">${k([[-52, 16], [-60, -2], [-48, -20], [-56, -42]], 5, { land: 0.2, pool: 0.5 })}</g>`],
      rot: 2,
    }),
    falling: () => figure({
      back: [arm([[16, 26], [48, -14], [70, -58]], [20, 17, 13])],
      legs: [
        leg([[14, 128], [44, 196], [72, 260]], [34, 27, 20], { at: [74, 266], angle: 1.2, dir: 1 }),
        leg([[0, 126], [-48, 190], [-20, 262]], [36, 28, 20], { at: [-18, 268], angle: -1.0 }),
      ],
      torso: [[-6, 10], [-18, 30], [-22, 66], [-28, 98], [-40, 116], [-8, 108], [20, 116], [44, 104], [32, 62], [28, 24], [14, 8]],
      hem: [[-38, 114], [-8, 106], [20, 114], [42, 104]],
      arms: [arm([[4, 28], [-50, -4], [-86, -46]], [22, 18, 14])],
      rot: -4,
      wind: 1.3,
    }),
    landing: () => figure({
      back: [arm([[16, 30], [58, 56], [106, 42]], [20, 17, 13])],
      legs: [
        leg([[72, 104], [86, 178], [140, 172]], [34, 27, 20], { at: [142, 176], angle: 0.9, dir: 1 }),
        leg([[52, 104], [-20, 96], [-16, 176]], [36, 28, 20], { at: [-16, 180], angle: 0 }),
      ],
      torso: [[-6, 8], [-14, 26], [-10, 56], [10, 88], [40, 106], [70, 102], [68, 74], [52, 40], [28, 16], [12, 4]],
      hem: [[16, 94], [44, 108], [78, 104]],
      arms: [arm([[0, 32], [-6, 102], [-30, 166]], [22, 18, 14])],
      rot: 2,
    }),
  };

  /* ---- the three compositions, each in a 1000 x 1000 box ---- */
  const dry = (body) => group("ink-dry", body);
  const brush = (body) => group("ink-brush", body);
  const place = (x, y, s, body, cls = "", r = 0) => `<g class="${cls}" transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${body}</g>`;

  const SCENES = {
    morning: () =>
      /* a window behind, a desk, a floor */
      dry(k([[455, 228], [452, 470]], 14, { land: 0.7, pool: 1.3 }) + k([[448, 232], [742, 226]], 12, { land: 0.6 })
        + k([[740, 232], [744, 468]], 6, { land: 0.8, pool: 0.6 }))
      + brush(k([[598, 236], [600, 462]], 3, { land: 0.5 }) + k([[460, 348], [738, 344]], 3, { land: 0.5 })
        + k([[440, 476], [760, 470]], 5, { land: 0.3, pool: 0.4 }))
      + group("ink-wash", path("light", poly([[460, 470], [736, 468], [640, 650], [330, 652]])))
      + dry(k([[300, 523], [548, 520]], 13, { land: 0.6, pool: 1.4 }) + k([[320, 528], [314, 648]], 8, { land: 0.9, pool: 0.5 })
        + k([[528, 528], [532, 648]], 5, { land: 0.9, pool: 0.4 })
        + k([[430, 518], [410, 468]], 6, { land: 0.6 }) + k([[420, 518], [490, 518]], 4)
        + k([[586, 572], [660, 570]], 9, { land: 0.5 }) + k([[652, 576], [656, 646]], 6) + k([[598, 578], [594, 646]], 4)
        + k([[150, 652], [420, 644], [700, 652], [880, 646]], 14, { land: 0.1, pool: 0.3 }))
      + brush(k([[240, 670], [520, 664], [760, 672]], 2, { land: 0.1, pool: 0.4 }))
      + place(588, 452, 0.86, dry(POSES.seated()), "who who--seated"),
    falling: () =>
      dry(k([[200, 1010], [300, 820], [330, 560], [420, 300], [560, 60]], 16, { land: 0.05, pool: 0.1 })
        + k([[820, 990], [720, 820], [690, 600], [730, 420]], 9, { land: 0.05, pool: 0.15 }))
      + brush(k([[260, 990], [350, 800], [380, 600]], 2, { land: 0.1, pool: 0.3 }) + k([[780, 1000], [700, 860], [672, 700]], 1.6, { land: 0.1, pool: 0.3 }))
      + `<g class="streaks">${brush(k([[300, 600], [304, 380]], 2, { land: 0.1, pool: 0.3 }) + k([[720, 620], [716, 420]], 2.4, { land: 0.1, pool: 0.3 })
        + k([[560, 880], [566, 700]], 1.6, { land: 0.1, pool: 0.3 }) + k([[440, 860], [436, 720]], 1.4, { land: 0.1, pool: 0.3 }))}</g>`
      + dry(`<circle class="enso" cx="680" cy="270" r="66"/>`)
      + place(510, 420, 0.86, dry(POSES.falling()), "who who--falling", -10),
    landing: () =>
      group("ink-sky", `<rect class="night-wash" x="-20" y="-20" width="1040" height="760"/>`
        + path("night-band", poly([[-20, 200], [400, 180], [1020, 210], [1020, 250], [500, 236], [-20, 246]]))
        + path("night-band", poly([[-20, 420], [600, 404], [1020, 430], [1020, 452], [380, 444], [-20, 458]])))
      + group("ink-wash", `<circle class="moon" cx="672" cy="300" r="40"/>`)
      + dry(path("k", blob([[-20, 760], [200, 730], [420, 716], [560, 712], [760, 726], [1020, 744], [1020, 1020], [-20, 1020]]))
        + k([[120, 690], [300, 700], [420, 712]], 10, { land: 0.1, pool: 0.4 }) + k([[620, 718], [820, 706], [940, 712]], 8, { land: 0.2, pool: 0.3 }))
      + brush(k([[240, 740], [440, 734], [620, 742]], 1.6, { land: 0.1, pool: 0.4 }))
      + place(470, 560, 0.86, dry(POSES.landing()), "who who--landing"),
  };

  for (const svg of document.querySelectorAll("svg[data-scene]")) {
    const draw = SCENES[svg.dataset.scene];
    if (!draw) throw new Error(`hours-character: no scene named "${svg.dataset.scene}"`);
    svg.innerHTML = draw();
  }
})();
