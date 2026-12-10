/* The miniature: a cloud-security plant. Bugs go in at the dish, locks come out
   at the cloud, and every one stops at the owner's desk. Loaded only by this theme, after first paint (Ride.tsx).

   Everything is built from vertex-coloured parts merged into a handful of draw
   calls, lit by one sun, and photographed through a tilt-shift lens: a two-pass
   blur that grows away from a narrow band of focus. There is no tone mapping, so
   the background is exactly the page's own paper colour and the canvas has no
   visible edge. All motion comes from sim.ts and from the scroll position. */

import {
  BoxGeometry, CanvasTexture, Color, ConeGeometry, DirectionalLight, DoubleSide,
  Group, HalfFloatType, HemisphereLight, IcosahedronGeometry, InstancedMesh, Mesh,
  MeshBasicMaterial, MeshStandardMaterial, Object3D, OrthographicCamera, PCFShadowMap, PerspectiveCamera, PlaneGeometry,
  Scene, ShadowMaterial, ShaderMaterial, SphereGeometry, SRGBColorSpace, Texture, TorusGeometry, Vector2, Vector3,
  WebGLRenderer, WebGLRenderTarget, MathUtils, type Material,
} from "three";
import { CylinderGeometry } from "three";
import { Kit } from "@/components/layouts/_shared/kit";
import { ASIDE_FOR, STATIONS, step, type Sim, type StationId } from "./sim";

/* ── Palette ─────────────────────────────────────────────────────────────── */
const C = {
  floor: "#f7f0e0", edge: "#c98a4b", powder: "#9dcbe0", powderDeep: "#5d9cba", white: "#fffaf0", navy: "#24325f",
  belt: "#39425f", tomato: "#dc4429", wood: "#c58a4d", woodDark: "#8d5a2c", leaf: "#5f9770", leafDark: "#47795b",
  pink: "#f0a992", steel: "#b9c2cb", card: "#d9a860", skin: "#b97f57", yellow: "#efb52f", brick: ["#c4684a", "#b65a3e", "#d0795a", "#a94f37"], bug: "#c9301f",
};

/* Where each thing stands along the line (x). Belts run between the stations. */
const X = { source: -23.4, belt: [-21, -11, 2, 15], triage: -12.5, analysis: 0, review: 13, out: 24.6 };
const STATION_X: Record<StationId, number> = { triage: X.triage, analysis: X.analysis, review: X.review };
const DECK = 0.95; // belt height
const OFFSETS: Record<StationId, number[]> = { triage: [0, -1.5, 1.5], analysis: [0, -3, 3], review: [0, -3.7, 3.7] };

function person(k: Kit, x: number, z: number, shirt: string, y = 0) {
  k.cyl(0.3, 0.62, C.navy, { x, y, z }, 0.26, 14).cyl(0.33, 0.62, shirt, { x, y: y + 0.6, z }, 0.22, 14).ball(0.25, C.skin, { x, y: y + 1.44, z });
  k.add(new SphereGeometry(0.262, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), "#2a2320", { x, y: y + 1.47, z: z - 0.02 });
}
function tree(k: Kit, x: number, z: number, s: number, kind: number) {
  k.cyl(0.14 * s, 0.9 * s, C.woodDark, { x, z }, 0.1 * s, 8);
  if (kind) k.add(new ConeGeometry(0.95 * s, 2.5 * s, 14), C.leafDark, { x, y: 1.9 * s, z }).add(new ConeGeometry(0.7 * s, 1.7 * s, 14), C.leaf, { x, y: 2.9 * s, z });
  else k.add(new IcosahedronGeometry(1.05 * s, 2), C.leaf, { x, y: 1.7 * s, z }).add(new IcosahedronGeometry(0.7 * s, 2), C.leafDark, { x: x + 0.55 * s, y: 1.35 * s, z: z + 0.35 * s });
}
function crates(k: Kit, x: number, z: number, n: number) {
  k.box(1.7, 0.16, 1.3, C.woodDark, { x, z }, 0.02);
  for (let i = 0; i < n; i++) k.box(0.74, 0.62, 0.56, i % 3 ? C.card : C.pink, { x: x - 0.4 + (i % 2) * 0.8, y: 0.16 + Math.floor(i / 4) * 0.63, z: z - 0.3 + (Math.floor(i / 2) % 2) * 0.6 }, 0.03);
}
/** A padlock, its bottom at y: what the line makes. */
function padlock(k: Kit, x: number, y: number, z: number, s: number, body: string, bar: string, hole: string, ry = 0) {
  const at = (dx: number, dy: number, dz: number, more: object = {}) => ({ x: x + (dx * Math.cos(ry) + dz * Math.sin(ry)) * s, y: y + dy * s, z: z + (dz * Math.cos(ry) - dx * Math.sin(ry)) * s, ry, ...more });
  k.box(1.5 * s, 1.15 * s, 0.6 * s, body, at(0, 0, 0), 0.14 * s);
  k.add(new TorusGeometry(0.46 * s, 0.13 * s, 12, 24, Math.PI), bar, at(0, 1.35, 0));
  for (const d of [-0.46, 0.46]) k.cyl(0.13 * s, 0.34 * s, bar, at(d, 1.05, 0), 0.13 * s, 12);
  k.box(0.14 * s, 0.4 * s, 0.06 * s, hole, at(0, 0.28, 0.3), 0).add(new SphereGeometry(0.14 * s, 12, 10), hole, at(0, 0.68, 0.27));
}
/** A bug: what goes in. Its belly at y. */
function bug(k: Kit, x: number, y: number, z: number, s: number) {
  const body = new SphereGeometry(0.3 * s, 14, 10);
  body.scale(1.25, 0.62, 0.95);
  k.add(body, C.bug, { x, y: y + 0.14 * s, z }).add(new SphereGeometry(0.15 * s, 10, 8), "#2a2320", { x: x + 0.36 * s, y: y + 0.14 * s, z });
  k.box(0.6 * s, 0.03 * s, 0.03 * s, "#2a2320", { x: x - 0.03 * s, y: y + 0.31 * s, z }, 0);
  for (const dx of [-0.2, 0.02, 0.24]) for (const side of [-1, 1]) k.box(0.04 * s, 0.04 * s, 0.26 * s, "#2a2320", { x: x + dx * s, y: y + 0.05 * s, z: z + side * 0.34 * s, rx: side * 0.35 }, 0);
}
/** The cloud. */
function cloud(k: Kit, x: number, y: number, z: number, s: number) {
  for (const [dx, dy, dz, r] of [[0, 0.35, 0, 1.25], [-1.35, 0, 0.1, 0.95], [1.4, 0.02, -0.1, 0.98], [-0.6, 0.75, -0.3, 0.9], [0.75, 0.62, 0.25, 0.85], [-2.2, -0.3, 0, 0.6], [2.25, -0.3, 0, 0.62], [0, -0.15, 0.6, 0.9]]) k.add(new SphereGeometry(r * s, 24, 18), C.white, { x: x + dx * s, y: y + dy * s, z: z + dz * s });
}
/** A server cabinet with its front to the visitor. Its lights are drawn apart. */
const CABINETS: [number, number][] = [];
for (let b = 0; b < 5; b++) for (let i = 0; i < 2; i++) CABINETS.push([-23 + b * 4.6 + i * 1.75, -8.6]);
CABINETS.push([X.source - 2.2, 0], [X.source - 0.3, 0]);
const CAB = { h: 3.1, w: 1.6, d: 1.5, rows: 7 };
function cabinet(k: Kit, x: number, z: number, i: number) {
  k.box(CAB.w, CAB.h, CAB.d, i % 2 ? C.powder : "#abd6e8", { x, z }, 0.08).box(CAB.w + 0.1, 0.18, CAB.d + 0.1, C.navy, { x, y: CAB.h, z }, 0.05);
  k.box(CAB.w - 0.3, CAB.h - 0.4, 0.06, C.navy, { x, y: 0.2, z: z + CAB.d / 2 }, 0.02);
  for (let r = 0; r < CAB.rows; r++) k.box(CAB.w - 0.42, 0.26, 0.06, "#33437a", { x, y: 0.3 + r * 0.36, z: z + CAB.d / 2 + 0.03 }, 0.02);
}
/** A security camera on a post, looking down the line. */
function camera(k: Kit, x: number, z: number, ry: number) {
  k.cyl(0.08, 3.4, C.navy, { x, z }).box(0.5, 0.34, 1, C.white, { x, y: 3.4, z, ry, rx: 0 }, 0.08).cyl(0.02, 0.02, C.navy, { x, y: 3.4, z });
  k.add(new SphereGeometry(0.15, 12, 10), C.tomato, { x: x + Math.sin(ry) * 0.5, y: 3.57, z: z + Math.cos(ry) * 0.5 });
}

/* ── Static world ────────────────────────────────────────────────────────── */
function world(k: Kit) {
  /* The base: a slab of floor on a wooden plinth, with a yard at each end. */
  k.box(66, 0.5, 27, C.edge, { x: 1, y: -1.0, z: -2 }, 0.2).box(65.4, 0.5, 26.4, C.floor, { x: 1, y: -0.5, z: -2 }, 0.2);
  /* Walkway in front of the line, and the painted bay for each station. */
  k.box(60, 0.03, 1.5, "#e9dcc0", { x: 1, z: 7 }, 0);
  for (let i = 0; i < 30; i++) k.box(0.9, 0.04, 0.1, C.white, { x: -28 + i * 2, z: 7 }, 0);

  /* The conveyor: one frame the length of the line. */
  k.box(44.6, 0.34, 1.5, C.powderDeep, { x: 1.2, y: DECK - 0.36 }, 0.05).box(44.6, 0.06, 1.16, C.belt, { x: 1.2, y: DECK - 0.04 }, 0);
  for (let i = 0; i < 89; i++) k.roll(0.075, 1.1, "#525d80", { x: -20.8 + i * 0.5, y: DECK, z: 0 }, 8);
  for (let i = 0; i < 19; i++) for (const z of [-0.55, 0.55]) k.box(0.16, DECK - 0.36, 0.16, C.navy, { x: -20.4 + i * 2.4, z }, 0.02);

  /* Bulletins: a dish that listens, and two cabinets it feeds. */
  CABINETS.forEach(([x, z], i) => cabinet(k, x, z, i));
  k.box(4.3, 0.4, 2.6, C.white, { x: X.source - 1.1, z: 0, y: -0.02 }, 0.06).box(1.4, 1.9, 1.7, C.powder, { x: X.source + 1.5, z: 0 }, 0.14).box(1.5, 0.2, 1.8, C.navy, { x: X.source + 1.5, y: 1.9 }, 0.06);
  {
    const x = X.source - 0.4, tilt = 0.95, up = Math.cos(tilt), out = Math.sin(tilt);
    const at = (d: number) => ({ x, y: 5 + d * up, z: -0.7 + d * out, rx: tilt });
    k.cyl(0.22, 1.9, C.navy, { x, y: 3.2, z: -0.9 });
    k.add(new CylinderGeometry(2, 0.4, 0.9, 40), C.white, at(0)).add(new CylinderGeometry(1.8, 0.5, 0.06, 40), "#e3eef2", at(0.44)).add(new TorusGeometry(1.95, 0.07, 8, 48), C.navy, { ...at(0.45), rx: tilt + Math.PI / 2 });
    k.add(new CylinderGeometry(0.06, 0.06, 1.5, 8), C.navy, at(1.1)).ball(0.26, C.tomato, at(1.9));
  }

  /* The set-aside tray under triage. */
  k.box(3, 0.9, 2, C.wood, { x: X.triage, z: 3.6 }, 0.08).box(2.7, 0.1, 1.7, C.woodDark, { x: X.triage, y: 0.84, z: 3.6 }, 0.02);
  for (let i = 0; i < 9; i++) k.box(0.85, 0.07, 0.6, i % 2 ? "#f1ead9" : C.white, { x: X.triage - 0.75 + (i % 3) * 0.7, y: 0.95 + Math.floor(i / 3) * 0.08, z: 3.4 + ((i * 7) % 5) * 0.1, ry: ((i * 13) % 7) * 0.2 - 0.6 }, 0.01);
  k.box(1.5, 0.08, 1.9, C.powder, { x: X.triage, y: 1.02, z: 1.6, rx: 0.08 }, 0.02);

  /* Behind the line: the firewall, open where the owner stands. */
  for (let row = 0; row < 6; row++) for (let i = 0; i < 14; i++) {
    const x = -26.4 + i * 2.06 + (row % 2) * 1.03;
    if (row === 5 && i % 2) continue; // battlements
    k.box(1.98, 0.86, 1.3, C.brick[(i * 7 + row * 5) % 4], { x, y: row * 0.92, z: -11.8 }, 0.06);
  }
  k.box(29.6, 5.4, 0.9, "#e9c8a4", { x: -12.4, z: -11.9, y: -0.2 }, 0);

  /* The cloud the line protects, under lock. */
  cloud(k, 25.6, 6.2, -5.2, 1.9);
  for (const dx of [-1.6, 1.6]) k.cyl(0.1, 4.6, C.navy, { x: 25.6 + dx, z: -5.2 });
  k.cyl(2.6, 0.2, C.powder, { x: 25.6, z: -5.2 }, 2.6, 40);
  padlock(k, 25.6, 4.5, -2.6, 1.15, C.yellow, C.navy, C.navy);
  camera(k, -17.6, -4, 0.6); camera(k, 6.6, -4.6, -0.5);

  /* Greenery, crates and people: an empty floor reads as a render. */
  const trees: [number, number, number, number][] = [[-31, -6.5, 1.25, 0], [-30.5, 9.4, 1, 1], [20.5, -11.5, 1.5, 0], [24, -12.6, 1.2, 1], [27.5, -10.5, 1.6, 0], [31, -12, 1.3, 1], [32, 5, 1.2, 0], [30.5, 8.8, 1, 1], [8, -13.2, 1.3, 1], [33, -6, 1, 0], [-18, 10, 0.8, 0], [3, 10.2, 0.8, 1], [17, 10.2, 0.9, 0], [-31.5, -2, 1.1, 1], [-8, 10.3, 0.7, 1]];
  trees.forEach((t) => tree(k, ...t));
  crates(k, -17, 4.2, 7); crates(k, -6, 4.6, 5); crates(k, 7.6, 5.4, 8); crates(k, 18.6, 5.4, 6); crates(k, -7.5, -5.4, 6); crates(k, 6.5, -5.8, 4); crates(k, 21.5, -5, 8); crates(k, 29.5, -2.5, 6);
  const people: [number, number, string][] = [[-28.5, 4.2, C.tomato], [-18.4, -2.4, C.yellow], [-9.6, -2.6, C.white], [-8, 7, C.powderDeep], [-3.5, 3, C.pink], [4.9, 3, C.yellow], [5, 7.1, C.tomato], [7.6, 2.9, C.white], [18, -2.6, C.powderDeep], [20.8, -2.8, C.yellow], [-21, 7.2, C.white], [23, 7, C.pink], [27.4, 2.6, C.tomato], [16.5, 8.4, C.yellow]];
  people.forEach(([x, z, s]) => person(k, x, z, s));
  /* A forklift and a little truck. */
  const fork = (x: number, z: number) => k.box(1.5, 0.7, 1, C.yellow, { x, y: 0.25, z }, 0.14).box(0.5, 0.5, 0.9, C.navy, { x: x - 0.5, y: 0.9, z }).box(1, 0.08, 1, C.navy, { x: x - 0.1, y: 1.85, z }, 0.02).box(0.08, 1, 0.08, C.navy, { x: x + 0.35, y: 0.9, z: z + 0.42 }, 0).box(0.08, 1, 0.08, C.navy, { x: x + 0.35, y: 0.9, z: z - 0.42 }, 0).box(0.12, 2, 0.8, C.navy, { x: x + 0.85, y: 0.1, z }, 0.02).box(1, 0.08, 0.7, C.steel, { x: x + 1.35, y: 0.2, z }, 0).box(0.8, 0.6, 0.8, C.card, { x: x + 1.4, y: 0.28, z }, 0.03).roll(0.28, 1.1, C.belt, { x: x + 0.5, y: 0.28, z }).roll(0.28, 1.1, C.belt, { x: x - 0.5, y: 0.28, z });
  fork(3.4, 5.6); fork(-13.5, -5.6);
  k.box(4.2, 2.5, 2.4, C.white, { x: 30.6, y: 0.5, z: 1.6 }, 0.15).box(1.8, 1.9, 2.2, C.tomato, { x: 27.4 + 6.3, y: 0.5, z: 1.6 }, 0.25);
  for (const x of [29.4, 31.8, 33.8]) k.roll(0.5, 2.5, C.belt, { x, y: 0.5, z: 1.6 });

  /* The review corner: a rug, his desk's plinth and two planters. */
  k.cyl(5.2, 0.06, C.pink, { x: X.review, z: -4.2 }, 5.2, 48).cyl(4.7, 0.08, "#f8cdbd", { x: X.review, z: -4.2 }, 4.7, 48);
  k.box(5.4, 0.5, 1.2, C.wood, { x: X.review, y: 0.06, z: -5.3 }, 0.1);
  for (const dx of [-5.6, 5.6]) { k.cyl(0.5, 0.8, C.tomato, { x: X.review + dx, z: -6.6 }, 0.62); k.add(new IcosahedronGeometry(0.85, 2), C.leaf, { x: X.review + dx, y: 1.5, z: -6.6 }); }
}

/* ── Units: the machines a visitor can add ───────────────────────────────── */
interface Unit { group: Group; live: Object3D; glow?: Mesh }

function unit(id: StationId, n: number, mat: Material): Unit {
  const group = new Group();
  const k = new Kit();
  const live = new Group();
  const lk = new Kit();
  let glow: Mesh | undefined;
  if (id === "triage") {
    for (const z of [-1.05, 1.05]) k.box(0.95, 2.3, 0.4, C.white, { z }, 0.12);
    k.box(1.1, 0.7, 2.6, C.powder, { y: 2 }, 0.16).box(1.14, 0.14, 2.64, C.navy, { y: 2.2 }, 0.04);
    k.box(0.9, 0.5, 0.06, C.navy, { y: 2.12, z: 1.33 }, 0.02).cyl(0.06, 0.6, C.navy, { y: 2.7 }).ball(0.16, C.tomato, { y: 3.35 });
    lk.box(0.1, 0.95, 1.5, C.tomato, { y: -0.95 }, 0.03);
    live.position.set(0.3, 1.98, 0);
    glow = new Mesh(new BoxGeometry(0.05, 1.02, 1.64), new MeshBasicMaterial({ color: "#ff5a3c", transparent: true, opacity: 0.55, depthWrite: false }));
    glow.position.set(-0.2, 1.48, 0);
    group.add(glow);
  } else if (id === "analysis") {
    k.box(2.6, 3.6, 2.6, C.powder, { z: -2.9 }, 0.22).box(2.75, 0.35, 2.75, C.navy, { y: 3.6, z: -2.9 }, 0.1).box(2.68, 0.3, 2.68, C.white, { y: 0.2, z: -2.9 }, 0.08);
    k.box(1.5, 0.9, 0.5, C.navy, { y: 0.75, z: -1.45 }, 0.08).box(1.8, 0.18, 1, C.white, { y: DECK - 0.22, z: -1.05 }, 0.05);
    k.box(1.9, 1.15, 0.14, C.navy, { y: 2.1, z: -1.6 }, 0.08);
    for (let i = 0; i < 3; i++) k.cyl(0.2, 0.9, C.white, { x: -0.8 + i * 0.8, y: 3.9, z: -3.4 }, 0.14);
    for (const x of [-1.32, 1.32]) for (let i = 0; i < 4; i++) k.box(0.06, 0.12, 1.5, C.powderDeep, { x, y: 1.1 + i * 0.4, z: -2.9 }, 0);
    glow = new Mesh(new PlaneGeometry(1.66, 0.92), new MeshBasicMaterial({ color: "#fff1ad" }));
    glow.position.set(0, 2.68, -1.515);
    group.add(glow);
    lk.add(new TorusGeometry(0.52, 0.15, 10, 10), C.navy).add(new TorusGeometry(0.3, 0.09, 8, 20), C.tomato);
    for (let i = 0; i < 8; i++) lk.box(0.17, 0.2, 0.26, C.navy, { x: Math.cos((i * Math.PI) / 4) * 0.68, y: Math.sin((i * Math.PI) / 4) * 0.68 - 0.1, rz: (i * Math.PI) / 4 }, 0.02);
    live.position.set(0, 2.7, -1.46);
    live.scale.setScalar(0.52);
  } else {
    k.box(3, 0.2, 1.7, C.wood, { y: 1.15, z: -2.7 }, 0.06);
    for (const x of [-1.35, 1.35]) for (const z of [-3.4, -2]) k.box(0.18, 1.2, 0.18, C.woodDark, { x, z }, 0.02);
    k.box(0.9, 0.85, 1.4, C.wood, { x: 0.95, y: 0.3, z: -2.7 }, 0.04);
    k.cyl(0.22, 0.08, C.navy, { x: -1.15, y: 1.35, z: -3.1 }).cyl(0.05, 1.1, C.navy, { x: -1.15, y: 1.35, z: -3.1 }).add(new ConeGeometry(0.42, 0.5, 20, 1), C.tomato, { x: -1.0, y: 2.5, z: -2.95, rz: 0.25 });
    padlock(k, 0.95, 1.35, -2.9, 0.5, C.yellow, C.navy, C.navy, -0.2); padlock(k, 1.25, 1.35, -2.35, 0.34, C.tomato, C.navy, C.white, 0.3);
    k.box(1.2, 0.1, 1.5, C.powder, { y: DECK - 0.02, z: -1.25, rx: -0.2 }, 0.02);
    if (n > 0) { person(k, 0, -4.4, n === 1 ? C.yellow : C.powderDeep, 0.25); k.box(1.2, 0.3, 1, C.wood, { z: -4.4 }, 0.05); }
    /* The stamp. */
    lk.cyl(0.3, 0.16, C.tomato, {}).cyl(0.1, 0.5, C.woodDark, { y: 0.16 }).ball(0.18, C.wood, { y: 0.72 });
    live.position.set(0, 2.1, -2.6);
  }
  group.add(k.mesh(mat));
  live.add(lk.mesh(mat));
  group.add(live);
  group.position.set(STATION_X[id] + OFFSETS[id][n], 0, 0);
  return { group, live, glow };
}

const seat = (id: StationId, n: number, v: Vector3): Vector3 => {
  const x = STATION_X[id] + OFFSETS[id][n];
  if (id === "triage") return v.set(x, DECK + 0.12, 0);
  if (id === "analysis") return v.set(x, DECK + 0.1, -1.15);
  return v.set(x - 0.1, 1.4, -2.6);
};

/* ── Textures ────────────────────────────────────────────────────────────── */
function plate(text: string, font: string): { tex: CanvasTexture; w: number } {
  const c = document.createElement("canvas");
  const x = c.getContext("2d")!;
  const f = `400 120px ${font}`;
  x.font = f;
  c.width = Math.ceil(x.measureText(text).width) + 24;
  c.height = 170;
  x.font = f;
  x.fillStyle = "#24325f";
  x.textBaseline = "middle";
  x.fillText(text, 12, 88);
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 8;
  return { tex, w: c.width / c.height };
}

/** The cutout printed on card: the photo with a white die-cut border. */
function standeeTexture(img: HTMLImageElement): CanvasTexture {
  const pad = 26;
  const c = document.createElement("canvas");
  c.width = img.naturalWidth + pad * 2;
  c.height = img.naturalHeight + pad;
  const x = c.getContext("2d")!;
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    x.drawImage(img, pad + Math.cos(a) * 17, pad + Math.sin(a) * 17);
  }
  x.globalCompositeOperation = "source-in";
  x.fillStyle = "#fffdf7";
  x.fillRect(0, 0, c.width, c.height);
  x.globalCompositeOperation = "source-over";
  x.drawImage(img, pad, pad);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/* ── The lens ────────────────────────────────────────────────────────────── */
const LENS_VERT = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
const LENS_FRAG = `
  uniform sampler2D src; uniform vec2 dir; uniform float focus, band, amount;
  varying vec2 vUv;
  float coc(float y){ float k = clamp((abs(y - focus) - band) / 0.5, 0.0, 1.0); return k * sqrt(k) * amount; }
  void main(){
    float c = coc(vUv.y);
    vec4 sum = vec4(0.0); float ws = 0.0;
    for (int i = -9; i <= 9; i++) {
      float f = float(i) / 9.0;
      vec2 uv = vUv + dir * f * c;
      float w = exp(-f * f * 2.0) * clamp(coc(uv.y) / max(c, 0.0001), 0.15, 1.0);
      sum += texture2D(src, uv) * w; ws += w;
    }
    gl_FragColor = vec4((sum / ws).rgb, 1.0);
    #ifdef FINAL
      #include <colorspace_fragment>
    #endif
  }`;

/* ── Camera ──────────────────────────────────────────────────────────────── */
/* One shot per stop. az and el in degrees around the target; fx, fy is where the
   target sits in the frame, so it clears the card; focus is the sharp band. */
interface Shot { x: number; y: number; z: number; az: number; el: number; d: number; fx: number; fy: number; focus: number; band: number; blur: number }
const shot = (x: number, y: number, z: number, az: number, el: number, d: number, fx: number, fy: number, focus = 0.48, band = 0.12, blur = 1): Shot => ({ x, y, z, az, el, d, fx, fy, focus, band, blur });
const WIDE: Shot[] = [
  shot(13, 4.2, -4, 31, 9, 38, 0.73, 0.665, 0.34, 0.24, 0.9),
  shot(-23, 1.6, 0, 20, 19, 33, 0.68, 0.52),
  shot(-12.5, 1.4, 0.6, 24, 25, 27, 0.66, 0.52),
  shot(0, 1.8, -1, -22, 21, 31, 0.66, 0.52),
  shot(13, 3.9, -3.2, -14, 11, 33, 0.67, 0.5, 0.5, 0.22),
  shot(5.4, 1.4, -1.5, 40, 30, 116, 0.69, 0.5, 0.5, 0.14, 0.8),
];
const TALL: Shot[] = [
  shot(13, 3.6, -4, 24, 14, 64, 0.5, 0.72, 0.28, 0.22, 0.9),
  shot(-21.5, 1.6, 0, -24, 23, 58, 0.5, 0.33, 0.64),
  shot(-12.5, 1.4, 0.6, 24, 27, 52, 0.5, 0.34, 0.64),
  shot(0, 1.8, -1, -22, 23, 58, 0.5, 0.34, 0.64),
  shot(13, 3.9, -3.2, -12, 12, 62, 0.5, 0.36, 0.62, 0.22),
  shot(6.5, 0.4, -1.5, 58, 24, 124, 0.5, 0.21, 0.78, 0.14, 0.8),
];
const KEYS = Object.keys(WIDE[0]) as (keyof Shot)[];

/* ── The scene ───────────────────────────────────────────────────────────── */
export interface Miniature {
  /** Scroll position as a stop number: 0 the hero, 5 the whole line. */
  scrollTo(stop: number, jump?: boolean): void;
  setBottleneck(id: StationId): void;
  resize(): void;
  play(on: boolean): void;
  dispose(): void;
  /** Draws n frames now, for the stills. */
  settle(n: number): void;
}

export function createMiniature(o: { canvas: HTMLCanvasElement; sim: Sim; paper: string; font: string; plates: string[]; photo: HTMLImageElement; onFrame: () => void; onLost: () => void }): Miniature {
  const { canvas, sim } = o;
  const small = Math.min(window.innerWidth, window.innerHeight) < 640;
  const renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const ratio = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.75);
  renderer.setPixelRatio(ratio);

  const scene = new Scene();
  scene.background = new Color(o.paper);
  const camera = new PerspectiveCamera(20, 1, 1, 300);
  const sun = new DirectionalLight("#fff0d2", 2.35);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 2048 : 4096);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.05;
  sun.shadow.radius = 3;
  scene.add(sun, sun.target, new HemisphereLight("#eef4ff", "#f3dcae", 1.7));
  /* A soft fill from the right, so the shaded sides keep their colour. */
  const fill = new DirectionalLight("#dfeaff", 0.75);
  fill.position.set(40, 22, 50);
  scene.add(fill);
  const SUN = new Vector3(-0.62, 1, 0.5).normalize();

  const mat = new MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0 });
  const built = new Kit();
  world(built);
  scene.add(built.mesh(mat));
  const table = new Mesh(new PlaneGeometry(400, 400), new ShadowMaterial({ color: "#6b4208", opacity: 0.3 }));
  table.rotation.x = -Math.PI / 2;
  table.position.y = -1.01;
  table.receiveShadow = true;
  scene.add(table);

  /* Names painted on the floor in front of each station. */
  const spots = [X.source + 0.6, X.triage, X.analysis, X.review, 22.4];
  o.plates.forEach((text, i) => {
    const { tex, w } = plate(text, o.font);
    const h = 1.35;
    const m = new Mesh(new PlaneGeometry(h * w, h), new MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(spots[i], 0.02, i === 1 ? 5.6 : 2.5);
    scene.add(m);
  });

  /* The owner, as a die-cut standee behind the review desk. */
  const photo = standeeTexture(o.photo);
  const H = 7.4;
  const W = (H * photo.image.width) / photo.image.height;
  const face = new Mesh(new PlaneGeometry(W, H), new MeshBasicMaterial({ map: photo, alphaTest: 0.5, side: DoubleSide }));
  face.castShadow = true;
  face.position.set(X.review, H / 2 - 0.05, -5.25);
  face.rotation.y = 0.1;
  scene.add(face);

  /* The wall's own name, in paint. */
  {
    const { tex, w } = plate("FIREWALL", o.font);
    const m = new Mesh(new PlaneGeometry(2.4 * w, 2.4), new MeshBasicMaterial({ map: tex, color: "#fff3df", transparent: true, depthWrite: false }));
    (m.material as MeshBasicMaterial).onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace("#include <map_fragment>", "#include <map_fragment>\n diffuseColor.rgb = vec3(1.0, 0.93, 0.8);"); };
    m.position.set(-8.4, 3.5, -11.1);
    scene.add(m);
  }

  /* The cabinets' lights. */
  const LEDS = CABINETS.length * CAB.rows * 4;
  const leds = new InstancedMesh(new BoxGeometry(0.09, 0.09, 0.05), new MeshBasicMaterial({ color: "#ffffff" }), LEDS);
  leds.frustumCulled = false;
  const lamp = new Object3D();
  CABINETS.forEach(([x, z], c) => { for (let r = 0; r < CAB.rows; r++) for (let i = 0; i < 4; i++) { lamp.position.set(x - 0.42 + i * 0.16, 0.43 + r * 0.36, z + CAB.d / 2 + 0.08); lamp.updateMatrix(); leds.setMatrixAt((c * CAB.rows + r) * 4 + i, lamp.matrix); } });
  const LIT = ["#7dffb2", "#7dffb2", "#ffd45c", "#5a6fb5", "#ff6b52"].map((c) => new Color(c));
  for (let i = 0; i < LEDS; i++) leds.setColorAt(i, LIT[(i * 7) % 4]);
  scene.add(leds);
  let ledDue = 0;
  const blink = (dt: number) => {
    ledDue -= dt;
    if (ledDue > 0) return;
    ledDue = 0.12;
    for (let n = 0; n < 14; n++) leds.setColorAt(Math.floor(Math.random() * LEDS), LIT[Math.floor(Math.random() * 5)]);
    leds.instanceColor!.needsUpdate = true;
  };

  /* Machines, up to three at each station; the ones in use stand up from the floor. */
  const units = {} as Record<StationId, Unit[]>;
  for (const id of STATIONS) {
    units[id] = OFFSETS[id].map((_, n) => unit(id, n, mat));
    units[id].forEach((u, n) => {
      u.group.scale.setScalar(n < sim.stations[STATIONS.indexOf(id)].slots.length ? 1 : 0.0001);
      scene.add(u.group);
    });
  }

  /* The bottleneck: a tomato frame painted round the station, and a flag. */
  const ringKit = new Kit();
  for (const z of [-7.2, 1.7]) ringKit.box(11.4, 0.06, 0.26, C.tomato, { z }, 0.02);
  for (const x of [-5.57, 5.57]) ringKit.box(0.26, 0.06, 9.16, C.tomato, { x, z: -2.75 }, 0.02);
  ringKit.cyl(0.09, 4.4, C.navy, { x: -5.57, z: -7.2 }).box(1.9, 1.1, 0.08, C.tomato, { x: -4.6, y: 3.3, z: -7.2 }, 0.02);
  const ring = ringKit.mesh(mat);
  let ringTo: number = X.review;
  ring.position.x = ringTo;
  scene.add(ring);

  /* What travels: a sheet, a folder, a draft, a reviewed draft. */
  const shapes = [
    /* A bulletin with a bug on it, the bug in a case, a draft, a lock. */
    (() => { const k = new Kit().box(0.96, 0.08, 0.72, C.white, {}, 0.02); bug(k, -0.04, 0.08, 0, 0.95); return k; })(),
    (() => { const k = new Kit().box(0.96, 0.16, 0.76, C.yellow, {}, 0.04); bug(k, -0.04, 0.16, 0, 0.8); for (const x of [-0.42, 0.42]) for (const z of [-0.32, 0.32]) k.cyl(0.04, 0.5, C.navy, { x, y: 0.16, z }, 0.04, 8); return k.box(0.96, 0.06, 0.76, C.yellow, { y: 0.64 }, 0.02); })(),
    (() => { const k = new Kit(); padlock(k, 0, 0, 0, 0.52, C.white, C.steel, C.tomato); return k.box(0.5, 0.08, 0.36, C.tomato, { y: 0.58 }, 0.01); })(),
    (() => { const k = new Kit(); padlock(k, 0, 0, 0, 0.56, C.yellow, C.navy, C.navy); return k; })(),
  ].map((k) => k.geo());
  const MAX = 40;
  const pools = shapes.map((g) => {
    const m = new InstancedMesh(g, mat, MAX);
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    scene.add(m);
    return m;
  });
  /* The cart of reviewed drafts at the end of the line. */
  const cartKit = new Kit().box(3.4, 0.16, 2.2, C.wood, { y: 0.45 }, 0.04).box(0.12, 1.4, 2.2, C.navy, { x: 1.7, y: 0.45 }, 0.03);
  for (const x of [-1.2, 1.2]) for (const z of [-0.95, 0.95]) cartKit.roll(0.26, 0.16, C.belt, { x, y: 0.26, z });
  const cart = cartKit.mesh(mat);
  cart.position.set(X.out, 0, 0);
  scene.add(cart);

  /* Drawn positions, eased toward where the simulation says each item is. */
  const seen = new Map<number, { p: Vector3; stage: number; tick: number }>();
  const dummy = new Object3D();
  const v = new Vector3();
  let tick = 0;
  let cartGo = -1;
  let cartLoad = sim.finished % 12;
  let lastFinished = sim.finished;

  function items(dt: number) {
    tick++;
    const n = [0, 0, 0, 0];
    const draw = (id: number, stage: number, target: Vector3, rate: number) => {
      let s = seen.get(id);
      if (!s) { s = { p: target.clone(), stage, tick }; seen.set(id, s); }
      s.tick = tick;
      s.p.lerp(target, 1 - Math.exp(-rate * dt));
      if (n[stage] >= MAX) return;
      dummy.position.copy(s.p);
      /* A hop on the way to a desk or a machine. */
      dummy.position.y += Math.min(0.5, Math.hypot(target.x - s.p.x, target.z - s.p.z) * 0.35) * (Math.abs(target.z - s.p.z) > 0.02 ? 1 : 0);
      dummy.rotation.y = ((id * 37) % 11) * 0.022 - 0.11;
      dummy.updateMatrix();
      pools[stage].setMatrixAt(n[stage]++, dummy.matrix);
    };
    sim.belts.forEach((belt, b) => belt.forEach((it) => draw(it.id, b, v.set(X.belt[b] + it.pos, DECK + 0.08, 0), 14)));
    sim.stations.forEach((st, s) => st.slots.forEach((sl, k) => { if (sl.item) draw(sl.item.id, sl.done ? s + 1 : s, seat(st.id, k, v), 7); }));
    sim.aside.forEach((a) => {
      const f = Math.min(1, a.age / ASIDE_FOR);
      draw(a.id, 0, v.set(X.triage + OFFSETS.triage[a.slot] * (1 - f), DECK + 0.15 + 0.1 * f, 3.5 * f), 12);
    });
    /* The cart fills with twelve, rolls off, and comes back empty. */
    if (sim.finished !== lastFinished) {
      cartLoad += sim.finished - lastFinished;
      lastFinished = sim.finished;
      if (cartLoad >= 12 && cartGo < 0) cartGo = 0;
    }
    if (cartGo >= 0) {
      cartGo += dt / 2.4;
      if (cartGo >= 0.5 && cartLoad >= 12) cartLoad = 0;
      if (cartGo >= 1) cartGo = -1;
    }
    cart.position.z = cartGo < 0 ? 0 : MathUtils.smootherstep(cartGo < 0.5 ? cartGo * 2 : 2 - cartGo * 2, 0, 1) * 9;
    for (let i = 0; i < Math.min(12, cartLoad); i++) {
      dummy.position.set(X.out - 1.05 + (i % 3) * 1.02, 0.62 + Math.floor(i / 6) * 0.37, cart.position.z - 0.4 + (Math.floor(i / 3) % 2) * 0.8);
      dummy.rotation.y = ((i * 5) % 3) * 0.04;
      dummy.updateMatrix();
      if (n[3] < MAX) pools[3].setMatrixAt(n[3]++, dummy.matrix);
    }
    pools.forEach((m, i) => { m.count = n[i]; m.instanceMatrix.needsUpdate = true; });
    for (const [id, s] of seen) if (s.tick !== tick) seen.delete(id);
  }

  function machines(t: number, dt: number) {
    sim.stations.forEach((st) => units[st.id].forEach((u, n) => {
      const sl = st.slots[n];
      const want = sl ? 1 : 0.0001;
      const s = MathUtils.damp(u.group.scale.x, want, 7, dt);
      u.group.scale.setScalar(s);
      u.group.visible = s > 0.02;
      const on = !!sl?.item && !sl.done;
      if (st.id === "triage") u.live.rotation.z = MathUtils.damp(u.live.rotation.z, on ? 0 : 1.35, 9, dt);
      else if (st.id === "analysis") { if (on) u.live.rotation.z -= dt * 1.8; }
      else u.live.position.y = on ? 2.15 + Math.max(0, Math.sin(t * 1.5 + n)) * 0.5 - (sl!.left < 0.35 ? 0.35 : 0) : MathUtils.damp(u.live.position.y, 2.6, 6, dt);
      if (u.glow) (u.glow.material as MeshBasicMaterial).color.set(st.id === "triage" ? "#ff5a3c" : on ? "#fff1ad" : "#7d8aa6");
      if (st.id === "triage" && u.glow) u.glow.scale.y = on ? 1 : 0.06;
    }));
    ring.position.x = MathUtils.damp(ring.position.x, ringTo, 3.2, dt);
    ring.position.y = 0.01 + Math.abs(ring.position.x - ringTo) * 0.02;
  }

  /* Lens passes. */
  const target = () => new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: small ? 2 : 4 });
  const rtA = target();
  const rtB = new WebGLRenderTarget(1, 1, { type: HalfFloatType });
  const lens = (final: boolean) => new ShaderMaterial({ uniforms: { src: { value: null as Texture | null }, dir: { value: new Vector2() }, focus: { value: 0.5 }, band: { value: 0.1 }, amount: { value: 0 } }, vertexShader: LENS_VERT, fragmentShader: LENS_FRAG, depthTest: false, depthWrite: false, defines: final ? { FINAL: "" } : {} });
  const passH = lens(false);
  const passV = lens(true);
  passH.uniforms.src.value = rtA.texture;
  passV.uniforms.src.value = rtB.texture;
  const quad = new Mesh(new PlaneGeometry(2, 2), passH);
  quad.frustumCulled = false;
  const post = new Scene();
  post.add(quad);
  const flat = new OrthographicCamera(-1, 1, 1, -1, 0, 1);

  let w = 1, h = 1;
  let stop = 0;
  let at = 0;
  const now = { ...WIDE[0] };

  function view() {
    const shots = w / h < 0.9 ? TALL : WIDE;
    const i = Math.min(shots.length - 2, Math.max(0, Math.floor(at)));
    const f = MathUtils.smoothstep(at - i, 0.12, 0.88);
    for (const key of KEYS) now[key] = MathUtils.lerp(shots[i][key], shots[i + 1][key], f);
    const az = MathUtils.degToRad(now.az);
    const el = MathUtils.degToRad(now.el);
    /* A short, wide window would crop the sides; a narrow one steps back. */
    const d = now.d * (w / h < 0.9 ? Math.max(1, 0.46 / (w / h)) : Math.max(1, 1.5 / (w / h)));
    camera.position.set(now.x + Math.sin(az) * Math.cos(el) * d, now.y + Math.sin(el) * d, now.z + Math.cos(az) * Math.cos(el) * d);
    camera.lookAt(now.x, now.y, now.z);
    camera.setViewOffset(w, h, (0.5 - now.fx) * w, (0.5 - now.fy) * h, w, h);
    const R = Math.min(40, d * 0.42);
    const c = sun.shadow.camera;
    c.left = c.bottom = -R; c.right = c.top = R; c.near = 1; c.far = 160;
    c.updateProjectionMatrix();
    /* Snap the shadow box so shadows do not swim as the camera moves. */
    const sx = Math.round(now.x * 2) / 2;
    sun.target.position.set(sx, 0, now.z);
    sun.position.copy(SUN).multiplyScalar(80).add(sun.target.position);
    for (const p of [passH, passV]) { p.uniforms.focus.value = now.focus; p.uniforms.band.value = now.band; }
    const a = 0.02 * now.blur;
    passH.uniforms.dir.value.set((a * h) / w, 0);
    passV.uniforms.dir.value.set(0, a);
    passH.uniforms.amount.value = passV.uniforms.amount.value = 1;
  }

  function frame(dt: number, t: number) {
    at = MathUtils.damp(at, stop, 7, dt);
    if (Math.abs(at - stop) < 0.0005) at = stop;
    step(sim, dt);
    items(dt);
    machines(t, dt);
    blink(dt);
    view();
    renderer.setRenderTarget(rtA);
    renderer.render(scene, camera);
    quad.material = passH;
    renderer.setRenderTarget(rtB);
    renderer.render(post, flat);
    quad.material = passV;
    renderer.setRenderTarget(null);
    renderer.render(post, flat);
    o.onFrame();
  }

  let raf = 0;
  let prev = 0;
  const loop = (ms: number) => {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (ms - (prev || ms)) / 1000);
    prev = ms;
    frame(dt, ms / 1000);
  };
  const lost = (e: Event) => { e.preventDefault(); cancelAnimationFrame(raf); raf = 0; o.onLost(); };
  canvas.addEventListener("webglcontextlost", lost);

  const api: Miniature = {
    scrollTo(s, jump) { stop = Math.min(WIDE.length - 1, Math.max(0, s)); if (jump) at = stop; },
    setBottleneck(id) { ringTo = STATION_X[id]; },
    resize() {
      w = Math.max(1, canvas.clientWidth);
      h = Math.max(1, canvas.clientHeight);
      renderer.setSize(w, h, false);
      rtA.setSize(Math.round(w * ratio), Math.round(h * ratio));
      rtB.setSize(Math.round(w * ratio), Math.round(h * ratio));
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    },
    play(on) {
      if (on && !raf) { prev = 0; raf = requestAnimationFrame(loop); }
      if (!on && raf) { cancelAnimationFrame(raf); raf = 0; }
    },
    settle(n) { for (let i = 0; i < n; i++) frame(1 / 60, i / 60); },
    dispose() {
      cancelAnimationFrame(raf);
      canvas.removeEventListener("webglcontextlost", lost);
      scene.traverse((ob) => {
        const m = ob as Mesh;
        if (!m.isMesh) return;
        m.geometry.dispose();
        for (const one of Array.isArray(m.material) ? m.material : [m.material]) {
          (one as MeshBasicMaterial).map?.dispose();
          one.dispose();
        }
      });
      pools.forEach((p) => p.dispose()); leds.dispose();
      rtA.dispose(); rtB.dispose(); passH.dispose(); passV.dispose(); quad.geometry.dispose();
      sun.shadow.map?.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
  api.resize();
  return api;
}
