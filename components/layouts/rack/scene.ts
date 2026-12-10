/* The Heist. A house of five floors cut open like a doll's house, with the owner
   looking over the roof. A burglar climbs down through it and is caught on each
   floor by a different piece of his work. Built here from simple parts; the only
   picture is the owner's photograph. rules.ts decides who is where. */

import {
  BoxGeometry, CanvasTexture, CircleGeometry, Color, ConeGeometry, CylinderGeometry, DirectionalLight, DoubleSide, Group, HemisphereLight, InstancedMesh, MathUtils,
  Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, PCFShadowMap, PerspectiveCamera, PlaneGeometry, Scene, ShadowMaterial, SphereGeometry, SRGBColorSpace,
  TorusGeometry, Vector3, WebGLRenderer, type Material,
} from "three";
import { Kit } from "@/components/layouts/_shared/kit";
import type { StageActor } from "@/components/layouts/_shared/useScrollStage";
import { CATCH, FLOORS, HATCH, ROOF, STOREY, burglarAt, floorY, smooth } from "./rules";

const C = {
  cream: "#fff1dc", creamDark: "#ecd3b4", wine: "#5a1030", ink: "#2b0a1c", pink: "#f5a3bb", pinkDeep: "#e77a9b", rose: "#ff6f91",
  mustard: "#f4b731", mustardDark: "#cf8f12", teal: "#1c8f8c", tealDark: "#0f5f62", lilac: "#b9a1e8", lilacDark: "#8468c4", sky: "#7cc8f0", skyDark: "#3d8fc4",
  vault: "#7a1740", steel: "#c9d0d8", steelDark: "#7d8894", gold: "#ffc93c", red: "#e3202f", redDark: "#a50f22", black: "#231a22", white: "#fffaf2", green: "#3f8f5f", leaf: "#2f7a54", wood: "#b9713f",
};
const W = 8.4;            // half the house's width
const D = 6.4;            // its depth; the front is z = 0
const LAMPS = 57;
const BARS = 16;

/* ── The house ───────────────────────────────────────────────────────────── */
function house(k: Kit) {
  const walls = [C.vault, C.sky, C.lilac, C.teal, C.mustard];
  const floors = ["#4a0c28", C.skyDark, C.lilacDark, C.tealDark, C.mustardDark];
  for (let i = 0; i < FLOORS; i++) {
    const y = floorY(i);
    k.box(W * 2, STOREY - 0.4, 0.3, walls[i], { y, z: -D }, 0);
    k.box(W * 2, 0.9, 0.12, floors[i], { y, z: -D + 0.2 }, 0);
    for (const s of [-1, 1]) k.box(0.3, STOREY - 0.4, D, walls[i], { x: s * (W - 0.15), y, z: -D / 2 }, 0);
    /* The slab above, with the hatch the burglar drops through. */
    const h = HATCH[FLOORS - 1 - i];
    const top = y + STOREY - 0.4;
    const a = h - 1.1, b = h + 1.1;
    k.box(a + W, 0.4, D, floors[Math.min(FLOORS - 1, i + 1)], { x: (a - W) / 2, y: top, z: -D / 2 }, 0);
    k.box(W - b, 0.4, D, floors[Math.min(FLOORS - 1, i + 1)], { x: (b + W) / 2, y: top, z: -D / 2 }, 0);
    k.box(2.2, 0.4, D - 2.6, floors[Math.min(FLOORS - 1, i + 1)], { x: h, y: top, z: -D + (D - 2.6) / 2 }, 0);
    /* Its cut edge, in cream. */
    k.box(W * 2 + 0.9, 0.5, 0.26, C.cream, { y: top - 0.05, z: 0.13 }, 0.04);
    /* A ladder down through the hatch. */
    for (const dx of [-0.5, 0.5]) k.box(0.12, STOREY + 0.5, 0.12, C.wood, { x: h + dx, y, z: -1.5 }, 0);
    for (let r = 0; r < 9; r++) k.box(1, 0.1, 0.1, C.wood, { x: h, y: y + 0.5 + r * 0.6, z: -1.5 }, 0);
  }
  /* The outer shell. */
  for (const s of [-1, 1]) {
    k.box(0.6, ROOF + 1, D + 0.4, C.cream, { x: s * (W + 0.3), z: -D / 2 }, 0.06);
    for (let i = 0; i < FLOORS; i++) k.box(0.2, 2, 1.6, C.wine, { x: s * (W + 0.62), y: floorY(i) + 1.6, z: -2.4 }, 0.04).box(0.3, 0.2, 2, C.creamDark, { x: s * (W + 0.68), y: floorY(i) + 1.4, z: -2.4 }, 0.03);
  }
  k.box(W * 2 + 1.4, ROOF + 0.8, 0.4, C.cream, { z: -D - 0.3 }, 0.04);
  k.box(W * 2 + 2, 0.9, D + 1.6, C.creamDark, { y: -0.9, z: -D / 2 + 0.3 }, 0.1);
  /* The roof. */
  k.box(W * 2 + 1.6, 0.34, 0.5, C.wine, { y: ROOF + 0.9, z: -D - 0.3 }, 0.04);
  for (const s of [-1, 1]) k.box(0.9, 0.34, D + 1, C.wine, { x: s * (W + 0.3), y: ROOF + 0.9, z: -D / 2 }, 0.04);
  k.box(2, 1.4, 1.8, C.steel, { x: 5.4, y: ROOF, z: -4.2 }, 0.1).roll(0.6, 0.2, C.steelDark, { x: 5.4, y: ROOF + 0.75, z: -3.24 });
  k.cyl(0.7, 2, C.wood, { x: 2.9, y: ROOF + 0.9, z: -5 }, 0.7, 20).add(new ConeGeometry(0.95, 0.8, 20), C.wine, { x: 2.9, y: ROOF + 3.2, z: -5 });
  for (const [dx, dz] of [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]]) k.box(0.12, 1, 0.12, C.wine, { x: 2.9 + dx, y: ROOF, z: -5 + dz }, 0);
  for (const s of [-1.3, 1.3]) k.box(0.2, 0.5, 3, C.steel, { x: HATCH[0] + s, y: ROOF, z: -1.6 }, 0.02);

  alarms(k, floorY(4)); keys(k, floorY(3)); pair(k, floorY(2)); agents(k, floorY(1)); vault(k, floorY(0));
  street(k);
}

/* Floor 4: the alarms. */
function alarms(k: Kit, y: number) {
  for (const x of [-3.4, -2, 4.4]) {
    k.box(1.2, 3, 1.1, C.wine, { x, y, z: -5 }, 0.08);
    for (let i = 0; i < 5; i++) k.box(0.9, 0.28, 0.06, i % 2 ? C.gold : C.cream, { x, y: y + 0.4 + i * 0.5, z: -4.43 }, 0.02);
  }
  k.box(2.6, 0.2, 1.2, C.cream, { x: 6.3, y: y + 1.3, z: -4.6 }, 0.05).box(0.2, 1.3, 1, C.cream, { x: 5.3, y, z: -4.6 }, 0.03).box(0.2, 1.3, 1, C.cream, { x: 7.3, y, z: -4.6 }, 0.03);
  k.box(1.3, 0.9, 0.12, C.ink, { x: 6.3, y: y + 1.7, z: -4.7 }, 0.04).box(1.1, 0.7, 0.04, C.sky, { x: 6.3, y: y + 1.8, z: -4.62 }, 0.02);
}
/* Floor 3: who holds which key. Ten hooks, one for each way to gain access. */
function keys(k: Kit, y: number) {
  for (const [x, c] of [[-5.4, C.wine], [-1.9, C.red], [5.6, C.wine]] as const) {
    k.box(2.2, 3.9, 0.2, C.cream, { x, y, z: -D + 0.3 }, 0.04).box(1.8, 3.6, 0.2, c, { x, y, z: -D + 0.42 }, 0.04).ball(0.16, C.gold, { x: x + 0.62, y: y + 1.8, z: -D + 0.62 });
    k.box(0.16, 0.34, 0.06, C.ink, { x: x + 0.62, y: y + 1.25, z: -D + 0.56 }, 0);
  }
  k.box(4.2, 2.5, 0.14, C.wood, { x: 2.1, y: y + 1.7, z: -D + 0.3 }, 0.06);
  for (let i = 0; i < 10; i++) {
    const x = 0.5 + (i % 5) * 0.8, yy = y + 3.5 - Math.floor(i / 5) * 1.15;
    const c = i === 7 ? C.red : C.gold;
    k.add(new TorusGeometry(0.15, 0.05, 8, 16), c, { x, y: yy, z: -D + 0.46 }).box(0.08, 0.5, 0.08, c, { x, y: yy - 0.64, z: -D + 0.46 }, 0).box(0.18, 0.08, 0.08, c, { x: x + 0.08, y: yy - 0.6, z: -D + 0.46 }, 0);
  }
  k.box(1.6, 0.8, 1, C.mustard, { x: 4, y, z: -4.6 }, 0.2).box(1.6, 1.4, 0.3, C.mustard, { x: 4, y: y + 0.4, z: -5.1 }, 0.14);
}
/* Floor 2: a window left open on one side, a ladder left out on the other. */
function pair(k: Kit, y: number) {
  k.box(2.8, 3, 0.16, C.cream, { x: -4.2, y: y + 1.2, z: -D + 0.24 }, 0.04).box(2.3, 2.5, 0.1, "#bfe6ff", { x: -4.2, y: y + 1.45, z: -D + 0.32 }, 0.02);
  k.box(1.25, 2.5, 0.1, C.cream, { x: -5.75, y: y + 1.45, z: -D + 0.9, ry: 1.1 }, 0.02).box(1, 2.2, 0.12, "#e6f6ff", { x: -5.75, y: y + 1.6, z: -D + 0.9, ry: 1.1 }, 0.02);
  for (const s of [-1, 1]) k.box(0.6, 3.4, 0.2, C.wine, { x: -4.2 + s * 1.8, y: y + 1, z: -D + 0.4 }, 0.08);
  for (const dx of [-0.6, 0.6]) k.box(0.14, 4.4, 0.14, C.mustard, { x: 3.4 + dx, y, z: -5, rx: -0.2 }, 0.02);
  for (let i = 0; i < 6; i++) k.box(1.2, 0.12, 0.12, C.mustard, { x: 3.4, y: y + 0.5 + i * 0.65, z: -4.7 - i * 0.13 }, 0);
  k.box(2.4, 1.6, 1, C.wine, { x: 6.5, y, z: -5.2 }, 0.08);
  for (const dy of [0.25, 0.85]) k.box(2, 0.4, 0.06, C.cream, { x: 6.5, y: y + dy, z: -4.68 }, 0.03).ball(0.07, C.gold, { x: 6.5, y: y + dy + 0.2, z: -4.63 });
  k.cyl(0.4, 0.6, C.red, { x: 6.1, y: y + 1.6, z: -5.2 }, 0.5).add(new SphereGeometry(0.75, 12, 10), C.leaf, { x: 6.1, y: y + 2.7, z: -5.2 });
}
/* Floor 1: the AI agents at their desks. */
function agents(k: Kit, y: number) {
  for (const x of [-5.2, -2.2, 4.6]) {
    k.box(2.2, 0.16, 1.2, C.cream, { x, y: y + 1.3, z: -4 }, 0.04);
    for (const s of [-0.95, 0.95]) k.box(0.16, 1.3, 1, C.cream, { x: x + s, y, z: -4 }, 0.02);
    k.box(1, 0.7, 0.08, C.ink, { x: x + 0.2, y: y + 1.5, z: -3.9, rx: -0.2 }, 0.03).box(1, 0.06, 0.6, C.steelDark, { x: x + 0.2, y: y + 1.46, z: -4.2 }, 0.02);
    robot(k, x - 0.1, y + 0.35, -5.1, C.white, C.red, 0.92);
  }
  k.box(3, 1.7, 0.14, C.cream, { x: 1.2, y: y + 2.8, z: -D + 0.26 }, 0.05);
  for (let i = 0; i < 16; i++) k.box(0.34, 0.26, 0.06, i < 15 ? C.teal : C.red, { x: 0.15 + (i % 4) * 0.7, y: y + 3 + Math.floor(i / 4) * 0.35, z: -D + 0.36 }, 0.03);
}
function robot(k: Kit, x: number, y: number, z: number, body: string, trim: string, s = 1) {
  k.box(1.1 * s, 1.2 * s, 0.8 * s, body, { x, y: y + 0.5 * s, z }, 0.16).box(0.4 * s, 0.5 * s, 0.4 * s, C.steelDark, { x, y, z }, 0.05).box(0.44 * s, 0.34 * s, 0.06, trim, { x, y: y + 0.95 * s, z: z + 0.42 * s }, 0.04);
  k.cyl(0.12 * s, 0.2 * s, C.steelDark, { x, y: y + 1.66 * s, z }).box(1.2 * s, 0.86 * s, 0.86 * s, body, { x, y: y + 1.84 * s, z }, 0.2).box(0.96 * s, 0.56 * s, 0.06, C.ink, { x, y: y + 1.98 * s, z: z + 0.43 * s }, 0.06);
  for (const e of [-0.22, 0.22]) k.ball(0.09 * s, C.sky, { x: x + e * s, y: y + 2.27 * s, z: z + 0.47 * s });
  k.cyl(0.04 * s, 0.34 * s, C.steelDark, { x, y: y + 2.68 * s, z }).ball(0.12 * s, trim, { x, y: y + 3.08 * s, z });
  for (const e of [-1, 1]) k.box(0.24 * s, 0.9 * s, 0.28 * s, C.steel, { x: x + e * 0.7 * s, y: y + 0.7 * s, z }, 0.08);
}
/* Floor 0: the vault's surround. The door, the gold and the guard move, so they live apart. */
const DOOR = { x: 3.9, y: 2.55, z: -D + 0.5 };
function vault(k: Kit, y: number) {
  k.add(new CylinderGeometry(2.42, 2.42, 0.5, 48), C.steelDark, { x: DOOR.x, y: DOOR.y, z: -D + 0.3, rx: Math.PI / 2 });
  k.add(new CylinderGeometry(2.1, 2.1, 0.12, 48), "#2b0715", { x: DOOR.x, y: DOOR.y, z: -D + 0.52, rx: Math.PI / 2 });
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; k.ball(0.11, C.steel, { x: DOOR.x + Math.cos(a) * 2.26, y: DOOR.y + Math.sin(a) * 2.26, z: -D + 0.58 }); }
  for (const x of [-7.2, 7.4]) k.cyl(0.34, 4.8, C.creamDark, { x, y, z: -5.3 }).box(1, 0.3, 1, C.cream, { x, y, z: -5.3 }, 0.04).box(1, 0.3, 1, C.cream, { x, y: y + 4.6, z: -5.3 }, 0.04);
  k.box(8.6, 0.04, 2, C.red, { x: 0.4, y: y + 0.01, z: -2.6 }, 0);
  for (const x of [-1.6, 6.7]) k.cyl(0.07, 1.3, C.gold, { x, y, z: -1.4 }).cyl(0.3, 0.08, C.gold, { x, y, z: -1.4 }).ball(0.14, C.gold, { x, y: y + 1.4, z: -1.4 });
}
/* Outside: a street, some planting, and the burglar's van. */
function street(k: Kit) {
  for (const [x, z, s] of [[-11.4, 0.8, 1.3], [-13.2, -2, 1.8], [11.2, 0.6, 1.2], [12.8, -2.4, 1.9], [-16, 1.5, 1]]) k.cyl(0.18 * s, 1.2 * s, C.wood, { x, y: -0.9, z }).add(new SphereGeometry(1.1 * s, 16, 12), C.leaf, { x, y: -0.9 + 1.9 * s, z });
  const x = 15.4, z = 3.2;
  k.box(5.6, 2.5, 2.6, C.white, { x, y: -0.35, z }, 0.3).box(1.8, 1.5, 2.6, C.white, { x: x - 3.4, y: -0.35, z }, 0.3).box(0.8, 0.8, 2.64, C.sky, { x: x - 3.2, y: 0.7, z }, 0.16);
  k.box(5.4, 0.3, 2.64, C.rose, { x, y: 0.1, z }, 0.03);
  for (const dx of [-3, 1.6]) for (const dz of [-1.2, 1.2]) k.roll(0.55, 0.4, C.black, { x: x + dx, y: -0.4, z: z + dz }).roll(0.25, 0.44, C.steel, { x: x + dx, y: -0.4, z: z + dz });
}

/* ── The burglar ─────────────────────────────────────────────────────────── */
interface Doll { root: Group; left: Group; right: Group; armL: Group; armR: Group; mark: Group }
function burglar(mat: Material): Doll {
  const root = new Group();
  const k = new Kit();
  for (let i = 0; i < 6; i++) k.cyl(0.56 - Math.abs(i - 1.5) * 0.015, 0.2, i % 2 ? C.white : C.red, { y: 0.62 + i * 0.2 }, 0.56 - Math.abs(i - 0.5) * 0.015, 22);
  k.ball(0.55, C.red, { y: 1.78 });
  k.add(new SphereGeometry(0.5, 22, 16), "#f0c9a4", { y: 2.1, z: 0.04 });
  k.cyl(0.515, 0.24, C.black, { y: 2.06, z: 0.04 }, 0.515, 24);
  for (const e of [-0.19, 0.19]) k.ball(0.12, C.white, { x: e, y: 2.19, z: 0.48 }).ball(0.06, C.black, { x: e + 0.03, y: 2.19, z: 0.58 });
  k.add(new SphereGeometry(0.53, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2.1), C.red, { y: 2.2 }).cyl(0.555, 0.17, C.redDark, { y: 2.2 }, 0.555, 24).ball(0.15, C.white, { y: 2.78 });
  k.ball(0.62, C.wood, { x: -0.5, y: 1.5, z: -0.55 }).cyl(0.16, 0.3, C.wood, { x: -0.42, y: 2, z: -0.5 }, 0.26);
  root.add(k.mesh(mat));
  const limb = (x: number, y: number, c: string, len: number, r: number) => { const g = new Group(); g.position.set(x, y, 0); g.add(new Kit().cyl(r, len, c, { y: -len }, r, 14).ball(r * 1.35, C.black, { y: -len, z: 0.06 }).mesh(mat)); root.add(g); return g; };
  const left = limb(-0.24, 0.68, C.black, 0.5, 0.17), right = limb(0.24, 0.68, C.black, 0.5, 0.17);
  const armL = limb(-0.58, 1.66, C.red, 0.72, 0.14), armR = limb(0.58, 1.66, C.red, 0.72, 0.14);
  const mark = new Group();
  mark.add(new Kit().box(0.26, 0.8, 0.26, C.white, { y: 0.4 }, 0.1).ball(0.17, C.white, { y: 0.14 }).mesh(new MeshBasicMaterial({ vertexColors: true })));
  mark.position.y = 3.1;
  root.add(mark);
  return { root, left, right, armL, armR, mark };
}

/* ── Textures ────────────────────────────────────────────────────────────── */
function paint(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  draw(c.getContext("2d")!);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace; t.anisotropy = 8;
  return t;
}
const words = (text: string, font: string, color: string) => paint(1024, 200, (g) => { g.font = `400 130px ${font}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = color; g.fillText(text, 512, 108); });

/* ── Camera ──────────────────────────────────────────────────────────────── */
interface Shot { x: number; y: number; az: number; el: number; w: number; fx: number; fy: number }
/* w is how many units wide the picture is. */
const shot = (x: number, y: number, az: number, el: number, w: number, fx: number, fy: number): Shot => ({ x, y, az, el, w, fx, fy });
const room = (level: number, az: number): Shot => shot(0, floorY(level) + 2.6, az, 5, 29, 0.68, 0.52);
const roomTall = (level: number, az: number): Shot => shot(0, floorY(level) + 2.6, az, 5, 18.6, 0.5, 0.33);
const WIDE: Shot[] = [shot(0, 31.6, -16, 4, 51, 0.68, 0.5), room(4, 13), room(3, -13), room(2, 12), room(1, -12), shot(0.2, 2.7, 9, 4, 28.5, 0.695, 0.52), shot(0, 20.5, -14, 4, 84, 0.68, 0.5)];
const TALL: Shot[] = [shot(0, 32, -12, 4, 24, 0.51, 0.585), roomTall(4, 9), roomTall(3, -9), roomTall(2, 9), roomTall(1, -9), shot(0.2, 2.7, 6, 4, 18.6, 0.5, 0.28), shot(0, 20, -12, 4, 33, 0.5, 0.4)];
const KEYS = Object.keys(WIDE[0]) as (keyof Shot)[];

export interface House extends StageActor {
  /** How far the guard has been talked round, and whether the rule lets the door open. */
  guard(sure: number, open: boolean): void;
}

export function createHouse(o: { canvas: HTMLCanvasElement; photo: HTMLImageElement; font: string; paper: string; onLost: () => void }): House {
  const { canvas } = o;
  const small = Math.min(window.innerWidth, window.innerHeight) < 640;
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const scene = new Scene();
  scene.background = new Color(o.paper);
  const camera = new PerspectiveCamera(20, 1, 1, 600);
  scene.add(new HemisphereLight("#fff6ee", "#f7c7cf", 2.1));
  const sun = new DirectionalLight("#fff3e2", 2.1);
  sun.position.set(-18, 31, 46);
  sun.target.position.set(0, 14, -3);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 2048 : 4096);
  Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 24, bottom: -24, near: 1, far: 130 });
  sun.shadow.normalBias = 0.05;
  sun.shadow.radius = 3;
  scene.add(sun, sun.target);

  const mat = new MeshStandardMaterial({ vertexColors: true, roughness: 0.72 });
  const kit = new Kit();
  house(kit);
  scene.add(kit.mesh(mat));
  const ground = new Mesh(new PlaneGeometry(400, 200), new ShadowMaterial({ color: "#8c1c48", opacity: 0.24 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.9;
  ground.receiveShadow = true;
  scene.add(ground);
  const one = <T extends Object3D>(m: T, x: number, y: number, z: number) => { m.position.set(x, y, z); scene.add(m); return m; };
  one(new Mesh(new PlaneGeometry(4.6, 0.9), new MeshBasicMaterial({ map: words("FLOWERS", o.font, "#e3202f"), transparent: true })), 15.4, 1.35, 4.53);

  /* The owner, over the roof, with the sun behind him. */
  const pic = new CanvasTexture(o.photo);
  pic.colorSpace = SRGBColorSpace; pic.anisotropy = 8;
  const PW = 17, PH = (PW * o.photo.naturalHeight) / o.photo.naturalWidth;
  one(new Mesh(new CircleGeometry(11, 72), new MeshBasicMaterial({ color: "#ffd9a0" })), 0, ROOF + 7.4, -D - 5);
  one(new Mesh(new PlaneGeometry(PW, PH), new MeshBasicMaterial({ map: pic, transparent: true, alphaTest: 0.05 })), 0, ROOF - 3.4 + PH / 2, -D - 2);

  /* Floor 4: 57 lamps. */
  const lamps = new InstancedMesh(new SphereGeometry(0.17, 14, 10), new MeshBasicMaterial({ color: "#ffffff" }), LAMPS);
  const dummy = new Object3D();
  for (let i = 0; i < LAMPS; i++) { dummy.position.set(-6.75 + (i % 19) * 0.75, floorY(4) + 3.5 + Math.floor(i / 19) * 0.55, -D + 0.3); dummy.updateMatrix(); lamps.setMatrixAt(i, dummy.matrix); lamps.setColorAt(i, new Color(C.wine)); }
  scene.add(lamps);
  const beamGeo = new ConeGeometry(1.7, 6, 40, 1, true);
  beamGeo.translate(0, -3, 0);
  const beams = [-3.4, 3.4].map((dx) => { const m = new Mesh(beamGeo, new MeshBasicMaterial({ color: "#fff6c9", transparent: true, opacity: 0, side: DoubleSide, depthWrite: false })); one(m, CATCH[0] + dx, floorY(4) + 5, -2.2); m.rotation.z = -Math.atan2(-dx, 4.6) * 0.98; return m; });

  /* Floor 3: bars over the red door. */
  const gk = new Kit();
  for (let i = 0; i < 6; i++) gk.cyl(0.09, 4.3, C.steel, { x: -1.15 + i * 0.46 }, 0.09, 12);
  for (const y of [0.5, 2.2, 3.9]) gk.box(2.6, 0.16, 0.16, C.steelDark, { y }, 0.02);
  const grille = one(gk.mesh(mat), -1.9, floorY(3), -D + 0.9);

  /* Floor 2: the red thread from the window to the ladder, and the net. */
  const thread = new InstancedMesh(new BoxGeometry(0.5, 0.16, 0.1), new MeshBasicMaterial({ color: C.red }), 10);
  for (let i = 0; i < 10; i++) { const u = i / 9; dummy.position.set(-2.4 + u * 5, floorY(2) + 3.5 + Math.sin(u * Math.PI) * 0.75, -D + 0.5); dummy.rotation.set(0, 0, Math.cos(u * Math.PI) * 0.42); dummy.updateMatrix(); thread.setMatrixAt(i, dummy.matrix); }
  dummy.rotation.set(0, 0, 0);
  thread.frustumCulled = false;
  scene.add(thread);
  const nk = new Kit();
  for (let i = 0; i < 8; i++) nk.add(new TorusGeometry(1.75, 0.05, 6, 30, Math.PI), C.wine, { ry: (i / 8) * Math.PI });
  for (const a of [0.05, 0.5, 0.95]) nk.add(new TorusGeometry(Math.cos(a) * 1.75, 0.055, 6, 40), C.wine, { y: Math.sin(a) * 1.75, rx: Math.PI / 2 });
  const net = one(nk.mesh(mat), CATCH[2], floorY(2), -1.6);
  net.scale.y = 1.75;

  /* Floor 1: sixteen bars, one for each control. Floor 0 borrows them at the end. */
  const bars = new InstancedMesh(new CylinderGeometry(0.08, 0.08, 3.6, 12), new MeshStandardMaterial({ color: C.red, roughness: 0.5 }), BARS);
  bars.castShadow = true;
  bars.frustumCulled = false;
  scene.add(bars);

  /* Floor 0: what is behind the door, the door, and the guard. */
  const gold = new Kit();
  for (let r = 0; r < 4; r++) for (let i = 0; i < 4 - r; i++) gold.box(0.72, 0.4, 0.5, r % 2 ? C.mustardDark : C.gold, { x: (i - (3 - r) / 2) * 0.8, y: r * 0.42 }, 0.06);
  const loot = one(gold.mesh(mat), DOOR.x, DOOR.y - 1.3, -D + 0.95);
  const hinge = one(new Group(), DOOR.x + 2.1, DOOR.y, DOOR.z + 0.2);
  const dk = new Kit();
  dk.add(new CylinderGeometry(2.1, 2.1, 0.6, 48), C.steel, { x: -2.1, rx: Math.PI / 2 }).add(new TorusGeometry(1.62, 0.09, 10, 48), C.steelDark, { x: -2.1, z: 0.32 }).add(new CylinderGeometry(0.4, 0.4, 0.3, 24), C.gold, { x: -2.1, z: 0.4, rx: Math.PI / 2 });
  hinge.add(dk.mesh(mat));
  const wheel = new Group();
  wheel.position.set(-2.1, 0, 0.62);
  const wk = new Kit().add(new TorusGeometry(0.95, 0.1, 10, 36), C.gold);
  for (let i = 0; i < 3; i++) wk.add(new BoxGeometry(1.9, 0.14, 0.12), C.gold, { rz: (i / 3) * Math.PI });
  wheel.add(wk.mesh(mat));
  hinge.add(wheel);
  const gr = new Kit();
  robot(gr, 0, 0, 0, C.teal, C.gold, 1.42);
  const bot = one(gr.mesh(mat), 0.2, 0, -2.6);
  const mouthC = document.createElement("canvas");
  mouthC.width = 256; mouthC.height = 150;
  const mouthT = new CanvasTexture(mouthC);
  mouthT.colorSpace = SRGBColorSpace;
  const face = new Mesh(new PlaneGeometry(1.34, 0.79), new MeshBasicMaterial({ map: mouthT }));
  face.position.set(0, 3.21, 0.71);
  bot.add(face);
  let drawn = -1;
  const mood = (sure: number) => {
    const key = Math.round(sure * 3);
    if (key === drawn) return;
    drawn = key;
    const g = mouthC.getContext("2d")!;
    g.fillStyle = "#231a22"; g.fillRect(0, 0, 256, 150);
    g.strokeStyle = g.fillStyle = key === 3 ? "#ff8fb0" : "#7cc8f0"; g.lineWidth = 13; g.lineCap = "round";
    for (const x of [76, 180]) {
      g.beginPath();
      if (key === 3) { g.moveTo(x, 74); g.bezierCurveTo(x - 44, 44, x - 18, 16, x, 38); g.bezierCurveTo(x + 18, 16, x + 44, 44, x, 74); g.fill(); }
      else if (key === 2) { g.arc(x, 66, 22, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
      else { g.arc(x, 56, 17, 0, 7); g.fill(); }
    }
    g.beginPath();
    if (key === 0) { g.moveTo(104, 114); g.lineTo(152, 114); } else g.arc(128, 92 - key * 3, 22 + key * 5, 0.2, Math.PI - 0.2);
    g.stroke();
    mouthT.needsUpdate = true;
  };
  mood(0);

  const thief = burglar(mat);
  scene.add(thief.root);

  let w = 1, h = 1, stop = 0, at = 0, time = 0, sure = 0, openTo = 0, openNow = 0, gait = 0, lastX = 0, lastY = 0;
  const now = { ...WIDE[0] };
  const WINE = new Color(C.wine), HOT = new Color("#ff2a3a"), PALE = new Color("#fff3c4"), tint = new Color();
  const near = (s: number) => smooth((0.42 - Math.abs(at - s)) / 0.3);
  const v = new Vector3();

  function act(dt: number) {
    const b = burglarAt(at);
    const moved = Math.hypot(b.x - lastX, b.y - lastY);
    lastX = b.x; lastY = b.y;
    gait += moved * 3.1;
    const busy = moved > 0.002;
    const z = b.climb ? -1.2 : -1.7;
    thief.root.position.set(b.x, b.y + (busy && !b.climb ? Math.abs(Math.sin(gait)) * 0.14 : 0) + b.caught * Math.abs(Math.sin(time * 9)) * 0.1, MathUtils.damp(thief.root.position.z, z, 8, dt));
    const turn = b.climb ? Math.PI : b.caught > 0.5 ? 0 : b.dir * 1.05;
    thief.root.rotation.y = MathUtils.damp(thief.root.rotation.y, turn, 10, dt);
    const sw = busy ? Math.sin(gait) * 0.75 : 0;
    thief.left.rotation.x = sw; thief.right.rotation.x = -sw;
    const up = b.climb ? 2.5 + Math.sin(gait) * 0.4 : b.caught * 2.7;
    thief.armL.rotation.x = -up + (b.climb ? 0 : -sw * (1 - b.caught)); thief.armR.rotation.x = -up + (b.climb ? -Math.sin(gait) * 0.8 : sw * (1 - b.caught));
    thief.armL.rotation.z = -0.22 - b.caught * 0.3; thief.armR.rotation.z = 0.22 + b.caught * 0.3;
    thief.mark.visible = b.caught > 0.05;
    thief.mark.scale.setScalar(Math.max(0.001, b.caught * (1 + Math.sin(time * 8) * 0.08)));

    const alarm = near(1);
    for (let i = 0; i < LAMPS; i++) { const on = alarm * (0.5 + 0.5 * Math.sin(time * 11 - i * 0.55)); lamps.setColorAt(i, tint.copy(WINE).lerp(i % 2 ? HOT : PALE, alarm ? MathUtils.clamp(0.25 * alarm + on, 0, 1) : 0)); }
    lamps.instanceColor!.needsUpdate = true;
    beams.forEach((m) => { (m.material as MeshBasicMaterial).opacity = alarm * 0.4; m.visible = alarm > 0.01; });
    grille.position.y = floorY(3) + (1 - near(2)) * 4.4;
    grille.visible = near(2) > 0.01;
    const n2 = near(3);
    net.position.y = floorY(2) + (1 - n2) * 4.2;
    net.visible = n2 > 0.01;
    thread.count = Math.round(smooth((at - 2.55) / 0.35) * 10);
    /* The bars rise round them on floor 1, and again by the vault. */
    const last = at > 5.2;
    const rise = last ? smooth((at - 5.3) / 0.5) : near(4);
    v.set(last ? CATCH[4] : CATCH[3], last ? 0 : floorY(1), -1.7);
    bars.visible = rise > 0.01;
    for (let i = 0; i < BARS; i++) { const a = (i / BARS) * Math.PI * 2; dummy.position.set(v.x + Math.cos(a) * 1.35, v.y - 1.8 + rise * 3.5, v.z + Math.sin(a) * 1.35); dummy.scale.setScalar(1); dummy.updateMatrix(); bars.setMatrixAt(i, dummy.matrix); }
    bars.instanceMatrix.needsUpdate = true;

    openNow = MathUtils.damp(openNow, openTo, 3.4, dt);
    hinge.rotation.y = openNow * 1.75;
    wheel.rotation.z = -openNow * 3 + Math.sin(time * 0.6) * 0.04;
    loot.visible = openNow > 0.02;
    bot.rotation.y = -0.42 + Math.sin(time * 0.9) * 0.1;
    bot.position.y = sure >= 1 ? Math.abs(Math.sin(time * 5)) * 0.18 : Math.sin(time * 2) * 0.03;
  }

  function view() {
    const shots = w / h < 0.9 ? TALL : WIDE;
    const i = Math.min(shots.length - 2, Math.max(0, Math.floor(at)));
    const f = MathUtils.smoothstep(at - i, 0.1, 0.9);
    for (const key of KEYS) now[key] = MathUtils.lerp(shots[i][key], shots[i + 1][key], f);
    /* A squarer window shows as much height, so nothing is cut. */
    const wide = w / h < 0.9 ? now.w * Math.max(1, (w / h) / 0.6) : now.w * Math.max(0.72, Math.min(1.15, (w / h) / 1.6));
    const d = wide / (2 * Math.tan(MathUtils.degToRad(camera.fov / 2)) * (w / h));
    const az = MathUtils.degToRad(now.az + Math.sin(time * 0.3) * 0.7), el = MathUtils.degToRad(now.el);
    camera.position.set(now.x + Math.sin(az) * Math.cos(el) * d, now.y + Math.sin(el) * d, -2.5 + Math.cos(az) * Math.cos(el) * d);
    camera.lookAt(now.x, now.y, -2.5);
    camera.setViewOffset(w, h, (0.5 - now.fx) * w, (0.5 - now.fy) * h, w, h);
  }

  function frame(dt: number) {
    time += dt;
    at = MathUtils.damp(at, stop, 6, dt);
    if (Math.abs(at - stop) < 0.0005) at = stop;
    act(dt);
    view();
    renderer.render(scene, camera);
  }

  let raf = 0, prev = 0;
  const loop = (ms: number) => { raf = requestAnimationFrame(loop); const dt = Math.min(0.05, (ms - (prev || ms)) / 1000); prev = ms; frame(dt); };
  const lost = (e: Event) => { e.preventDefault(); cancelAnimationFrame(raf); raf = 0; o.onLost(); };
  canvas.addEventListener("webglcontextlost", lost);

  const api: House = {
    scrollTo(s, jump) { stop = Math.min(WIDE.length - 1, Math.max(0, s)); if (jump) at = stop; },
    guard(s, open) { sure = s; openTo = open ? 1 : 0; mood(s); },
    resize() {
      w = Math.max(1, canvas.clientWidth); h = Math.max(1, canvas.clientHeight);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    },
    play(on) {
      if (on && !raf) { prev = 0; raf = requestAnimationFrame(loop); }
      if (!on && raf) { cancelAnimationFrame(raf); raf = 0; }
    },
    settle(n) { for (let i = 0; i < n; i++) frame(1 / 60); },
    dispose() {
      cancelAnimationFrame(raf);
      canvas.removeEventListener("webglcontextlost", lost);
      scene.traverse((ob) => {
        const m = ob as Mesh;
        if (!m.geometry) return;
        m.geometry.dispose();
        if ((ob as InstancedMesh).isInstancedMesh) (ob as InstancedMesh).dispose();
        for (const x of (Array.isArray(m.material) ? m.material : [m.material]) as Material[]) { (x as MeshBasicMaterial).map?.dispose(); x.dispose(); }
      });
      sun.shadow.map?.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
  api.resize();
  return api;
}
