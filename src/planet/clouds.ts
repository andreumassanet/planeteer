import { type Color, IcosahedronGeometry, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, ShaderMaterial } from 'three';
import type { LightPaint } from '../moods/mood.ts';
import { colours } from '../render/colours.ts';
import { FRAGMENT, shared, VERTEX } from '../render/glsl.ts';
import { across, scaleAt, WORLD } from './chart.ts';
import { stream } from './random.ts';

/** One heap may stand in each square of this many map units; the sky is a fixed lattice that drifts. */
const CELL = 2 ** 12, HALF = 5, PUFFS = 16, MOST = (HALF * 2) ** 2 * PUFFS;

export interface Clouds { mesh: Mesh; use(light: LightPaint): void; update(x: number, z: number, amount: number, dt: number): void }

/** Cumulus as heaps of balls on a flat base, in three tones. */
export function createClouds(): Clouds {
  const ball = new IcosahedronGeometry(1, 4), geometry = new InstancedBufferGeometry();
  const puffs = new InstancedBufferAttribute(new Float32Array(MOST * 4), 4), bases = new InstancedBufferAttribute(new Float32Array(MOST * 2), 2);
  geometry.setAttribute('position', ball.getAttribute('position'));
  geometry.setAttribute('iPuff', puffs); geometry.setAttribute('iBase', bases);
  const paint = colours({ uLight: '#000', uMiddle: '#000', uShade: '#000' });
  const mesh = new Mesh(geometry, new ShaderMaterial({
    uniforms: { ...shared, ...paint },
    vertexShader: /* glsl */ `
      attribute vec4 iPuff; attribute vec2 iBase; varying float vUp; varying vec3 vOwn; ${VERTEX}
      float bump(vec3 p){ return sin(p.x * 5. + iPuff.w) * sin(p.y * 4.3 + iPuff.w * 3.) * sin(p.z * 4.7) * .09; }
      void main(){
        vec3 w = position * (1. + bump(position)) * iPuff.w + iPuff.xyz;
        vNormalW = position; vOwn = position * iPuff.w + iPuff.w * 7.;
        if (w.y < iBase.x) { w.y = iBase.x + (w.y - iBase.x) * .12; vNormalW = normalize(vec3(position.x * .4, -1., position.z * .4)); }
        vUp = (w.y - iBase.x) / iBase.y;
        gl_Position = place(w);
      }`,
    fragmentShader: /* glsl */ `
      ${FRAGMENT}
      uniform vec3 uLight, uMiddle, uShade; varying float vUp; varying vec3 vOwn;
      void main(){
        vec3 n = normalize(vNormalW);
        float brush = (noise(vOwn.xz * .05 + vOwn.y * .04) - .5) * .5 + (noise(vOwn.xy * .13 + vOwn.z * .1) - .5) * .25;
        float l = dot(n, normalize(uSun + vec3(0, .55, 0))) * .7 + vUp * .5 + brush * .55;
        vec3 c = mix(uShade, uMiddle, smoothstep(.12, .2, l));
        c = mix(c, uLight, smoothstep(.46, .54, l));
        float near = smoothstep(30., 130., distance(uEye, vWorld));
        if (hash(gl_FragCoord.xy) > near) discard;
        gl_FragColor = vec4(mix(c, haze(c, vWorld), .75), 1.);
      }`,
  }));
  mesh.frustumCulled = false;
  let drift = 0;
  return {
    mesh,
    use({ cloud }) {
      const set = (k: string, c: Color): void => void paint[k]!.value.copy(c);
      set('uLight', cloud.light); set('uMiddle', cloud.middle); set('uShade', cloud.shade);
    },
    update(x, z, amount, dt) {
      drift = (drift + dt * 5) % WORLD;
      const scale = scaleAt(z), across_ = Math.floor((x - drift) / CELL), down = Math.floor(z / CELL), cells = WORLD / CELL;
      let n = 0;
      for (let j = -HALF; j < HALF; j++) for (let i = -HALF; i < HALF; i++) {
        const cx = (((across_ + i) % cells) + cells) % cells, next = stream(cx * 7919 + (down + j) * 104729);
        // Weather comes in banks: whole stretches of clear sky, then a crowd.
        const bank = 0.5 + 0.5 * Math.sin(cx * 0.41 + Math.sin((down + j) * 0.33) * 2) * Math.sin((down + j) * 0.37 + cx * 0.11);
        const grown = Math.min(Math.max((amount * (0.35 + bank * 0.9) - next()) * 5, 0), 1);
        if (!grown) continue;
        const px = (cx + 0.15 + next() * 0.7) * CELL + drift, pz = (down + j + 0.15 + next() * 0.7) * CELL;
        const base = 520 + next() * 260, size = (70 + next() ** 2 * 170) * grown, turn = next() * Math.PI, count = 11 + Math.floor(next() * (PUFFS - 11));
        const ox = across(px, x) * scale, oz = (pz - z) * scale, c = Math.cos(turn), s = Math.sin(turn);
        for (let k = 0; k < count; k++) {
          const along = next() * 2 - 1, side = (next() * 2 - 1) * 0.62, high = (1 - along * along) * next();
          const r = size * (0.26 + 0.38 * (1 - Math.abs(along)) * (0.5 + next() * 0.6)), a = along * size * 1.7, b = side * size;
          puffs.setXYZW(n, ox + c * a - s * b, base + high * size * 0.62 + r * 0.25, oz + s * a + c * b, r);
          bases.setXY(n++, base, size);
        }
      }
      geometry.instanceCount = n;
      puffs.needsUpdate = bases.needsUpdate = true;
    },
  };
}
