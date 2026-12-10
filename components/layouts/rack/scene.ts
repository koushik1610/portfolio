/* A security appliance: the server, sealed, with a key vault, a signed
   controller and a gate, inside a dome that attacks break on. Modelled from the proportions of published photographs of
   eight-accelerator machines: a drive front, a wall of fans, two processors
   between banks of memory, and a tray of eight tall heatsinks above them. No
   maker's marks: it is nobody's machine, and it is not Yahoo's.

   Loaded only by this theme, after first paint (Teardown.tsx). The canvas is
   transparent, so the name in the page shows behind the machine. */

import {
  BoxGeometry, BufferGeometry, CapsuleGeometry, Color, ConeGeometry, DoubleSide, ExtrudeGeometry, Float32BufferAttribute, IcosahedronGeometry, LineBasicMaterial, LineSegments, Quaternion, RingGeometry, Shape, SphereGeometry, WireframeGeometry, CylinderGeometry, DirectionalLight, Group, HemisphereLight, InstancedMesh, LinearFilter, MathUtils,
  Mesh, MeshBasicMaterial, MeshStandardMaterial, NeutralToneMapping, Object3D, PCFShadowMap, PerspectiveCamera, PlaneGeometry,
  PMREMGenerator, Scene, ShadowMaterial, SRGBColorSpace, Texture, TorusGeometry, Vector3, WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { Kit } from "@/components/layouts/_shared/kit";
import { GATE_AT, LAYERS, LANES, STOPS, between, clamp01, createPulses, litAt, offsetAt, stepPulses, type Layer } from "./machine";

const C = {
  zinc: "#c9d0d0", zincDark: "#8f9a9c", shell: "#2b3235", shell2: "#434c50", black: "#14181a", pcb: "#10483a", pcb2: "#0c3a2f",
  alu: "#dde2e2", copper: "#c4693a", gold: "#d9aa4c", chip: "#1d2224", white: "#f2f4f1", hot: "#f04e14",
};

/* ── Parts ───────────────────────────────────────────────────────────────── */
/* Two kits a layer: m is bare metal, p is paint, plastic and board. */
interface Part { m: Kit; p: Kit }
const part = (): Part => ({ m: new Kit(), p: new Kit() });

/** A shield, standing up, its middle at 0, about 2 tall before scale. */
function shield(s: number, depth: number): ExtrudeGeometry {
  const p = new Shape();
  p.moveTo(0, 1); p.lineTo(0.82, 0.72); p.lineTo(0.82, 0.02); p.bezierCurveTo(0.82, -0.55, 0.42, -0.88, 0, -1.05);
  p.bezierCurveTo(-0.42, -0.88, -0.82, -0.55, -0.82, 0.02); p.lineTo(-0.82, 0.72); p.lineTo(0, 1);
  const g = new ExtrudeGeometry(p, { depth: depth / s, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2, curveSegments: 10 });
  g.scale(s, s, s);
  return g;
}
/** A shield with a keyhole in it, facing +z. */
function crest(k: Kit, x: number, y: number, z: number, s: number, face: string, hole: string) {
  k.add(shield(s, 0.1), face, { x, y, z });
  k.roll(0.2 * s, 0.06, hole, { x, y: y + 0.18 * s, z: z + 0.2 }, 20).box(0.17 * s, 0.62 * s, 0.06, hole, { x, y: y - 0.42 * s, z: z + 0.2 }, 0);
}
/** A padlock, facing +z, its bottom at y. */
function padlock({ m, p }: Part, x: number, y: number, z: number, s: number) {
  p.box(1.2 * s, 0.95 * s, 0.5 * s, C.hot, { x, y, z }, 0.1 * s).roll(0.14 * s, 0.06, C.black, { x, y: y + 0.55 * s, z: z + 0.26 * s }, 16).box(0.1 * s, 0.34 * s, 0.06, C.black, { x, y: y + 0.18 * s, z: z + 0.25 * s }, 0);
  m.add(new TorusGeometry(0.36 * s, 0.1 * s, 12, 24, Math.PI), C.alu, { x, y: y + 1.1 * s, z });
  for (const d of [-0.36, 0.36]) m.cyl(0.1 * s, 0.25 * s, C.alu, { x: x + d * s, y: y + 0.88 * s, z }, 0.1 * s, 12);
}

function chassis({ m, p }: Part) {
  m.box(8.8, 0.12, 5.5, C.zinc, {}, 0.02);
  /* Near and far walls stop low, so the open machine shows its inside. */
  for (const z of [-2.72, 2.72]) {
    p.box(8.8, 1.25, 0.1, C.shell, { z }, 0.02);
    m.box(8.8, 0.06, 0.16, C.zincDark, { y: 1.25, z }, 0.01);
    for (let i = 0; i < 9; i++) m.roll(0.05, 0.16, C.alu, { x: -4 + i, y: 0.62, z }, 12);
  }
  p.box(0.1, 1.25, 5.5, C.shell, { x: 4.35 }, 0.02);
  /* Four power supplies along the back. */
  for (let i = 0; i < 4; i++) {
    const z = -1.98 + i * 1.32;
    m.box(1.55, 1.05, 1.16, C.zincDark, { x: 3.5, y: 0.12, z }, 0.03).box(0.06, 0.94, 1.04, C.alu, { x: 4.42, y: 0.18, z }, 0.01);
    for (let k = 0; k < 6; k++) p.box(0.03, 0.06, 0.8, C.black, { x: 4.46, y: 0.28 + k * 0.13, z: z - 0.06 }, 0);
    p.box(0.22, 0.12, 0.34, C.shell2, { x: 4.54, y: 0.95, z }, 0.04);
  }
  /* The front: sixteen drives in two rows under a vent, and two handles. */
  p.box(0.14, 2.95, 5.5, C.shell, { x: -4.4 }, 0.03);
  for (let r = 0; r < 2; r++) for (let i = 0; i < 8; i++) {
    const z = -2.2 + i * 0.63;
    const y = 0.22 + r * 0.76;
    p.box(0.14, 0.68, 0.56, C.shell2, { x: -4.5, y, z }, 0.03).box(0.06, 0.5, 0.3, C.black, { x: -4.57, y: y + 0.12, z: z - 0.06 }, 0.02);
    m.box(0.07, 0.56, 0.06, C.alu, { x: -4.6, y: y + 0.06, z: z + 0.2 }, 0.02);
    p.box(0.07, 0.05, 0.05, C.white, { x: -4.6, y: y + 0.04, z: z - 0.18 }, 0);
  }
  for (let r = 0; r < 8; r++) for (let i = 0; i < 26; i++) p.box(0.05, 0.085, 0.13, C.black, { x: -4.46, y: 1.86 + r * 0.125, z: -2.42 + i * 0.194 + (r % 2) * 0.05 }, 0);
  for (const z of [-2.95, 2.95]) {
    m.box(0.14, 2.95, 0.36, C.zincDark, { x: -4.4, z }, 0.03).box(0.5, 0.14, 0.14, C.alu, { x: -4.7, y: 0.75, z }, 0.04).box(0.5, 0.14, 0.14, C.alu, { x: -4.7, y: 2.05, z }, 0.04).box(0.14, 1.44, 0.14, C.alu, { x: -4.95, y: 0.75, z }, 0.05);
  }
  p.cyl(0.08, 0.05, C.hot, { x: -4.5, y: 2.86, z: 2.4 });
  for (const x of [-3.6, 3.6]) for (const z of [-2.2, 2.2]) p.cyl(0.24, 0.16, C.black, { x, y: -0.16, z });
}

function fans({ m, p }: Part) {
  for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) {
    const at = fanAt(r, i);
    for (const d of [-0.58, 0.58]) p.box(0.62, 1.24, 0.06, C.black, { x: at.x, y: at.y - 0.62, z: at.z + d }, 0.01);
    for (const d of [-0.6, 0.56]) p.box(0.62, 0.06, 1.2, C.black, { x: at.x, y: at.y + d, z: at.z }, 0.01);
    for (const x of [-0.28, 0.28]) m.add(new TorusGeometry(0.55, 0.045, 10, 40), C.zincDark, { x: at.x + x, y: at.y, z: at.z, ry: Math.PI / 2 });
    p.box(0.03, 0.5, 0.06, C.hot, { x: at.x - 0.31, y: at.y + 0.1, z: at.z + 0.5 }, 0);
  }
  m.box(0.1, 2.6, 5.2, C.zinc, { x: -2.98, y: 0.14 }, 0.01);
}
const fanAt = (r: number, i: number) => ({ x: -3.5, y: 0.8 + r * 1.27, z: -1.92 + i * 1.28 });

function board({ m, p }: Part) {
  p.box(5.3, 0.1, 5.1, C.pcb, { x: -0.15, y: 0.34 }, 0.02);
  for (const x of [-2.6, -0.15, 2.3]) for (const z of [-2.3, 2.3]) m.cyl(0.09, 0.24, C.gold, { x, y: 0.12, z });
  for (const z of [-1.28, 1.28]) {
    m.box(1.2, 0.1, 1.36, C.copper, { x: -0.9, y: 0.44, z }, 0.01).box(1.3, 0.12, 1.46, C.alu, { x: -0.9, y: 0.54, z }, 0.01);
    for (let i = 0; i < 15; i++) m.box(0.032, 0.52, 1.42, C.alu, { x: -1.5 + i * 0.086, y: 0.66, z }, 0);
    for (const x of [-1.42, -0.38]) for (const d of [-0.62, 0.62]) m.cyl(0.07, 0.16, C.zincDark, { x, y: 1.1, z: z + d }, 0.07, 12);
  }
  /* Regulators, capacitors, chips and the long slots the accelerators plug into. */
  for (let i = 0; i < 12; i++) p.box(0.17, 0.13, 0.2, C.chip, { x: -1.95 + i * 0.2, y: 0.44, z: 0.16 }, 0.01).cyl(0.06, 0.18, C.zincDark, { x: -1.95 + i * 0.2, y: 0.44, z: -0.18 }, 0.06, 10);
  for (let i = 0; i < 8; i++) p.box(0.15, 0.2, 1.1, i % 2 ? C.black : C.pcb2, { x: 1.02 + i * 0.18, y: 0.44, z: -1.5 }, 0.01);
  m.box(0.72, 0.1, 0.72, C.zincDark, { x: 1.7, y: 0.44, z: 0.3 }, 0.02);
  for (let i = 0; i < 9; i++) m.box(0.68, 0.16, 0.03, C.alu, { x: 1.7, y: 0.54, z: 0.02 + i * 0.07 }, 0);
  for (let i = 0; i < 26; i++) m.box(0.5 + ((i * 7) % 5) * 0.25, 0.008, 0.02, C.copper, { x: -1.95 + ((i * 11) % 17) * 0.25, y: 0.441, z: -2.45 + i * 0.19 }, 0);
}

function memory({ m, p }: Part) {
  /* The key vault: two sealed boxes with a wheel on each. */
  for (const z of [-1.28, 1.28]) {
    const x = 0.4;
    m.box(1.06, 0.78, 1.9, C.alu, { x, y: 0.46, z }, 0.07).box(1.12, 0.1, 1.96, C.zincDark, { x, y: 1.0, z }, 0.03);
    m.cyl(0.42, 0.1, C.zinc, { x, y: 1.22, z }, 0.42, 36).add(new TorusGeometry(0.27, 0.045, 10, 30), C.zincDark, { x, y: 1.46, z, rx: Math.PI / 2 }).cyl(0.07, 0.2, C.zincDark, { x, y: 1.3, z });
    for (let i = 0; i < 3; i++) m.box(0.54, 0.05, 0.06, C.zincDark, { x, y: 1.43, z, ry: (i * Math.PI) / 3 }, 0);
    for (let i = 0; i < 8; i++) m.cyl(0.035, 0.05, C.zincDark, { x: x + Math.cos(i * 0.785) * 0.36, y: 1.31, z: z + Math.sin(i * 0.785) * 0.36 }, 0.035, 8);
    p.box(0.34, 0.06, 0.1, C.hot, { x, y: 1.23, z: z + 0.74 }, 0).cyl(0.05, 0.08, C.black, { x: x + 0.3, y: 1.23, z: z - 0.74 }, 0.05, 12);
  }
  for (const z of [-1.28, 1.28]) for (const x0 of [-2.32]) for (let i = 0; i < 5; i++) {
    const x = x0 + i * 0.17;
    p.box(0.05, 0.66, 1.86, C.pcb2, { x, y: 0.48, z }, 0);
    m.box(0.055, 0.05, 1.8, C.gold, { x, y: 0.44, z }, 0);
    for (let k = 0; k < 7; k++) p.box(0.1, 0.34, 0.2, C.chip, { x, y: 0.64, z: z - 0.76 + k * 0.255 }, 0.01);
    p.box(0.11, 0.09, 1.82, C.white, { x, y: 1.07, z }, 0);
    for (const d of [-1, 1]) p.box(0.1, 0.34, 0.12, C.shell2, { x, y: 0.42, z: z + d }, 0.02);
  }
}

const MODULES = [-1.95, -0.65, 0.65, 1.95].flatMap((x) => [-1.4, 1.4].map((z) => [x, z] as const));
function accelerators({ m, p }: Part) {
  p.box(6, 0.12, 5.2, C.pcb, { y: 1.34 }, 0.02);
  m.box(6.2, 0.08, 5.3, C.zincDark, { y: 1.26 }, 0.02);
  for (const [x, z] of MODULES) {
    p.box(1.16, 0.2, 2.06, C.black, { x, y: 1.46, z }, 0.04);
    m.box(1.1, 0.1, 1.98, C.copper, { x, y: 1.66, z }, 0.02);
    for (let i = 0; i < 17; i++) m.box(0.026, 0.84, 1.92, C.alu, { x: x - 0.52 + i * 0.065, y: 1.76, z }, 0);
    for (const d of [-0.62, 0, 0.62]) m.roll(0.05, 1.14, C.copper, { x, y: 2.32, z: z + d, along: "x" }, 12);
    p.box(1.18, 0.1, 0.24, C.shell, { x, y: 2.58, z: z - 0.86 }, 0.02).box(1.18, 0.1, 0.24, C.shell, { x, y: 2.58, z: z + 0.86 }, 0.02);
    p.box(0.34, 0.012, 0.1, C.white, { x: x - 0.3, y: 2.68, z: z + 0.86 }, 0);
  }
  for (const x of [-1.95, -0.65, 0.65, 1.95]) { m.box(0.5, 0.1, 0.5, C.zincDark, { x, y: 1.46 }, 0.01); for (let i = 0; i < 7; i++) m.box(0.46, 0.34, 0.025, C.alu, { x, y: 1.56, z: -0.2 + i * 0.066 }, 0); }
  for (const z of [-2.5, 2.5]) m.roll(0.07, 5.6, C.copper, { y: 1.56, z, along: "x" });
}

function controller({ m, p }: Part) {
  const X = 1.75, Y = 0.86, Z = 1.55;
  p.box(1.9, 0.08, 1.5, C.pcb, { x: X, y: Y - 0.08, z: Z }, 0.02);
  for (const dx of [-0.84, 0.84]) for (const dz of [-0.64, 0.64]) m.cyl(0.07, 0.13, C.gold, { x: X + dx, y: Y - 0.2, z: Z + dz }, 0.07, 12).cyl(0.06, 0.04, C.alu, { x: X + dx, y: Y, z: Z + dz }, 0.06, 12);
  /* The controller chip under its heatsink, with memory, a battery and a clock beside it. */
  p.box(0.62, 0.07, 0.62, C.black, { x: X - 0.1, y: Y, z: Z - 0.05 }, 0.01).box(0.56, 0.07, 0.56, C.hot, { x: X - 0.1, y: Y + 0.07, z: Z - 0.05 }, 0.01);
  for (let i = 0; i < 9; i++) m.box(0.022, 0.2, 0.5, C.alu, { x: X - 0.33 + i * 0.058, y: Y + 0.14, z: Z - 0.05 }, 0);
  for (let i = 0; i < 3; i++) p.box(0.24, 0.06, 0.2, C.chip, { x: X - 0.66, y: Y, z: Z - 0.34 + i * 0.32 }, 0.01);
  m.cyl(0.2, 0.05, C.zinc, { x: X + 0.42, y: Y + 0.03, z: Z - 0.42 }, 0.2, 28).cyl(0.12, 0.02, C.zincDark, { x: X + 0.42, y: Y + 0.08, z: Z - 0.42 }, 0.12, 24);
  p.cyl(0.23, 0.05, C.black, { x: X + 0.42, y: Y, z: Z - 0.42 }, 0.23, 28);
  /* Signed: the shield on the chip. */
  m.add(shield(0.22, 0.03), C.gold, { x: X - 0.1, y: Y + 0.37, z: Z - 0.05, rx: -Math.PI / 2 });
  /* Two network ports and a service port on the edge. */
  for (const z of [0.0, 0.42]) { m.box(0.5, 0.32, 0.36, C.zinc, { x: X + 0.74, y: Y, z: Z + z }, 0.02); p.box(0.02, 0.18, 0.24, C.black, { x: X + 1, y: Y + 0.05, z: Z + z }, 0).box(0.02, 0.03, 0.06, C.hot, { x: X + 1, y: Y + 0.26, z: Z + z + 0.1 }, 0); }
  m.box(0.3, 0.12, 0.2, C.zincDark, { x: X + 0.84, y: Y, z: Z - 0.32 }, 0.03);
  /* Headers, capacitors, resistors, traces, and the gold edge. */
  p.box(0.86, 0.06, 0.16, C.black, { x: X - 0.2, y: Y, z: Z + 0.5 }, 0);
  for (let i = 0; i < 12; i++) for (const d of [-0.035, 0.035]) m.box(0.022, 0.2, 0.022, C.gold, { x: X - 0.58 + i * 0.07, y: Y, z: Z + 0.5 + d }, 0);
  for (let i = 0; i < 6; i++) m.cyl(0.05, 0.14, i % 3 ? C.zinc : C.zincDark, { x: X + 0.34 + (i % 2) * 0.13, y: Y, z: Z - 0.1 + Math.floor(i / 2) * 0.14 }, 0.05, 14);
  for (let i = 0; i < 22; i++) p.box(0.05, 0.025, 0.03, i % 4 ? C.chip : C.white, { x: X - 0.5 + (i % 11) * 0.07, y: Y, z: Z - 0.46 + Math.floor(i / 11) * 0.8 - (i >= 11 ? 0.06 : 0) }, 0);
  for (let i = 0; i < 24; i++) m.box(0.046, 0.012, 0.13, C.gold, { x: X - 0.8 + i * 0.066, y: Y, z: Z - 0.685 }, 0);
  for (let i = 0; i < 14; i++) m.box(0.18 + ((i * 5) % 4) * 0.08, 0.004, 0.012, C.copper, { x: X - 0.5 + ((i * 7) % 9) * 0.09, y: Y, z: Z - 0.6 + i * 0.085 }, 0);
}

function lid({ m, p }: Part) {
  p.box(8.7, 0.1, 5.6, C.shell, { x: 0.02, y: 2.85 }, 0.03);
  for (const z of [-2.75, 2.75]) p.box(8.7, 1.5, 0.08, C.shell, { x: 0.02, y: 1.38, z }, 0.02);
  p.box(0.08, 1.5, 5.5, C.shell, { x: 4.34, y: 1.38 }, 0.02);
  for (let r = 0; r < 5; r++) for (let i = 0; i < 30; i++) p.box(0.12, 0.012, 0.3, C.black, { x: -3.6 + i * 0.19, y: 2.95, z: -1.9 + r * 0.42 }, 0);
  m.box(1.5, 0.05, 0.5, C.zincDark, { x: 3.1, y: 2.95 }, 0.02).box(0.9, 0.06, 0.24, C.alu, { x: 3.1, y: 3, z: 0 }, 0.02);
  for (let i = 0; i < 8; i++) for (const z of [-2.6, 2.6]) m.cyl(0.06, 0.02, C.alu, { x: -4 + i * 1.14, y: 2.95, z }, 0.06, 10);
  crest(p, 2.95, 2.08, 2.8, 0.56, C.hot, C.black);
  padlock({ m, p }, -0.6, 0.95, 2.98, 0.62);
  for (let i = 0; i < 16; i++) for (let r = 0; r < 3; r++) for (const z of [-2.795, 2.795]) p.box(0.16, 0.16, 0.01, C.black, { x: -1.9 + i * 0.24, y: 1.75 + r * 0.26, z }, 0);
  m.box(1.5, 0.42, 0.02, C.alu, { x: -3.1, y: 2.05, z: 2.8 }, 0.01);
  p.box(0.9, 0.06, 0.02, C.shell, { x: -3.3, y: 2.3, z: 2.815 }, 0).box(1.2, 0.04, 0.02, C.zincDark, { x: -3.15, y: 2.17, z: 2.815 }, 0);
}
const BUILD: Record<Layer, (k: Part) => void> = { chassis, fans, board, memory, accelerators, controller, lid };

/* The bus out of the back, through the gate, to the thing it protects. */
const BUS = { from: 4.5, to: 9.6, y: 1.9, z: [-0.62, 0, 0.62] };
const GATE_X = BUS.from + (BUS.to - BUS.from) * GATE_AT;
function gateFrame({ m, p }: Part) {
  for (const z of BUS.z) m.box(BUS.to - BUS.from - 0.2, 0.14, 0.26, C.copper, { x: (BUS.from + BUS.to) / 2, y: BUS.y - 0.2, z }, 0.02);
  for (const x of [5.5, 8.6]) { m.box(0.2, BUS.y - 0.3, 1.9, C.zincDark, { x, y: 0 }, 0.03); p.box(0.3, 0.12, 2.1, C.shell, { x, y: BUS.y - 0.32 }, 0.03).box(0.9, 0.14, 2.5, C.shell, { x, y: -0.14 }, 0.04); }
  /* The frame the blade drops in. */
  p.box(1.5, 0.3, 3.4, C.shell, { x: GATE_X, y: -0.14 }, 0.05);
  for (const z of [-1.36, 1.36]) { p.box(0.6, 3.9, 0.36, C.hot, { x: GATE_X, y: 0.1, z }, 0.06); m.box(0.2, 3.6, 0.06, C.zincDark, { x: GATE_X, y: 0.2, z: z * 0.86 }, 0); for (let i = 0; i < 5; i++) m.roll(0.06, 0.02, C.alu, { x: GATE_X - 0.31, y: 0.6 + i * 0.72, z, along: "x" }, 10); }
  p.box(0.78, 0.6, 3.1, C.hot, { x: GATE_X, y: 3.9 }, 0.08);
  m.cyl(0.18, 0.5, C.zincDark, { x: GATE_X, y: 4.48, z: -0.75 }).cyl(0.18, 0.5, C.zincDark, { x: GATE_X, y: 4.48, z: 0.75 });
  /* The gate's own shield. */
  crest(p, GATE_X, 4.2, 1.56, 0.36, C.white, C.hot);
  /* What the gate protects: the cloud, under lock. */
  const cx = BUS.to + 1.3;
  p.box(2.6, 0.3, 2.6, C.shell, { x: cx, y: -0.14 }, 0.06).cyl(0.5, 1.2, C.shell2, { x: cx, y: 0.1 }, 0.36, 30);
  for (const [dx, dy, dz, r] of [[0, 0.3, 0, 1.15], [-1.1, -0.1, 0.1, 0.85], [1.15, -0.1, 0, 0.82], [-0.4, 0.8, -0.2, 0.8], [0.6, 0.65, 0.1, 0.72], [0.1, -0.2, 0.7, 0.8]]) p.add(new SphereGeometry(r, 30, 22), C.white, { x: cx + dx, y: 2.1 + dy, z: dz });
  padlock({ m, p }, cx + 0.1, 1.35, 1.6, 0.85);
}

/* ── Camera ──────────────────────────────────────────────────────────────── */
interface Shot { x: number; y: number; z: number; az: number; el: number; d: number; fx: number; fy: number }
const shot = (x: number, y: number, z: number, az: number, el: number, d: number, fx: number, fy: number): Shot => ({ x, y, z, az, el, d, fx, fy });
const WIDE: Shot[] = [
  shot(1.2, 2.9, 0, -29, 8.5, 34.5, 0.59, 0.475),
  shot(0.2, 5.6, 0, -32, 13, 48, 0.69, 0.5),
  shot(-0.1, 5.5, 0, -24, 27, 25, 0.68, 0.5),
  shot(0, 8.3, 0, -40, 19, 28, 0.68, 0.5),
  shot(3.6, 8.4, 3.7, 32, 36, 9.6, 0.69, 0.5),
  shot(8.1, 2.1, 0, -20, 13, 27, 0.7, 0.52),
];
const TALL: Shot[] = [
  shot(0.7, 3.2, 0, -31, 10, 57, 0.5, 0.52),
  shot(0, 5.6, 0, -32, 14, 76, 0.5, 0.29),
  shot(-0.7, 5.3, 0, -24, 27, 42, 0.5, 0.29),
  shot(0, 8.3, 0, -40, 19, 48, 0.5, 0.29),
  shot(3.6, 8.4, 3.7, 32, 36, 16, 0.5, 0.27),
  shot(7, 2.2, 0, -18, 14, 42, 0.5, 0.23),
];
const KEYS = Object.keys(WIDE[0]) as (keyof Shot)[];

export interface Machine {
  /** Scroll position as a stop number: 0 the hero, 5 the gate. */
  scrollTo(stop: number, jump?: boolean): void;
  /** What the visitor has set at the gate. */
  request(open: boolean, sure: number): void;
  resize(): void;
  play(on: boolean): void;
  settle(frames: number): void;
  dispose(): void;
  /** Stills only: show these layers alone, framed, for the parts pictures. */
  portrait(layers: ReadonlyArray<Layer> | "gate", s: Partial<Shot>): void;
}

export function createMachine(o: { canvas: HTMLCanvasElement; photo: HTMLImageElement; onLost: () => void }): Machine {
  const { canvas } = o;
  const small = Math.min(window.innerWidth, window.innerHeight) < 640;
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.75 : 2));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const env = pmrem.fromScene(room, 0.04);
  room.dispose();
  scene.environment = env.texture;
  scene.environmentIntensity = 0.85;
  const camera = new PerspectiveCamera(19, 1, 1, 260);
  const sun = new DirectionalLight("#fff4e2", 2.2);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 2048 : 4096);
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 4;
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 17, bottom: -9, near: 1, far: 90 });
  sun.position.set(-13, 30, 18);
  sun.target.position.set(2, 3, 0);
  scene.add(sun, sun.target, new HemisphereLight("#f4fbff", "#b9c9bd", 0.7));

  const ground = new Mesh(new PlaneGeometry(200, 200), new ShadowMaterial({ color: "#17372a", opacity: 0.26 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.17;
  ground.receiveShadow = true;
  scene.add(ground);

  /* Layers. Each owns its two materials, so one layer can light on its own. */
  const hot = new Color(C.hot);
  const layers = {} as Record<Layer, { group: Group; mats: MeshStandardMaterial[] }>;
  const assemble = (build: (k: Part) => void) => {
    const k = part();
    build(k);
    const mats = [
      new MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.6, emissive: hot, emissiveIntensity: 0 }),
      new MeshStandardMaterial({ vertexColors: true, roughness: 0.56, metalness: 0.05, emissive: hot, emissiveIntensity: 0 }),
    ];
    const group = new Group();
    group.add(k.m.mesh(mats[0]), k.p.mesh(mats[1]));
    scene.add(group);
    return { group, mats };
  };
  for (const l of LAYERS) layers[l] = assemble(BUILD[l]);

  /* Spinning fan blades. */
  const blade = new Kit().roll(0.19, 0.3, C.shell2, { along: "x" });
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    blade.add(new BoxGeometry(0.05, 0.36, 0.26), C.zincDark, { y: Math.cos(a) * 0.33, z: Math.sin(a) * 0.33, rx: a, ry: 0 });
  }
  const blades = new InstancedMesh(blade.geo(), layers.fans.mats[1], 8);
  blades.frustumCulled = false;
  layers.fans.group.add(blades);

  /* The lights on the accelerators: the models, working. */
  const lamps = new InstancedMesh(new BoxGeometry(0.5, 0.03, 0.07), new MeshBasicMaterial({ color: "#ffb48f", toneMapped: false }), MODULES.length);
  const dummy = new Object3D();
  MODULES.forEach(([x, z], i) => { dummy.position.set(x + 0.2, 2.69, z - 0.86); dummy.updateMatrix(); lamps.setMatrixAt(i, dummy.matrix); });
  layers.accelerators.group.add(lamps);

  /* The controller's own light, and the gate. */
  const gate = assemble(gateFrame);
  const bladeKit = new Kit().box(0.24, 2.5, 2.34, C.white, {}, 0.03);
  for (let i = 0; i < 4; i++) bladeKit.box(0.26, 0.3, 2.34, C.black, { y: 0.02 + i * 0.62 }, 0);
  for (const z of [-0.75, 0.75]) bladeKit.cyl(0.08, 2.1, C.alu, { y: 2.4, z });
  const shutter = bladeKit.mesh(gate.mats[1]);
  gate.group.add(shutter);
  const signal = new Mesh(new CapsuleGeometry(0.16, 0.5, 6, 16), new MeshBasicMaterial({ toneMapped: false }));
  signal.rotation.x = Math.PI / 2;
  signal.position.set(GATE_X - 0.42, 4.2, 0);
  gate.group.add(signal);
  const beads = new InstancedMesh(new CylinderGeometry(0.13, 0.13, 0.1, 18), new MeshBasicMaterial({ color: "#ffffff", toneMapped: false }), 60);
  beads.frustumCulled = false;
  gate.group.add(beads);

  /* The dome, and the malware that breaks on it. */
  const DOME = 7.7;
  const wire = new WireframeGeometry(new IcosahedronGeometry(DOME, 3));
  const src = wire.attributes.position.array;
  const up: number[] = [];
  for (let i = 0; i < src.length; i += 6) if (src[i + 1] >= -0.2 && src[i + 4] >= -0.2) up.push(...Array.from(src.slice(i, i + 6)));
  wire.dispose();
  const domeGeo = new BufferGeometry();
  domeGeo.setAttribute("position", new Float32BufferAttribute(up, 3));
  const domeMat = new LineBasicMaterial({ color: "#1c5c43", transparent: true });
  const dome = new LineSegments(domeGeo, domeMat);
  dome.position.set(0.3, 0, -0.4);
  scene.add(dome);
  const germ = new Kit().add(new IcosahedronGeometry(0.22, 1), "#8f1d08").add(new IcosahedronGeometry(0.1, 1), C.white, { x: 0.12, z: 0.14, y: 0.06 });
  const yAxis = new Vector3(0, 1, 0);
  for (let i = 0; i < 14; i++) {
    const y = 1 - ((i + 0.5) / 14) * 2, a = i * 2.39996, r = Math.sqrt(1 - y * y);
    const cone = new ConeGeometry(0.06, 0.2, 6);
    const dir = new Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
    cone.translate(0, 0.28, 0);
    cone.applyQuaternion(new Quaternion().setFromUnitVectors(yAxis, dir));
    germ.add(cone, "#14181a");
  }
  const DIRS = [[-0.9, 0.75, -0.1], [0.95, 0.75, 0.3], [0.75, 1.1, -0.3], [-0.55, 0.35, 0.95], [0.7, 0.4, 0.85], [0.35, 0.28, 1], [1, 0.4, -0.1]].map(([x, y, z]) => new Vector3(x, y, z).normalize());
  const germs = new InstancedMesh(germ.geo(), new MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }), DIRS.length);
  const hits = new InstancedMesh(new RingGeometry(0.72, 1, 40), new MeshBasicMaterial({ color: C.hot, side: DoubleSide, toneMapped: false, transparent: true, depthWrite: false }), DIRS.length);
  germs.frustumCulled = hits.frustumCulled = false;
  scene.add(germs, hits);
  const zAxis = new Vector3(0, 0, 1);
  function attack(t: number, here: number) {
    dome.visible = germs.visible = hits.visible = !still && here > 0.01;
    if (!dome.visible) return;
    domeMat.opacity = 0.26 * here;
    DIRS.forEach((dir, i) => {
      const u = (t * 0.22 + i * 0.37) % 1;
      const fall = Math.min(1, u / 0.72);
      const size = u < 0.72 ? Math.min(1, u * 8) : Math.max(0.001, 1 - (u - 0.72) * 9);
      dummy.position.copy(dir).multiplyScalar(DOME + 0.35 + (1 - fall * fall) * 3.4).add(dome.position);
      dummy.rotation.set(t + i, t * 1.3, 0);
      dummy.scale.setScalar(Math.max(0.001, size * 1.35 * here));
      dummy.updateMatrix();
      germs.setMatrixAt(i, dummy.matrix);
      const burst = clamp01((u - 0.72) / 0.28);
      dummy.position.copy(dir).multiplyScalar(DOME + 0.02).add(dome.position);
      dummy.quaternion.setFromUnitVectors(zAxis, dir);
      const e = 1 - (1 - burst) ** 3;
      dummy.scale.setScalar(burst > 0 && burst < 0.98 ? 0.15 + e * 1.3 : 0.001);
      dummy.updateMatrix();
      hits.setMatrixAt(i, dummy.matrix);
    });
    (hits.material as MeshBasicMaterial).opacity = 0.75 * here;
    germs.instanceMatrix.needsUpdate = hits.instanceMatrix.needsUpdate = true;
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
  }

  /* The owner, standing behind the machine. */
  const tex = new Texture(o.photo);
  tex.colorSpace = SRGBColorSpace;
  tex.minFilter = LinearFilter;
  tex.generateMipmaps = false;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  const PH = 7.4;
  const man = new Mesh(new PlaneGeometry((PH * o.photo.naturalWidth) / o.photo.naturalHeight, PH), new MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }));
  man.position.set(0.25, 0.15 + PH / 2, -3.5);
  man.rotation.y = MathUtils.degToRad(WIDE[0].az);
  man.renderOrder = -1;
  scene.add(man);

  const pulses = createPulses();
  let open = false;
  let sure = 0.6;
  let lift = 0;
  let w = 1, h = 1;
  let stop = 0, at = 0;
  let still: Partial<Shot> | null = null;
  const now = { ...WIDE[0] };
  const look = new Vector3();

  function view() {
    const tall = w / h < 0.9;
    const shots = tall ? TALL : WIDE;
    const { i, f } = between(at);
    for (const k of KEYS) now[k] = MathUtils.lerp(shots[i][k], shots[i + 1][k], f);
    if (still) Object.assign(now, still);
    const az = MathUtils.degToRad(now.az);
    const el = MathUtils.degToRad(now.el);
    const d = now.d * (tall ? Math.max(1, 0.46 / (w / h)) : Math.max(1, 1.5 / (w / h)));
    look.set(now.x, now.y, now.z);
    camera.position.set(now.x + Math.sin(az) * Math.cos(el) * d, now.y + Math.sin(el) * d, now.z + Math.cos(az) * Math.cos(el) * d);
    camera.lookAt(look);
    camera.setViewOffset(w, h, (0.5 - now.fx) * w, (0.5 - now.fy) * h, w, h);
  }

  function frame(dt: number, t: number) {
    at = MathUtils.damp(at, stop, 7, dt);
    if (Math.abs(at - stop) < 0.0005) at = stop;
    for (const l of LAYERS) {
      layers[l].group.position.set(...offsetAt(l, at));
      const lit = still ? 0 : litAt(l, at);
      layers[l].mats[1].emissiveIntensity = lit * (l === "chassis" || l === "controller" ? 0 : 0.5);
    }
    for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) {
      const f = fanAt(r, i);
      dummy.position.set(f.x, f.y, f.z);
      dummy.rotation.set(t * 9 + i, 0, 0);
      dummy.updateMatrix();
      blades.setMatrixAt(r * 4 + i, dummy.matrix);
    }
    blades.instanceMatrix.needsUpdate = true;
    dummy.rotation.set(0, 0, 0);

    /* The gate. */
    stepPulses(pulses, dt, open, sure);
    lift = MathUtils.damp(lift, open ? 1 : 0, open ? 5 : 11, dt);
    shutter.position.set(GATE_X, BUS.y - 0.5 + lift * 1.45, 0);
    (signal.material as MeshBasicMaterial).color.set(open ? "#ffffff" : "#8f2000");
    let n = 0;
    pulses.lanes.forEach((lane, k) => lane.forEach((x) => {
      if (n >= 60) return;
      dummy.position.set(BUS.from + (BUS.to - BUS.from) * x, BUS.y + 0.01, BUS.z[k % LANES]);
      const edge = clamp01(Math.min(x, 1 - x) / 0.05);
      dummy.scale.setScalar(Math.max(0.001, edge));
      dummy.updateMatrix();
      beads.setMatrixAt(n++, dummy.matrix);
    }));
    dummy.scale.setScalar(1);
    beads.count = n;
    beads.instanceMatrix.needsUpdate = true;
    (lamps.material as MeshBasicMaterial).color.set("#ff7a3c").multiplyScalar(0.55 + 0.45 * sure + 0.15 * Math.sin(t * (2 + sure * 6)));

    const here = clamp01(1 - at * 2.2);
    attack(t, here);
    man.visible = !still && here > 0.01;
    (man.material as MeshBasicMaterial).opacity = here;
    view();
    renderer.render(scene, camera);
  }

  let raf = 0, prev = 0;
  const loop = (ms: number) => {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (ms - (prev || ms)) / 1000);
    prev = ms;
    frame(dt, ms / 1000);
  };
  const lost = (e: Event) => { e.preventDefault(); cancelAnimationFrame(raf); raf = 0; o.onLost(); };
  canvas.addEventListener("webglcontextlost", lost);

  const api: Machine = {
    scrollTo(s, jump) { stop = Math.min(STOPS - 1, Math.max(0, s)); if (jump) at = stop; },
    request(isOpen, howSure) { open = isOpen; sure = howSure; },
    resize() {
      w = Math.max(1, canvas.clientWidth);
      h = Math.max(1, canvas.clientHeight);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    },
    play(on) {
      if (on && !raf) { prev = 0; raf = requestAnimationFrame(loop); }
      if (!on && raf) { cancelAnimationFrame(raf); raf = 0; }
    },
    settle(n) { for (let i = 0; i < n; i++) frame(1 / 60, i / 60); },
    portrait(which, s) {
      still = s;
      for (const l of LAYERS) layers[l].group.visible = which !== "gate" && which.includes(l);
      gate.group.visible = which === "gate";
      ground.visible = which !== "gate" && !which.includes("controller");
      frame(1 / 60, 0);
    },
    dispose() {
      cancelAnimationFrame(raf);
      canvas.removeEventListener("webglcontextlost", lost);
      scene.traverse((ob) => {
        const m = ob as Mesh;
        if (!m.isMesh) return;
        m.geometry.dispose();
        for (const one of Array.isArray(m.material) ? m.material : [m.material]) one.dispose();
      });
      domeGeo.dispose(); domeMat.dispose();
      [blades, lamps, beads, germs, hits].forEach((i) => i.dispose());
      tex.dispose();
      env.dispose();
      pmrem.dispose();
      sun.shadow.map?.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
  api.resize();
  return api;
}
