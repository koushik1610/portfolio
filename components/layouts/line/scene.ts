/* The Cloud Factory. A steel plant on a sea of cloud at night. Buckets, servers,
   databases and keys ride the belt, the arch scans each one, the press locks the
   broken ones, and all of them leave for the 1,400 lights in the sky. Built here
   from simple parts; the only picture is the owner's photograph. */

import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, CircleGeometry, Color, ConeGeometry, DirectionalLight, DoubleSide, Fog, Group,
  HalfFloatType, HemisphereLight, IcosahedronGeometry, InstancedMesh, MathUtils, Mesh, MeshBasicMaterial, MeshStandardMaterial, NeutralToneMapping,
  Object3D, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PointLight, Points, RepeatWrapping, Scene, ShaderMaterial, SphereGeometry, SRGBColorSpace,
  TorusGeometry, TubeGeometry, CatmullRomCurve3, Vector2, Vector3, WebGLRenderer, WebGLRenderTarget, type Material,
} from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { Kit } from "@/components/layouts/_shared/kit";
import type { StageActor } from "@/components/layouts/_shared/useScrollStage";
import { KINDS, ROUNDS, X, itemsAt, seed, type Kind } from "./plant";

const C = {
  steel: "#33405f", steelDark: "#1b2440", steelDeep: "#111830", steelLight: "#5a6b93", pale: "#b9c6e4",
  orange: "#ff8a1c", amber: "#ffc067", red: "#ff3d2e", gold: "#ffb52e", blue: "#6ea8ff", bone: "#f2efe6", ink: "#0b1020",
};
const DECK = 1.5;
const BELT_Z = 1.6;
const ACCOUNTS = 1400;
const LAMPS = 57;
const MOON = { x: -5, y: 8.4, z: -44, r: 14.4 };
const BENCH = { x: -6, y: 1.5, z: 8 };
const PAIR = { x: 13.6, z: 7.4 };

/* ── What rides the belt ─────────────────────────────────────────────────── */
function padlock(k: Kit, x: number, y: number, z: number, s: number) {
  k.add(new TorusGeometry(0.2 * s, 0.06 * s, 8, 18, Math.PI), C.pale, { x, y: y + 0.36 * s, z });
  k.box(0.6 * s, 0.46 * s, 0.22 * s, C.orange, { x, y, z }, 0.05 * s);
  k.box(0.09 * s, 0.18 * s, 0.24 * s, C.ink, { x, y: y + 0.14 * s, z }, 0);
}

/** One resource, standing on y = 0, about a unit tall. The broken one is drawn broken. */
function resource(kind: Kind, broken: boolean): BufferGeometry {
  const k = new Kit();
  if (kind === "bucket") {
    k.cyl(0.44, 0.92, C.blue, {}, 0.62, 28).add(new TorusGeometry(0.62, 0.07, 10, 30), C.pale, { y: 0.92, rx: Math.PI / 2 });
    k.cyl(0.53, 0.14, C.pale, { y: 0.4 }, 0.555, 28);
    if (broken) {
      k.cyl(0.64, 0.1, C.red, { x: 0.74, y: 0.02, rz: 1.15 }, 0.64, 28);
      for (const [x, y, z] of [[0, 0.98, 0.1], [0.22, 1.06, -0.16], [-0.22, 1, -0.1], [-0.1, 1.2, 0.02], [0.2, 1.22, 0.2]]) k.box(0.24, 0.24, 0.24, C.amber, { x, y, z, ry: x * 4, rz: y }, 0.03);
    } else k.cyl(0.66, 0.1, C.pale, { y: 0.94 }, 0.66, 28).ball(0.1, C.pale, { y: 1.1 });
  } else if (kind === "server") {
    k.box(1.05, 1.3, 0.85, C.steelDark, {}, 0.07);
    for (let i = 0; i < 4; i++) k.box(0.86, 0.2, 0.06, C.pale, { y: 0.14 + i * 0.28, z: 0.43 }, 0.02).ball(0.045, i === 1 && broken ? C.red : C.amber, { x: 0.32, y: 0.24 + i * 0.28, z: 0.47 });
    k.box(1.1, 0.08, 0.9, C.steelLight, { y: 1.28 }, 0.03);
    if (broken) k.box(0.95, 1.2, 0.07, C.red, { x: 0.86, y: 0.05, z: 0.74, ry: -1.1 }, 0.02);
  } else if (kind === "database") {
    for (let i = 0; i < 3; i++) {
      const loose = broken && i === 2;
      const at = loose ? { x: 0.34, y: 0.98, rz: -0.42 } : { y: i * 0.42 };
      k.cyl(0.58, 0.34, loose ? C.red : C.bone, at, 0.58, 30);
      if (!loose) k.cyl(0.595, 0.07, C.orange, { y: i * 0.42 + 0.14 }, 0.595, 30);
    }
  } else {
    k.box(0.9, 0.12, 0.6, C.steelDark, {}, 0.04);
    const blades = broken ? [-0.75, -0.25, 0.25, 0.75] : [0];
    for (const a of blades) {
      const s = Math.sin(a), c = Math.cos(a);
      k.box(0.13, 0.86, 0.13, broken ? C.red : C.gold, { x: s * 0.52, y: 1.06 - c * 0.52 - 0.43, rz: a }, 0.02);
      for (const d of [0.62, 0.84]) k.box(0.22, 0.11, 0.12, broken ? C.red : C.gold, { x: s * d + c * 0.13, y: 1.06 - c * d - 0.055 + s * 0.13, rz: a }, 0.01);
    }
    k.add(new TorusGeometry(0.27, 0.085, 10, 26), C.gold, { y: 1.2 });
  }
  return k.geo();
}

/* ── The plant itself ────────────────────────────────────────────────────── */
function building(k: Kit) {
  /* The raft it all stands on. */
  k.box(40, 1.1, 19, C.steelDark, { x: 1, y: -1.1, z: 0.6 }, 0.18).box(40.6, 0.28, 19.6, C.steelLight, { x: 1, y: -0.42, z: 0.6 }, 0.06);
  k.box(34, 1.2, 14, C.steel, { x: 1, y: -2.3, z: 0.2 }, 0.2).box(25, 1.3, 10, C.steelDark, { x: 1, y: -3.6, z: 0 }, 0.2).box(15, 1.5, 6.5, C.steel, { x: 1, y: -5, z: 0 }, 0.2);
  for (let i = 0; i < 20; i++) k.box(1, 0.3, 0.1, i % 2 ? C.orange : C.steelDeep, { x: -18 + i * 2, y: -0.43, z: 10.42 }, 0);
  for (let i = 0; i < 11; i++) k.cyl(0.07, 1.1, C.pale, { x: -18.5 + i * 3.9, z: 10 }, 0.07, 8);
  k.box(39, 0.09, 0.09, C.pale, { x: 1, y: 1.06, z: 10 }, 0).box(39, 0.07, 0.07, C.steelLight, { x: 1, y: 0.6, z: 10 }, 0);
  for (let i = 0; i < 10; i++) k.box(3.86, 0.05, 18.6, i % 2 ? "#2b3861" : "#33426f", { x: -16.55 + i * 3.9, y: -0.02, z: 0.6 }, 0);

  /* The belt. */
  const L = X.launch - X.start + 3;
  const mid = (X.launch + X.start) / 2 - 0.5;
  for (const dz of [-1.08, 1.08]) k.box(L, 0.3, 0.18, C.orange, { x: mid, y: DECK - 0.28, z: BELT_Z + dz }, 0.05);
  k.box(L, 0.5, 1.7, C.steelDeep, { x: mid, y: DECK - 0.62, z: BELT_Z }, 0.06);
  for (let x = X.start; x <= X.launch; x += 3.3) for (const dz of [-0.9, 0.9]) k.box(0.24, DECK - 0.5, 0.24, C.steelLight, { x, z: BELT_Z + dz }, 0.02);
  for (const x of [X.start - 2, X.launch + 1]) k.roll(0.36, 2, C.steelLight, { x, y: DECK - 0.36, z: BELT_Z });

  /* The hopper house, with the saw-tooth roof every factory has. */
  k.box(8, 2.9, 4.4, C.steel, { x: -13.6, z: -5 }, 0.1).box(8.3, 0.4, 4.7, C.steelDark, { x: -13.6, y: 2.75, z: -5 }, 0.06);
  for (let i = 0; i < 4; i++) k.add(new CylTri(1.95, 1.5, 4.6), C.steelLight, { x: -17.5 + i * 1.95, y: 3.15, z: -5 });
  k.box(3, 3, 3, C.steelDark, { x: -15.6, z: BELT_Z - 0.4 }, 0.12).box(3.2, 0.36, 3.2, C.orange, { x: -15.6, y: 2.9, z: BELT_Z - 0.4 }, 0.06);

  /* The main hall, the tower and the tanks behind the inspector. */
  k.box(15, 7.4, 5, C.steel, { x: 12.2, z: -6 }, 0.1).box(15.5, 0.6, 5.5, C.steelDark, { x: 12.2, y: 7.2, z: -6 }, 0.08);
  for (let i = 0; i < 8; i++) k.box(0.3, 7.2, 0.3, C.steelDark, { x: 5 + i * 2, z: -3.45 }, 0.03);
  k.box(3, 8.4, 3, C.steel, { x: -2.4, z: -6.4 }, 0.1).box(3.4, 0.45, 3.4, C.orange, { x: -2.4, y: 8.3, z: -6.4 }, 0.06);
  for (const dy of [2.6, 5.4]) k.box(3.2, 0.26, 3.2, C.steelDark, { x: -2.4, y: dy, z: -6.4 }, 0.03);
  for (const x of [-7.6, -5.4]) k.cyl(0.95, 4, C.steelLight, { x, z: -6.6 }, 0.95, 26).add(new SphereGeometry(0.95, 26, 12, 0, Math.PI * 2, 0, Math.PI / 2), C.steelLight, { x, y: 4, z: -6.6 }).cyl(0.98, 0.26, C.orange, { x, y: 2.7, z: -6.6 }, 0.98, 26);
  STACKS.forEach(([x, z, h]) => { k.cyl(1, h, C.steelLight, { x, z }, 0.76, 26).cyl(0.9, 0.8, C.orange, { x, y: h - 2.2, z }, 0.87, 26).cyl(0.92, 0.4, C.steelDark, { x, y: h - 0.2, z }, 0.92, 26); });
  for (const y of [1.6, 2.2]) k.roll(0.17, 7, C.steelLight, { x: -6.4, y, z: -3.6, along: "x" });

  /* The arch, round the belt. */
  k.add(new TorusGeometry(2.75, 0.46, 18, 60), C.steelDark, { x: X.scan, y: 2.3, z: BELT_Z, ry: Math.PI / 2 });
  k.box(2.2, 0.8, 7, C.steelDark, { x: X.scan, z: BELT_Z }, 0.1);
  /* The press. */
  for (const dz of [-1.9, 1.9]) k.box(0.6, 5.2, 0.6, C.steelLight, { x: X.fix, z: BELT_Z + dz }, 0.06);
  k.box(1.5, 0.9, 5, C.orange, { x: X.fix, y: 4.8, z: BELT_Z }, 0.1);
  /* The launch ramp. */
  k.box(3.4, 1.1, 3.4, C.steelDark, { x: X.launch + 1.2, z: BELT_Z }, 0.1).add(new TorusGeometry(1.5, 0.14, 10, 36), C.orange, { x: X.launch, y: DECK + 0.1, z: BELT_Z, rx: Math.PI / 2 });
  k.add(new ConeGeometry(1.2, 1.2, 26, 1, true), C.steelLight, { x: X.launch, y: DECK - 0.6, z: BELT_Z });

  /* The inspector's box. */
  const bx = BOX.x;
  k.box(9.4, 2.2, 3.6, C.steelDark, { x: bx, z: BOX.z }, 0.1).box(9.8, 0.3, 4, C.orange, { x: bx, y: 2.05, z: BOX.z }, 0.05);
  k.box(9.4, 1.1, 0.3, C.steel, { x: bx, y: 2.3, z: BOX.z + 1.75 }, 0.06).box(9.6, 0.22, 0.6, C.pale, { x: bx, y: 3.35, z: BOX.z + 1.75 }, 0.05);
  for (const dx of [-4.55, 4.55]) k.box(0.36, 9.8, 0.36, C.steelLight, { x: bx + dx, y: 2.2, z: BOX.z - 1.4 }, 0.04);
  k.box(10.6, 0.5, 4.8, C.steelDark, { x: bx, y: 11.8, z: BOX.z - 0.2 }, 0.1).box(10.7, 0.16, 0.16, C.orange, { x: bx, y: 11.95, z: BOX.z + 2.2 }, 0.02);
  for (let i = 0; i < 5; i++) k.box(0.5, 0.08, 0.4, i === 2 ? C.red : C.amber, { x: bx - 1.6 + i * 0.8, y: 3.55, z: BOX.z + 1.8 }, 0.02);

  /* The rule board, and the arms that read it. */
  k.box(4.6, 3.2, 0.3, C.steelDeep, { x: X.rules + 0.2, y: 2.2, z: -1.6 }, 0.1);
  for (const dx of [-1.8, 1.8]) k.box(0.28, 2.4, 0.28, C.steelLight, { x: X.rules + 0.2 + dx, z: -1.7 }, 0.03);

  /* Crates and drums, so the floor is a floor. */
  for (const [x, z, s] of [[-15.5, 6.6, 1.5], [-13.8, 7, 1.1], [-15.2, 8.2, 1], [4.6, 7.6, 1.3], [19, 6.4, 1.5], [6, 8.2, 0.9]]) k.box(s, s, s, C.steelLight, { x, z, ry: x }, 0.06).box(s * 1.03, 0.14, s * 1.03, C.orange, { x, y: s * 0.42, z, ry: x }, 0.02);
  for (const [x, z] of [[-17.2, 5.4], [-16.4, 8.6], [7.8, 6.2]]) k.cyl(0.5, 1.2, C.orange, { x, z }, 0.5, 22).cyl(0.52, 0.12, C.steelDark, { x, y: 0.5, z }, 0.52, 22);
}
const BOX = { x: 5.2, z: -1.9 };
const STACKS: [number, number, number][] = [[18.4, -8.2, 14], [15.4, -9.4, 11.6], [-9.8, -7.4, 6.6]];

/** A saw-tooth roof bay: a triangular prism, w wide, h high, d deep, on its base. */
class CylTri extends BufferGeometry {
  constructor(w: number, h: number, d: number) {
    super();
    const a = [0, 0, d / 2], b = [w, 0, d / 2], c = [0, h, d / 2], A = [0, 0, -d / 2], B = [w, 0, -d / 2], D = [0, h, -d / 2];
    const f = [a, b, c, A, D, B, b, B, D, b, D, c, A, a, c, A, c, D];
    this.setAttribute("position", new BufferAttribute(new Float32Array(f.flat()), 3));
    this.computeVertexNormals();
  }
}

/* ── Textures ────────────────────────────────────────────────────────────── */
function paint(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  draw(c.getContext("2d")!);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
const sky = () => paint(8, 512, (g) => {
  const f = g.createLinearGradient(0, 0, 0, 512);
  ([[0, "#070b1c"], [0.4, "#131a3d"], [0.72, "#33306a"], [1, "#6d4a7c"]] as const).forEach(([a, c]) => f.addColorStop(a, c));
  g.fillStyle = f; g.fillRect(0, 0, 8, 512);
});
const sign = (text: string, font: string) => paint(1600, 210, (g) => {
  g.font = `800 178px ${font}`;
  g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#fff";
  const w = g.measureText(text).width;
  g.save(); g.translate(800, 112); g.scale(Math.min(1.16, 1560 / w), 1); g.fillText(text, 0, 0); g.restore();
});
const board = (font: string) => paint(960, 660, (g) => {
  g.fillStyle = "#ff9d33"; g.fillRect(0, 0, 960, 660);
  g.fillStyle = "#101833"; g.font = `800 150px ${font}`; g.textBaseline = "top"; g.fillText("Rules", 60, 48);
  for (let i = 0; i < 4; i++) {
    const y = 250 + i * 96;
    g.lineWidth = 20; g.lineCap = g.lineJoin = "round"; g.strokeStyle = "#101833";
    g.beginPath(); g.moveTo(66, y + 26); g.lineTo(90, y + 50); g.lineTo(136, y - 2); g.stroke();
    g.globalAlpha = 0.85; g.fillRect(190, y + 8, [660, 520, 610, 430][i], 34); g.globalAlpha = 1;
  }
});

/* ── Camera ──────────────────────────────────────────────────────────────── */
/* One shot per stop: the point looked at, the angle round it, how far back, and
   where that point sits in the frame so it clears the words. */
interface Shot { x: number; y: number; z: number; az: number; el: number; d: number; fx: number; fy: number }
const shot = (x: number, y: number, z: number, az: number, el: number, d: number, fx: number, fy: number): Shot => ({ x, y, z, az, el, d, fx, fy });
const WIDE: Shot[] = [
  shot(4.4, 4.8, 0, 20, 5, 63, 0.68, 0.57),
  shot(X.rules + 0.8, 2.8, 0, 22, 13, 26, 0.68, 0.53),
  shot(X.scan + 2, 4.9, BELT_Z, -20, 9, 36, 0.62, 0.52),
  shot(PAIR.x, 2, PAIR.z, -30, 14, 19, 0.68, 0.58),
  shot(BENCH.x, 2.3, BENCH.z, 0, 12, 23, 0.69, 0.5),
  shot(5.4, 11.5, -8, 14, 0, 72, 0.72, 0.5),
];
const TALL: Shot[] = [
  shot(4.6, 4.6, 0, 16, 6, 96, 0.56, 0.675),
  shot(X.rules + 0.4, 3, 0, 20, 14, 46, 0.5, 0.3),
  shot(X.scan + 0.6, 3, BELT_Z, -26, 13, 42, 0.5, 0.3),
  shot(PAIR.x, 1.6, PAIR.z, 12, 16, 33, 0.5, 0.3),
  shot(BENCH.x, 2, BENCH.z, 0, 13, 50, 0.5, 0.27),
  shot(2, 14, -10, 10, 0, 128, 0.5, 0.33),
];
const KEYS = Object.keys(WIDE[0]) as (keyof Shot)[];

export interface Plant extends StageActor {
  /** Sets the bench to round i; `picked` lights the plinths once the visitor has chosen. */
  bench(round: number, picked: number | null): void;
}

const glow = (color: string, by: number) => new MeshBasicMaterial({ color: new Color(color).multiplyScalar(by), toneMapped: true });

export function createPlant(o: { canvas: HTMLCanvasElement; font: string; photo: HTMLImageElement; onLost: () => void }): Plant {
  const { canvas } = o;
  const small = Math.min(window.innerWidth, window.innerHeight) < 640;
  const renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  const ratio = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.6);
  renderer.setPixelRatio(ratio);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new Scene();
  scene.background = sky();
  const fog = new Fog("#2a2a5c", 50, 150);
  scene.fog = fog;
  const camera = new PerspectiveCamera(23, 1, 1, 400);

  /* Moonlight from behind, floodlights from the front, and the furnace below. */
  scene.add(new HemisphereLight("#a9b8ff", "#6a4f9a", 1.15));
  const flood = new DirectionalLight("#fff1e0", 1.75);
  flood.position.set(-16, 26, 30);
  flood.castShadow = true;
  flood.shadow.mapSize.setScalar(small ? 1024 : 2048);
  const sc = flood.shadow.camera;
  sc.left = -32; sc.right = 32; sc.top = 24; sc.bottom = -16; sc.far = 90;
  flood.shadow.normalBias = 0.06;
  scene.add(flood, flood.target);
  const moon = new DirectionalLight("#a9bcff", 2.6);
  moon.position.set(14, 22, -40);
  scene.add(moon);
  for (const [x, y, z, p] of [[-9, 4, 5, 22], [4, 5, 5, 26], [14, 5, 7, 24], [1, -8.5, 7, 420], [-14, -8, 5, 260], [16, -8, 5, 260]]) {
    const l = new PointLight("#ff9138", p, 0, 2);
    l.position.set(x, y, z);
    scene.add(l);
  }

  const mat = new MeshStandardMaterial({ vertexColors: true, roughness: 0.48, metalness: 0.18 });
  const kit = new Kit();
  building(kit);
  scene.add(kit.mesh(mat));
  const one = <T extends Object3D>(m: T, x: number, y: number, z: number) => { m.position.set(x, y, z); scene.add(m); return m; };

  /* Lit windows. */
  const panes: [number, number, number][] = [];
  for (let i = 0; i < 7; i++) for (const y of [1.2, 3.1, 5]) panes.push([6 + i * 2, y, -3.46]);
  for (let i = 0; i < 4; i++) panes.push([-16.6 + i * 2, 1.2, -2.78]);
  for (const y of [1.4, 4.1, 6.8]) for (const dx of [-0.7, 0.7]) panes.push([-2.4 + dx, y, -4.88]);
  const dummy = new Object3D();
  const panesMesh = new InstancedMesh(new PlaneGeometry(0.95, 1.05), glow("#ff9d42", 1), panes.length);
  panes.forEach(([x, y, z], i) => {
    dummy.position.set(x, y, z); dummy.updateMatrix();
    panesMesh.setMatrixAt(i, dummy.matrix);
    panesMesh.setColorAt(i, new Color("#ffffff").multiplyScalar((i * 7) % 5 === 0 ? 0.12 : 0.65 + ((i * 13) % 6) * 0.14));
  });
  scene.add(panesMesh);
  /* Lights along the raft, the engines under it, and the tops of the stacks. */
  const dots: [number, number, number][] = [];
  for (let i = 0; i < 20; i++) dots.push([-18 + i * 2, -0.75, 10.5]);
  STACKS.forEach(([x, z, h]) => dots.push([x, h + 0.35, z]));
  dots.push([-2.4, 9, -6.4], [X.launch + 2.6, 1.4, 4.4]);
  const dotsMesh = new InstancedMesh(new SphereGeometry(0.17, 12, 8), glow("#ff8d2b", 2.2), dots.length);
  dots.forEach((p, i) => { dummy.position.set(...p); dummy.updateMatrix(); dotsMesh.setMatrixAt(i, dummy.matrix); });
  scene.add(dotsMesh);
  for (const x of [-12, 1, 14]) { const e = one(new Mesh(new CircleGeometry(1.8, 30), glow("#ff9a3d", 2.6)), x, x === 1 ? -5.1 : -2.35, 2); e.rotation.x = Math.PI / 2; }

  /* The sign on the roof of his box. */
  const rig = new Kit();
  for (let i = 0; i < 4; i++) rig.box(0.2, 1.2, 0.2, C.steelLight, { x: BOX.x - 3.9 + i * 2.6, y: 12.2, z: BOX.z - 0.6 }, 0);
  rig.box(10.2, 1.7, 0.3, C.steelDeep, { x: BOX.x, y: 13, z: BOX.z - 0.6 }, 0.08);
  scene.add(rig.mesh(mat));
  one(new Mesh(new PlaneGeometry(9.7, 1.27), new MeshBasicMaterial({ map: sign("CLOUD FACTORY", o.font), color: new Color("#ffa54d").multiplyScalar(1.5), transparent: true, depthWrite: false })), BOX.x, 13.85, BOX.z - 0.43);

  /* The rule board. */
  one(new Mesh(new PlaneGeometry(4.25, 2.92), new MeshBasicMaterial({ map: board(o.font), color: new Color("#ffffff").multiplyScalar(0.8) })), X.rules + 0.2, 3.8, -1.42);

  /* The inspector: his photograph, in the lit box over the belt. */
  const wall = one(new Mesh(new PlaneGeometry(9, 9.5), new MeshBasicMaterial({ map: paint(64, 64, (g) => { const f = g.createRadialGradient(32, 40, 4, 32, 36, 46); f.addColorStop(0, "#ffb45e"); f.addColorStop(0.5, "#c9662a"); f.addColorStop(1, "#3b2348"); g.fillStyle = f; g.fillRect(0, 0, 64, 64); }) })), BOX.x, 7, BOX.z - 1.3);
  wall.renderOrder = 0;
  const pic = new CanvasTexture(o.photo);
  pic.colorSpace = SRGBColorSpace; pic.anisotropy = 8;
  const PH = 8.7, PW = (PH * o.photo.naturalWidth) / o.photo.naturalHeight;
  const face = one(new Mesh(new PlaneGeometry(PW, PH), new MeshBasicMaterial({ map: pic, transparent: true, alphaTest: 0.06, color: new Color("#f4eee8").multiplyScalar(0.93) })), BOX.x - 0.1, 2.6 + PH / 2, BOX.z + 0.9);
  face.renderOrder = 1;

  /* The belt's moving surface. */
  const tread = paint(128, 32, (g) => { g.fillStyle = "#161e38"; g.fillRect(0, 0, 128, 32); g.fillStyle = "#2c3860"; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32 + 8, 0); g.lineTo(i * 32 + 18, 16); g.lineTo(i * 32 + 8, 32); g.lineTo(i * 32, 32); g.lineTo(i * 32 + 10, 16); g.fill(); } });
  tread.wrapS = RepeatWrapping;
  const beltLen = X.launch - X.start + 3;
  tread.repeat.set(beltLen / 5, 1);
  const belt = one(new Mesh(new PlaneGeometry(beltLen, 1.9), new MeshStandardMaterial({ map: tread, roughness: 0.7 })), (X.launch + X.start) / 2 - 0.5, DECK + 0.01, BELT_Z);
  belt.rotation.x = -Math.PI / 2;
  belt.receiveShadow = true;

  /* The arch's 57 lamps, and the light across it. */
  const lamps = new InstancedMesh(new SphereGeometry(0.15, 12, 8), new MeshBasicMaterial({ color: "#ffffff" }), LAMPS);
  for (let i = 0; i < LAMPS; i++) { const a = -0.62 + (i / (LAMPS - 1)) * (Math.PI + 1.24); dummy.position.set(X.scan - 0.3, 2.3 + Math.sin(a) * 3.14, BELT_Z + Math.cos(a) * 3.14); dummy.updateMatrix(); lamps.setMatrixAt(i, dummy.matrix); lamps.setColorAt(i, new Color("#ffb45e")); }
  scene.add(lamps);
  const curtain = new Mesh(new CircleGeometry(2.3, 48), new MeshBasicMaterial({ color: "#8fb8ff", transparent: true, opacity: 0.16, side: DoubleSide, depthWrite: false, blending: AdditiveBlending }));
  curtain.rotation.y = Math.PI / 2;
  one(curtain, X.scan, 2.3, BELT_Z);
  const bar = one(new Mesh(new PlaneGeometry(4.5, 0.09), new MeshBasicMaterial({ color: new Color("#bcd6ff").multiplyScalar(1.8), side: DoubleSide, transparent: true, depthWrite: false })), X.scan, 2.3, BELT_Z);
  bar.rotation.y = Math.PI / 2;

  /* The press that fits the lock. */
  const pk = new Kit();
  pk.cyl(0.34, 1.6, C.pale, { y: 0.3 }).box(1.4, 0.36, 1.5, C.steelDark, {}, 0.08);
  const press = pk.mesh(mat);
  one(press, X.fix, 3.4, BELT_Z);

  /* Two arms over the belt, reading the board. */
  const arms = [-1.7, 2.4].map((dx, i) => {
    const base = new Kit().cyl(0.8, 0.7, C.steelDark, {}, 0.66).mesh(mat);
    one(base, X.rules + dx, 0, BELT_Z + (i ? 3 : -2.4));
    const turn = new Group(); turn.position.y = 0.7; base.add(turn);
    turn.add(new Kit().cyl(0.55, 0.5, C.orange, {}).mesh(mat));
    const low = new Group(); low.position.y = 0.6; turn.add(low);
    low.add(new Kit().box(0.56, 3, 0.56, C.orange, { y: 0 }, 0.14).roll(0.44, 0.8, C.steelDark, { along: "x" }).roll(0.38, 0.76, C.steelDark, { y: 3, along: "x" }).mesh(mat));
    const high = new Group(); high.position.y = 3; low.add(high);
    high.add(new Kit().box(0.42, 2.5, 0.42, C.orange, {}, 0.12).cyl(0.3, 0.4, C.steelDark, { y: 2.4 }).box(0.8, 0.16, 0.3, C.pale, { y: 2.75 }, 0.03).box(0.14, 0.5, 0.26, C.pale, { x: -0.34, y: 2.8 }, 0.02).box(0.14, 0.5, 0.26, C.pale, { x: 0.34, y: 2.8 }, 0.02).mesh(mat));
    turn.rotation.y = i ? Math.PI : 0;
    return { turn, low, high, face: i ? Math.PI : 0 };
  });

  /* The pools of things on the belt. */
  const MAX = 24;
  const geos = KINDS.flatMap((k) => [resource(k, false), resource(k, true)]);
  const pools = geos.map((g) => { const m = new InstancedMesh(g, mat, MAX); m.castShadow = true; m.frustumCulled = false; scene.add(m); return m; });
  const lockKit = new Kit(); padlock(lockKit, 0, 0, 0, 1);
  const locks = new InstancedMesh(lockKit.geo(), mat, MAX);
  const rings = new InstancedMesh(new TorusGeometry(0.86, 0.07, 10, 40), glow("#ff3322", 2.4), MAX);
  const orbs = new InstancedMesh(new SphereGeometry(0.34, 16, 12), glow("#ffc37a", 2.6), MAX);
  for (const m of [locks, rings, orbs]) { m.frustumCulled = false; scene.add(m); }

  /* The bench: three plinths the visitor judges. */
  const bench = [0, 1, 2].map((i) => { const m = one(new Mesh(geos[0], mat), BENCH.x + (i - 1) * 3, BENCH.y, BENCH.z); m.castShadow = true; m.scale.setScalar(1.45); return m; });
  const halos = [0, 1, 2].map((i) => { const m = one(new Mesh(new TorusGeometry(1.16, 0.09, 10, 48), new MeshBasicMaterial({ color: "#ffb45e" })), BENCH.x + (i - 1) * 3, BENCH.y + 0.02, BENCH.z); m.rotation.x = Math.PI / 2; return m; });
  const plinths = [0, 1, 2].map((i) => one(new Kit().cyl(1.25, 1.2, C.steel, {}, 1.05, 34).cyl(1.12, 0.3, C.orange, { y: 1.2 }, 1.12, 34).mesh(mat), BENCH.x + (i - 1) * 3, 0, BENCH.z));
  let round = 0;
  let picked: number | null = null;
  const dress = () => ROUNDS[round].choices.forEach((c, i) => { bench[i].geometry = geos[KINDS.indexOf(c.kind) * 2 + (picked !== null && i === ROUNDS[round].broken ? 1 : 0)]; });
  dress();

  /* The pair: two plain things, and the spark between them. */
  const left = one(new Mesh(geos[KINDS.indexOf("server") * 2], mat), PAIR.x - 1.7, 0.7, PAIR.z);
  const right = one(new Mesh(geos[KINDS.indexOf("key") * 2], mat), PAIR.x + 1.7, 0.7, PAIR.z);
  left.scale.setScalar(1.4); right.scale.setScalar(1.4); left.castShadow = right.castShadow = true; left.rotation.y = 0.3; right.rotation.y = -0.3;
  const arc = new Mesh(new TubeGeometry(new CatmullRomCurve3([new Vector3(-1.1, 1.7, 0), new Vector3(-0.5, 2.5, 0.2), new Vector3(0.4, 2.45, -0.1), new Vector3(1.1, 1.8, 0)]), 40, 0.075, 8), glow("#ff3a26", 3));
  one(arc, PAIR.x, 0.7, PAIR.z);
  const pads = [-1.7, 1.7].map((dx) => one(new Kit().cyl(1.2, 0.6, C.steel, {}, 1, 32).cyl(1.05, 0.12, C.orange, { y: 0.58 }, 1.05, 32).mesh(mat), PAIR.x + dx, 0, PAIR.z));
  /* Props wait under the floor until their stop. */
  const rise = (o3: Object3D, y: number, up: number, hidden: number) => { o3.visible = up > 0.01; o3.position.y = y - hidden * (1 - up); };

  /* The moon: one light for each account, packed like a sunflower's seeds. */
  const pos = new Float32Array(ACCOUNTS * 3), tint = new Float32Array(ACCOUNTS * 3), phase = new Float32Array(ACCOUNTS);
  const warm = new Color("#ffb45e"), white = new Color("#fff3dd"), hot = new Color("#ff5a35"), cc = new Color();
  const spot = (i: number, v: Vector3) => { const [x, y] = seed(i, ACCOUNTS); return v.set(MOON.x + x * MOON.r, MOON.y + y * MOON.r, MOON.z); };
  const v = new Vector3();
  for (let i = 0; i < ACCOUNTS; i++) {
    spot(i, v).toArray(pos, i * 3);
    cc.copy(white).lerp(warm, Math.sqrt(i / ACCOUNTS));
    if ((i * 97) % 211 === 5) cc.copy(hot);
    cc.toArray(tint, i * 3);
    phase[i] = ((i * 137) % 100) / 100;
  }
  const mg = new BufferGeometry();
  mg.setAttribute("position", new BufferAttribute(pos, 3));
  mg.setAttribute("tint", new BufferAttribute(tint, 3));
  mg.setAttribute("phase", new BufferAttribute(phase, 1));
  const moonMat = new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending,
    uniforms: { t: { value: 0 }, px: { value: 4 }, lift: { value: 1 } },
    vertexShader: "attribute vec3 tint; attribute float phase; uniform float t, px; varying vec3 c; varying float tw; void main(){ c = tint; tw = 0.72 + 0.28 * sin(t * 1.6 + phase * 6.283); vec4 p = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p; gl_PointSize = px / -p.z; }",
    fragmentShader: "uniform float lift; varying vec3 c; varying float tw; void main(){ float r = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.34, r); if (a < 0.01) discard; gl_FragColor = vec4(c * tw * lift, a); }",
  });
  const accounts = new Points(mg, moonMat);
  accounts.frustumCulled = false;
  scene.add(accounts);
  /* A soft disc behind it, so the lights sit on something. */
  const haze = one(new Mesh(new CircleGeometry(MOON.r * 1.5, 64), new MeshBasicMaterial({ map: paint(256, 256, (g) => { const f = g.createRadialGradient(128, 128, 8, 128, 128, 128); f.addColorStop(0, "rgba(255,170,90,.5)"); f.addColorStop(0.6, "rgba(150,90,140,.26)"); f.addColorStop(1, "rgba(60,50,120,0)"); g.fillStyle = f; g.fillRect(0, 0, 256, 256); }), transparent: true, depthWrite: false, fog: false })), MOON.x, MOON.y, MOON.z - 2);
  haze.renderOrder = -1;

  /* The sea of cloud. */
  const cloudMat = new MeshStandardMaterial({ color: "#a4b0e6", emissive: "#2f3474", emissiveIntensity: 0.6, roughness: 1 });
  const puffs: [number, number, number, number][] = [];
  const rnd = MathUtils.seededRandom;
  rnd(7);
  for (let i = 0; i < 300; i++) {
    const z = -62 + rnd() * 84;
    const near = z > 6;
    const x = (rnd() - 0.5) * (near ? 84 : 150);
    const s = 2.2 + rnd() * (near ? 2.6 : 5.4);
    puffs.push([x, -7 - s * 0.3 - rnd() * 2 - (near ? 1.4 : 0) + (Math.abs(x) > 32 ? 2.4 : 0), z, s]);
  }
  for (let i = 0; i < 60; i++) { const a = (i / 60) * Math.PI * 2; puffs.push([1 + Math.cos(a) * 22, -5.4 - rnd() * 1.6, Math.sin(a) * 10 + 0.6, 2 + rnd() * 1.5]); }
  const clouds = new InstancedMesh(new IcosahedronGeometry(1, 3), cloudMat, puffs.length);
  puffs.forEach(([x, y, z, s], i) => { dummy.position.set(x, y, z); dummy.scale.set(s * 1.25, s * 0.82, s); dummy.rotation.set(0, i, 0); dummy.updateMatrix(); clouds.setMatrixAt(i, dummy.matrix); });
  clouds.frustumCulled = false;
  scene.add(clouds);
  /* Steam from the stacks. */
  const STEAM = 8;
  const steam = new InstancedMesh(new IcosahedronGeometry(1, 2), new MeshStandardMaterial({ color: "#a9b2d8", emissive: "#2f3360", emissiveIntensity: 0.6, roughness: 1 }), STACKS.length * STEAM);
  steam.frustumCulled = false;
  scene.add(steam);

  /* ── Every frame ─────────────────────────────────────────────────────────── */
  let clock = 70;
  const from = new Vector3(), to = new Vector3();
  const LAMP_ON = new Color("#ffb45e").multiplyScalar(1.35), LAMP_RED = new Color("#ff2e1c").multiplyScalar(2.2), lampNow = new Color("#ffffff");

  function belts(t: number) {
    tread.offset.x = -(t * 1.25) / 5;
    const n = new Array<number>(pools.length).fill(0);
    let nl = 0, nr = 0, no = 0, alarm = 0, pressAt = 9;
    for (const it of itemsAt(t)) {
      const p = KINDS.indexOf(it.kind) * 2 + (it.broken && !it.fixed ? 1 : 0);
      const near = Math.abs(it.x - X.scan);
      if (it.broken && it.scanned && it.x < X.scan + 3) alarm = Math.max(alarm, 1 - (it.x - X.scan) / 3);
      if (it.broken) pressAt = Math.min(pressAt, Math.abs(it.x - X.fix));
      if (it.flight > 0) {
        if (it.flight > 1) continue;
        const f = MathUtils.smoothstep(it.flight, 0, 1);
        from.set(X.launch, DECK + 0.6, BELT_Z);
        spot((((it.n * 83) % ACCOUNTS) + ACCOUNTS) % ACCOUNTS, to);
        dummy.position.lerpVectors(from, to, f * f);
        dummy.position.y += Math.sin(f * Math.PI) * 5;
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(1 - f * 0.25);
        dummy.updateMatrix();
        orbs.setMatrixAt(no++, dummy.matrix);
        continue;
      }
      dummy.position.set(it.x, DECK + 0.02, BELT_Z);
      dummy.rotation.set(0, 0.18 * Math.sin(it.n * 2.3), 0);
      dummy.scale.setScalar(1.12 * MathUtils.smoothstep(it.x, X.start, X.start + 1.2) + 0.02 + (near < 0.6 ? 0.05 : 0));
      dummy.updateMatrix();
      if (n[p] < MAX) pools[p].setMatrixAt(n[p]++, dummy.matrix);
      if (it.broken && it.scanned && !it.fixed && nr < MAX) {
        dummy.position.y = DECK + 0.12;
        dummy.rotation.set(Math.PI / 2, 0, 0);
        dummy.scale.setScalar(1 + Math.sin(t * 6) * 0.04);
        dummy.updateMatrix();
        rings.setMatrixAt(nr++, dummy.matrix);
      }
      if (it.fixed && nl < MAX) {
        dummy.position.set(it.x, DECK + 0.3, BELT_Z + 0.78);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(0.9);
        dummy.updateMatrix();
        locks.setMatrixAt(nl++, dummy.matrix);
      }
    }
    pools.forEach((m, i) => { m.count = n[i]; m.instanceMatrix.needsUpdate = true; });
    for (const [m, c] of [[locks, nl], [rings, nr], [orbs, no]] as const) { m.count = c; m.instanceMatrix.needsUpdate = true; }
    press.position.y = 2.7 + Math.min(1, pressAt / 1.1) * 1.2;
    lampNow.copy(LAMP_ON).lerp(LAMP_RED, alarm * (0.7 + 0.3 * Math.sin(t * 22)));
    for (let i = 0; i < LAMPS; i++) lamps.setColorAt(i, alarm > 0 || (i + Math.floor(t * 9)) % 9 ? lampNow : cc.set("#fff").multiplyScalar(1.8));
    lamps.instanceColor!.needsUpdate = true;
    (curtain.material as MeshBasicMaterial).color.set(alarm > 0.05 ? "#ff5a44" : "#8fb8ff");
    bar.position.y = 2.3 + Math.sin(t * 2.6) * 1.1;
  }

  function moving(t: number) {
    arms.forEach((a, i) => {
      const q = t * 0.9 + i * 2.4;
      a.turn.rotation.y = a.face + Math.sin(q) * 0.55;
      a.low.rotation.x = 0.42 + Math.sin(q * 1.3) * 0.16;
      a.high.rotation.x = 1.25 + Math.sin(q * 1.3 + 1) * 0.28;
    });
    STACKS.forEach(([x, z, h], s) => {
      for (let i = 0; i < STEAM; i++) {
        const f = (t * 0.09 + i / STEAM + s * 0.31) % 1;
        dummy.position.set(x + f * f * 6 + Math.sin(i * 5 + t * 0.4) * 0.3, h + 0.4 + f * 9, z - f * 2);
        dummy.rotation.set(i, i * 2, 0);
        dummy.scale.setScalar(0.001 + Math.sin(Math.min(1, f * 1.15) * Math.PI) * (0.7 + f * 1.5));
        dummy.updateMatrix();
        steam.setMatrixAt(s * STEAM + i, dummy.matrix);
      }
    });
    steam.instanceMatrix.needsUpdate = true;
    clouds.position.x = Math.sin(t * 0.05) * 2.4;
    clouds.position.y = Math.sin(t * 0.35) * 0.25;
    moonMat.uniforms.t.value = t;
    moonMat.uniforms.lift.value = 0.8 + 0.5 * MathUtils.smoothstep(at, 4, 5);
    arc.scale.y = 1 + Math.sin(t * 9) * 0.06;
    (arc.material as MeshBasicMaterial).color.set("#ff3a26").multiplyScalar(1.5 + Math.sin(t * 7) * 0.4);
    const benchUp = MathUtils.smoothstep(0.75 - Math.abs(at - 4), 0, 0.5), pairUp = MathUtils.smoothstep(0.75 - Math.abs(at - 3), 0, 0.5);
    plinths.forEach((m, i) => { rise(m, 0, benchUp, 3); rise(bench[i], BENCH.y, benchUp, 3); rise(halos[i], BENCH.y + 0.02, benchUp, 3); });
    pads.forEach((m) => rise(m, 0, pairUp, 3)); rise(left, 0.7, pairUp, 3); rise(right, 0.7, pairUp, 3); rise(arc, 0.7, pairUp, 3);
    bench.forEach((m, i) => {
      m.rotation.y = Math.sin(t * 0.7 + i) * 0.35;
      const h = halos[i].material as MeshBasicMaterial;
      const wrong = i === ROUNDS[round].broken;
      h.color.set(picked === null ? "#ffb45e" : wrong ? "#ff3322" : "#8fb8ff").multiplyScalar(picked === null ? 1 : wrong ? 2.6 : 0.9);
    });
  }

  let w = 1, h = 1, stop = 0, at = 0;
  const now = { ...WIDE[0] };
  function view(t: number) {
    const tall = w / h < 0.9;
    const shots = tall ? TALL : WIDE;
    const i = Math.min(shots.length - 2, Math.max(0, Math.floor(at)));
    const f = MathUtils.smoothstep(at - i, 0.12, 0.88);
    for (const key of KEYS) now[key] = MathUtils.lerp(shots[i][key], shots[i + 1][key], f);
    const az = MathUtils.degToRad(now.az + Math.sin(t * 0.22) * 0.8), el = MathUtils.degToRad(now.el);
    const d = now.d * (tall ? Math.max(1, 0.47 / (w / h)) : Math.max(1, 1.5 / (w / h)));
    camera.position.set(now.x + Math.sin(az) * Math.cos(el) * d, now.y + Math.sin(el) * d, now.z + Math.cos(az) * Math.cos(el) * d);
    camera.lookAt(now.x, now.y, now.z);
    fog.near = d + 4;
    fog.far = d + 100;
    camera.setViewOffset(w, h, (0.5 - now.fx) * w, (0.5 - now.fy) * h, w, h);
    moonMat.uniforms.px.value = h * ratio * 1.95;
  }

  const composer = new EffectComposer(renderer, new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: small ? 2 : 4 }));
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new Vector2(1, 1), 0.34, 0.5, 1);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  function frame(dt: number) {
    clock += dt;
    at = MathUtils.damp(at, stop, 6.5, dt);
    if (Math.abs(at - stop) < 0.0005) at = stop;
    belts(clock);
    moving(clock);
    view(clock);
    composer.render(dt);
  }

  let raf = 0, prev = 0;
  const loop = (ms: number) => { raf = requestAnimationFrame(loop); const dt = Math.min(0.05, (ms - (prev || ms)) / 1000); prev = ms; frame(dt); };
  const lost = (e: Event) => { e.preventDefault(); cancelAnimationFrame(raf); raf = 0; o.onLost(); };
  canvas.addEventListener("webglcontextlost", lost);

  const api: Plant = {
    scrollTo(s, jump) { stop = Math.min(WIDE.length - 1, Math.max(0, s)); if (jump) at = stop; },
    bench(r, p) { round = r; picked = p; dress(); },
    resize() {
      w = Math.max(1, canvas.clientWidth); h = Math.max(1, canvas.clientHeight);
      renderer.setSize(w, h, false);
      composer.setPixelRatio(ratio);
      composer.setSize(w, h);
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
      geos.forEach((g) => g.dispose());
      (scene.background as CanvasTexture).dispose();
      flood.shadow.map?.dispose();
      composer.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
  api.resize();
  return api;
}
