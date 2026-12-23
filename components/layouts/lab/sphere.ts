import { AdditiveBlending, BufferGeometry, Color, Float32BufferAttribute, PerspectiveCamera, Points, Scene, ShaderMaterial, Vector2, WebGLRenderer } from "three";

/* Lab's specimen: one cloud of points on a lumpy spherical shell, drawn in a
   single call. The shell is a sphere whose radius is pushed in and out by
   smooth noise, so it reads as a grown thing rather than a ball. It turns
   slowly, breathes a little, and the points near the pointer step aside.

   Budget: one Points draw call, a fixed buffer built once, no textures, no
   post-processing. The loop runs only while the canvas is on screen and the
   tab is visible. Under reduced motion it draws one still frame and
   moves only if the visitor presses play.
   Written for this site after studying MotionSites' AXON preview; no code
   or prompt text from it. */

type Options = {
  /** Points in the cloud. */
  count: number;
  /** Start held on one finished frame (prefers-reduced-motion). */
  still: boolean;
  /** Called once the first frame is on the canvas. */
  onReady?: () => void;
};

export type Sphere = {
  /** Hold the specimen still, or let it turn again. */
  setPlaying: (on: boolean) => void;
  dispose: () => void;
};

/* Smooth 3D value noise and a three-octave sum. Built in JS once, at load. */
const fract = (x: number) => x - Math.floor(x);
const hash = (x: number, y: number, z: number) => fract(Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453);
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

function buildCloud(count: number) {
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
  return g;
}

const VERT = /* glsl */ `
  uniform float uTime;
  uniform float uSize;
  uniform float uIntro;
  uniform float uAspect;
  uniform vec2 uPointer;
  uniform float uPush;
  uniform float uDist;
  attribute vec3 aSeed;
  varying float vBright;
  varying float vTint;
  void main() {
    vec3 p = position * (1.0 + sin(uTime * 0.5 + aSeed.y * 6.2832) * 0.012);
    p *= mix(0.72, 1.0, uIntro);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vec4 clip = projectionMatrix * mv;
    vec2 d = clip.xy / clip.w - uPointer;
    d.x *= uAspect;
    float f = exp(-dot(d, d) * 90.0) * uPush;
    float swirl = aSeed.y * 40.0 + uTime * 1.6;
    vec2 stir = normalize(d + 1e-5) * 0.55 + vec2(cos(swirl), sin(swirl)) * 0.65;
    mv.xy += stir * f * (0.35 + aSeed.y) * 0.045 * -mv.z;
    gl_Position = projectionMatrix * mv;
    /* Depth: points on the near side of the shell are larger and brighter,
       points behind it smaller and dimmer, so the cloud has volume. */
    float near = clamp((uDist + 1.3 + mv.z) / 2.6, 0.0, 1.0);
    gl_PointSize = uSize * aSeed.x * mix(0.55, 1.45, near) / -mv.z;
    /* Rim light: the skin glows where it turns away from the eye, so the
       shell reads as a hollow form rather than a cloud. */
    vec3 n = normalize(normalMatrix * normalize(position));
    float rim = pow(1.0 - abs(dot(n, normalize(-mv.xyz))), 2.2);
    vBright = aSeed.z * uIntro * (0.65 + 1.8 * rim) * mix(0.35, 1.35, near) * (1.0 + f * 1.2);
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

/* Radians per second. */
const TURN = 0.06;

/** Mounts the specimen on `canvas`. Returns the cleanup. */
export function mountSphere(canvas: HTMLCanvasElement, opts: Options): Sphere {
  const renderer = new WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: "low-power" });
  renderer.setClearColor(0x000000, 0);
  const scene = new Scene();
  const camera = new PerspectiveCamera(42, 1, 0.1, 20);
  const geometry = buildCloud(opts.count);
  const uniforms = {
    uTime: { value: 0 },
    uSize: { value: 4 },
    uIntro: { value: opts.still ? 1 : 0 },
    uAspect: { value: 1 },
    uPointer: { value: new Vector2(9, 9) },
    uPush: { value: 0 },
    uDist: { value: 3 },
    uInk: { value: token(canvas, "--color-particle") },
    uAccent: { value: token(canvas, "--color-particle-accent") },
  };
  const material = new ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: FRAG, blending: AdditiveBlending, depthWrite: false, depthTest: false, transparent: true });
  const points = new Points(geometry, material);
  points.rotation.set(0.42, 0, -0.18);
  scene.add(points);

  /* Wide screens: the specimen turns between the two notes and steps back
     as the screen narrows, so no part of the turn crosses the words.
     Below 1024px, where styles.css stacks the notes, it is sized and centred
     in the gap between them: the words take about 290px at the top and
     125px at the bottom. */
  const layout = () => {
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const wide = window.innerWidth >= 1024;
    const dist = wide ? 4.2 * Math.max(1, (1.6 * h) / w) : Math.max(Math.min(7, 3 / Math.max(0.42, w / h)), Math.min(9, (3.2 * h) / (h - 460)));
    camera.position.set(0, 0, dist);
    uniforms.uDist.value = dist;
    camera.updateProjectionMatrix();
    points.position.set(wide ? -0.04 : 0.04, wide ? -0.02 : (-68 * dist) / h, 0);
    uniforms.uAspect.value = w / h;
    /* Point size grows with the camera's distance, so the specimen keeps the same grain on a phone. */
    uniforms.uSize.value = (wide ? 2.5 : 2.0) * dist * dpr * Math.min(1.25, Math.max(0.8, h / 800));
  };

  const pointer = { x: 9, y: 9, on: 0 };
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    const r = canvas.getBoundingClientRect();
    pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    pointer.y = -(((e.clientY - r.top) / r.height) * 2 - 1);
    pointer.on = 1;
  };
  const onLeave = () => { pointer.on = 0; };

  let raf = 0;
  let onScreen = true;
  let last = performance.now();
  let playing = !opts.still;
  /* The still frame is the specimen turned by 0.35 rad; play carries on from there. */
  let t = opts.still ? 0.35 / TURN : 0;
  let readySent = false;
  const draw = () => {
    renderer.render(scene, camera);
    if (!readySent) { readySent = true; opts.onReady?.(); }
  };
  const frame = (now: number) => {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    t += dt;
    uniforms.uTime.value = t;
    uniforms.uIntro.value = Math.min(1, uniforms.uIntro.value + dt / 2.2);
    const intro = 1 - Math.pow(1 - uniforms.uIntro.value, 3);
    points.rotation.y = t * TURN + (1 - intro) * -0.9;
    const p = uniforms.uPointer.value;
    p.x += (pointer.x - p.x) * 0.08;
    p.y += (pointer.y - p.y) * 0.08;
    uniforms.uPush.value += (pointer.on - uniforms.uPush.value) * 0.05;
    draw();
    schedule();
  };
  const schedule = () => {
    /* A pause during the entrance lets the specimen finish growing (2.2s) first, so it never holds half drawn. */
    if (!raf && onScreen && !document.hidden && (playing || uniforms.uIntro.value < 1)) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  };
  const stop = () => { if (raf) cancelAnimationFrame(raf); raf = 0; };

  const io = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    if (onScreen) schedule(); else stop();
  });
  io.observe(canvas);
  const onVisibility = () => (document.hidden ? stop() : schedule());
  document.addEventListener("visibilitychange", onVisibility);
  const ro = new ResizeObserver(() => { layout(); if (!raf) draw(); });
  ro.observe(canvas);
  window.addEventListener("pointermove", onMove, { passive: true });
  document.documentElement.addEventListener("pointerleave", onLeave);

  layout();
  if (opts.still) points.rotation.y = t * TURN;
  draw();
  schedule();

  return {
    setPlaying(on) {
      playing = on;
      schedule();
    },
    dispose() {
      stop();
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    },
  };
}
