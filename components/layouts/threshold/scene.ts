/* Draws the walk between two rendered frames.

   Every point of the picture lies on the ground, on a door or in the sky, and
   the shader knows where each of those is. So for each pixel it finds the point
   the camera sees from here, and reads that same point out of the nearest frame.
   The picture is always one sharp frame moved exactly, never two laid over each
   other. Water shows what stands on it upside down, which is the same point
   below the surface. */
import { DOOR_H, DOOR_W, EYE, ROOM } from "./walk";
import type { Lens, Path } from "./walk";

const VERTEX = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uView;      // css px
uniform float uDensity;
uniform vec4 uLens;      // f, cx, cy of the screen in css px
uniform vec2 uCam;       // s, sway
uniform vec2 uCamA, uCamB;
uniform vec4 uFrame;     // f, cx, cy of a frame in its own width and height; w / h
uniform vec2 uUse;       // whether each frame is there
uniform float uMix;
uniform sampler2D uA, uB;
out vec4 color;

const float W = ${(DOOR_W / 2).toFixed(3)}, H = ${DOOR_H.toFixed(3)}, EYE = ${EYE.toFixed(3)}, ROOM = ${ROOM.toFixed(1)};
const float CASE = .165, FRONT = .11, BACK = .02, LEAF = 1.215;
const vec2 SWING = vec2(.3746, -.9272);

bool mirror(float k){ return k < .5 || k > 3.5; }

/* What one ray meets: xyz is the point, w names the thing. 0 is the sky. */
vec4 meet(vec2 cam, vec2 r){
  float k = floor(cam.x / ROOM + 1e-4);
  float ground = r.y < 0. ? EYE / -r.y : 1e9;
  for (int i = 0; i < 3; i++) {
    float door = (k + 1.) * ROOM;
    bool wet = mirror(k);
    /* the leaf, standing open towards the visitor */
    vec2 h = vec2(W - .042, door - .107 - cam.x);
    float a = (cam.y + r.x * h.y - h.x) / (SWING.x - r.x * SWING.y);
    float t = h.y + a * SWING.y;
    if (t > .02 && a > 0. && a < LEAF) {
      float z = EYE + r.y * t;
      if ((z > 0. || wet) && abs(z) < H + .03) return vec4(h.x + a * SWING.x, cam.x + t, z, 10. + k);
    }
    /* the frame, then the lining of the opening */
    t = door - FRONT - cam.x;
    if (t > .02) {
      float x = cam.y + r.x * t, z = EYE + r.y * t;
      if (!wet && z < 0.) return vec4(cam.y + r.x * ground, cam.x + ground, 0., 1.);
      if (abs(x) > W + CASE || abs(z) > H + CASE) {
        if (r.y < 0. && !wet) return vec4(cam.y + r.x * ground, cam.x + ground, 0., 1.);
        return vec4(r, 0., 0.);
      }
      if (abs(x) > W || z > H || z < 0.) return vec4(x, door - FRONT, z, 20. + k);
    }
    t = door + BACK - cam.x;
    if (t > .02) {
      float x = cam.y + r.x * t, z = EYE + r.y * t;
      if (abs(x) > W) { t = (sign(x) * W - cam.y) / r.x; return vec4(sign(x) * W, cam.x + t, EYE + r.y * t, 30. + k); }
      if (z > H) { t = (H - EYE) / r.y; return vec4(cam.y + r.x * t, cam.x + t, H, 30. + k); }
      if (z < .03) { t = (.03 - EYE) / r.y; return vec4(cam.y + r.x * t, cam.x + t, .03, 30. + k); }
    }
    k += 1.;
  }
  if (r.y < 0. && !mirror(k)) return vec4(cam.y + r.x * ground, cam.x + ground, 0., 1.);
  return vec4(r, 0., 0.);
}

/* The same point in a frame: uv, and whether that frame saw it. Where the door
   hid it, the closest point of the same thing stands in. */
vec3 find(vec2 cam, vec4 hit){
  vec2 r = hit.xy;
  if (hit.w > .5) { float d = hit.y - cam.x; if (d < .05) return vec3(0.); r = vec2(hit.x - cam.y, hit.z - EYE) / d; }
  float ok = 1.;
  if (abs(meet(cam, r).w - hit.w) > .5) {
    ok = .5;
    for (float i = 1.; i < 11.; i++) {
      vec2 q = vec2(i * i * .0011, 0.);
      if (abs(meet(cam, r + q).w - hit.w) < .5) { r += q * 1.15; break; }
      if (abs(meet(cam, r - q).w - hit.w) < .5) { r -= q * 1.15; break; }
    }
  }
  vec2 uv = vec2(uFrame.y + uFrame.x * r.x, uFrame.z - uFrame.x * uFrame.w * r.y);
  if (uv.x < 0. || uv.x > 1. || uv.y < 0. || uv.y > 1.) ok = .2;
  return vec3(uv, ok);
}

/* A small file leaves faint squares in a soft sky. Nearby points that are almost
   the same colour are averaged; clouds and stars differ more and stay sharp. */
float grain(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
vec3 sky(sampler2D t, vec2 uv){
  vec3 c = texture(t, uv).rgb, sum = c; float n = 1.;
  vec2 one = 1. / vec2(textureSize(t, 0));
  float turn = 6.2832 * grain(gl_FragCoord.xy);
  for (float i = 0.; i < 10.; i++) {
    float a = turn + i * 2.39996;
    vec3 q = texture(t, clamp(uv + vec2(cos(a), sin(a)) * one * (3. + i * 1.3), 0., 1.)).rgb;
    vec3 d = abs(q - c);
    float w = 1. - smoothstep(.008, .026, max(d.r, max(d.g, d.b)));
    sum += q * w; n += w;
  }
  return sum / n + (grain(gl_FragCoord.yx + 17.) - .5) * .008;
}
vec3 look(sampler2D t, vec2 uv, bool soft){ uv = clamp(uv, 0., 1.); return soft ? sky(t, uv) : texture(t, uv).rgb; }

void main(){
  vec2 px = vec2(gl_FragCoord.x, uView.y * uDensity - gl_FragCoord.y) / uDensity;
  vec2 r = vec2(px.x - uLens.y, uLens.z - px.y) / uLens.x;
  vec4 hit = meet(uCam, r);
  vec3 a = find(uCamA, hit) * vec3(1., 1., uUse.x), b = find(uCamB, hit) * vec3(1., 1., uUse.y);
  float m = uMix;
  if (a.z < .9 || b.z < .9) m = b.z > a.z ? 1. : a.z > b.z ? 0. : m;
  vec3 ca = m < 1. ? look(uA, a.xy, hit.w < .5) : vec3(0.);
  vec3 cb = m > 0. ? look(uB, b.xy, hit.w < .5) : vec3(0.);
  color = vec4(mix(ca, cb, m), 1.);
}`;

export interface Scene {
  has: (n: number) => boolean;
  put: (n: number, picture: ImageBitmap) => void;
  keep: (wanted: (n: number) => boolean) => void;
  count: () => number;
  draw: (view: { vw: number; vh: number; density: number; lens: Lens; s: number; x: number }, a: number, b: number, mix: number) => void;
  lost: () => boolean;
  end: () => void;
}

export function makeScene(canvas: HTMLCanvasElement, path: Path): Scene | null {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, powerPreference: "high-performance", preserveDrawingBuffer: false });
  if (!gl) return null;
  const shader = (type: number, source: string) => {
    const sh = gl.createShader(type)!;
    gl.shaderSource(sh, source);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(sh) ?? "shader");
    return sh;
  };
  const program = gl.createProgram()!;
  try {
    gl.attachShader(program, shader(gl.VERTEX_SHADER, VERTEX));
    gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FRAGMENT));
  } catch { return null; }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const slot = gl.getAttribLocation(program, "p");
  gl.enableVertexAttribArray(slot);
  gl.vertexAttribPointer(slot, 2, gl.FLOAT, false, 0, 0);
  const u = (name: string) => gl.getUniformLocation(program, name);
  const at = { view: u("uView"), density: u("uDensity"), lens: u("uLens"), cam: u("uCam"), camA: u("uCamA"), camB: u("uCamB"), frame: u("uFrame"), use: u("uUse"), mix: u("uMix") };
  gl.uniform1i(u("uA"), 0);
  gl.uniform1i(u("uB"), 1);
  gl.uniform4f(at.frame, path.f, path.cx, path.cy, path.size[0] / path.size[1]);
  const pictures = new Map<number, WebGLTexture>();

  return {
    has: (n) => pictures.has(n),
    count: () => pictures.size,
    lost: () => gl.isContextLost(),
    put(n, picture) {
      const tex = gl.createTexture()!;
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, picture);
      pictures.set(n, tex);
    },
    keep(wanted) {
      for (const [n, tex] of pictures) if (!wanted(n)) { gl.deleteTexture(tex); pictures.delete(n); }
    },
    draw({ vw, vh, density, lens, s, x }, a, b, mix) {
      const A = pictures.get(a) ?? pictures.get(b), B = pictures.get(b) ?? A;
      if (!A || !B) return;
      const ia = pictures.has(a) ? a : b, ib = pictures.has(b) ? b : a;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, A);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, B);
      gl.uniform2f(at.view, vw, vh);
      gl.uniform1f(at.density, density);
      gl.uniform4f(at.lens, lens.f, lens.cx, lens.cy, 0);
      gl.uniform2f(at.cam, s, x);
      gl.uniform2f(at.camA, path.s[ia], path.x[ia]);
      gl.uniform2f(at.camB, path.s[ib], path.x[ib]);
      gl.uniform2f(at.use, 1, 1);
      gl.uniform1f(at.mix, mix);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    end() {
      for (const tex of pictures.values()) gl.deleteTexture(tex);
      pictures.clear();
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    },
  };
}
