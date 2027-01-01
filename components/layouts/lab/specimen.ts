import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, Euler, Float32BufferAttribute, PerspectiveCamera, Points, Scene, ShaderMaterial, Vector2, Vector4, WebGLRenderer } from "three";
import type { State } from "./travel";

/* Lab's specimen: one cloud of points, drawn in a single call. At rest it is a
   lumpy hollow shell: a sphere whose radius is pushed in and out by smooth
   noise, so it reads as a grown thing rather than a ball. A share of the points
   also has a place in each study's picture, and moves between the two.

   This file draws a state and nothing else. travel.ts decides the state from
   the scroll position, and useSpecimen.ts asks for a frame when that changes.
   There is no loop and no clock here.

   Budget: one Points draw call, buffers built once, no textures, no
   post-processing.
   Written for this site after studying MotionSites' AXON preview; no code
   or prompt text from it. */

export const STUDIES_MAX = 8;
/** Blocks of words the specimen can step back for at one time. */
export const QUIET_MAX = 24;
/** Share of the points that also belong to a study's picture. */
const SHARED = 0.66;

export interface Size { w: number; h: number; far: number; grain: number; dpr: number; /** Width of the soft edge round words, in pixels. */ edge: number }
/** Pictures on the canvas, in pixels from its top left. */
export interface Placed { x: number; y: number; w: number; h: number }

export interface Specimen {
  resize: (size: Size) => void;
  draw: (state: State, plates: readonly Placed[]) => void;
  /** Give a study's points their places, sampled from its picture. */
  setPicture: (study: number, img: HTMLImageElement) => boolean;
  dispose: () => void;
}

/* Smooth 3D value noise and a three-octave sum. Built in JS once, at load. */
const fract = (x: number) => x - Math.floor(x);
/* Each corner of the noise grid is worked out once. The cloud asks for the same
   few thousand corners millions of times. Corners lie within 32 of the origin. */
const SPAN = 64;
const corners = new Float64Array(SPAN ** 3).fill(-1);
const hash = (x: number, y: number, z: number) => {
  const at = ((x + SPAN / 2) * SPAN + y + SPAN / 2) * SPAN + z + SPAN / 2;
  if (corners[at] < 0) corners[at] = fract(Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453);
  return corners[at];
};
const smooth = (t: number) => t * t * (3 - 2 * t);
function noise(x: number, y: number, z: number): number {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = smooth(x - xi), yf = smooth(y - yi), zf = smooth(z - zi);
  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
  const c = (dx: number, dy: number, dz: number) => hash(xi + dx, yi + dy, zi + dz);
  return lerp(
    lerp(lerp(c(0, 0, 0), c(1, 0, 0), xf), lerp(c(0, 1, 0), c(1, 1, 0), xf), yf),
    lerp(lerp(c(0, 0, 1), c(1, 0, 1), xf), lerp(c(0, 1, 1), c(1, 1, 1), xf), yf),
    zf,
  ) * 2 - 1;
}
const fbm = (x: number, y: number, z: number) => noise(x, y, z) * 0.6 + noise(x * 2.1, y * 2.1, z * 2.1) * 0.28 + noise(x * 4.3, y * 4.3, z * 4.3) * 0.12;

/* A seeded generator, so the specimen has the same shape on every visit. */
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildCloud(count: number, studies: number) {
  const rand = seeded(1610);
  const pos = new Float32Array(count * 3);
  const seed = new Float32Array(count * 3);
  const put = (i: number, x: number, y: number, z: number, size: number, bright: number) => {
    pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
    seed[i * 3] = size;
    seed[i * 3 + 1] = rand(); // phase and tint
    seed[i * 3 + 2] = bright;
  };
  /* The skin is a thick, clumped cloud: directions are sampled where a
     second noise field is dense, so points gather into bright folds and
     strands with thin dark gaps between them. An opening on one side, with
     a ragged lip, lets the turning shell show its inside. */
  let i = 0;
  const skin = Math.round(count * 0.93);
  while (i < skin) {
    const y = rand() * 2 - 1;
    const ring = Math.sqrt(1 - y * y);
    const a = rand() * Math.PI * 2;
    const dx = Math.cos(a) * ring, dy = y, dz = Math.sin(a) * ring;
    const lump = fbm(dx * 1.1 + 3.1, dy * 1.1, dz * 1.1 - 1.7);
    if (dx * -0.35 + dy * 0.5 + dz * 0.79 > 0.5 + lump * 0.3) continue;
    const fold = 1 - Math.abs(fbm(dx * 2.6 - 4.2, dy * 2.6 + 1.3, dz * 2.6 + 0.4));
    const keep = 0.18 + 0.82 * Math.pow(fold, 4);
    if (rand() > keep) continue;
    const depth = (rand() + rand() + rand() - 1.5) * 0.05;
    const r = 1 + lump * 0.42 + depth;
    /* A few points carry most of the light, as in a real exposure. */
    const spark = rand();
    put(i++, dx * r, dy * r, dz * r, 0.5 + rand() * 0.6 + (spark > 0.97 ? 0.9 : 0), 0.3 + 0.7 * Math.pow(rand(), 0.6) * (0.6 + 0.4 * fold) + (spark > 0.97 ? 0.6 : 0));
  }
  /* The rest is dust, inside and around the shell. */
  for (; i < count; i++) {
    const y = rand() * 2 - 1;
    const ring = Math.sqrt(1 - y * y);
    const a = rand() * Math.PI * 2;
    const r = 0.45 + rand() * 1.15;
    put(i, Math.cos(a) * ring * r, y * r, Math.sin(a) * ring * r, 0.4 + rand() * 0.4, 0.12 + rand() * 0.3);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  g.setAttribute("aSeed", new Float32BufferAttribute(seed, 3));
  /* x, y: the point's place in its picture, 0 to 1. z: the study, or -1. The
     points are in random order already, so each study takes every nth one. */
  const home = new Float32Array(count * 3);
  for (let j = 0; j < count; j++) home[j * 3 + 2] = studies > 0 && rand() < SHARED ? j % studies : -1;
  g.setAttribute("aHome", new Float32BufferAttribute(home, 3));
  return g;
}

const VERT = /* glsl */ `
  uniform float uGrain;
  uniform float uDpr;
  uniform float uFar;
  uniform float uDist;
  uniform float uLight;
  uniform vec2 uCenter;
  uniform vec2 uCanvas;
  uniform vec4 uPlate[STUDIES];
  uniform float uHeld[STUDIES];
  uniform vec4 uQuiet[QUIET];
  uniform int uQuiets;
  uniform float uEdge;
  attribute vec3 aSeed;
  attribute vec3 aHome;
  varying float vBright;
  varying float vTint;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    float away = -mv.z;
    float safe = max(away, 0.16);
    vec2 shell = vec2(projectionMatrix[0][0] * mv.x, projectionMatrix[1][1] * mv.y) / safe + uCenter;
    float reach = length(shell);
    if (reach > 2.4) shell *= 2.4 / reach;

    /* Depth: points on the near side of the shell are larger and brighter,
       points behind it smaller and dimmer, so the cloud has volume. */
    float near = clamp((uDist + 1.3 - away) / 2.6, 0.0, 1.0);
    float grow = pow(uFar / safe, 0.4);
    float shellSize = uGrain * aSeed.x * mix(0.55, 1.45, near) * min(grow, 2.0);
    /* Rim light: the skin glows where it turns away from the eye, so the
       shell reads as a hollow form rather than a cloud. */
    vec3 n = normalize(normalMatrix * normalize(position));
    float rim = pow(1.0 - abs(dot(n, normalize(-mv.xyz))), 2.2);
    float shellBright = pow(aSeed.z, 1.5) * (0.6 + 0.6 * rim) * mix(0.35, 1.15, near) * uLight;
    /* A point about to pass the eye fades out instead of filling the screen. */
    shellBright *= smoothstep(0.16, 0.5, away);

    float held = 0.0;
    vec2 at = shell;
    if (aHome.z > -0.5) {
      int i = int(aHome.z + 0.5);
      vec4 plate = uPlate[i];
      /* Points leave one after another, not as a block. */
      held = smoothstep(0.0, 1.0, clamp(uHeld[i] * 1.6 - aSeed.y * 0.6, 0.0, 1.0));
      vec2 px = plate.xy + aHome.xy * plate.zw;
      vec2 home = vec2(px.x / uCanvas.x * 2.0 - 1.0, 1.0 - px.y / uCanvas.y * 2.0);
      float turn = aSeed.y * 6.2832;
      at = mix(shell, home, held) + vec2(cos(turn), sin(turn)) * sin(held * 3.1416) * 0.09;
    }
    gl_Position = vec4(at, 0.0, 1.0);
    gl_PointSize = mix(shellSize, 1.25, held) * uDpr;
    vBright = mix(shellBright, 0.62 + aSeed.x * 0.3, held);
    /* Behind words the points all but go out, with a soft edge, so the text
       keeps its contrast wherever the shell is. */
    vec2 px = vec2(at.x * 0.5 + 0.5, 0.5 - at.y * 0.5) * uCanvas;
    float loud = 1.0;
    for (int i = 0; i < QUIET; i++) {
      if (i >= uQuiets) break;
      vec4 q = uQuiet[i];
      vec2 out2 = max(max(q.xy - px, px - q.xy - q.zw), 0.0);
      loud = min(loud, smoothstep(4.0, uEdge, length(out2)));
    }
    vBright *= mix(0.03, 1.0, loud);
    vTint = aSeed.y;
  }
`;

const FRAG = /* glsl */ `
  uniform vec3 uInk;
  uniform vec3 uAccent;
  varying float vBright;
  varying float vTint;
  void main() {
    float r = length(gl_PointCoord - 0.5);
    if (r > 0.5) discard;
    float a = smoothstep(0.5, 0.05, r);
    vec3 c = mix(uInk, uAccent, step(0.86, vTint) * 0.85);
    gl_FragColor = vec4(c * a * vBright, 1.0);
  }
`;

const token = (el: Element, name: string) => new Color(getComputedStyle(el).getPropertyValue(name).trim() || "#ffffff");

/** Pictures are read at this size: small enough to be quick, large enough to keep the lines. */
const READ = { w: 480, h: 300 };

/** Builds the specimen on `canvas`. It draws only when asked. */
export function mountSpecimen(canvas: HTMLCanvasElement, count: number, studies: number): Specimen {
  const renderer = new WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: "low-power" });
  renderer.setClearColor(0x000000, 0);
  const scene = new Scene();
  const camera = new PerspectiveCamera(42, 1, 0.1, 40);
  const geometry = buildCloud(count, studies);
  const uniforms = {
    uGrain: { value: 2 },
    uDpr: { value: 1 },
    uFar: { value: 4 },
    uDist: { value: 4 },
    uLight: { value: 1 },
    uCenter: { value: new Vector2() },
    uCanvas: { value: new Vector2(1, 1) },
    uPlate: { value: Array.from({ length: STUDIES_MAX }, () => new Vector4()) },
    uHeld: { value: new Array<number>(STUDIES_MAX).fill(0) },
    uQuiet: { value: Array.from({ length: QUIET_MAX }, () => new Vector4()) },
    uQuiets: { value: 0 },
    uEdge: { value: 44 },
    uInk: { value: token(canvas, "--color-particle") },
    uAccent: { value: token(canvas, "--color-particle-accent") },
  };
  const material = new ShaderMaterial({ uniforms, defines: { STUDIES: STUDIES_MAX, QUIET: QUIET_MAX }, vertexShader: VERT, fragmentShader: FRAG, blending: AdditiveBlending, depthWrite: false, depthTest: false, transparent: true });
  const points = new Points(geometry, material);
  points.frustumCulled = false;
  scene.add(points);
  const pose = new Euler();
  let size: Size = { w: 1, h: 1, far: 4, grain: 2, dpr: 1, edge: 44 };

  return {
    resize(next) {
      size = next;
      renderer.setPixelRatio(next.dpr);
      renderer.setSize(next.w, next.h, false);
      camera.aspect = next.w / next.h;
      camera.updateProjectionMatrix();
      uniforms.uGrain.value = next.grain;
      uniforms.uDpr.value = next.dpr;
      uniforms.uFar.value = next.far;
      uniforms.uEdge.value = next.edge;
      uniforms.uCanvas.value.set(next.w, next.h);
    },
    draw(state, plates) {
      camera.position.set(0, 0, state.dist);
      points.quaternion.setFromEuler(pose.set(state.rx, state.ry, state.rz));
      uniforms.uDist.value = state.dist;
      uniforms.uLight.value = state.light;
      uniforms.uCenter.value.set(0, 1 - (state.y / size.h) * 2);
      plates.forEach((p, i) => {
        uniforms.uPlate.value[i]?.set(p.x, p.y, p.w, p.h);
        uniforms.uHeld.value[i] = state.held[i] ?? 0;
      });
      uniforms.uQuiets.value = Math.min(QUIET_MAX, state.quiet.length);
      state.quiet.slice(0, QUIET_MAX).forEach((q, i) => uniforms.uQuiet.value[i].set(q.x, q.y, q.w, q.h));
      renderer.render(scene, camera);
    },
    setPicture(study, img) {
      const sheet = document.createElement("canvas");
      sheet.width = READ.w;
      sheet.height = READ.h;
      const ctx = sheet.getContext("2d", { willReadFrequently: true });
      if (!ctx) return false;
      ctx.drawImage(img, 0, 0, READ.w, READ.h);
      const data = ctx.getImageData(0, 0, READ.w, READ.h).data;
      /* Running total of the light, so a random draw lands where the picture is lit. */
      const total = new Float32Array(READ.w * READ.h);
      let sum = 0;
      for (let i = 0; i < total.length; i++) {
        const lit = Math.max(0, data[i * 4 + 1] / 255 - 0.16);
        sum += lit * lit;
        total[i] = sum;
      }
      if (sum <= 0) return false;
      const rand = seeded(97 + study);
      const home = geometry.getAttribute("aHome") as BufferAttribute;
      const values = home.array as Float32Array;
      for (let i = study; i < values.length / 3; i += studies) {
        if (values[i * 3 + 2] !== study) continue;
        const want = rand() * sum;
        let lo = 0, hi = total.length - 1;
        while (lo < hi) {
          const mid = (lo + hi) >> 1;
          if (total[mid] < want) lo = mid + 1; else hi = mid;
        }
        values[i * 3] = ((lo % READ.w) + rand()) / READ.w;
        values[i * 3 + 1] = (Math.floor(lo / READ.w) + rand()) / READ.h;
      }
      home.needsUpdate = true;
      return true;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    },
  };
}
