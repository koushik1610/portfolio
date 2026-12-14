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
  const HEAD_SCALE = 0.3;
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

  function hand(at, angle) {
    const mitten = transformPoints([[-2, -8], [9, -10], [19, -8], [24, -2], [22, 6], [12, 9], [1, 8]], at, angle);
    const thumb = transformPoints([[4, -7], [10, -15], [16, -13]], at, angle);
    const knuckle = transformPoints([[14, -7], [22, -1], [18, 7]], at, angle);
    return path("neg", blob(mitten)) + path("wash", blob(mitten)) + group("ink-brush", path("k", stroke(knuckle, 5)) + path("k", stroke(thumb, 4.4)));
  }

  function arm({ bones, widths, sleeve = 0.4, inkSide = "left" }) {
    const shape = limb(bones, widths);
    const near = shape[inkSide];
    const far = shape[inkSide === "left" ? "right" : "left"];
    const cuff = limb(slice(shape.line, 0, sleeve), [widths[0] + 7, widths[0] + 4]);
    const hemLine = [cuff.left.at(-1), cuff.right.at(-1)];
    const last = shape.line.at(-1);
    const prev = shape.line.at(-3);
    const angle = Math.atan2(last[1] - prev[1], last[0] - prev[0]);
    return path("neg", outline(shape)) + path("wash", outline(shape))
      + group("ink-brush", path("k", stroke(slice(near, sleeve + 0.04, 0.97), 7.5)) + path("k", stroke(slice(far, 0.62, 0.9), 4)))
      + path("neg", outline(cuff))
      + group("ink-brush", path("k", stroke(slice(cuff[inkSide], 0.05, 1), 7, { land: 0.4 }))
        + path("k", stroke(hemLine, 5.5, { land: 0.5 })))
      + hand(last, angle);
  }

  function shoe(at, angle, dir) {
    const body = transformPoints([[-12, -9], [-14, 6], [-8, 13], [38, 14], [47, 8], [40, -1], [20, -6], [4, -11]], at, angle, dir);
    const sole = transformPoints([[-10, 8], [16, 10], [42, 9]], at, angle, dir);
    return group("ink-dry", path("k", blob(body))) + path("neg", stroke(sole, 2.6, { land: 0.6, pool: 1 }));
  }

  function leg({ bones, widths, foot, side = "left" }) {
    const shape = limb(bones, widths);
    const knee = Math.round((shape.line.length - 1) / 2);
    const kneeAt = shape.line[knee];
    const crease = transformPoints([[-9, -4], [0, 1], [10, -3]], kneeAt, Math.atan2(shape.line[knee + 1][1] - kneeAt[1], shape.line[knee + 1][0] - kneeAt[0]) + Math.PI / 2);
    return path("neg", outline(shape)) + group("ink-wash", path("jean", outline(shape)))
      + group("ink-brush", path("jean-k", stroke(slice(shape[side], 0.04, 0.97), 7))
        + path("jean-k", stroke(slice(shape[side === "left" ? "right" : "left"], 0.55, 0.92), 3.6))
        + path("jean-k", stroke(crease, 3.4)))
      + shoe(foot.at, foot.angle, foot.dir);
  }

  /* The seat of the jeans, so the thighs meet under the shirt. */
  function seat(points) {
    return path("neg", blob(points)) + group("ink-wash", path("jean", blob(points)));
  }

  function torso({ fill, sides, hem, folds, shadow }) {
    return path("neg", blob(fill))
      + group("ink-wash", path("wash-d", stroke(shadow, 18, { land: 0.5, pool: 0.6 })))
      + group("ink-brush", sides.map((s, i) => path("k", stroke(s, i % 2 ? 6 : 9))).join("")
        + path("k", stroke(hem, 5, { land: 0.2, pool: 0.8 }))
        + folds.map((f) => path("k", stroke(f, 3.4, { land: 0.15 }))).join(""));
  }

  /* ---- the head, traced in photo pixels ---- */
  const HEAD = {
    face: [[288, 468], [273, 505], [272, 560], [287, 630], [318, 680], [372, 708], [430, 690], [466, 640], [490, 572], [496, 505], [482, 466], [430, 440], [370, 436], [320, 448]],
    neck: [[322, 668], [458, 652], [466, 790], [318, 800]],
    shade: [[472, 520], [494, 515], [492, 580], [470, 640], [450, 668], [462, 600]],
    ear: [[494, 528], [514, 524], [524, 552], [514, 590], [497, 604]],
    hair: [[276, 472], [266, 430], [274, 396], [318, 376], [380, 366], [442, 370], [494, 386], [518, 410], [520, 448], [500, 462], [470, 448], [430, 440], [392, 442], [352, 452], [322, 466], [300, 482]],
    fringe: [[[420, 400], [360, 418], [318, 446], [292, 480]], [[460, 410], [400, 424], [352, 446]]],
    /* comb-over spikes: [root x, root y, lean, height], each leaning left */
    spikes: [[296, 404, 40, 40], [322, 392, 46, 56], [350, 386, 44, 66], [378, 384, 52, 70], [406, 384, 46, 64], [434, 388, 50, 58], [462, 396, 44, 48], [490, 406, 38, 36], [512, 420, 30, 24]],
    fadeL: [[262, 440], [296, 452], [298, 540], [270, 548]],
    fadeR: [[498, 440], [528, 434], [522, 524], [496, 528]],
    browL: [[288, 508], [316, 495], [350, 498]],
    browR: [[396, 497], [428, 488], [464, 494]],
    eyeL: [[298, 532], [320, 517], [348, 526]],
    eyeR: [[394, 525], [420, 512], [448, 521]],
    lidL: [[308, 539], [324, 542], [340, 537]],
    lidR: [[402, 533], [420, 537], [438, 532]],
    nose: [[338, 579], [352, 590], [372, 589], [390, 580]],
    bridge: [[364, 532], [358, 566]],
    cheekL: [[328, 584], [314, 603], [308, 618]],
    cheekR: [[404, 580], [430, 596], [442, 614]],
    jawL: [[274, 530], [276, 580], [290, 630], [312, 668]],
    jawR: [[494, 560], [482, 622], [458, 664]],
    mustache: [[296, 632], [306, 604], [332, 590], [360, 587], [373, 592], [387, 587], [414, 591], [436, 605], [450, 630], [434, 616], [410, 609], [386, 607], [373, 610], [358, 607], [334, 610], [312, 621]],
    mouth: [[316, 611], [342, 607], [372, 610], [404, 607], [430, 611], [414, 634], [374, 646], [332, 634]],
    teeth: [[328, 611], [372, 613], [418, 610], [412, 626], [374, 632], [336, 627]],
    lip: [[336, 641], [372, 651], [410, 639]],
    patch: [[358, 650], [372, 646], [388, 650], [380, 664], [366, 664]],
    beard: [[300, 630], [304, 656], [320, 684], [348, 702], [378, 712], [410, 704], [438, 682], [452, 652], [447, 628], [440, 646], [426, 664], [404, 676], [376, 680], [350, 673], [328, 658], [312, 642]],
  };

  function head({ x = 0, y = 0, rot = 0 } = {}) {
    const h = HEAD;
    const place = `translate(${x} ${y}) rotate(${rot}) scale(${HEAD_SCALE}) translate(${-CHIN[0]} ${-CHIN[1]})`;
    const lines = (list, w) => list.map((p) => path("k", stroke(p, w))).join("");
    const spike = ([x, y, lean, tall]) => path("k", stroke([[x + 14, y + 30], [x - lean * 0.3, y - tall * 0.5], [x - lean, y - tall]], 24, { land: 1, pool: 0.05 }));
    return `<g transform="${place}">`
      + path("neg", blob(h.neck)) + path("neg", blob(h.face)) + path("neg", blob(h.ear))
      + group("ink-wash-h", path("wash", blob(h.neck)) + path("wash", blob(h.face)) + path("wash", blob(h.ear)) + path("wash-d", blob(h.shade)))
      + group("ink-dry-h", path("fade", poly(h.fadeL)) + path("fade", poly(h.fadeR)))
      + group("ink-dry-h", path("k", blob(h.hair)) + h.spikes.map(spike).join("") + h.fringe.map((p) => path("k", stroke(p, 30, { land: 1, pool: 0.15 }))).join("") + path("k", blob(h.mustache)) + path("k", blob(h.beard)) + path("k", blob(h.patch)))
      + group("ink-edge-h", path("k", blob(h.mouth)))
      + path("neg", blob(h.teeth))
      + group("ink-edge-h", lines([h.browL, h.browR], 20) + lines([h.eyeL, h.eyeR], 11) + lines([h.lidL, h.lidR], 5)
        + lines([h.nose], 10) + lines([h.bridge, h.cheekL, h.cheekR], 6) + lines([h.lip], 6)
        + lines([h.jawL], 9) + lines([h.jawR], 9) + lines([h.ear.slice(0, 4)], 8) + lines([[[504, 545], [510, 562], [503, 578]]], 6)
        + `<circle class="k" cx="324" cy="527" r="10"/><circle class="k" cx="419" cy="522" r="10"/>`)
      + `</g>`;
  }

  function collar() {
    return group("ink-edge", path("k", stroke([[-24, 14], [-8, 26], [10, 27], [30, 13]], 4.2, { land: 0.4 })));
  }

  const k = (points, w, opts) => path("k", stroke(points, w, opts));

  /* ---- three poses; (0, 0) is the chin ---- */
  const POSES = {
    seated() {
      return group("ink-dry",
        k([[-320, 312], [-120, 306], [40, 310], [150, 305]], 12, { land: 0.15, pool: 0.4 })
        + k([[-300, 126], [-126, 124]], 15, { land: 0.7, pool: 1.3 })
        + k([[-286, 136], [-290, 304]], 10, { land: 0.9, pool: 0.5 }) + k([[-150, 136], [-152, 304]], 8, { land: 0.9, pool: 0.5 })
        + k([[-14, 202], [86, 200]], 14, { land: 0.6 })
        + k([[78, 300], [72, 206]], 8, { land: 0.5 }) + k([[-4, 300], [0, 208]], 8, { land: 0.5 })
        + k([[84, 212], [78, 60]], 10, { land: 0.5, pool: 1.3 }))
        + group("ink-brush", k([[-272, 118], [-246, 52]], 8, { land: 0.6 }) + k([[-282, 119], [-196, 119]], 6)
          + k([[-200, 290], [-160, 286]], 3, { land: 0.1, pool: 0.4 }))
        + seat([[-56, 140], [60, 140], [56, 176], [-10, 182], [-50, 172]])
        + leg({ bones: [[14, 160], [-68, 178], [-66, 290]], widths: [52, 38, 30], foot: { at: [-68, 298], angle: 0.04, dir: -1 }, side: "right" })
        + leg({ bones: [[-26, 156], [-112, 168], [-116, 286]], widths: [54, 38, 30], foot: { at: [-118, 295], angle: 0, dir: -1 } })
        + torso({
          fill: [[-22, 12], [-70, 32], [-64, 70], [-58, 160], [0, 170], [62, 166], [68, 72], [72, 36], [26, 10]],
          sides: [[[-63, 64], [-60, 112], [-58, 160]], [[67, 70], [64, 120], [62, 166]], [[-22, 13], [-48, 22], [-70, 32]], [[26, 11], [52, 22], [73, 36]]],
          hem: [[-58, 160], [-20, 170], [30, 170], [62, 166]],
          shadow: [[58, 74], [54, 120], [52, 162]],
          folds: [[[-38, 132], [-20, 150]], [[22, 110], [40, 140]]],
        })
        + arm({ bones: [[-64, 40], [-86, 108], [-150, 120]], widths: [28, 23, 18], sleeve: 0.34 })
        + arm({ bones: [[70, 42], [84, 118], [44, 120]], widths: [28, 23, 18], sleeve: 0.34, inkSide: "right" })
        + path("neg", poly([[22, 86], [24, 122], [56, 122], [58, 86]]))
        + group("ink-edge", k([[22, 86], [24, 122], [56, 122], [58, 86]], 4.6, { land: 0.5 }) + k([[20, 86], [60, 86]], 3.4)
          + k([[58, 94], [72, 98], [70, 112], [57, 114]], 3.6))
        + `<g class="steam">${group("ink-edge", k([[36, 76], [30, 60], [40, 46], [34, 30]], 2.6, { land: 0.1, pool: 0.5 })
          + k([[48, 74], [44, 62], [52, 50]], 2, { land: 0.1, pool: 0.5 }))}</g>`
        + `<g class="nod">${head({ rot: -3 })}</g>` + collar();
    },
    falling() {
      return `<g transform="rotate(-12)">`
        + seat([[-58, 140], [60, 140], [50, 186], [0, 196], [-50, 186]])
        + leg({ bones: [[-28, 165], [-72, 226], [-44, 288]], widths: [50, 38, 30], foot: { at: [-44, 296], angle: 0.5, dir: -1 } })
        + leg({ bones: [[28, 165], [80, 212], [114, 270]], widths: [50, 38, 30], foot: { at: [118, 278], angle: 0.9, dir: 1 } })
        + torso({
          fill: [[-22, 12], [-70, 32], [-66, 70], [-74, 168], [-30, 158], [10, 170], [70, 156], [68, 72], [72, 36], [26, 10]],
          sides: [[[-64, 66], [-66, 120], [-76, 168]], [[67, 68], [66, 118], [72, 156]], [[-22, 13], [-48, 22], [-70, 32]], [[26, 11], [52, 22], [73, 36]]],
          hem: [[-76, 168], [-32, 156], [10, 170], [70, 156]],
          shadow: [[58, 72], [58, 116], [62, 154]],
          folds: [[[-50, 130], [-30, 150]], [[30, 100], [44, 140]], [[0, 120], [8, 158]]],
        })
        + arm({ bones: [[-66, 40], [-118, -6], [-128, -70]], widths: [28, 23, 18], sleeve: 0.32 })
        + arm({ bones: [[70, 40], [122, 10], [152, -46]], widths: [28, 23, 18], sleeve: 0.32, inkSide: "right" })
        + head({ rot: 6 }) + collar()
        + `</g>`;
    },
    landing() {
      return seat([[-60, 146], [62, 146], [54, 196], [0, 206], [-52, 196]])
        + leg({ bones: [[-34, 170], [-98, 226], [-80, 296]], widths: [52, 40, 31], foot: { at: [-82, 305], angle: 0, dir: -1 } })
        + leg({ bones: [[34, 170], [98, 226], [82, 296]], widths: [52, 40, 31], foot: { at: [84, 305], angle: 0, dir: 1 } })
        + torso({
          fill: [[-22, 12], [-74, 34], [-66, 70], [-64, 168], [0, 176], [66, 168], [68, 72], [76, 36], [26, 10]],
          sides: [[[-65, 66], [-62, 120], [-64, 168]], [[67, 68], [65, 120], [66, 168]], [[-22, 13], [-50, 22], [-74, 34]], [[26, 11], [54, 22], [77, 36]]],
          hem: [[-64, 168], [-20, 176], [30, 175], [66, 168]],
          shadow: [[58, 72], [56, 120], [56, 164]],
          folds: [[[-36, 140], [-14, 160]], [[30, 132], [42, 158]]],
        })
        + arm({ bones: [[-70, 42], [-128, 80], [-180, 62]], widths: [28, 23, 18], sleeve: 0.32 })
        + arm({ bones: [[74, 42], [132, 86], [178, 112]], widths: [28, 23, 18], sleeve: 0.32, inkSide: "right" })
        + head({ y: 6, rot: -2 }) + collar()
        + `<g class="dust">${group("ink-edge", k([[-120, 312], [-150, 304], [-176, 306]], 3, { land: 0.2, pool: 0.6 })
          + k([[120, 312], [152, 303], [180, 307]], 3, { land: 0.2, pool: 0.6 }))}</g>`
        + group("ink-dry", k([[-220, 318], [-60, 314], [80, 317], [230, 313]], 8, { land: 0.15, pool: 0.5 }))
        + group("ink-edge", k([[-190, 330], [-40, 327], [120, 331]], 2.6, { land: 0.1, pool: 0.4 }) + k([[-60, 340], [60, 338], [170, 341]], 2, { land: 0.1, pool: 0.4 }));
    },
  };

  for (const svg of document.querySelectorAll("svg[data-pose]")) {
    const draw = POSES[svg.dataset.pose];
    if (!draw) throw new Error(`hours-character: no pose named "${svg.dataset.pose}"`);
    svg.innerHTML = draw();
  }
})();
