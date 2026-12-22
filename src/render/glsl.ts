import { Color, Matrix4, Texture, Vector2, Vector3 } from 'three';

/** Uniforms every material shares by reference. */
export const shared = {
  uEye: { value: new Vector3() },
  uTime: { value: 0 },
  uSun: { value: new Vector3(0, 1, 0) },
  uSunTint: { value: new Vector3() },
  uShadeTint: { value: new Vector3() },
  uHazeNear: { value: new Color() },
  uHazeFar: { value: new Color() },
  uHazeSun: { value: new Color() },
  uHazeRange: { value: 6000 },
  uCasting: { value: 0 },
  uCastMap: { value: null as Texture | null },
  uCastMatrix: { value: new Matrix4() },
  uRelief: { value: null as Texture | null },
  uCover: { value: null as Texture | null },
  uBaked: { value: null as Texture | null },
  uWorld: { value: new Vector2(1, 1) },
};

export const NOISE = /* glsl */ `
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
}
float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.1; a *= .5; } return s; }
`;

/** Vertex half: the bend of the planet under the eye, dropped while shadows are cast. */
export const VERTEX = /* glsl */ `
uniform vec3 uEye; uniform float uCasting; uniform float uTime;
varying vec3 vWorld; varying vec3 vNormalW;
vec4 place(vec3 w){
  vWorld = w;
  vec2 d = w.xz - uEye.xz;
  w.y -= (1. - uCasting) * dot(d, d) / 130000.;
  return projectionMatrix * viewMatrix * vec4(w, 1.);
}
`;

/** Fragment half: three flat tones with a brushed edge, cast shadows, and the layered haze. */
export const FRAGMENT = /* glsl */ `
uniform vec3 uEye, uSun, uSunTint, uShadeTint, uHazeNear, uHazeFar, uHazeSun;
uniform float uTime, uHazeRange, uCasting;
uniform sampler2D uCastMap, uRelief, uCover, uBaked; uniform mat4 uCastMatrix; uniform vec2 uWorld;
varying vec3 vWorld; varying vec3 vNormalW;
${NOISE}
vec2 mapUv(vec2 p){ return p / uWorld + .5; }
float landShade(vec3 w){
  vec2 uv = mapUv(w.xz);
  if (uv.x < 0. || uv.y < 0. || uv.x > 1. || uv.y > 1.) return 1.;
  return texture2D(uBaked, uv).b;
}
float castShade(vec3 w){
  vec3 q = (uCastMatrix * vec4(w, 1.)).xyz;
  vec2 e = min(q.xy, 1. - q.xy);
  float edge = smoothstep(0., .06, min(e.x, e.y));
  if (edge <= 0.) return 1.;
  float s = 0.;
  for (int i = 0; i < 4; i++) {
    vec2 o = (vec2(float(i & 1), float(i >> 1)) - .5) / 2048.;
    s += step(q.z - .0012, texture2D(uCastMap, q.xy + o).r);
  }
  return mix(1., s * .25, edge);
}
vec3 shadeOf(vec3 c){ return c * uShadeTint + vec3(.015, .012, .05); }
vec3 paint(vec3 c, vec3 n, float open, float wobble){
  float l = dot(n, uSun) + wobble;
  float body = smoothstep(.05, .11, l) * open;
  float high = smoothstep(.62, .68, l) * open;
  vec3 mid = c * mix(uShadeTint, uSunTint, .66);
  return mix(mix(shadeOf(c), mid, body), c * uSunTint, high);
}
vec3 haze(vec3 c, vec3 w){
  vec3 d = w - uEye; float r = length(d);
  float layers = r / uHazeRange * 7. + (noise(w.xz * .0016) - .5) * 1.2;
  float stepped = (floor(layers) + smoothstep(.35, .65, fract(layers))) / 7.;
  float t = 1. - exp(-pow(max(mix(r / uHazeRange, stepped, .55), 0.), 1.5));
  t *= mix(1., .55, smoothstep(0., 500., w.y));
  float toSun = pow(max(dot(normalize(d.xz), normalize(uSun.xz)), 0.), 4.);
  vec3 far = mix(uHazeFar, uHazeSun, toSun * .7);
  return mix(c, mix(uHazeNear, far, smoothstep(.15, .9, t)), t);
}
`;
