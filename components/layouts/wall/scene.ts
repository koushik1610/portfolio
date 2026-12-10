/* The wall: a round vault of screens behind a row of gates, with the owner on a
   blue disc at the far end. Everything round shares one axis, and the camera
   never leaves it, so the rings, the gates and the owner stay dead centre. Loaded only by this theme, after first paint (Flight.tsx).
   The stop number drives everything; path.ts is the maths. */

import {
  BoxGeometry, BufferGeometry, CanvasTexture, Color, DoubleSide, Euler, Float32BufferAttribute, Fog, Group, InstancedMesh, LinearFilter, LinearMipmapLinearFilter,
  MathUtils, Mesh, MeshBasicMaterial, Object3D, PerspectiveCamera, PlaneGeometry, Quaternion, RingGeometry, Scene, SRGBColorSpace, Texture, TorusGeometry, Vector3, WebGLRenderer,
} from "three";
import type { StageActor } from "@/components/layouts/_shared/useScrollStage";
import { GATES, RING_GAP, RINGS, camZ, gateOpen, gateZ, personAhead, pull } from "./path";
import { securityTiles } from "./tiles";

const NIGHT = "#08080f";
const R = 8.6;
const PER_RING = 12;
const SLOT = (Math.PI * 2) / PER_RING;
const ARC = SLOT * 0.9;
const LONG = RING_GAP * 0.9;

/** One screen of the wall, bent to the tunnel, its centre at angle 0 and z 0. */
function tile(): BufferGeometry {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const N = 10;
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    const a = -(u - 0.5) * ARC;
    for (const v of [0, 1]) {
      pos.push(Math.cos(a) * R, Math.sin(a) * R, (v - 0.5) * LONG);
      uv.push(u, v);
    }
    if (i < N) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

/** The owner in front of a lit disc. The disc's middle is the picture's middle,
 *  and his face is centred on it, so the tunnel's axis runs through him. */
const FACE_X = 331 / 658; // where his face is across the cut-out
const DISC = 590;
function person(photo: HTMLImageElement): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 1400;
  const g = c.getContext("2d")!;
  const m = 700;
  const glow = g.createRadialGradient(m, m - 120, 60, m, m, DISC);
  glow.addColorStop(0, "#5b73ff"); glow.addColorStop(1, "#1f2fe0");
  g.fillStyle = glow;
  g.beginPath(); g.arc(m, m, DISC, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "#8d9bff"; g.lineWidth = 6;
  g.beginPath(); g.arc(m, m, 655, 0, Math.PI * 2); g.stroke();
  g.lineWidth = 22; g.setLineDash([(Math.PI * 2 * 655) / 24 * 0.36, (Math.PI * 2 * 655) / 24 * 0.64]);
  g.beginPath(); g.arc(m, m, 655, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.arc(m, m, DISC, 0, Math.PI * 2); g.clip();
  const h = 1120, w = h * (photo.naturalWidth / photo.naturalHeight);
  g.imageSmoothingQuality = "high";
  g.drawImage(photo, m - w * FACE_X, 1400 - h - 80, w, h);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export interface Wall extends StageActor { look(x: number, y: number): void }

export function createWall({ canvas, photo, pictures, onLost }: { canvas: HTMLCanvasElement; photo: HTMLImageElement; pictures: HTMLImageElement[]; onLost: () => void }): Wall {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setClearColor(NIGHT);
  const scene = new Scene();
  scene.fog = new Fog(NIGHT, 9, 54);
  const cam = new PerspectiveCamera(58, 1, 0.1, 90);

  const asTexture = (img: HTMLImageElement | HTMLCanvasElement) => {
    const t = new Texture(img);
    t.colorSpace = SRGBColorSpace;
    t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter;
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    t.needsUpdate = true;
    return t;
  };
  const shots = pictures.map(asTexture);
  const skins = [...shots, ...securityTiles().map(asTexture)];

  /* The vault: one grid of screens, every column in line from end to end. */
  const geo = tile();
  const vault = new Group();
  scene.add(vault);
  const spot = new Object3D();
  const wallMats = skins.map((map) => new MeshBasicMaterial({ map }));
  const spots: [number, number][][] = skins.map(() => []);
  for (let ring = 0; ring < RINGS; ring++) for (let i = 0; i < PER_RING; i++) spots[(i * 5 + ring * 3) % skins.length].push([i * SLOT, -ring * RING_GAP]);
  spots.forEach((list, k) => {
    if (!list.length) return;
    const m = new InstancedMesh(geo, wallMats[k], list.length);
    list.forEach(([a, z], n) => { spot.rotation.set(0, 0, a); spot.position.set(0, 0, z); spot.updateMatrix(); m.setMatrixAt(n, spot.matrix); });
    m.frustumCulled = false;
    vault.add(m);
  });

  /* The gates: a round shutter at every stop, in line with the columns. Shut
     ahead of the visitor, open behind. */
  const INNER = 6.1;
  const bladeGeo = new RingGeometry(INNER, R, 6, 1, -SLOT * 0.47, SLOT * 0.94);
  const lipGeo = new RingGeometry(INNER, INNER + 0.13, 8, 1, -SLOT * 0.47, SLOT * 0.94);
  const hoopGeo = new TorusGeometry(R * 0.985, 0.07, 6, 72);
  const gates = Array.from({ length: GATES }, (_, i) => {
    const g = new Group();
    const blade = new InstancedMesh(bladeGeo, new MeshBasicMaterial({ color: "#151b4d", side: DoubleSide, transparent: true, opacity: 0.6 }), PER_RING);
    const lip = new InstancedMesh(lipGeo, new MeshBasicMaterial({ color: "#eef0ff", side: DoubleSide }), PER_RING);
    const hoop = new Mesh(hoopGeo, new MeshBasicMaterial({ color: "#4a5cff" }));
    blade.frustumCulled = lip.frustumCulled = false;
    lip.position.z = 0.02;
    g.add(blade, lip, hoop);
    g.position.z = gateZ(i + 1);
    scene.add(g);
    return { g, blade, lip };
  });
  const shutColor = new Color("#eef0ff"), openColor = new Color("#4a5cff");

  /* Traffic along the seams. White gets through; red stops at the first shut gate. */
  const RUNS = 44;
  const runs = new InstancedMesh(new BoxGeometry(0.09, 0.09, 1.5), new MeshBasicMaterial({ color: "#ffffff" }), RUNS);
  runs.frustumCulled = false;
  const calm = new Color("#aab4ff"), bad = new Color("#ff4b3a");
  for (let i = 0; i < RUNS; i++) runs.setColorAt(i, i % 4 === 0 ? bad : calm);
  vault.add(runs);

  /* The screens that come off the wall, each with a lit edge behind. */
  const flat = new PlaneGeometry(1.6, 1);
  const held = shots.map((map, k) => {
    const g = new Group();
    const face = new Mesh(flat, new MeshBasicMaterial({ map, fog: false }));
    const edge = new Mesh(flat, new MeshBasicMaterial({ color: "#ffffff", fog: false }));
    edge.scale.set(1.012, 1.02, 1); edge.position.z = -0.01;
    g.add(edge, face);
    const a = -0.5 + (k % 3) * 0.5;
    scene.add(g);
    return { g, home: new Vector3(Math.cos(a) * R * 0.97, Math.sin(a) * R * 0.97, camZ(k + 1) - 9), lie: new Quaternion().setFromEuler(new Euler(0, Math.PI / 2, 0)).premultiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), a + Math.PI)) };
  });

  const portrait = person(photo);
  const self = new Mesh(new PlaneGeometry(14, 14), new MeshBasicMaterial({ map: portrait, transparent: true, fog: false, depthWrite: false }));
  self.renderOrder = 2;
  scene.add(self);

  let want = 0, at = 0, wantX = 0, wantY = 0, lookX = 0, lookY = 0, clock = 0, last = 0, raf = 0, tall = false;
  const to = new Vector3(), face = new Quaternion(), e = new Euler();

  function pose(dt: number) {
    const k = 1 - Math.exp(-dt * 7);
    at += (want - at) * k;
    lookX += (wantX - lookX) * k * 0.6;
    lookY += (wantY - lookY) * k * 0.6;
    clock += dt;
    cam.position.set(0, 0, camZ(at));
    vault.rotation.z = at * SLOT * 0.5;

    gates.forEach(({ g, blade, lip }, n) => {
      const open = gateOpen(n + 1, at);
      g.rotation.z = vault.rotation.z;
      for (let i = 0; i < PER_RING; i++) {
        const a = i * SLOT;
        spot.position.set(Math.cos(a) * open * (R - INNER), Math.sin(a) * open * (R - INNER), 0);
        spot.rotation.set(0, 0, a);
        spot.scale.setScalar(1);
        spot.updateMatrix();
        blade.setMatrixAt(i, spot.matrix);
        lip.setMatrixAt(i, spot.matrix);
      }
      blade.instanceMatrix.needsUpdate = lip.instanceMatrix.needsUpdate = true;
      (lip.material as MeshBasicMaterial).color.lerpColors(shutColor, openColor, open);
    });

    const shut = gateZ(Math.min(GATES, Math.floor(at + 0.75) + 1));
    for (let i = 0; i < RUNS; i++) {
      const a = (((i * 5) % PER_RING) + 0.5) * SLOT;
      const t = (clock * (0.16 + (i % 5) * 0.025) + i * 0.137) % 1;
      const from = cam.position.z + 1;
      const end = i % 4 === 0 ? shut + 0.8 : from - 50;
      spot.position.set(Math.cos(a) * R * 0.97, Math.sin(a) * R * 0.97, from + (end - from) * t);
      spot.rotation.set(0, 0, a);
      spot.scale.set(1, 1, Math.max(0.001, Math.min(1, (1 - t) * 14)));
      spot.updateMatrix();
      runs.setMatrixAt(i, spot.matrix);
    }
    spot.scale.setScalar(1);
    runs.instanceMatrix.needsUpdate = true;

    /* Held up right of the middle, or above the words on a phone, so nothing
       covers the owner. */
    const halfW = Math.tan(MathUtils.degToRad(cam.fov / 2)) * 5.2 * cam.aspect;
    let most = 0;
    held.forEach(({ g, home, lie }, n) => {
      const p = pull(n + 1, at);
      most = Math.max(most, p);
      g.visible = p > 0.001;
      if (!g.visible) return;
      to.set(tall ? 0 : halfW * 0.615, 0, -5.2).add(cam.position);
      e.set(-lookY * 0.06, (tall ? 0 : -0.16) + lookX * 0.09, 0);
      face.setFromEuler(e);
      g.position.lerpVectors(home, to, p);
      g.quaternion.slerpQuaternions(lie, face, p);
      g.scale.setScalar(MathUtils.lerp(2.6, tall ? Math.min(2.6, cam.aspect * 3.3) : Math.min(2.5, halfW * 0.4), p));
    });
    const dim = 0.74 - most * 0.26;
    wallMats.forEach((m) => m.color.setRGB(dim, dim, dim * 1.04));
    self.position.set(0, 0, cam.position.z - personAhead(at) * (tall ? 1.2 : 1));
    self.scale.setScalar(tall ? 0.62 : 0.74);
  }

  function shift() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    tall = w / h < 0.9;
    cam.aspect = w / h;
    cam.fov = tall ? 66 : 58;
    /* A phone keeps the axis in the middle across and lifts it above the words. */
    if (tall) cam.setViewOffset(w, h, 0, h * 0.2, w, h); else cam.clearViewOffset();
    cam.updateProjectionMatrix();
  }
  const draw = () => renderer.render(scene, cam);
  function tick(now: number) {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    pose(dt);
    draw();
  }
  function resize() {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    shift();
  }
  const lost = (ev: Event) => { ev.preventDefault(); cancelAnimationFrame(raf); onLost(); };
  canvas.addEventListener("webglcontextlost", lost);
  resize();

  return {
    scrollTo(stop, jump) { want = stop; if (jump) at = stop; },
    look(x, y) { wantX = x; wantY = y; },
    resize() { resize(); pose(0); draw(); },
    play(on) { cancelAnimationFrame(raf); if (on) { last = performance.now(); raf = requestAnimationFrame(tick); } },
    settle(n) { for (let i = 0; i < n; i++) pose(0); draw(); },
    dispose() {
      cancelAnimationFrame(raf);
      canvas.removeEventListener("webglcontextlost", lost);
      skins.forEach((t) => t.dispose());
      portrait.dispose(); geo.dispose(); flat.dispose(); bladeGeo.dispose(); lipGeo.dispose(); hoopGeo.dispose(); runs.geometry.dispose();
      wallMats.forEach((m) => m.dispose());
      renderer.dispose();
    },
  };
}
