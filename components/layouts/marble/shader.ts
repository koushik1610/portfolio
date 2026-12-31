import { flowAt } from "./sheet";

/* Marbled paper in one full-screen triangle inside a sticky viewport canvas.

   Source: GLSL Studies by Gökay Aydoğan, print/lib/11_combed_marbling_bands.glsl
   https://github.com/gokayfem/glsl-studies  MIT licence, full text in
   public/licenses/glsl-studies.txt.

   What changed: kept the marbling only (value noise, the five-octave cloud,
   the circular "deposit" displacement, the comb and the soft-edged stripe).
   Removed the bound book it was wrapped round, its lighting, camera and grain.
   The pigments now come from the theme's tokens and the scale is in CSS pixels.
   The pattern is fixed to page coordinates (adding uScrollPx to y so the marble
   moves with the text), while flowAt() drives a slower comb drift on top of
   that. Scrolling back plays both backwards; no clock. */

const VERTEX = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
precision highp int;
uniform vec2 uResolution;
uniform float uScale;
uniform float uScrollPx;
uniform float uFlow;
uniform vec3 uPigment[6];
out vec4 fragColor;
const float tau = 6.2831853;

float hashCell(ivec2 p) {
  uint h = uint(p.x) * 2246822519u + uint(p.y) * 3266489917u + 1597334677u;
  h ^= h >> 16u;
  h *= 2246822519u;
  return float(h ^ (h >> 13u)) / 4294967295.;
}
float noise2(vec2 p) {
  ivec2 i = ivec2(floor(p));
  vec2 f = fract(p);
  f *= f * (3. - 2. * f);
  return mix(mix(hashCell(i), hashCell(i + ivec2(1, 0)), f.x),
             mix(hashCell(i + ivec2(0, 1)), hashCell(i + ivec2(1)), f.x), f.y);
}
float cloud(vec2 p) {
  float n = 0., weight = .53;
  for (int i = 0; i < 5; i++) {
    n += weight * noise2(p);
    p = mat2(1.67, 1.21, -1.21, 1.67) * p + vec2(5.1, 7.6);
    weight *= .48;
  }
  return n;
}
vec2 deposit(vec2 p, vec2 center, float r) {
  vec2 d = p - center;
  float a = dot(d, d);
  return center + d * sqrt(max(.00001, 1. - r * r / max(a, .00001)));
}
float comb(vec2 p, vec2 span, float t) {
  p.x += .027 * sin(6. * p.y + .8 + t) + .012 * sin(13. * p.y - 1. - t * .7);
  p.x += .004 * sin(p.y * 26. + 4. * p.x) + .008 * (cloud(p * 10.) - .5);
  float k = cos((p.x * 2.6 + .072 * sin(7. * p.x)) * tau);
  float pull = .26 + .05 * sin(t * .6);
  p.y -= pull * (.91 + .19 * sin(p.x * 12.)) * (exp(-2.7 * (1. - k)) - .15 * exp(-.95 * (1. + k)));
  p = deposit(p, span * vec2(.82, .22) + .03 * vec2(sin(t * .5), cos(t * .4)), .13);
  p = deposit(p, span * vec2(.58, .08) + .03 * vec2(cos(t * .45), sin(t * .35)), .09);
  p = deposit(p, span * vec2(.93, .66) + .04 * vec2(sin(t * .3), sin(t * .5)), .11);
  p = deposit(p, span * vec2(.30, .12) + .02 * vec2(cos(t * .6), cos(t * .3)), .07);
  p.x += .073 * sin(10. * p.y + 1. + t * .5);
  return p.y * 2.2 + .32 * sin(4. * p.x + 2. * p.y + t * .4) + .63 * cloud(p * 2.4 + vec2(t * .06, 0.));
}
float stripe(float x, float a, float b, float w) {
  return smoothstep(a - w, a + w, x) - smoothstep(b - w, b + w, x);
}
void main() {
  vec2 px = vec2(gl_FragCoord.x, uResolution.y - gl_FragCoord.y) / uScale;
  px.y += uScrollPx;
  vec2 p = px / 760.;
  vec2 span = uResolution / uScale / 760.;
  float s = comb(p, span, uFlow * .16);
  float w = clamp(.6 * fwidth(s), .003, .13);
  float t = fract(s);
  vec3 c = uPigment[0];
  c = mix(c, uPigment[1], stripe(t, .14, .30, w));
  c = mix(c, uPigment[5], stripe(t, .30, .335, w));
  c = mix(c, uPigment[2], stripe(t, .335, .52, w));
  c = mix(c, uPigment[3], stripe(t, .52, .66, w));
  c = mix(c, uPigment[5], stripe(t, .66, .69, w));
  c = mix(c, uPigment[4], stripe(t, .69, .88, w));
  c = mix(c, uPigment[5], stripe(t, .88, .915, w));
  fragColor = vec4(c, 1.);
}`;

export interface MarbleProgram {
  gl: WebGL2RenderingContext;
  resolution: WebGLUniformLocation | null;
  scale: WebGLUniformLocation | null;
  scrollPx: WebGLUniformLocation | null;
  flow: WebGLUniformLocation | null;
}

/** "#rrggbb" to 0..1 channels. */
const rgb = (hex: string): number[] =>
  [1, 3, 5].map((at) => parseInt(hex.trim().slice(at, at + 2), 16) / 255);

function compile(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return shader;
}

/** Null when the browser has no WebGL2 or the program does not link. */
export function createMarble(canvas: HTMLCanvasElement): MarbleProgram | null {
  const gl = canvas.getContext("webgl2", { antialias: false, powerPreference: "low-power" });
  if (!gl) return null;
  const program = gl.createProgram();
  const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
  if (!program || !vertex || !fragment) return null;
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn("marble: shader did not link", gl.getProgramInfoLog(program), gl.getShaderInfoLog(fragment));
    return null;
  }
  gl.useProgram(program);
  const tokens = getComputedStyle(canvas);
  const pigments = [1, 2, 3, 4, 5, 6].flatMap((i) => rgb(tokens.getPropertyValue(`--mb-pigment-${i}`)));
  gl.uniform3fv(gl.getUniformLocation(program, "uPigment"), pigments);
  return {
    gl,
    resolution: gl.getUniformLocation(program, "uResolution"),
    scale: gl.getUniformLocation(program, "uScale"),
    scrollPx: gl.getUniformLocation(program, "uScrollPx"),
    flow: gl.getUniformLocation(program, "uFlow"),
  };
}

export function drawMarble(
  { gl, resolution, scale, scrollPx, flow }: MarbleProgram,
  cssWidth: number,
  cssHeight: number,
  dpr: number,
  scrollOffset: number,
  viewport: number,
): void {
  const canvas = gl.canvas as HTMLCanvasElement;
  const width = Math.round(cssWidth * dpr);
  const height = Math.round(cssHeight * dpr);
  if (!width || !height) return;
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
    gl.viewport(0, 0, width, height);
  }
  gl.uniform2f(resolution, width, height);
  gl.uniform1f(scale, dpr);
  gl.uniform1f(scrollPx, scrollOffset);
  gl.uniform1f(flow, flowAt(scrollOffset, viewport));
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}
