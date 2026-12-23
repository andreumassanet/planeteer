/** The long waves of the sea: one sum for the water, for what floats on it and for the plane. */
import { shared } from '../render/glsl.ts';
import { scaleAt } from './chart.ts';

/** Turns in 1024 pattern units (east, south), height in units, radians a second. */
const WAVES = [[7, -6, 0.3, 0.52], [13, 5, 0.19, 0.68], [4, 21, 0.13, 0.86], [27, -16, 0.07, 1.12]] as const;
/** Units off the shore where the water lies almost still, and where it is open. */
const CALM = 20, OPEN = 380, STILL = 0.12;

const f = (n: number): string => n.toFixed(4);
/**
 * `swellOf(p, calm, r)`: height and its slope east and south. `p` in pattern units, `r` units from the eye:
 * the points of the sea stand too far apart out there for the short waves.
 */
export const SWELL = /* glsl */ `
float calmOf(float off){ return mix(${f(STILL)}, 1., smoothstep(${f(CALM)}, ${f(OPEN)}, min(off, ${f(OPEN)}))) * smoothstep(-2., 6., off); }
vec3 swellOf(vec2 p, float calm, float r){
  vec3 s = vec3(0.); vec4 a; float t;
  ${WAVES.map(([kx, kz, high, speed]) => {
    const long = 1024 / Math.hypot(kx, kz), w = (Math.PI * 2) / 1024;
    return `t = dot(p, vec2(${f(kx)}, ${f(kz)})) * ${w.toFixed(8)} - uTime * ${f(speed)}; s += ${f(high)} * (1. - smoothstep(${f(long * 4)}, ${f(long * 9)}, r)) * vec3(sin(t), cos(t) * vec2(${(kx * w).toFixed(6)}, ${(kz * w).toFixed(6)}));`;
  }).join('\n  ')}
  return s * calm;
}
`;

const smooth = (a: number, b: number, v: number): number => { const t = Math.min(Math.max((v - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
/** Units the water stands over its mean at a place of the chart now, `off` units from the shore. */
export function swellAt(x: number, z: number, off: number): number {
  if (off < -2) return 0;
  const scale = scaleAt(z), ink = scale > 0.71 ? 1 : scale > 0.354 ? 0.5 : 0.25, turn = (ink * Math.PI * 2) / 1024, time = shared.uTime.value;
  let sum = 0;
  for (const [kx, kz, high, speed] of WAVES) sum += high * Math.sin((x * kx + z * kz) * turn - time * speed);
  return sum * (STILL + (1 - STILL) * smooth(CALM, OPEN, off)) * smooth(-2, 6, off);
}
