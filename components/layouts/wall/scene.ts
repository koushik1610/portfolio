/* The wall: a tunnel of screens, seen down its length, with the owner on a blue
   disc at the far end. Loaded only by this theme, after first paint (Flight.tsx).
   The stop number drives everything; path.ts is the maths. */

import {
  BufferGeometry, CanvasTexture, Color, Euler, Float32BufferAttribute, Fog, Group, InstancedMesh, LinearFilter, LinearMipmapLinearFilter,
  MathUtils, Mesh, MeshBasicMaterial, Object3D, PerspectiveCamera, PlaneGeometry, Quaternion, Scene, SRGBColorSpace, Texture, Vector3, WebGLRenderer,
} from "three";
import type { StageActor } from "@/components/layouts/_shared/useScrollStage";
import { END, RING_GAP, RINGS, SHOWS, camZ, personAhead, pull, smooth } from "./path";

const NIGHT = "#08080f";
const R = 8.6;
const PER_RING = 13;
const ARC = ((Math.PI * 2) / PER_RING) * 0.9;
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

/** The owner's photograph standing in front of a lit disc, his head above its rim. */
function person(photo: HTMLImageElement): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 1200; c.height = 1400;
  const g = c.getContext("2d")!;
  const cx = 600, cy = 800, r = 590;
  const glow = g.createRadialGradient(cx, cy - 120, 60, cx, cy, r);
  glow.addColorStop(0, "#5b73ff"); glow.addColorStop(1, "#1f2fe0");
  g.fillStyle = glow;
  g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
  /* Below its middle the disc is the edge of the picture; above, he may leave it. */
  g.beginPath(); g.rect(0, 0, 1200, cy); g.arc(cx, cy, r, 0, Math.PI); g.clip();
  const h = 1300, w = h * (photo.naturalWidth / photo.naturalHeight);
  g.imageSmoothingQuality = "high";
  g.drawImage(photo, cx - w * 0.5, 1400 - h + 20, w, h);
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
  scene.fog = new Fog(NIGHT, 9, 50);
  const cam = new PerspectiveCamera(58, 1, 0.1, 90);
  scene.add(cam);

  const textures = pictures.map((img) => {
    const t = new Texture(img);
    t.colorSpace = SRGBColorSpace;
    t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter;
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    t.needsUpdate = true;
    return t;
  });

  /* Two sleeves of rings that turn against each other. */
  const geo = tile();
  const sleeves = [new Group(), new Group()];
  scene.add(...sleeves);
  const spot = new Object3D();
  const wallMats = textures.map((map) => new MeshBasicMaterial({ map, color: new Color(0.62, 0.62, 0.66) }));
  sleeves.forEach((sleeve, s) => {
    const spots: [number, number][][] = textures.map(() => []);
    for (let ring = s; ring < RINGS; ring += 2) for (let i = 0; i < PER_RING; i++) spots[(i * 3 + ring * 2) % SHOWS].push([((i + (s ? 0.5 : 0)) / PER_RING) * Math.PI * 2, -ring * RING_GAP]);
    spots.forEach((list, k) => {
      const m = new InstancedMesh(geo, wallMats[k], list.length);
      list.forEach(([a, z], n) => { spot.rotation.set(0, 0, a); spot.position.set(0, 0, z); spot.updateMatrix(); m.setMatrixAt(n, spot.matrix); });
      m.frustumCulled = false;
      sleeve.add(m);
    });
  });

  /* The screens that come off it, each with a lit edge behind. */
  const flat = new PlaneGeometry(1.6, 1);
  const held = textures.map((map, k) => {
    const g = new Group();
    const face = new Mesh(flat, new MeshBasicMaterial({ map, fog: false }));
    const edge = new Mesh(flat, new MeshBasicMaterial({ color: "#ffffff", fog: false }));
    edge.scale.set(1.012, 1.02, 1); edge.position.z = -0.01;
    g.add(edge, face);
    const a = 0.5 + k * 2.1;
    scene.add(g);
    return { g, home: new Vector3(Math.cos(a) * R * 0.97, Math.sin(a) * R * 0.97, camZ(k + 1) - 7), lie: new Quaternion().setFromEuler(new Euler(0, Math.PI / 2, 0)).premultiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), a + Math.PI)) };
  });

  const portrait = person(photo);
  const self = new Mesh(new PlaneGeometry(12, 14), new MeshBasicMaterial({ map: portrait, transparent: true, fog: false, depthWrite: false }));
  self.renderOrder = 2;
  scene.add(self);

  let want = 0, at = 0, wantX = 0, wantY = 0, lookX = 0, lookY = 0, turn = 0, last = 0, raf = 0, tall = false;
  const to = new Vector3(), face = new Quaternion(), tilt = new Quaternion(), e = new Euler();

  function pose(dt: number) {
    const k = 1 - Math.exp(-dt * 7);
    at += (want - at) * k;
    lookX += (wantX - lookX) * k * 0.6;
    lookY += (wantY - lookY) * k * 0.6;
    turn += dt * 0.05;
    cam.position.set(lookX * 0.5, -lookY * 0.35, camZ(at));
    cam.rotation.set(lookY * -0.03, lookX * -0.05, Math.sin(at * 0.7) * 0.05);
    sleeves[0].rotation.z = turn + at * 0.12;
    sleeves[1].rotation.z = -turn - at * 0.12;
    held.forEach(({ g, home, lie }, n) => {
      const p = pull(n + 1, at);
      g.visible = p > 0.001;
      if (!g.visible) return;
      /* Held up in front of the visitor: right of the words, or above them. */
      const past = (at - n - 1) * 0.5;
      to.set(tall ? 0 : 0.28, tall ? 1.35 : 0.1, -5.2).applyQuaternion(cam.quaternion).add(cam.position);
      e.set(0.04 - lookY * 0.08, (tall ? 0 : -0.2) - past + lookX * 0.12, 0);
      face.copy(cam.quaternion).multiply(tilt.setFromEuler(e));
      g.position.lerpVectors(home, to, p);
      g.quaternion.slerpQuaternions(lie, face, p);
      g.scale.setScalar(MathUtils.lerp(2.6, tall ? Math.min(2.6, cam.aspect * 3.3) : 2.85, p));
    });
    let held1 = 0;
    held.forEach((_, n) => { held1 = Math.max(held1, pull(n + 1, at)); });
    const dim = 0.62 - held1 * 0.24;
    wallMats.forEach((m) => m.color.setRGB(dim, dim, dim * 1.06));
    const ahead = personAhead(at) * (tall ? 1.35 : 1);
    const rise = smooth((at - END + 1) / 1);
    self.position.set(0, tall ? 2 + rise * 0.6 + Math.max(0, ahead - 16) * 0.16 : -0.5, cam.position.z - ahead);
    self.scale.setScalar(tall ? 0.72 : 0.78);
  }

  function shift() {
    /* On a wide screen the tunnel's far end sits right of centre, clear of the words. */
    const w = canvas.clientWidth, h = canvas.clientHeight;
    tall = w / h < 0.9;
    cam.aspect = w / h;
    cam.fov = tall ? 66 : 58;
    if (tall) cam.clearViewOffset(); else cam.setViewOffset(w, h, -w * 0.17, 0, w, h);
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
      textures.forEach((t) => t.dispose());
      portrait.dispose(); geo.dispose(); flat.dispose();
      wallMats.forEach((m) => m.dispose());
      renderer.dispose();
    },
  };
}
