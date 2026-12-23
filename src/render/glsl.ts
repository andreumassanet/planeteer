import { Color, DataArrayTexture, DataTexture, LinearFilter, Matrix4, RedFormat, RepeatWrapping, Texture, UnsignedByteType, Vector2, Vector3 } from 'three';

export const LAYERS = 6;

/** 256 x 256 white values that repeat: every brush stroke in the world comes from here. */
function grain(): DataTexture {
  const data = new Uint8Array(65536);
  let s = 0x9e3779b9;
  for (let i = 0; i < data.length; i++) {
    s = Math.imul(s ^ (s >>> 15), 0x85ebca6b) + 0x6d2b79f5;
    data[i] = (s ^ (s >>> 13)) >>> 24;
  }
  const texture = new DataTexture(data, 256, 256, RedFormat, UnsignedByteType);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.minFilter = texture.magFilter = LinearFilter;
  texture.unpackAlignment = 1;
  texture.needsUpdate = true;
  return texture;
}

/** Uniforms every material shares by reference. */
export const shared = {
  uGrain: { value: grain() },
  uTime: { value: 0 },
  /** The camera, in the drawn frame: the focus is its origin. */
  uEye: { value: new Vector3() },
  /** The focus on the chart, from the chart origin of the moment, split so a float carries it. */
  uFocusHigh: { value: new Vector2() },
  uFocusLow: { value: new Vector2() },
  /** Both together, for what needs no more than a map unit. */
  uFocus: { value: new Vector2() },
  /** Units a map unit, here. */
  uScale: { value: 1 },
  /** Pattern units a map unit: a power of two that keeps the brush near one size at every latitude. */
  uInk: { value: 1 },

  uSun: { value: new Vector3(0, 1, 0) },
  uSunTint: { value: new Vector3(1, 1, 1) },
  uShadeTint: { value: new Vector3(0.45, 0.47, 0.76) },
  uHazeNear: { value: new Color() },
  uHazeFar: { value: new Color() },
  uHazeSun: { value: new Color() },
  uHazeRange: { value: 7600 },
  /** 0 by day, 1 when the windows are lit. */
  uNight: { value: 0 },
  uLamp: { value: new Color('#ffcf73') },

  uCasting: { value: 0 },
  uCastMap: { value: null as Texture | null },
  uCastMatrix: { value: new Matrix4() },

  /** 0 where there is no planet under the scene (a review sheet). */
  uPlanet: { value: 0 },
  uLayer: { value: Array.from({ length: LAYERS }, () => new Vector3()) },
  uWeights: { value: null as DataArrayTexture | null },
  uHeights: { value: null as DataArrayTexture | null },
  uCoverA: { value: null as DataArrayTexture | null },
  uCoverB: { value: null as DataArrayTexture | null },
  uBaked: { value: null as Texture | null },
};

/**
 * Pattern frequencies are multiples of 1/1024 and turns are whole-number matrices, so the
 * brush does not jump when the chart origin moves.
 */
export const NOISE = /* glsl */ `
uniform sampler2D uGrain;
float hash(vec2 cell){ return texelFetch(uGrain, ivec2(cell) & 255, 0).r; }
float noise(vec2 p){
  vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f);
  return textureLod(uGrain, (i + f + .5) / 256., 0.).r;
}
float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a * noise(p); p = mat2(2, 1, -1, 2) * p + 7.; a *= .5; } return s; }
`;

/** The clipmap: the two finest layers that cover a point on the chart, and the mix between them. */
export const LAYERS_GLSL = /* glsl */ `
precision highp sampler2DArray;
uniform sampler2DArray uWeights, uHeights, uCoverA, uCoverB, uBaked;
uniform vec3 uLayer[${LAYERS}]; uniform float uPlanet; uniform vec2 uFocus;
struct Spot { vec3 fine; vec3 coarse; float mixed; };
vec3 layerUv(vec2 p, int l){ return vec3(p * uLayer[l].z + uLayer[l].xy, float(l)); }
Spot spotAt(vec2 p){
  Spot s; s.mixed = 1.; s.fine = s.coarse = layerUv(p, ${LAYERS - 1});
  vec2 away = abs(p - uFocus); float far = max(away.x, away.y);
  for (int l = 0; l < ${LAYERS - 1}; l++) {
    // Beyond its own four tiles a layer repeats itself.
    if (far * uLayer[l].z > .48) continue;
    vec3 u = layerUv(p, l); float w = textureLod(uWeights, u, 0.).r;
    if (w > .002) { s.fine = u; s.mixed = w; s.coarse = layerUv(p, l + 1); break; }
  }
  return s;
}
vec4 spotOf(sampler2DArray map, Spot s){
  vec4 a = textureLod(map, s.fine, 0.);
  return s.mixed > .998 ? a : mix(textureLod(map, s.coarse, 0.), a, s.mixed);
}
// Units to the shore, positive on land; kept as a square root of 64 texels.
float shoreOf(vec3 at, float scale){
  float s = (textureLod(uCoverB, at, 0.).a * 255. - 128.) / 127.;
  return sign(s) * s * s * exp2(9. + at.z) * scale;
}
// A layer knows no shore farther than 64 of its texels; from there on the wider ones are asked.
float shoreFrom(vec2 p, int l, float scale){
  float most = exp2(9. + float(l)) * scale, a = shoreOf(layerUv(p, l), scale);
  for (int k = l + 1; k < ${LAYERS}; k++) {
    float full = smoothstep(.6, .9, abs(a) / most);
    if (full <= 0.) break;
    a = mix(a, shoreOf(layerUv(p, k), scale), full); most *= 2.;
    if (full < 1.) break;
  }
  return a;
}
float coastOf(Spot s, vec2 p, float scale){
  int l = int(s.fine.z); float a = shoreFrom(p, l, scale);
  return s.mixed > .998 ? a : mix(shoreFrom(p, min(l + 1, ${LAYERS - 1}), scale), a, s.mixed);
}
`;

/** Vertex half. `place` takes a point of the drawn frame; the planet bends away under the eye. */
export const VERTEX = /* glsl */ `
uniform vec3 uEye; uniform vec2 uFocusHigh, uFocusLow; uniform float uCasting, uTime, uScale, uInk;
varying vec3 vWorld; varying vec3 vNormalW; varying vec2 vMap; varying vec2 vInk;
vec4 place(vec3 w){
  vWorld = w;
  vMap = uFocusHigh + (uFocusLow + w.xz / uScale);
  vInk = vMap * uInk;
  vec2 d = w.xz - uEye.xz;
  w.y -= (1. - uCasting) * dot(d, d) / 130000.;
  return projectionMatrix * viewMatrix * vec4(w, 1.);
}
`;

/** Fragment half: three flat tones with a brushed edge, cast shadows, and the layered haze. */
export const FRAGMENT = /* glsl */ `
uniform vec3 uEye, uSun, uSunTint, uShadeTint, uHazeNear, uHazeFar, uHazeSun, uLamp;
uniform float uTime, uHazeRange, uCasting, uNight, uScale, uInk;
uniform sampler2D uCastMap; uniform mat4 uCastMatrix;
varying vec3 vWorld; varying vec3 vNormalW; varying vec2 vMap; varying vec2 vInk;
${NOISE}
${LAYERS_GLSL}
float landShade(vec2 map){
  if (uPlanet < .5) return 1.;
  // A hill's shadow lies on the ground; what flies or towers over it is in the sun.
  Spot s = spotAt(map);
  return mix(spotOf(uBaked, s).b, 1., smoothstep(14., 70., vWorld.y - max(spotOf(uHeights, s).r, 0.)));
}
float castShade(vec3 w){
  vec3 q = (uCastMatrix * vec4(w, 1.)).xyz;
  vec2 e = min(q.xy, 1. - q.xy);
  float edge = smoothstep(0., .06, min(e.x, e.y));
  // Under a low sun the far ground is deeper than the map.
  if (edge <= 0. || q.z > .999) return 1.;
  // Four by four cells, weighed by where between them the point falls: an edge without steps.
  vec2 at = q.xy * 2048. - .5, i = floor(at), f = at - i; float s = 0.;
  for (int y = -1; y <= 2; y++) for (int x = -1; x <= 2; x++) {
    vec2 k = vec2(float(x), float(y)), w = clamp(1.5 - abs(k - f), 0., 1.);
    s += w.x * w.y * step(q.z - .0012, texelFetch(uCastMap, ivec2(i + k), 0).r);
  }
  return mix(1., s * .25, edge);
}
vec3 shadeOf(vec3 c){ return c * uShadeTint + vec3(.015, .012, .05); }
vec3 paint(vec3 c, vec3 n, float open, float wobble){
  // The moon takes the warmth out of a colour and leaves it blue.
  c = mix(c, dot(c, vec3(.3, .59, .11)) * vec3(.78, .96, 1.3), uNight * .38);
  float l = dot(n, uSun) + wobble;
  float body = smoothstep(.05, .11, l) * open;
  float high = smoothstep(.62, .68, l) * open;
  vec3 mid = c * mix(uShadeTint, uSunTint, .66);
  return mix(mix(shadeOf(c), mid, body), c * uSunTint, high);
}
vec3 haze(vec3 c, vec3 w){
  vec3 d = w - uEye; float r = length(d);
  // From high up the air is clear, and the land lies below like a map.
  float range = uHazeRange * (1. + max(uEye.y - 150., 0.) / 1500.);
  float layers = r / range * 7. + (noise(vInk * (2. / 1024.)) - .5) * 1.2;
  float stepped = (floor(layers) + smoothstep(.35, .65, fract(layers))) / 7.;
  float t = 1. - exp(-pow(max(mix(r / range, stepped, .55), 0.), 1.5));
  t *= mix(1., .55, smoothstep(0., 500., w.y));
  float toSun = pow(max(dot(normalize(d.xz + 1e-4), normalize(uSun.xz + 1e-4)), 0.), 4.);
  vec3 far = mix(uHazeFar, uHazeSun, toSun * .7);
  return mix(c, mix(uHazeNear, far, smoothstep(.15, .9, t)), t);
}
`;
