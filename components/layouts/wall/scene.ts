/* 1,400 screens, one for each account, that together show one photograph of him.
   An attack turns screens red and knocks them out of line, and the face goes
   with them. One instanced mesh and one shader; spread.ts decides the order. */

import {
  BoxGeometry, BufferGeometry, CanvasTexture, Color, DoubleSide, Float32BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, LinearFilter,
  LinearMipmapLinearFilter, MathUtils, Mesh, MeshBasicMaterial, PerspectiveCamera, Raycaster, Scene, ShaderMaterial, SRGBColorSpace, Vector2, WebGLRenderer,
} from "three";
import type { StageActor } from "@/components/layouts/_shared/useScrollStage";
import { COUNT, LANDSCAPE, LEVELS, PORTRAIT, attackAt, levelAt, random, spread, type Grid } from "./spread";

/** Radius of the wall's gentle curve, in screens. */
const CURVE = 46;
const ALARMS = 57;

/** Where a point sits on the curved wall: x along it, in and out, and how far it turns. */
const bend = (x: number): [number, number, number] => { const a = x / CURVE; return [Math.sin(a) * CURVE, (1 - Math.cos(a)) * CURVE, -a]; };

/* ── What the screens show ───────────────────────────────────────────────── */
function picture(photo: HTMLImageElement, g: Grid): CanvasTexture {
  const W = 2048, H = Math.round((W * g.rows) / g.cols);
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const x = c.getContext("2d")!;
  const f = x.createRadialGradient(W / 2, H * 0.48, H * 0.05, W / 2, H * 0.5, W * 0.56);
  f.addColorStop(0, "#f3f5ff"); f.addColorStop(0.34, "#b9c6ff"); f.addColorStop(0.7, "#7088ff"); f.addColorStop(1, "#4a62f5");
  x.fillStyle = f; x.fillRect(0, 0, W, H);
  const h = H * (g.cols > g.rows ? 0.95 : 0.86), w = (h * photo.naturalWidth) / photo.naturalHeight;
  x.drawImage(photo, W / 2 - w * 0.5, H - h, w, h);
  return finish(c);
}

/* Four faces for a screen that has fallen: plain, a cross, an open lock, a warning. */
function fallen(): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 128;
  const x = c.getContext("2d")!;
  x.lineCap = x.lineJoin = "round"; x.strokeStyle = x.fillStyle = "#fff"; x.lineWidth = 13;
  x.beginPath(); x.moveTo(170, 42); x.lineTo(214, 86); x.moveTo(214, 42); x.lineTo(170, 86); x.stroke();
  x.beginPath(); x.roundRect(294, 60, 52, 40, 6); x.fill(); x.beginPath(); x.arc(340, 50, 17, Math.PI, -0.1); x.stroke();
  x.beginPath(); x.moveTo(448, 34); x.lineTo(448, 70); x.stroke(); x.beginPath(); x.arc(448, 93, 8, 0, 7); x.fill();
  return finish(c);
}
function finish(c: HTMLCanvasElement) {
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace; t.anisotropy = 8; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter;
  return t;
}

const VERT = `
  attribute vec3 aPos; attribute float aYaw, aRank, aUser, aAlarm, aId; attribute vec2 aCell; attribute vec4 aRnd;
  uniform float uLevel, uAttack, uHover, uTime, uMirror, uFloor; uniform vec2 uGrid;
  varying vec2 vUv, vCell; varying vec3 vN; varying float vRed, vAlarm, vKind, vDepth; varying vec4 vRnd; varying float vFlipX;
  mat2 turn(float a){ float s = sin(a), c = cos(a); return mat2(c, -s, s, c); }
  void main(){
    float a = 1.0 - smoothstep(uLevel - 0.035, uLevel, aRank + 0.0001);
    float b = 1.0 - smoothstep(uAttack - 0.1, uAttack, aUser + 0.0001);
    float p = max(uLevel > 0.0 ? a : 0.0, uAttack > 0.0 ? b : 0.0);
    vec3 q = position, n = normal;
    float keep = step(0.62, fract(aRnd.y * 7.31));
    float flip = p * 3.14159 * (1.0 - keep) + p * (aRnd.y - 0.5) * 1.1;
    if (aRnd.x < 0.5) { q.yz = turn(flip) * q.yz; n.yz = turn(flip) * n.yz; } else { q.xz = turn(flip) * q.xz; n.xz = turn(flip) * n.xz; }
    float spin = p * (aRnd.z - 0.5) * 0.7;
    q.xy = turn(spin) * q.xy; n.xy = turn(spin) * n.xy;
    float sway = sin(uTime * 1.4 + aRnd.w * 40.0) * 0.09 * p;
    q.z += p * (0.5 + aRnd.w * aRnd.w * 5.5) + sin(p * 3.14159) * 1.4 + sway;
    q.x += p * (aRnd.z - 0.5) * 1.1; q.y += p * ((aRnd.x - 0.5) * 1.0 - aRnd.w * aRnd.w * 1.1);
    q.z += (1.0 - step(0.5, abs(aId - uHover))) * 0.7;
    q.xz = turn(aYaw) * q.xz; n.xz = turn(aYaw) * n.xz;
    vec3 w = q + aPos;
    vDepth = w.y - uFloor;
    if (uMirror > 0.5) { w.y = 2.0 * uFloor - w.y; n.y = -n.y; }
    vUv = uv; vCell = (aCell + uv) / uGrid; vN = n; vRed = p; vRnd = aRnd; vFlipX = step(aRnd.x, 0.5); vAlarm = aAlarm;
    vKind = abs(normal.z) < 0.5 ? 0.0 : normal.z;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(w, 1.0);
  }`;
const FRAG = `
  uniform sampler2D uPic, uGlyph; uniform vec3 uRed, uRedDeep, uEdge, uRoom; uniform float uTime, uMirror, uAlarm;
  varying vec2 vUv, vCell; varying vec3 vN; varying float vRed, vAlarm, vKind, vDepth; varying vec4 vRnd; varying float vFlipX;
  void main(){
    vec3 c = uEdge;
    if (vKind > 0.5) c = texture2D(uPic, vCell).rgb;
    else if (vKind < -0.5) {
      c = mix(uRed, uRedDeep, vRnd.y * 0.85);
      float k = floor(vRnd.z * 4.0);
      vec2 m = mix(vUv, 1.0 - vUv, vFlipX);
      float g = texture2D(uGlyph, vec2((k + m.x) / 4.0, m.y)).a;
      c = mix(c, vec3(1.0, 0.93, 0.9), g * 0.92);
      c *= 0.9 + 0.1 * sin(uTime * 3.0 + vRnd.w * 30.0);
    }
    float light = 0.72 + 0.28 * clamp(dot(normalize(vN), normalize(vec3(-0.25, 0.5, 0.85))), 0.0, 1.0);
    if (abs(vKind) > 0.5) c *= mix(1.0, light * 1.12, clamp(vRed * 1.5, 0.0, 1.0));
    vec2 e = abs(vUv - 0.5);
    float rim = step(0.4, max(e.x, e.y));
    if (vKind > 0.5) c = mix(c, vec3(1.0), vAlarm * uAlarm * (0.25 + 0.75 * rim));
    float alpha = 1.0;
    if (uMirror > 0.5) alpha = 0.3 * (1.0 - smoothstep(0.0, 13.0, vDepth));
    gl_FragColor = vec4(c, alpha);
    #include <colorspace_fragment>
  }`;

/* ── Camera ──────────────────────────────────────────────────────────────── */
/* az: degrees round the wall. tall: how much of the frame's height (or width) the
   wall fills. fx, fy: where its middle sits. */
interface Shot { az: number; el: number; fill: number; fx: number; fy: number }
const shot = (az: number, el: number, fill: number, fx: number, fy: number): Shot => ({ az, el, fill, fx, fy });
const WIDE: Shot[] = [
  shot(0, 1, 0.61, 0.5, 0.405),
  shot(-15, 3, 0.98, 0.62, 0.48),
  shot(13, 2, 0.94, 0.63, 0.48),
  shot(-13, 3, 0.94, 0.62, 0.48),
  shot(12, 2, 0.94, 0.63, 0.48),
  shot(-9, 2, 0.94, 0.62, 0.48),
  shot(0, 1, 0.84, 0.5, 0.45),
];
const TALL: Shot[] = [
  shot(0, 1, 0.97, 0.5, 0.35),
  shot(-11, 2, 1.02, 0.5, 0.33),
  shot(9, 2, 1, 0.5, 0.33),
  shot(-9, 2, 1, 0.5, 0.33),
  shot(9, 2, 1, 0.5, 0.33),
  shot(-6, 2, 1, 0.5, 0.33),
  shot(0, 1, 1, 0.5, 0.36),
];
const KEYS = Object.keys(WIDE[0]) as (keyof Shot)[];

export interface Wall extends StageActor {
  /** Starts an attack on one screen, or a random one. Returns how many it will take. */
  attack(cell?: number): number;
  /** The screen under a point of the canvas, or -1. */
  cellAt(clientX: number, clientY: number): number;
  hover(cell: number): void;
  /** Leans toward the pointer. -1 to 1 each way. */
  lean(x: number, y: number): void;
}

export function createWall({ canvas, photo, room, onQuiet, onLost }: { canvas: HTMLCanvasElement; photo: HTMLImageElement; room: string; onQuiet: () => void; onLost: () => void }): Wall {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  const ratio = Math.min(window.devicePixelRatio || 1, 1.75);
  renderer.setPixelRatio(ratio);
  const scene = new Scene();
  const camera = new PerspectiveCamera(25, 1, 1, 600);
  const aspect = () => Math.max(1, canvas.clientWidth) / Math.max(1, canvas.clientHeight);
  const tall = aspect() < 0.9;
  const grid = tall ? PORTRAIT : LANDSCAPE;
  const { cols, rows } = grid;
  const FLOOR = -rows / 2 - 0.9;

  /* One screen, and 1,400 of where it goes. */
  const base = new BoxGeometry(0.962, 0.962, 0.18);
  const geo = new InstancedBufferGeometry();
  geo.index = base.index;
  for (const k of ["position", "normal", "uv"]) geo.setAttribute(k, base.attributes[k]);
  const r = random(11);
  const A = { aPos: new Float32Array(COUNT * 3), aYaw: new Float32Array(COUNT), aCell: new Float32Array(COUNT * 2), aRank: new Float32Array(COUNT), aUser: new Float32Array(COUNT).fill(9), aRnd: new Float32Array(COUNT * 4), aAlarm: new Float32Array(COUNT), aId: new Float32Array(COUNT) };
  /* The first attack starts up and to the right of his face. */
  const start = Math.floor(rows * 0.24) * cols + Math.floor(cols * 0.64);
  const order = spread(grid, start, 21);
  for (let i = 0; i < COUNT; i++) {
    const cx = i % cols, cy = Math.floor(i / cols);
    const [bx, bz, yaw] = bend(cx - cols / 2 + 0.5);
    A.aPos.set([bx, rows / 2 - 0.5 - cy, bz], i * 3);
    A.aYaw[i] = yaw;
    A.aCell.set([cx, rows - 1 - cy], i * 2);
    A.aRank[i] = order[i] / COUNT;
    A.aRnd.set([r(), r(), r(), r()], i * 4);
    A.aId[i] = i;
  }
  /* 57 screens carry an alarm. */
  for (let k = 0; k < ALARMS;) { const i = Math.floor(r() * COUNT); if (!A.aAlarm[i]) { A.aAlarm[i] = 1; k++; } }
  for (const [k, size] of [["aPos", 3], ["aYaw", 1], ["aCell", 2], ["aRank", 1], ["aUser", 1], ["aRnd", 4], ["aAlarm", 1], ["aId", 1]] as const) geo.setAttribute(k, new InstancedBufferAttribute(A[k], size));
  geo.instanceCount = COUNT;
  const user = geo.getAttribute("aUser") as InstancedBufferAttribute;

  const shared = {
    uPic: { value: picture(photo, grid) }, uGlyph: { value: fallen() }, uGrid: { value: new Vector2(cols, rows) },
    uLevel: { value: 0 }, uAttack: { value: 0 }, uHover: { value: -1 }, uTime: { value: 0 }, uFloor: { value: FLOOR }, uAlarm: { value: 0 },
    uRed: { value: new Color("#ff3b22") }, uRedDeep: { value: new Color("#c60f1b") }, uEdge: { value: new Color("#0d1466") }, uRoom: { value: new Color(room) },
  };
  const make = (mirror: number) => new ShaderMaterial({ uniforms: { ...shared, uMirror: { value: mirror } }, vertexShader: VERT, fragmentShader: FRAG, transparent: mirror > 0, depthWrite: true, side: mirror ? DoubleSide : undefined });
  const wall = new Mesh(geo, make(0));
  const reflection = new Mesh(geo, make(1));
  wall.frustumCulled = reflection.frustumCulled = false;
  reflection.renderOrder = 1;
  scene.add(wall, reflection);

  /* An unseen sheet along the same curve, to find the screen under the pointer. */
  const sheet = new BufferGeometry();
  {
    const p: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let i = 0; i <= cols; i++) { const [x, z] = bend(i - cols / 2); for (const j of [0, 1]) { p.push(x, (j - 0.5) * rows, z + 0.1); uv.push(i / cols, j); } if (i) { const k = i * 2; idx.push(k - 2, k, k - 1, k - 1, k, k + 1); } }
    sheet.setAttribute("position", new Float32BufferAttribute(p, 3));
    sheet.setAttribute("uv", new Float32BufferAttribute(uv, 2));
    sheet.setIndex(idx);
  }
  const target = new Mesh(sheet, new MeshBasicMaterial({ side: DoubleSide }));
  target.updateMatrixWorld();
  const ray = new Raycaster();
  const at2 = new Vector2();

  let w = 1, h = 1, stop = 0, at = 0, time = 0, attackT = -1, flash = 0;
  const now = { ...WIDE[0] };
  const lean = { x: 0, y: 0, tx: 0, ty: 0 };

  function view() {
    const shots = tall ? TALL : WIDE;
    const i = Math.min(shots.length - 2, Math.max(0, Math.floor(at)));
    const f = MathUtils.smoothstep(at - i, 0.1, 0.9);
    for (const k of KEYS) now[k] = MathUtils.lerp(shots[i][k], shots[i + 1][k], f);
    const half = Math.tan(MathUtils.degToRad(camera.fov / 2));
    /* Landscape fits the wall's height, portrait its width; neither crops the photo. */
    const byHeight = rows / (now.fill * 2 * half);
    const byWidth = cols / (now.fill * 2 * half * (w / h));
    const d = tall ? Math.max(byWidth, rows / (0.62 * 2 * half)) : Math.max(byHeight, (cols * 0.62) / (0.94 * 2 * half * (w / h)));
    const az = MathUtils.degToRad(now.az + lean.x * 4), el = MathUtils.degToRad(now.el - lean.y * 2);
    camera.position.set(Math.sin(az) * Math.cos(el) * d, Math.sin(el) * d, Math.cos(az) * Math.cos(el) * d);
    camera.lookAt(0, 0, 0);
    camera.setViewOffset(w, h, (0.5 - now.fx) * w, (0.5 - now.fy) * h, w, h);
  }

  function frame(dt: number) {
    time += dt;
    at = MathUtils.damp(at, stop, 6, dt);
    if (Math.abs(at - stop) < 0.0005) at = stop;
    lean.x = MathUtils.damp(lean.x, lean.tx, 4, dt);
    lean.y = MathUtils.damp(lean.y, lean.ty, 4, dt);
    const level = levelAt(at);
    shared.uLevel.value = level > 0 ? level * 1.035 : 0;
    if (attackT >= 0) {
      attackT += dt;
      const a = attackAt(attackT);
      shared.uAttack.value = a * 1.1;
      if (a === 0 && attackT > 1) { attackT = -1; onQuiet(); }
    }
    flash = MathUtils.smoothstep(0.6 - Math.abs(at - 2), 0, 0.35);
    shared.uAlarm.value = flash * (0.55 + 0.45 * Math.sin(time * 5));
    shared.uTime.value = time;
    view();
    renderer.render(scene, camera);
  }

  let raf = 0, prev = 0;
  const loop = (ms: number) => { raf = requestAnimationFrame(loop); const dt = Math.min(0.05, (ms - (prev || ms)) / 1000); prev = ms; frame(dt); };
  const lost = (e: Event) => { e.preventDefault(); cancelAnimationFrame(raf); raf = 0; onLost(); };
  canvas.addEventListener("webglcontextlost", lost);

  const api: Wall = {
    scrollTo(s, jump) { stop = Math.min(LEVELS.length - 1, Math.max(0, s)); if (jump) at = stop; },
    attack(cell) {
      const from = cell ?? Math.floor(Math.random() * COUNT);
      const size = 120 + Math.floor(Math.random() * 180);
      const o = spread(grid, from, Math.floor(Math.random() * 1e6));
      for (let i = 0; i < COUNT; i++) A.aUser[i] = o[i] < size ? o[i] / size : 9;
      user.needsUpdate = true;
      attackT = 0;
      return size;
    },
    cellAt(x, y) {
      const b = canvas.getBoundingClientRect();
      at2.set(((x - b.left) / b.width) * 2 - 1, 1 - ((y - b.top) / b.height) * 2);
      ray.setFromCamera(at2, camera);
      const hit = ray.intersectObject(target)[0];
      if (!hit?.uv) return -1;
      return Math.min(rows - 1, Math.floor((1 - hit.uv.y) * rows)) * cols + Math.min(cols - 1, Math.floor(hit.uv.x * cols));
    },
    hover(cell) { shared.uHover.value = cell; },
    lean(x, y) { lean.tx = x; lean.ty = y; },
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
      base.dispose(); geo.dispose(); sheet.dispose();
      for (const m of [wall, reflection, target]) (m.material as ShaderMaterial).dispose();
      shared.uPic.value.dispose(); shared.uGlyph.value.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
  api.resize();
  return api;
}
