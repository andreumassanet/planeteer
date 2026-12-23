import { BufferGeometry, type Color, DoubleSide, Float32BufferAttribute, Mesh, ShaderMaterial, type Texture, Vector2 } from 'three';
import type { Air } from '../moods/air.ts';
import type { LightPaint } from '../moods/mood.ts';
import { colours } from '../render/colours.ts';
import { FRAGMENT, shared, VERTEX } from '../render/glsl.ts';
import { across, scaleAt } from './chart.ts';

const RINGS = 96, SPOKES = 128, REACH = 24000, NEAR = 160;
/** Units one repeat of the rolls covers, of the heads on them, and of the weather over both; units from trough to crest. */
const SPAN = 9600, HEADS = 12800, SLOW = 21000, SWELL = 210, DOME = 62;
/** How high it stands at a place: long rolls, and round heads all over them. */
const BILLOW = /* glsl */ `uniform sampler2D uSheet; uniform vec2 uAt, uSlowAt; uniform float uLevel, uDepth;
float billow(float rolls, float heads){ return (rolls - .5) * ${SWELL}. + (sqrt(max(heads, 0.)) - .7) * ${DOME}.; }`;

export interface Fog { mesh: Mesh; use(light: LightPaint, air: Air): void; update(x: number, z: number, high: number, dt: number, fresh: boolean): void }

/** The sheet of cloud one looks down on: mist over the water at dawn, and in the mountains a sea with the summits for islands. */
export function createFog(sheet: Texture, ground: (x: number, z: number) => number): Fog {
  const points: number[] = [], index: number[] = [], grow = Math.log(REACH / NEAR + 1) / RINGS;
  for (let r = 0; r <= RINGS; r++) for (let s = 0; s < SPOKES; s++) {
    const a = ((s + (r % 2) / 2) / SPOKES) * Math.PI * 2, d = NEAR * (Math.exp(grow * r) - 1), p = r * SPOKES + s, q = r * SPOKES + ((s + 1) % SPOKES);
    points.push(Math.cos(a) * d, 0, Math.sin(a) * d);
    if (r < RINGS) index.push(p, q, r % 2 ? q + SPOKES : p + SPOKES, ...(r % 2 ? [p, q + SPOKES, p + SPOKES] : [q, q + SPOKES, p + SPOKES]));
  }
  const geometry = new BufferGeometry().setIndex(index).setAttribute('position', new Float32BufferAttribute(points, 3));
  const paint = colours({ uLight: '#000', uMiddle: '#000', uShade: '#000', uDisc: '#000' }), at = { value: new Vector2() }, slow = { value: new Vector2() }, amount = { value: 0 }, level = { value: 40 }, depth = { value: 1 };
  const mesh = new Mesh(geometry, new ShaderMaterial({
    uniforms: { ...shared, ...paint, uSheet: { value: sheet }, uAt: at, uSlowAt: slow, uAmount: amount, uLevel: level, uDepth: depth }, side: DoubleSide,
    vertexShader: /* glsl */ `
      ${VERTEX} ${BILLOW} varying vec2 vUvA, vUvB; varying vec2 vUvH;
      void main(){
        vec3 w = position + vec3(uEye.x, 0., uEye.z); float r = length(position.xz);
        vUvA = w.xz / ${SPAN}. + uAt; vUvB = w.xz / ${SLOW}. + uSlowAt; vNormalW = vec3(0, 1, 0);
        vUvH = w.xz / ${HEADS}. + uAt * ${(9600 / 12800).toFixed(2)}; float fine = clamp(log2(r / 200.), 0., 7.);
        w.y = uLevel + billow(textureLod(uSheet, vUvA, fine).b, textureLod(uSheet, vUvH, fine).g) * uDepth;
        gl_Position = place(w);
      }`,
    fragmentShader: /* glsl */ `
      ${FRAGMENT}
      ${BILLOW} uniform vec3 uLight, uMiddle, uShade, uDisc, uDiscAt; uniform float uAmount; varying vec2 vUvA, vUvB, vUvH;
      void main(){
        float r = distance(uEye, vWorld), brush = noise(vInk * (58. / 1024.)) - .5, broad = noise(vInk * (13. / 1024.)) - .5;
        float f = texture(uSheet, vUvA).b, lie = texture(uSheet, vUvB).a * .62 + f * .38;
        // Where the ground comes near, the sheet thins and tears.
        float land = max(spotOf(uHeights, spotAt(vMap)).r, 0.), thick = vWorld.y - land - (8. + 26. * uDepth) * (.4 + brush + broad);
        float cover = lie - (1. - uAmount * 1.05) + (brush * .5 + broad) * .07;
        // It parts round a plane that flies through it.
        float part = smoothstep(90., 420., r + (brush + broad) * 160.) + smoothstep(14., 70., abs(uEye.y - vWorld.y));
        if (thick < 0. || cover < 0. || part < .5) discard;
        // Lit across the billows: gold on the crests that face the sun, violet behind them.
        // Far off only the rolls are told apart: their heads would be a scatter of spots.
        float d = 26. + r * .035, bias = smoothstep(900., 5000., r) * 3.4, h = billow(f, texture(uSheet, vUvH, bias).g);
        vec2 lean = vec2(billow(texture(uSheet, vUvA + vec2(d / ${SPAN}., 0.), bias * .7).b, texture(uSheet, vUvH + vec2(d / ${HEADS}., 0.), bias).g), billow(texture(uSheet, vUvA + vec2(0., d / ${SPAN}.), bias * .7).b, texture(uSheet, vUvH + vec2(0., d / ${HEADS}.), bias).g)) - h;
        vec3 n = normalize(vec3(-lean / d * (.35 + .65 * uDepth) * 2.2, 1.)).xzy;
        float below = step(uEye.y, vWorld.y), light = dot(n, normalize(vec3(uSun.x, max(uSun.y, .12) * .55, uSun.z))) + h * .0032 + brush * .16 + broad * .14;
        vec3 c = mix(uShade, uMiddle, smoothstep(-.10, -.02, light));
        c = mix(c, uLight, smoothstep(.30, .38, light));
        c = mix(c, mix(uLight, uDisc, .6), smoothstep(.68, .76, light) * .8);
        // Thin mist has no billows to light: two pale tones in long strokes, and the violet only where it frays.
        float veil = lie * .8 + f * .5 + brush * .08 + broad * .1;
        c = mix(mix(mix(uMiddle, uShade, .22 * smoothstep(.09, .03, cover)), mix(uLight, uMiddle, .25), smoothstep(.62, .66, veil)), c, smoothstep(.35, .7, uDepth));
        c = mix(c, mix(uShade, uMiddle, .3), below);
        gl_FragColor = vec4(haze(c, vWorld), 1.);
      }`,
  }));
  mesh.frustumCulled = false; mesh.visible = false;
  // First of all: where it lies, nothing under it is painted.
  mesh.renderOrder = -2;
  let was: [number, number] | null = null, wish = 0, turn = 0, wait = 0;
  const heights = new Float32Array(24);
  return {
    mesh,
    use({ cloud, sun }, air) {
      const set = (k: string, c: Color): void => void paint[k]!.value.copy(c);
      set('uLight', cloud.light); set('uMiddle', cloud.middle); set('uShade', cloud.shade); set('uDisc', sun.disc); wish = air.fog;
    },
    update(x, z, high, dt, fresh) {
      const scale = scaleAt(z), dx = was ? across(x, was[0]) * scale : 0, dz = was ? (z - was[1]) * scale : 0;
      was = [x, z];
      for (const [v, span, wind] of [[at.value, SPAN, 5], [slow.value, SLOW, 9]] as const) v.set((v.x + (dx - wind * dt) / span) % 1, (v.y + dz / span) % 1);
      if (fresh) wait = 12;
      wait -= dt;
      // The lie of the land for miles round says where mist would gather.
      for (let i = 0; i < (wait > 0 ? 24 : 2); i++) { turn = (turn + 1) % 24; const a = turn * 2.4, d = (500 + 4600 * Math.sqrt(turn / 24)) / scale; heights[turn] = Math.max(ground(x + Math.cos(a) * d, z + Math.sin(a) * d), 0); }
      const sorted = [...heights].sort((a, b) => a - b), low = sorted[5]!, relief = sorted[21]! - low, wild = Math.min(Math.max((relief - 130) / 220, 0), 1);
      const to = low + 24 + wild * relief * 0.42, k = wait > 0 ? 1 : 1 - Math.exp(-dt / 14);
      level.value += (to - level.value) * k; depth.value += (0.24 + 0.76 * wild - depth.value) * k;
      // Mist by the water stays thin seen from inside; a sea of cloud is only a sea from above.
      amount.value += (Math.min(wish * (0.8 + 0.6 * wild), 0.95) - amount.value) * k;
      mesh.visible = amount.value > 0.22 && high > -1;
    },
  };
}
