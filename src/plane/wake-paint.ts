/** The painted white water of the plane: furrow, rings, bow sheets, the crown of a landing, drops and mist. */
import { BufferAttribute, BufferGeometry, DoubleSide, DynamicDrawUsage, type IUniform, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, ShaderMaterial, Vector4 } from 'three';
import { SWELL } from '../planet/swell.ts';
import { FRAGMENT, LAYERS_GLSL, shared, VERTEX } from '../render/glsl.ts';

/** Points the furrow remembers. */
export const PAST = 64;
export const DROPS = 420;

/** A grid of `n` by `m` cells, once for every value of `each`, which goes in z. */
function grid(n: number, m: number, each: readonly number[] = [0]): BufferGeometry {
  const g = new BufferGeometry(), points: number[] = [], index: number[] = [];
  for (const z of each) {
    const from = points.length / 3;
    for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) points.push(i / n, j / m, z);
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = from + j * (n + 1) + i; index.push(a, a + 1, a + n + 2, a, a + n + 2, a + n + 1); }
  }
  g.setAttribute('position', new BufferAttribute(new Float32Array(points), 3)); g.setIndex(index);
  return g;
}

/** The point under a place of the drawn frame on the moving water; `uWater` is the level it swells about. */
const AFLOAT = /* glsl */ `
  ${LAYERS_GLSL} ${SWELL} uniform float uWater;
  float shoreAt(vec2 w){ vec2 map = uFocusHigh + (uFocusLow + w / uScale); return -coastOf(spotAt(map), map, uScale); }
  float waterAt(vec2 w, float off){ float r = distance(w, uEye.xz); return uWater + (uWater > .5 ? 0. : swellOf((uFocusHigh + (uFocusLow + w / uScale)) * uInk, calmOf(off), r).x) + .08 + r * .0018; }
`;
const FOAM = /* glsl */ `vec3 foamOf(float lit){ return vec3(1., .985, .93) * mix(uShadeTint, uSunTint, lit * (.35 + .65 * castShade(vWorld))) * (1. - uNight * .15); }`;

const material = (uniforms: Record<string, IUniform>, vertexShader: string, fragmentShader: string): ShaderMaterial =>
  new ShaderMaterial({ uniforms: { ...shared, ...uniforms }, vertexShader: `${VERTEX} ${vertexShader}`, fragmentShader: `${FRAGMENT} ${FOAM} ${fragmentShader}`, transparent: true, depthWrite: false, side: DoubleSide });

export interface WakeUniforms extends Record<string, IUniform> {
  /** Where it has been, newest first: x, z, seconds ago, units travelled. */
  uPast: IUniform<Vector4[]>;
  /** What it did there: white water, ruffled water. */
  uDone: IUniform<Vector4[]>;
  /** Heading east and south, units from the middle to each float, height of the water. */
  uHead: IUniform<Vector4>;
  uBeam: IUniform<number>; uWater: IUniform<number>;
  /** Height the floats sit at now, how strongly the bows throw, how far it planes, how still it lies. */
  uBow: IUniform<Vector4>;
  /** The landing: x, z, share of its time, strength. */
  uCrown: IUniform<Vector4>;
}
export const wakeUniforms = (): WakeUniforms => ({
  uPast: { value: Array.from({ length: PAST }, () => new Vector4()) }, uDone: { value: Array.from({ length: PAST }, () => new Vector4()) },
  uHead: { value: new Vector4(0, -1) }, uBeam: { value: 1.6 }, uWater: { value: 0 }, uBow: { value: new Vector4() }, uCrown: { value: new Vector4() },
});

function furrow(u: WakeUniforms): Mesh {
  return new Mesh(grid(12, PAST - 1), material(u, /* glsl */ `
    ${AFLOAT} uniform vec4 uPast[${PAST}], uDone[${PAST}], uHead; uniform float uBeam; varying vec4 vRun; varying vec3 vDone;
    void main(){
      int i = int(position.y * ${(PAST - 1).toFixed(1)} + .5); vec4 p = uPast[i], a = uPast[max(i - 1, 0)], b = uPast[min(i + 1, ${PAST - 1})];
      vec2 way = a.xy - b.xy; way = dot(way, way) > .04 && i > 0 ? normalize(way) : uHead.xy;
      float wide = uBeam + 1.6 + 3.3 * pow(p.z, .8), x = (position.x * 2. - 1.) * wide; vec2 w = p.xy + vec2(-way.y, way.x) * x; float off = shoreAt(w);
      vRun = vec4(x, p.w, p.z, wide); vDone = vec3(uDone[i].xy, uWater > .5 ? 1. : smoothstep(-.5, 2., off)); vNormalW = vec3(0, 1, 0);
      gl_Position = place(vec3(w.x, waterAt(w, off), w.y));
    }`, /* glsl */ `
    uniform float uBeam; varying vec4 vRun; varying vec3 vDone;
    void main(){
      float w = abs(vRun.x), age = vRun.z, force = vDone.x, rough = vDone.y; vec2 q = vRun.xy;
      if (max(force, rough) < .01) discard;
      float n = noise(q * vec2(1.1, .7)), fine = noise(q * vec2(2.9, 1.9) + 11.), slow = noise(q * .24 + 5.);
      // White behind each float, solid at first, then lace, then a few flecks.
      float lane = abs(w - uBeam), core = mix(1.05, .5, step(.1, uBeam)) + age * .62 + (n - .5) * .6 * min(age * 2., 1.);
      float lace = fine * .55 + n * .45 - (age * .125 + (1. - force) * .34) - .06;
      float boil = smoothstep(core, core - .1 - age * .12, lane + (fine - .5) * .34) * smoothstep(0., .07, lace);
      // The two arms run outwards at their own pace: narrow behind a fast plane, wide behind a slow one.
      float arm = uBeam + .7 + 3. * pow(age, .8) - w, thin = .22 + age * .07;
      float crest = smoothstep(thin + .12, thin, abs(arm - thin) + (n - .5) * .5) * smoothstep(.26, .4, slow + .3 - age * .06) * smoothstep(0., .12, age);
      // Low waves across, between the arms.
      float across = smoothstep(.72, .8, sin(q.y * 1.5 - w * .8) * .5 + .42 + (fine - .5) * .5) * smoothstep(0., .5, arm) * smoothstep(.2, .8, age) * .34;
      float gone = 1. - smoothstep(3.5, 7.5, age), white = max(max(boil * .95, crest * .85), across) * smoothstep(0., .16, force) * gone;
      // A plane that skims the sea combs it: short strokes along the way, wider and fainter.
      float comb = noise(vec2(q.x * 1.5, q.y * .16)) * .6 + noise(vec2(q.x * 4., q.y * .34 + 9.)) * .4, patch_ = 1. - smoothstep(.6, 1., w / (3.2 + age * 3.4) + (n - .5) * .4);
      float ruffle = smoothstep(.55, .6, comb + rough * .12 - age * .03) * patch_ * rough * (1. - smoothstep(1.5, 4.5, age)) * .8;
      float alpha = max(white, ruffle) * vDone.z;
      if (alpha < .02) discard;
      // Churned water has a shade of its own, in streaks along the way.
      float churn = smoothstep(.5, .56, noise(vec2(q.x * 3.2, q.y * .42 + 3.)) * .6 + fine * .4) * (1. - smoothstep(1.6, 3., age));
      gl_FragColor = vec4(haze(foamOf(mix(.95, .42, churn * step(ruffle, white))), vWorld), alpha);
    }`));
}

function rings(u: WakeUniforms): Mesh {
  return new Mesh(grid(18, 18), material(u, /* glsl */ `
    ${AFLOAT} uniform vec4 uHead; varying vec3 vAt;
    void main(){
      vec2 q = (position.xy * 2. - 1.) * 17., w = uHead.xy * q.y + vec2(-uHead.y, uHead.x) * q.x; float off = shoreAt(w);
      vAt = vec3(q, uWater > .5 ? 1. : smoothstep(-.5, 2., off)); vNormalW = vec3(0, 1, 0); gl_Position = place(vec3(w.x, waterAt(w, off) + .02, w.y));
    }`, /* glsl */ `
    uniform vec4 uBow; uniform float uBeam; varying vec3 vAt;
    void main(){
      // Units from the nearer float; the hull of a boat is wider.
      float hull = mix(1., .42, step(.1, uBeam)), d = length(vec2(abs(vAt.x) - uBeam, max(abs(vAt.y) - 3., 0.))) - hull, n = noise(vWorld.xz * .55 + uTime * .1), far = d + (n - .5) * .5;
      float line = smoothstep(.9, .94, sin(far * 1.9 - uTime * 1.7) * .5 + .5 - max(d, 0.) * .004) * smoothstep(.3, .5, noise(vWorld.xz * .3 + 40.) + .16) * smoothstep(12., 1., d) * .55;
      float edge = 1. - smoothstep(.1, .2, abs(d - .12) + (n - .5) * .16), alpha = max(line, edge * .9) * uBow.w * vAt.z;
      if (alpha < .02) discard;
      gl_FragColor = vec4(haze(foamOf(.8), vWorld), alpha);
    }`));
}

function sheets(u: WakeUniforms): Mesh {
  // Outside and inside of either float.
  return new Mesh(grid(16, 8, [-2, -1, 1, 2]), material(u, /* glsl */ `
    uniform vec4 uHead, uBow; uniform float uBeam; varying vec3 vAt;
    void main(){
      float u = position.x, v = position.y, side = sign(position.z), inner = step(abs(position.z), 1.5), plane = uBow.z, power = uBow.y;
      if (inner > .5 && uBeam < .1) power = 0.;
      float hull = mix(.95, .36, step(.1, uBeam)), swing = v * 2.3, reach = 3.2 + plane * 4.6;
      float out_ = (1. - cos(swing)) * (.5 + u * 1.5) * mix(1., .42, inner), high = sin(swing) * pow(u, .55) * (1.25 - u * .5) * mix(1.9, 1.35, plane) * mix(1., .55, inner);
      vec2 q = vec2(side * (uBeam + mix(1., -1., inner) * (hull * smoothstep(-.1, .3, u) + out_ * power)), mix(-3.6, -.5, plane) + u * reach + v * v * 1.5);
      vec2 w = -uHead.xy * q.y + vec2(-uHead.y, uHead.x) * q.x; vAt = vec3(u, v, power);
      vNormalW = vec3(0, 1, 0); gl_Position = place(vec3(w.x, uBow.x + .05 + high * power, w.y));
    }`, /* glsl */ `
    uniform vec4 uBow; varying vec3 vAt;
    void main(){
      float run = vAt.x * 5. - uTime * (2.4 + uBow.z * 4.), n = noise(vec2(run, vAt.y * 4.)) * .6 + noise(vec2(run * 2.6, vAt.y * 9.)) * .4;
      // Whole where it leaves the bow, torn into threads and drops at the top and at the back.
      float torn = vAt.y * .5 + vAt.x * .32 - .06, alpha = smoothstep(torn, torn + .06, n) * smoothstep(1., .8, vAt.x + (n - .5) * .3) * smoothstep(.05, .2, vAt.z);
      if (alpha < .03) discard;
      gl_FragColor = vec4(haze(foamOf(mix(.25, .95, smoothstep(.3, .42, vAt.y + (n - .5) * .4))), vWorld), alpha * .94);
    }`));
}

function crown(u: WakeUniforms): Mesh {
  return new Mesh(grid(44, 6), material(u, /* glsl */ `
    uniform vec4 uHead, uCrown, uBow; uniform float uBeam; varying vec3 vAt;
    void main(){
      float t = uCrown.z, a = position.x * 6.28318, v = position.y, wide = uBeam + .8 + (1. - (1. - t) * (1. - t)) * 5.5 + v * v * 1.6;
      vec2 q = vec2(cos(a) * wide, sin(a) * wide * 1.45), w = uCrown.xy + uHead.xy * q.y + vec2(-uHead.y, uHead.x) * q.x;
      vAt = vec3(position.x, v, t); vNormalW = vec3(0, 1, 0);
      gl_Position = place(vec3(w.x, uBow.x + .05 + v * sin(3.14159 * pow(t, .6)) * 3.6 * uCrown.w * (.75 + .25 * sin(a * 5.) * sin(a * 3. + 1.)), w.y));
    }`, /* glsl */ `
    varying vec3 vAt;
    void main(){
      float a = vAt.x * 44., n = noise(vec2(a, vAt.y * 2.)) * .65 + noise(vec2(a * 2.3 + 7., vAt.y * 5. - vAt.z * 3.)) * .35, torn = vAt.y * .52 + vAt.z * .42, alpha = smoothstep(torn, torn + .07, n + .1);
      if (alpha < .03) discard;
      gl_FragColor = vec4(haze(foamOf(mix(.3, .95, smoothstep(.25, .4, vAt.y + (n - .5) * .5))), vWorld), alpha * .94);
    }`));
}

/** `x, y, z, size` · `velocity, how solid`: a drop is drawn along its way; one that is not solid is a puff of mist. */
function drops(rows: InstancedBufferAttribute[]): Mesh<InstancedBufferGeometry> {
  const flat = grid(1, 1), g = new InstancedBufferGeometry(); g.setAttribute('position', flat.getAttribute('position')); g.setIndex(flat.index);
  ['iDrop', 'iGo'].forEach((name, i) => g.setAttribute(name, rows[i]!));
  return new Mesh(g, material({}, /* glsl */ `
    attribute vec4 iDrop, iGo; varying vec3 vDab;
    void main(){
      vec3 to = normalize(iDrop.xyz - uEye), way = iGo.xyz - to * dot(iGo.xyz, to), up = length(way) > .1 && iGo.w > .9 ? normalize(way) : vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]), side = normalize(cross(to, up));
      vec2 q = position.xy * 2. - 1.; vDab = vec3(q, iGo.w); vNormalW = vec3(0, 1, 0);
      gl_Position = place(iDrop.xyz + (side * q.x + up * q.y * (iGo.w > .9 ? 1. + length(way) * .09 : 1.)) * iDrop.w);
    }`, /* glsl */ `
    varying vec3 vDab;
    void main(){
      // Full in front and pointed behind.
      float d = length(vec2(vDab.x * (vDab.z > .9 ? 1.25 - vDab.y * .5 : 1.), vDab.y)), alpha = vDab.z > .9 ? 1. - smoothstep(.8, .95, d) : (1. - smoothstep(.55, .9, d + (noise(vDab.xy * 3. + vDab.z * 50.) - .5) * .16)) * vDab.z;
      if (alpha < .02) discard;
      gl_FragColor = vec4(haze(foamOf(.55 + .4 * smoothstep(-.2, .1, vDab.y - vDab.x * .4)), vWorld), alpha);
    }`)) as Mesh<InstancedBufferGeometry>;
}

export function paintWake(u: WakeUniforms): { furrow: Mesh; rings: Mesh; sheets: Mesh; crown: Mesh; drops: Mesh<InstancedBufferGeometry>; rows: InstancedBufferAttribute[] } {
  const rows = [0, 1].map(() => { const row = new InstancedBufferAttribute(new Float32Array(DROPS * 4), 4); row.setUsage(DynamicDrawUsage); return row; });
  const all = { furrow: furrow(u), rings: rings(u), sheets: sheets(u), crown: crown(u), drops: drops(rows) };
  Object.values(all).forEach((mesh, i) => { mesh.frustumCulled = false; mesh.renderOrder = 1 + i * 0.1; });
  return { ...all, rows };
}
