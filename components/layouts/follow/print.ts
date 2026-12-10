/* The portrait: the owner's photograph, turned and printed in dots by a
   fragment shader. Nothing in it is generated. face.webp is a hand-made relief
   (red: how near each part of him is; green: where the irises are; blue: the
   photograph in grey, its contrast evened out for the dots), and every
   pixel drawn is a pixel of the photograph, moved. */

const VERT = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
const FRAG = `
precision highp float;
uniform sampler2D photo, face;
uniform vec2 size, head, eyes, lens;
uniform float cell, reach;
uniform vec3 ink, shirt;
const float AR = 658. / 754.;
vec2 toPhoto(vec2 px) {
  float h = size.y, w = h * AR;
  return vec2((px.x - (size.x - w) * .5) / w, 1. - px.y / h);
}
vec2 turned(vec2 uv) {
  vec2 s = uv;
  for (int i = 0; i < 4; i++) {
    float d = texture2D(face, s).r - .3;
    s = uv - vec2(head.x * .088, head.y * .046) * d;
  }
  float e = texture2D(face, s).g;
  return s - vec2(eyes.x * .013, eyes.y * .004) * e;
}
vec4 look(vec2 uv) {
  vec2 s = turned(uv);
  if (s.x < .002 || s.x > .998 || s.y < .002 || s.y > .998) return vec4(0.);
  return texture2D(photo, s);
}
void main() {
  vec2 px = gl_FragCoord.xy;
  vec4 here = look(toPhoto(px));
  float solid = smoothstep(.35, .65, here.a);
  mat2 m = mat2(.9063, .4226, -.4226, .9063);
  vec2 g = m * px / cell;
  vec2 base = floor(g);
  float on = 0.;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 c = (base + vec2(float(i), float(j)) + .5);
    vec2 at = turned(toPhoto((c * m) * cell));
    if (texture2D(photo, at).a < .5) continue;
    float r = .72 * sqrt(1. - smoothstep(.08, .8, texture2D(face, at).b));
    float d = length(g - c);
    on = max(on, smoothstep(r + .09, r - .09, d) * step(.07, r));
  }
  vec3 col = mix(shirt, ink, on);
  float ld = length(px - lens);
  float inLens = smoothstep(reach + 1., reach - 1., ld);
  col = mix(col, here.rgb, inLens);
  float ring = smoothstep(2.5, 1., abs(ld - reach)) * step(4., reach);
  col = mix(col, ink, ring);
  float a = max(solid, ring * step(.01, solid));
  gl_FragColor = vec4(col * a, a);
}`;

export interface Print {
  draw(s: { head: [number, number]; eyes: [number, number]; lens: [number, number]; reach: number }): void;
  resize(): void;
  dispose(): void;
}

const rgb = (hex: string): [number, number, number] => {
  const n = parseInt(hex.trim().slice(1), 16);
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

export function createPrint({ canvas, photo, face, ink, shirt }: { canvas: HTMLCanvasElement; photo: HTMLImageElement; face: HTMLImageElement; ink: string; shirt: string }): Print {
  const gl = canvas.getContext("webgl", { premultipliedAlpha: true, antialias: false });
  if (!gl) throw new Error("no WebGL");
  const prog = gl.createProgram()!;
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
    const sh = gl.createShader(type)!;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) ?? "shader");
    gl.attachShader(prog, sh);
  }
  gl.linkProgram(prog);
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "p");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  [photo, face].forEach((img, i) => {
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  });
  const at: Record<string, WebGLUniformLocation | null> = {};
  for (const n of ["photo", "face", "size", "head", "eyes", "lens", "cell", "reach", "ink", "shirt"]) at[n] = gl.getUniformLocation(prog, n);
  gl.uniform1i(at.photo, 0);
  gl.uniform1i(at.face, 1);
  gl.uniform3f(at.ink, ...rgb(ink));
  gl.uniform3f(at.shirt, ...rgb(shirt));
  let dpr = 1;
  const resize = () => {
    dpr = Math.min(window.devicePixelRatio, 2);
    canvas.width = Math.round(canvas.clientWidth * dpr);
    canvas.height = Math.round(canvas.clientHeight * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(at.size, canvas.width, canvas.height);
    gl.uniform1f(at.cell, Math.max(3.4, canvas.clientHeight / 165) * dpr);
  };
  resize();
  return {
    resize,
    draw({ head, eyes, lens, reach }) {
      gl.uniform2f(at.head, head[0], head[1]);
      gl.uniform2f(at.eyes, eyes[0], eyes[1]);
      gl.uniform2f(at.lens, lens[0] * dpr, canvas.height - lens[1] * dpr);
      gl.uniform1f(at.reach, reach * dpr);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() { gl.getExtension("WEBGL_lose_context")?.loseContext(); },
  };
}
