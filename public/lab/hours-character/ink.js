/* Hours character, ink study. Our own drawing code and our own art.
   Every stroke is a tapered polygon built from a few hand-placed points: thin
   where the brush lands, full in the middle, a little wider where the ink
   pools at the lift. SVG filters in index.html roughen the edges and break
   the big masses into dry-brush streaks. This script only draws. All motion
   is CSS (transform and opacity) in style.css.

   The head is traced in the pixel space of public/profile.jpeg (724 x 1086),
   then scaled down, so the face, beard line and smile keep the photo's
   proportions. */
"use strict";

(() => {
  const HEAD_SCALE = 0.26;
  const CHIN = [375, 708]; // chin point in the photo, mapped to (0, 0) in a pose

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

  /* A mass of shadow along one edge of a limb. It is deepest mid-limb and
     thins out at both ends, the way a loaded brush is pressed and lifted. */
  function shade(shape, side, depth, from = 0, to = 1) {
    const edge = slice(shape[side], from, to);
    const mid = slice(shape.line, from, to);
    const inner = edge.map((e, i) => {
      const k = depth * Math.sqrt(Math.sin(Math.PI * (i / (edge.length - 1))));
      return [e[0] + (mid[i][0] - e[0]) * k, e[1] + (mid[i][1] - e[1]) * k];
    });
    return poly([...edge, ...inner.reverse()]);
  }

  const k = (points, w, opts) => path("k", stroke(points, w, opts));
  const hair = (points, w = 1.3) => k(points, w, { land: 0.3, pool: 1.5 });
  const mass = (cls, points) => group("ink-dry", path(cls, blob(points)));
  const other = (side) => (side === "left" ? "right" : "left");

  /* Hands are a paper palm with a shadow under it, and tapered finger strokes. */
  const HANDS = {
    open: [[[22, -8], [36, -13], [48, -18]], [[24, -3], [40, -4], [54, -5]], [[24, 3], [40, 5], [52, 8]], [[22, 8], [34, 13], [44, 18]], [[8, -9], [16, -18], [22, -24]]],
    flat: [[[22, -8], [36, -10], [46, -10]], [[24, -3], [40, -2], [50, 0]], [[24, 3], [38, 7], [46, 10]], [[22, 8], [32, 14], [38, 18]], [[6, 9], [16, 17], [26, 20]]],
    grip: [[[28, -8], [38, -2], [34, 6]], [[28, 2], [38, 8], [32, 14]], [[6, -10], [20, -16], [30, -12]]],
  };
  function hand(at, angle, kind, flip = 1) {
    const palm = transformPoints([[-2, -10], [20, -12], [33, -8], [34, 8], [20, 12], [-2, 10]], at, angle, 1);
    const under = transformPoints([[-2, 2 * flip], [34, 2 * flip], [33, 9 * flip], [20, 12 * flip], [-2, 10 * flip]], at, angle, 1);
    const fingers = HANDS[kind].map((f) => k(transformPoints(f, at, angle, 1), 5.5, { land: 1, pool: 0.35 }));
    return path("neg", blob(palm)) + path("wash", blob(palm)) + group("ink-dry", path("k", poly(under))) + group("ink-brush", fingers.join(""));
  }

  /* A bare forearm under a t-shirt sleeve. Shadow side in heavy ink, lit side a hairline. */
  function arm({ bones, widths, side, kind, sleeve = 0.42, flip = 1 }) {
    const shape = limb(bones, widths);
    const cuff = limb(slice(shape.line, 0, sleeve), [widths[0] - 6, widths[0] + 12, widths[0] + 9]);
    const hem = [cuff.left.at(-1), cuff.right.at(-1)];
    return path("neg", outline(shape)) + group("ink-wash", path("wash", outline(shape)))
      + group("ink-dry", path("k", shade(shape, side, 1.15, sleeve - 0.04, 1)))
      + group("ink-edge", hair(slice(shape[other(side)], sleeve + 0.06, 0.9)))
      + (kind ? hand(shape.line.at(-1), angleOf(shape.line), kind, flip) : "")
      + path("neg", outline(cuff))
      + group("ink-dry", path("k", shade(cuff, side, 0.8)))
      + group("ink-edge", hair(slice(cuff[other(side)], 0.1, 1), 1.5) + k(hem, 2.2, { land: 0.5, pool: 1.8 }));
  }

  function shoe(at, angle, dir) {
    const body = transformPoints([[-14, -11], [-18, 8], [-10, 16], [50, 17], [62, 9], [52, -2], [26, -8], [6, -14]], at, angle, dir);
    const sole = transformPoints([[-12, 10], [20, 12], [56, 11]], at, angle, dir);
    return mass("k", body) + path("neg", stroke(sole, 2, { land: 0.6, pool: 1 }));
  }

  /* Jeans: one indigo wash, a deep indigo shadow mass, folds as pooled wedges. */
  function leg({ bones, widths, side, foot, folds = [] }) {
    const shape = limb(bones, widths);
    return path("neg", outline(shape))
      + group("ink-wash", path("jean", outline(shape)))
      + group("ink-dry", path("jean-k", shade(shape, side, 1.05, 0, 0.97)))
      + group("ink-brush", folds.map((f) => path("jean-k", stroke(f, 7, { land: 0.15, pool: 1.6 }))).join("")
        + path("jean-k", stroke(slice(shape[other(side)], 0.08, 0.85), 1.3, { land: 0.3, pool: 1.5 })))
      + shoe(foot.at, foot.angle, foot.dir);
  }

  /* The seat of the jeans, so the thighs meet under the shirt. */
  function seat(points, shadow) {
    return path("neg", blob(points)) + group("ink-wash", path("jean", blob(points))) + mass("jean-k", shadow);
  }

  /* The shirt is bare paper, shaped by the ink around and inside it. */
  function torso({ fill, shadow, folds, lit, hem }) {
    return path("neg", blob(fill))
      + shadow.map((s) => mass("k", s)).join("")
      + group("ink-brush", folds.map(([points, w, land = 1, pool = 0.15]) => k(points, w, { land, pool })).join("")
        + k([[6, 26], [20, 22], [30, 13]], 5, { land: 0.4, pool: 1.4 }))
      + group("ink-edge", lit.map((l) => hair(l, 1.5)).join("") + hair(hem, 1.6) + hair([[-24, 13], [-6, 25], [10, 27]], 1.6));
  }

  /* ---- the head, traced in photo pixels: a 3/4 turn to the left ---- */
  const HEAD = {
    skin: [[284, 462], [270, 540], [266, 592], [282, 644], [316, 690], [372, 712], [440, 690], [470, 648], [492, 600], [520, 588], [528, 540], [512, 516], [500, 470], [440, 436], [360, 432], [310, 446]],
    neck: [[318, 664], [470, 640], [478, 800], [312, 812]],
    hair: [[278, 474], [266, 430], [274, 396], [318, 376], [380, 366], [442, 370], [494, 386], [518, 410], [522, 448], [502, 464], [470, 448], [430, 440], [392, 442], [352, 452], [322, 466], [300, 484]],
    fringe: [[[420, 400], [360, 418], [318, 446], [292, 482]], [[462, 410], [400, 424], [352, 448]]],
    /* comb-over spikes: [root x, root y, lean, height], each leaning left */
    spikes: [[296, 404, 40, 40], [322, 392, 46, 56], [350, 386, 44, 66], [378, 384, 52, 70], [406, 384, 46, 64], [434, 388, 50, 58], [462, 396, 44, 48], [490, 406, 38, 36], [512, 420, 30, 24]],
    fadeL: [[264, 440], [298, 452], [298, 540], [270, 548]],
    fadeR: [[500, 440], [530, 434], [524, 520], [500, 526]],
    /* the shadow side of the face, from the temple down into the beard */
    cheekShadow: [[488, 462], [504, 500], [502, 556], [494, 604], [476, 640], [452, 672], [446, 640], [458, 606], [466, 566], [462, 520], [470, 486]],
    ear: [[498, 520], [516, 512], [532, 542], [524, 584], [504, 606], [494, 588]],
    earCurl: [[510, 534], [518, 556], [508, 578]],
    browL: [[286, 507], [312, 493], [350, 498]],
    browR: [[396, 497], [426, 487], [464, 494]],
    eyeL: [[296, 530], [320, 518], [348, 528]],
    eyeR: [[394, 524], [420, 512], [450, 522]],
    lidL: [[306, 538], [326, 541], [342, 536]],
    lidR: [[402, 532], [422, 536], [440, 531]],
    crowL: [[290, 532], [282, 540]],
    crowR: [[452, 524], [462, 532]],
    noseShadow: [[374, 532], [384, 566], [392, 584], [376, 594], [366, 584], [370, 556]],
    nostril: [[334, 584], [348, 593], [362, 590]],
    noseTip: [[340, 566], [332, 580], [338, 590]],
    creaseL: [[328, 588], [312, 606], [304, 624]],
    creaseR: [[402, 582], [430, 598], [446, 620]],
    litCheek: [[284, 470], [272, 530], [266, 590], [276, 632]],
    mustache: [[296, 632], [306, 604], [332, 590], [360, 587], [373, 592], [387, 587], [414, 591], [436, 605], [450, 630], [434, 616], [410, 609], [386, 607], [373, 610], [358, 607], [334, 610], [312, 621]],
    mouth: [[316, 611], [342, 607], [372, 610], [404, 607], [430, 611], [414, 636], [374, 648], [332, 636]],
    teeth: [[328, 611], [372, 613], [418, 610], [412, 627], [374, 633], [336, 628]],
    lip: [[338, 642], [372, 652], [410, 640]],
    patch: [[356, 652], [372, 648], [390, 652], [382, 668], [364, 668]],
    beard: [[310, 646], [322, 680], [348, 702], [378, 714], [412, 706], [440, 684], [456, 652], [444, 650], [428, 668], [404, 680], [376, 684], [350, 676], [330, 662]],
    jawBeardL: [[326, 676], [304, 652], [288, 620], [280, 590]],
    jawBeardR: [[438, 684], [462, 656], [480, 626], [492, 600]],
    neckShadow: [[340, 706], [450, 682], [470, 700], [474, 790], [440, 770], [400, 744], [362, 728]],
    neckLit: [[324, 690], [322, 740], [320, 770]],
  };

  function head({ x = 0, y = 0, rot = 0, wind = 1 } = {}) {
    const h = HEAD;
    const place = `translate(${x} ${y}) rotate(${rot}) scale(${HEAD_SCALE}) translate(${-CHIN[0]} ${-CHIN[1]})`;
    const ink = (points, w, opts) => path("k", stroke(points, w, opts));
    const spike = ([sx, sy, lean, tall]) => ink([[sx + 14, sy + 30], [sx - lean * 0.3 / wind, sy - tall * 0.5 * wind], [sx - lean / wind, sy - tall * wind]], 26, { land: 1, pool: 0.05 });
    return `<g transform="${place}">`
      + path("neg", blob(h.neck)) + path("neg", blob(h.skin))
      + group("ink-wash-h", path("wash", blob(h.neck)) + path("wash", blob(h.skin)))
      + group("ink-dry-h", path("k", blob(h.neckShadow)) + path("k", blob(h.cheekShadow)) + path("k", blob(h.ear))
        + path("fade", poly(h.fadeL)) + path("fade", poly(h.fadeR)))
      + path("neg", stroke(h.earCurl, 7, { land: 0.4, pool: 0.6 }))
      + group("ink-dry-h", path("k", blob(h.hair)) + h.spikes.map(spike).join("")
        + h.fringe.map((p) => ink(p, 30, { land: 1, pool: 0.15 })).join("")
        + path("k", blob(h.mustache)) + path("k", blob(h.beard)) + path("k", blob(h.patch))
        + ink(h.jawBeardL, 22, { land: 1, pool: 0.05 }) + ink(h.jawBeardR, 30, { land: 1, pool: 0.2 })
        + path("k", blob(h.noseShadow)))
      + group("ink-edge-h", path("k", blob(h.mouth)))
      + path("neg", blob(h.teeth))
      + group("ink-edge-h", ink(h.browL, 24, { land: 0.5 }) + ink(h.browR, 28, { land: 0.4, pool: 1.5 })
        + ink(h.eyeL, 17, { land: 0.35, pool: 0.6 }) + ink(h.eyeR, 19, { land: 0.35, pool: 0.7 })
        + `<ellipse class="k" cx="318" cy="527" rx="11" ry="8"/><ellipse class="k" cx="416" cy="522" rx="11" ry="8"/>`
        + ink(h.lidL, 3) + ink(h.lidR, 3) + ink(h.crowL, 3) + ink(h.crowR, 3)
        + ink(h.nostril, 12, { land: 0.4 }) + ink(h.noseTip, 3)
        + ink(h.creaseL, 3) + ink(h.creaseR, 10, { land: 0.3, pool: 1.6 })
        + ink(h.lip, 4) + ink(h.litCheek, 4, { land: 0.3, pool: 0.4 }) + ink(h.neckLit, 4))
      + `</g>`;
  }

  /* ---- three poses; (0, 0) is the chin; the body is about seven heads tall ---- */
  const POSES = {
    seated() {
      return group("ink-dry",
        k([[-450, 410], [-250, 404], [-60, 410], [140, 404]], 16, { land: 0.15, pool: 0.4 })
        + k([[-210, 414], [-60, 412], [90, 416]], 26, { land: 0.3, pool: 0.3 })
        + k([[-430, 152], [-196, 148]], 18, { land: 0.7, pool: 1.4 })
        + k([[-414, 162], [-418, 406]], 12, { land: 0.9, pool: 0.5 }) + k([[-218, 162], [-222, 406]], 7, { land: 0.9, pool: 0.5 })
        + k([[-20, 268], [108, 264]], 16, { land: 0.5 })
        + k([[100, 272], [106, 404]], 9, { land: 0.6 }) + k([[-8, 274], [-16, 404]], 7, { land: 0.6 })
        + k([[104, 276], [98, 100]], 12, { land: 0.5, pool: 1.4 }))
        + group("ink-brush", k([[-392, 146], [-352, 54]], 10, { land: 0.6, pool: 1.3 }) + k([[-398, 147], [-286, 147]], 4))
        + seat([[-60, 214], [76, 214], [74, 262], [-40, 264]], [[20, 248], [76, 236], [74, 264], [10, 266]])
        + leg({ bones: [[40, 240], [-106, 258], [-104, 386]], widths: [62, 44, 31], side: "right", foot: { at: [-106, 394], angle: 0.03, dir: -1 } })
        + leg({ bones: [[-14, 234], [-160, 242], [-160, 382]], widths: [64, 46, 32], side: "right", foot: { at: [-162, 391], angle: 0, dir: -1 }, folds: [[[-150, 262], [-140, 248]], [[-60, 262], [-20, 258]]] })
        + torso({
          fill: [[-24, 12], [-46, 22], [-68, 40], [-76, 72], [-70, 130], [-62, 200], [-56, 236], [0, 246], [64, 240], [78, 226], [80, 160], [86, 90], [82, 46], [54, 20], [30, 10]],
          shadow: [[[80, 46], [88, 92], [82, 160], [78, 232], [56, 240], [62, 180], [64, 110], [62, 64]], [[-60, 228], [0, 242], [52, 240], [10, 250], [-50, 244]]],
          folds: [[[[62, 72], [34, 120]], 11], [[[24, 236], [40, 196]], 10], [[[-40, 150], [-24, 190]], 2.5, 0.3, 1.4]],
          lit: [[[-24, 14], [-46, 24], [-68, 42]], [[-74, 72], [-70, 130], [-58, 232]], [[30, 12], [54, 22], [80, 44]]],
          hem: [[-56, 236], [0, 246], [70, 236]],
        })
        + arm({ bones: [[70, 40], [94, 160], [44, 132]], widths: [38, 30, 22], side: "right", kind: null })
        + path("neg", poly([[4, 96], [6, 140], [44, 140], [46, 96]]))
        + group("ink-dry", path("k", poly([[30, 98], [46, 96], [44, 140], [28, 140]])))
        + group("ink-brush", hair([[4, 96], [6, 140], [30, 140]], 2) + k([[2, 96], [48, 96]], 3) + k([[46, 104], [62, 108], [60, 126], [45, 130]], 5, { pool: 1.5 }))
        + hand([44, 132], Math.PI + 0.3, "grip", -1)
        + `<g class="steam">${group("ink-edge", k([[18, 86], [12, 66], [24, 50], [16, 30]], 2.6, { land: 0.1, pool: 0.5 })
          + k([[32, 84], [28, 70], [36, 56]], 1.6, { land: 0.1, pool: 0.5 }))}</g>`
        + arm({ bones: [[-56, 40], [-84, 150], [-196, 150]], widths: [38, 30, 22], side: "right", kind: "flat", flip: 1 })
        + `<g class="nod">${head({ rot: -4 })}</g>`;
    },
    falling() {
      return `<g transform="rotate(-8)">`
        + `<g class="streaks">${group("ink-brush", k([[-230, 170], [-226, -40]], 2, { land: 0.1, pool: 0.3 }) + k([[-196, 330], [-192, 120]], 1.4, { land: 0.1, pool: 0.3 })
          + k([[230, 260], [234, 40]], 2.2, { land: 0.1, pool: 0.3 }) + k([[200, 420], [204, 250]], 1.4, { land: 0.1, pool: 0.3 }))}</g>`
        + leg({ bones: [[40, 234], [124, 316], [168, 428]], widths: [62, 44, 31], side: "right", foot: { at: [172, 438], angle: 1.1, dir: 1 }, folds: [[[110, 300], [128, 330]]] })
        + seat([[-60, 200], [70, 200], [64, 252], [-50, 252]], [[20, 236], [70, 220], [64, 254], [10, 256]])
        + leg({ bones: [[-26, 234], [-96, 336], [-62, 448]], widths: [64, 46, 32], side: "right", foot: { at: [-60, 456], angle: 1.25, dir: -1 }, folds: [[[-100, 330], [-80, 318]]] })
        + path("neg", poly([[-58, 170], [70, 170], [68, 206], [-56, 206]]))
        + group("ink-edge", hair([[-56, 204], [6, 208], [68, 204]], 1.4) + hair([[4, 188], [6, 194]], 2))
        + torso({
          fill: [[-24, 12], [-46, 22], [-70, 44], [-82, 90], [-90, 136], [-110, 176], [-62, 164], [-20, 182], [30, 168], [86, 180], [100, 146], [88, 92], [82, 46], [54, 20], [30, 10]],
          shadow: [[[82, 46], [92, 96], [102, 146], [86, 180], [66, 166], [68, 110], [62, 62]], [[-108, 178], [-62, 165], [-20, 183], [30, 169], [86, 181], [70, 194], [30, 184], [-20, 198], [-62, 180]]],
          folds: [[[[-70, 160], [-40, 120], [-30, 92]], 7, 0.9, 0.1], [[[40, 168], [30, 130], [36, 100]], 5, 0.9, 0.1]],
          lit: [[[-24, 14], [-46, 24], [-70, 44]], [[-74, 60], [-84, 100], [-92, 140]], [[30, 12], [54, 22], [82, 44]]],
          hem: [[-108, 176], [-62, 164]],
        })
        + arm({ bones: [[66, 36], [150, -16], [206, -104]], widths: [38, 30, 22], side: "right", kind: "open", flip: 1 })
        + arm({ bones: [[-56, 38], [-122, -44], [-146, -146]], widths: [38, 30, 22], side: "left", kind: "open", flip: -1 })
        + head({ rot: 4, wind: 1.8 })
        + `</g>`;
    },
    landing() {
      return group("ink-dry",
        k([[-250, 318], [-90, 312], [80, 320], [270, 312]], 14, { land: 0.1, pool: 0.4 })
        + k([[-120, 324], [10, 322], [150, 328]], 26, { land: 0.3, pool: 0.3 }))
        + group("ink-brush", hair([[-230, 336], [-60, 332], [120, 338]], 1.6) + hair([[-40, 346], [90, 344], [220, 348]], 1.2))
        + arm({ bones: [[64, 28], [140, 70], [206, 48]], widths: [38, 30, 22], side: "right", kind: "open", flip: 1 })
        + leg({ bones: [[70, 214], [96, 304], [196, 292]], widths: [62, 44, 30], side: "right", foot: { at: [200, 296], angle: 0.5, dir: 1 }, folds: [[[90, 290], [110, 300]]] })
        + seat([[-4, 188], [96, 192], [100, 238], [16, 236]], [[50, 224], [98, 210], [100, 240], [40, 240]])
        + torso({
          fill: [[-24, 12], [-42, 22], [-58, 40], [-62, 80], [-50, 130], [-24, 184], [30, 214], [92, 206], [104, 150], [92, 84], [80, 40], [54, 18], [30, 10]],
          shadow: [[[78, 38], [94, 84], [106, 150], [94, 208], [72, 204], [78, 140], [66, 70]]],
          folds: [[[[-14, 186], [-34, 140]], 11], [[[66, 80], [40, 130]], 10], [[[30, 210], [44, 170]], 6]],
          lit: [[[-24, 14], [-42, 24], [-58, 42]], [[-60, 60], [-60, 100], [-48, 136]], [[30, 12], [54, 20], [78, 38]]],
          hem: [[-24, 186], [30, 214], [92, 206]],
        })
        + leg({ bones: [[30, 210], [-86, 176], [-80, 300]], widths: [64, 46, 32], side: "left", foot: { at: [-84, 308], angle: 0, dir: -1 }, folds: [[[-70, 190], [-90, 200]]] })
        + arm({ bones: [[-40, 42], [-52, 160], [-30, 276]], widths: [38, 30, 22], side: "right", kind: "flat", flip: 1 })
        + head({ y: 4, rot: -6 });
    },
  };

  for (const svg of document.querySelectorAll("svg[data-pose]")) {
    const draw = POSES[svg.dataset.pose];
    if (!draw) throw new Error(`hours-character: no pose named "${svg.dataset.pose}"`);
    svg.innerHTML = draw();
  }
})();
