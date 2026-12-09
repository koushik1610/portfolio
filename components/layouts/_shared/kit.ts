/* A small modelling kit for the themes with a 3D scene (line, rack): coloured
   parts merged into one geometry, so a whole machine is a handful of draw calls.
   Only scene files import this, and they load lazily, so it adds nothing to the
   other themes. */

import { BoxGeometry, Color, CylinderGeometry, Euler, Float32BufferAttribute, Matrix4, Mesh, SphereGeometry, type BufferGeometry, type Material } from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export type At = { x?: number; y?: number; z?: number; rx?: number; ry?: number; rz?: number };

export class Kit {
  private parts: BufferGeometry[] = [];
  add(geo: BufferGeometry, color: string, at: At = {}): this {
    const g = geo.index ? geo.toNonIndexed() : geo;
    for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "normal") g.deleteAttribute(k);
    g.applyMatrix4(new Matrix4().makeRotationFromEuler(new Euler(at.rx ?? 0, at.ry ?? 0, at.rz ?? 0)).setPosition(at.x ?? 0, at.y ?? 0, at.z ?? 0));
    const c = new Color(color);
    const n = g.attributes.position.count;
    const a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    g.setAttribute("color", new Float32BufferAttribute(a, 3));
    this.parts.push(g);
    return this;
  }
  /** A rounded box with its BOTTOM at y. */
  box(w: number, h: number, d: number, color: string, at: At = {}, r = 0.08) {
    const rr = Math.min(r, w / 2.01, h / 2.01, d / 2.01);
    return this.add(rr < 0.02 ? new BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, 2, rr), color, { ...at, y: (at.y ?? 0) + h / 2 });
  }
  /** A cylinder with its BOTTOM at y. */
  cyl(r: number, h: number, color: string, at: At = {}, r2 = r, seg = 22) {
    return this.add(new CylinderGeometry(r2, r, h, seg), color, { ...at, y: (at.y ?? 0) + h / 2 });
  }
  /** A cylinder lying on its side, centred. */
  roll(r: number, len: number, color: string, at: At & { along?: "x" | "z" } = {}, seg = 24) {
    const q = at.along === "x" ? { rz: Math.PI / 2 } : { rx: Math.PI / 2 };
    return this.add(new CylinderGeometry(r, r, len, seg), color, { ...at, ...q });
  }
  ball(r: number, color: string, at: At = {}) { return this.add(new SphereGeometry(r, 18, 14), color, at); }
  mesh(mat: Material): Mesh {
    const m = new Mesh(this.geo(), mat);
    m.castShadow = m.receiveShadow = true;
    return m;
  }
  geo(): BufferGeometry {
    const g = mergeGeometries(this.parts, false)!;
    this.parts.forEach((p) => p.dispose());
    this.parts = [];
    return g;
  }
}
