/** The great waterfalls: ribbons of white that find their own way down the relief, and the spray at their feet. */
import { BufferAttribute, BufferGeometry, DoubleSide, Group, Mesh, ShaderMaterial } from 'three';
import { FRAGMENT, shared, VERTEX } from '../render/glsl.ts';
import { across, scaleAt, xOf, zOf } from './chart.ts';
import type { Layers } from './layers.ts';

/** Latitude, longitude, units across, and how many ribbons fall side by side. */
const PLACES: [number, number, number, number][] = [
  [43.0775, -79.0755, 26, 4], [43.0845, -79.0695, 16, 2], [-25.6953, -54.4367, 24, 7], [-17.9245, 25.8573, 24, 7], [5.9689, -62.5356, 9, 1], [37.7566, -119.5969, 7, 1], [37.7168, -119.6466, 6, 1],
  [63.6156, -19.9886, 5, 1], [5.1753, -59.4803, 14, 1], [46.5916, 7.9062, 4, 1], [61.4166, 8.0, 5, 1],
  [62.1072, 7.0944, 5, 3], [22.8553, 106.724, 16, 3], [-28.5956, 28.92, 5, 1], [45.5762, -122.1158, 5, 1], [-44.8012, 167.7336, 6, 1], [25.9919, 105.6664, 12, 2], [33.6752, 135.8904, 4, 1],
];
const SEEN = 3600, STEP = 2.6, MOST = 90;

interface Fall { x: number; z: number; wide: number; many: number; mesh: Mesh | null; grade: number }

export interface Falls { group: Group; update(x: number, z: number, dt: number): void }

/** `reserve` keeps trees and houses off the ground about a fall. */
export function createFalls(layers: Layers, reserve: (x: number, z: number, units: number) => void): Falls {
  const group = new Group(), all: Fall[] = PLACES.map(([lat, lon, wide, many]) => ({ x: xOf(lon), z: zOf(lat), wide, many, mesh: null, grade: 99 }));
  for (const { x, z, wide, many } of all) reserve(x, z, 14 + wide * many * 0.5);
  const material = new ShaderMaterial({
    uniforms: shared, side: DoubleSide, transparent: true, depthWrite: false,
    vertexShader: /* glsl */ `${VERTEX} attribute vec4 run; varying vec4 vRun; void main(){ vRun = run; vNormalW = normal; vec3 w = (modelMatrix * vec4(position, 1.)).xyz;
      // Spray stands up towards the eye and breathes.
      if (run.w > .5) { vec2 q = run.xy * run.z * (1. + .12 * sin(uTime * .7 + run.w * 9.)); vec3 d = normalize(w - uEye); w += normalize(vec3(-d.z, 0., d.x)) * q.x + vec3(0., q.y + run.z * .55, 0.); }
      else w.y += min(distance(w, uEye) * .0012, 10.);
      gl_Position = place(w); }`,
    fragmentShader: /* glsl */ `${FRAGMENT} varying vec4 vRun; void main(){
      vec3 white = mix(uShadeTint * 1.25, min(uSunTint, vec3(1.12)), .62 + .3 * castShade(vWorld)) * vec3(.97, .99, 1.); float a;
      if (vRun.w > .5) { float n = noise(vRun.xy * 2.4 + vec2(vRun.w * 9., -uTime * .3)) - .5, r = length(vRun.xy) + n * .7; a = smoothstep(.92, .78, r) * .32 + smoothstep(.6, .5, r) * .22; }
      else {
        // It falls in strokes, faster the steeper; blue where the rock shows through.
        float side = abs(vRun.x), n = noise(vec2(vRun.x * vRun.z * .55 + 40., vRun.y * .16 - uTime * 2.6)), m = noise(vec2(vRun.x * vRun.z * 1.3, vRun.y * .34 - uTime * 4.1));
        white = mix(white, white * vec3(.62, .8, .95), smoothstep(.52, .58, n * .6 + m * .4) * .75);
        a = smoothstep(1., .86, side + (m - .5) * .5) * .96;
      }
      if (a < .02) discard; gl_FragColor = vec4(haze(white, vWorld), a); }`,
  });

  function build(fall: Fall, scale: number): BufferGeometry {
    const at = (x: number, z: number): number => layers.height(fall.x + x / scale, fall.z + z / scale), slope = (x: number, z: number, d: number): [number, number] => [(at(x + d, z) - at(x - d, z)) / (2 * d), (at(x, z + d) - at(x, z - d)) / (2 * d)];
    // The survey puts the edge a little off: the steepest ground thereabouts is taken for it.
    let ox = 0, oz = 0, best = -1;
    for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) { const [a, b] = slope(i * 6, j * 6, 5), s = Math.hypot(a, b) - Math.hypot(i, j) * 0.02; if (s > best) { best = s; ox = i * 6; oz = j * 6; } }
    const [gx, gz] = slope(ox, oz, 8), g = Math.hypot(gx, gz) || 1, sx = -gz / g, sz = gx / g;
    const points: number[] = [], runs: number[] = [], index: number[] = [];
    for (let n = 0; n < fall.many; n++) {
      const off = (n - (fall.many - 1) / 2) * fall.wide * 1.15;
      let x = ox + sx * off, z = oz + sz * off;
      const line: [number, number][] = [[x, z]];
      // Up to the brink, then down for as long as it is steep.
      for (const way of [1, -1]) {
        x = line[way > 0 ? 0 : line.length - 1]![0]; z = line[way > 0 ? 0 : line.length - 1]![1];
        for (let k = 0; k < MOST; k++) {
          const [a, b] = slope(x, z, 4), s = Math.hypot(a, b);
          if (s < 0.2 || at(x, z) < 0.8) break;
          x += (a / s) * STEP * way; z += (b / s) * STEP * way;
          if (way > 0) line.unshift([x, z]); else line.push([x, z]);
        }
      }
      // Where the relief is too soft for a fall it would lie on the grass like a stream.
      const [hx, hz] = line[0]!, [lx, lz] = line.at(-1)!, tall = at(hx, hz) - at(lx, lz);
      if (tall < 25 && tall < (line.length - 1) * STEP * 0.55 || line.length < 3) continue;
      const base = points.length / 3;
      line.forEach(([px, pz], k) => {
        const [qx, qz] = line[Math.min(k + 1, line.length - 1)]!, [rx, rz] = line[Math.max(k - 1, 0)]!, dx = qx - rx, dz = qz - rz, d = Math.hypot(dx, dz) || 1, wide = fall.wide * (0.42 + 0.2 * (k / line.length));
        for (const side of [-1, 0, 1]) { const u = px + (-dz / d) * side * wide, v = pz + (dx / d) * side * wide; points.push(u, Math.max(at(u, v), 0) + 0.9 + (side ? 0 : 0.7), v); runs.push(side, k * STEP, wide, 0); }
        if (k) for (const s of [0, 1]) { const o = base + k * 3 + s; index.push(o - 3, o, o - 2, o - 2, o, o + 1); }
      });
      const drop = Math.max(tall, 4);
      for (let k = 0; k < 3; k++) {
        const o = points.length / 3, size = Math.min(fall.wide * 0.7 + drop * 0.12, 34) * (1 - k * 0.2), u = lx + sx * (k - 1) * size * 0.7, v = lz + sz * (k - 1) * size * 0.7;
        for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) { points.push(u, Math.max(at(u, v), 0), v); runs.push(a, b, size, 1 + k + n * 3); }
        index.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
      }
    }
    const geometry = new BufferGeometry().setIndex(index);
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(points), 3)); geometry.setAttribute('normal', new BufferAttribute(new Float32Array(points.length), 3)); geometry.setAttribute('run', new BufferAttribute(new Float32Array(runs), 4));
    return geometry;
  }

  let wait = 0;
  return {
    group,
    update(x, z, dt) {
      const scale = scaleAt(z), look = (wait -= dt) < 0;
      if (look) wait = 0.7;
      for (const fall of all) {
        if (!look && !fall.mesh) continue;
        const dx = across(fall.x, x) * scale, dz = (fall.z - z) * scale;
        if (Math.hypot(dx, dz) > SEEN) { if (fall.mesh) { group.remove(fall.mesh); fall.mesh.geometry.dispose(); fall.mesh = null; fall.grade = 99; } continue; }
        const grade = look ? layers.grade(fall.x, fall.z) : fall.grade;
        if (grade !== fall.grade && grade < 3) {
          fall.grade = grade;
          const geometry = build(fall, scaleAt(fall.z));
          if (fall.mesh) { fall.mesh.geometry.dispose(); fall.mesh.geometry = geometry; } else { fall.mesh = new Mesh(geometry, material); fall.mesh.frustumCulled = false; fall.mesh.renderOrder = 3; group.add(fall.mesh); }
        }
        fall.mesh?.position.set(dx, 0, dz);
      }
    },
  };
}
