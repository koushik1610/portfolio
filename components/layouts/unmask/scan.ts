/* The view underneath: the same hero, drawn as the security sees it. Contour
   lines taken from the real photograph, a network behind him, and one attack
   path that gets cut. scanPicture() draws it once; createLens() shows it through
   a liquid trail with a little raw WebGL, so this theme needs no library. */

export interface Word { text: string; x: number; y: number; w: number; h: number; size: number }
interface Box { x: number; y: number; w: number; h: number }

/** His photograph as contour lines, from its own light and shade. */
function contours(img: HTMLImageElement, line: string, fill: string): HTMLCanvasElement {
  const W = 880, H = Math.round((W * img.naturalHeight) / img.naturalWidth);
  const small = document.createElement("canvas");
  small.width = 170; small.height = Math.round((170 * H) / W);
  small.getContext("2d")!.drawImage(img, 0, 0, small.width, small.height);
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.imageSmoothingQuality = "high";
  g.drawImage(small, 0, 0, W, H);
  const data = g.getImageData(0, 0, W, H);
  const d = data.data;
  const level = new Int8Array(W * H);
  for (let i = 0; i < W * H; i++) {
    const a = d[i * 4 + 3];
    const l = (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11) * (255 / Math.max(a, 60)) * (a / 255);
    level[i] = a < 120 ? -1 : Math.min(13, Math.floor(l / 18));
  }
  const px = document.createElement("canvas").getContext("2d")!;
  const rgb = (css: string) => { px.fillStyle = css; px.fillRect(0, 0, 1, 1); return px.getImageData(0, 0, 1, 1).data; };
  const L = rgb(line), F = rgb(fill);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, v = level[i];
    let edge = false;
    for (const n of [x + 2 < W ? i + 2 : i, y + 2 < H ? i + 2 * W : i]) if (level[n] !== v) edge = true;
    const c4 = edge ? L : F;
    const k = edge ? 1 : 1 + Math.max(0, v) * 0.1;
    d[i * 4] = c4[0] * k; d[i * 4 + 1] = c4[1] * k; d[i * 4 + 2] = c4[2] * k;
    d[i * 4 + 3] = v < 0 && !edge ? 0 : 255;
  }
  g.putImageData(data, 0, 0);
  return c;
}

export function scanPicture(o: { w: number; h: number; ratio: number; words: Word[]; me: Box; img: HTMLImageElement; font: string; weight: string; body: string; colors: { dark: string; line: string; fill: string; dim: string; hot: string } }): HTMLCanvasElement {
  const { w, h, me, colors: c } = o;
  const out = document.createElement("canvas");
  out.width = Math.round(w * o.ratio); out.height = Math.round(h * o.ratio);
  const g = out.getContext("2d")!;
  g.scale(o.ratio, o.ratio);
  g.fillStyle = c.dark; g.fillRect(0, 0, w, h);

  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const reach = Math.max(90, w * 0.085);
  const dots = Array.from({ length: Math.round((w * h) / 9000) }, () => [rnd() * w, rnd() * h]);
  g.lineWidth = 1; g.strokeStyle = c.dim;
  dots.forEach((a, i) => dots.slice(i + 1).forEach((b) => { if (Math.hypot(a[0] - b[0], a[1] - b[1]) < reach) { g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); } }));
  g.fillStyle = c.line;
  dots.forEach(([x, y], i) => { g.globalAlpha = i % 5 ? 0.5 : 1; g.beginPath(); g.arc(x, y, i % 5 ? 2 : 4, 0, 7); g.fill(); });
  g.globalAlpha = 1;

  const word = (t: Word) => {
    g.font = `${o.weight} ${t.size}px ${o.font}`;
    (g as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = `${-0.05 * t.size}px`;
    const m = g.measureText(t.text);
    g.lineWidth = Math.max(1.5, w / 640); g.strokeStyle = c.line; g.lineJoin = "round";
    const base = t.y + (t.h - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2 + m.fontBoundingBoxAscent;
    g.fillStyle = c.dark; g.globalAlpha = 0.72; g.fillText(t.text, t.x, base); g.globalAlpha = 1;
    g.strokeText(t.text, t.x, base);
    (g as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = "0px";
  };
  word(o.words[0]);
  g.drawImage(contours(o.img, c.line, c.fill), me.x, me.y, me.w, me.h);
  if (o.words[1]) word(o.words[1]);

  /* One path in, cut before it arrives. */
  const narrow = w < 700;
  const hop: [number, number, string][] = narrow
    ? [[0.1, 0.36, "Public bucket"], [0.3, 0.5, "Over-broad role"], [0.66, 0.58, "Denied"], [0.9, 0.42, "Customer data"]]
    : [[0.07, 0.5, "Public bucket"], [0.25, 0.62, "Over-broad role"], [0.68, 0.5, "Denied"], [0.9, 0.58, "Customer data"]];
  const at = hop.map(([x, y]) => [x * w, y * h]);
  g.lineWidth = narrow ? 3 : 5; g.strokeStyle = c.hot; g.lineCap = "round";
  g.beginPath(); g.moveTo(at[0][0], at[0][1]); g.lineTo(at[1][0], at[1][1]); g.lineTo(at[2][0], at[2][1]); g.stroke();
  g.strokeStyle = c.dim; g.setLineDash([4, 10]);
  g.beginPath(); g.moveTo(at[2][0], at[2][1]); g.lineTo(at[3][0], at[3][1]); g.stroke(); g.setLineDash([]);
  const px = narrow ? 13 : 18;
  g.font = `600 ${px}px ${o.body}`; g.textAlign = "center";
  hop.forEach(([, , t], i) => {
    const [x, y] = at[i];
    if (i === 2) { g.strokeStyle = c.line; g.lineWidth = narrow ? 5 : 8; g.beginPath(); g.moveTo(x - 8, y - 30); g.lineTo(x + 8, y + 30); g.stroke(); }
    else { g.fillStyle = i < 2 ? c.hot : c.line; g.beginPath(); g.arc(x, y, narrow ? 9 : 13, 0, 7); g.fill(); }
    const tw = g.measureText(t).width / 2 + 10;
    const tx = Math.min(w - tw - 6, Math.max(tw + 6, x)), ty = y + (narrow ? 34 : 50);
    g.fillStyle = c.dark; g.fillRect(tx - tw, ty - px, tw * 2, px * 1.6);
    g.fillStyle = i < 2 ? c.hot : c.line; g.fillText(t, tx, ty + px * 0.2);
  });
  return out;
}

const VERT = "attribute vec2 a; varying vec2 v; void main(){ v = a * 0.5 + 0.5; gl_Position = vec4(a, 0.0, 1.0); }";
const N = 26;
const FRAG = `precision highp float;
varying vec2 v; uniform sampler2D tex; uniform vec2 res; uniform vec3 p[${N}]; uniform vec3 flood; uniform vec3 rim; uniform float t;
void main(){
  vec2 q = vec2(v.x, 1.0 - v.y) * res;
  vec2 wob = vec2(sin(q.y * 0.021 + t * 1.3), cos(q.x * 0.019 + t)) * 7.0;
  float f = 0.0;
  for (int i = 0; i < ${N}; i++) { vec2 d = q + wob - p[i].xy; f += p[i].z * p[i].z / (dot(d, d) + 1.0); }
  vec2 e = q + wob * 2.0 - flood.xy; f += flood.z * flood.z / (dot(e, e) + 1.0);
  float m = smoothstep(0.96, 1.04, f);
  float edge = m * (1.0 - smoothstep(1.02, 1.22, f));
  vec3 c = mix(texture2D(tex, vec2(v.x, v.y)).rgb, rim, edge * 0.85);
  gl_FragColor = vec4(c * m, m);
}`;

export interface Lens { paint(picture: HTMLCanvasElement, w: number, h: number): void; draw(points: Float32Array, flood: [number, number, number], t: number): void; dispose(): void }
export const TRAIL = N;

export function createLens(canvas: HTMLCanvasElement, rim: [number, number, number], onLost: () => void): Lens {
  const gl = canvas.getContext("webgl", { premultipliedAlpha: true, antialias: false });
  if (!gl) throw new Error("no webgl");
  const make = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, make(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, make(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error("lens shader");
  gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, "a");
  gl.vertexAttribPointer(gl.getAttribLocation(prog, "a"), 2, gl.FLOAT, false, 0, 0);
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  for (const [k, val] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, val);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  const u = (n: string) => gl.getUniformLocation(prog, n);
  const U = { res: u("res"), p: u("p"), flood: u("flood"), t: u("t") };
  gl.uniform3f(u("rim"), ...rim);
  const lost = (e: Event) => { e.preventDefault(); onLost(); };
  canvas.addEventListener("webglcontextlost", lost);
  return {
    paint(picture, w, h) {
      canvas.width = picture.width; canvas.height = picture.height;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, picture);
      gl.uniform2f(U.res, w, h);
    },
    draw(points, flood, t) {
      gl.uniform3fv(U.p, points); gl.uniform3f(U.flood, ...flood); gl.uniform1f(U.t, t);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      canvas.removeEventListener("webglcontextlost", lost);
      gl.deleteTexture(tex); gl.deleteBuffer(buf); gl.deleteProgram(prog);
      /* The context itself goes with the canvas; losing it by hand would stop a remount using it. */
    },
  };
}
