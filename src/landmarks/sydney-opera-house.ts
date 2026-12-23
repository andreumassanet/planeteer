import { BufferGeometry, Float32BufferAttribute, Vector3 } from 'three';
import type { Landmark } from './landmark.ts';
import { cord, mesh, slab, spread, stairs, Stage, type P3 } from './parts.ts';

const TILE = '#fff8e8', RIB = '#e3cdb8', GLASS = '#6d6a96', BRONZE = '#b98a63', GRANITE = '#dba58c', PALE = '#efc2a4', DARK = '#574a6c', LAMP = '#ffd58a';

/**
 * One roof: two leaves of the same sphere that meet on a ridge, as Utzon cut them. `foot` is where a leaf
 * lands [x, z], `peak` the tip over the mouth and `tail` the low end behind, each [y, z]. The mouth looks to -z.
 */
function shell(m: Stage, foot: [number, number], peak: [number, number], tail: [number, number], glazed = true): void {
  const [fx, fz] = foot, r = Math.max(peak[0] * 1.55, 9), f = new Vector3(fx, 0, fz), a = new Vector3(0, ...peak).sub(f), b = new Vector3(0, ...tail).sub(f);
  // The right leaf's centre: over the middle of its three corners, a radius away, on the inner side.
  const n = a.clone().cross(b), middle = n.clone().cross(a).multiplyScalar(b.lengthSq()).add(b.clone().cross(n).multiplyScalar(a.lengthSq())).divideScalar(2 * n.lengthSq());
  n.normalize(); if (n.x > 0 || (n.x === 0 && n.y > 0)) n.negate();
  const own = f.clone().add(middle).addScaledVector(n, Math.sqrt(Math.max(r * r - middle.lengthSq(), 0)));
  const from = Math.atan2(peak[0] - own.y, peak[1] - own.z), to = Math.atan2(tail[0] - own.y, tail[1] - own.z), flat = Math.sqrt(r * r - own.x * own.x);
  const spot = (s: number, u: number, v: number, out = 0): Vector3 => {
    const a = from + (to - from) * u, centre = new Vector3(s * own.x, own.y, own.z), ridge = new Vector3(-centre.x, Math.sin(a) * flat, Math.cos(a) * flat).divideScalar(r), low = new Vector3(s * fx, 0, fz).sub(centre).divideScalar(r), angle = low.angleTo(ridge);
    return low.multiplyScalar(Math.sin((1 - v) * angle) / Math.sin(angle)).addScaledVector(ridge, Math.sin(v * angle) / Math.sin(angle)).multiplyScalar(r + out).add(centre);
  };
  const nu = 10, nv = 12;
  for (const s of [-1, 1]) {
    const p: number[] = [], normal: number[] = [], centre = new Vector3(s * own.x, own.y, own.z);
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const q = [spot(s, i / nu, j / nv), spot(s, (i + 1) / nu, j / nv), spot(s, (i + 1) / nu, (j + 1) / nv), spot(s, i / nu, (j + 1) / nv)] as const;
      for (const k of s > 0 ? [0, 3, 2, 0, 2, 1] : [0, 1, 2, 0, 2, 3]) { const v = q[k]!; p.push(v.x, v.y, v.z); normal.push(...v.clone().sub(centre).normalize().toArray()); }
    }
    const g = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(p, 3)).setAttribute('normal', new Float32BufferAttribute(normal, 3));
    m.lit(() => m.add(g, TILE), 0.18);
    // The tile lids fan from the foot; the rim is a thick concrete rib.
    for (const u of [0.25, 0.5, 0.75]) m.add(cord([0.06, 0.35, 0.68, 0.98].map(v => spot(s, u, v, 0.02).toArray() as P3), 0.13, 4, 9), RIB);
    m.add(cord([0, 0.25, 0.5, 0.75, 1].map(v => spot(s, 0, v).toArray() as P3), 0.42, 5, 12), TILE).add(cord([0, 0.3, 0.6, 1].map(v => spot(s, 1, v).toArray() as P3), 0.3, 4, 8), TILE);
    m.box(PALE, 2.4, 1.6, 3.4, s * fx, -0.8, fz);
  }
  if (!glazed) return;
  const row = Array.from({ length: 10 }, (_, j) => (j / 9) * 0.94), at = (j: number, t: number): Vector3 => spot(-1, 0.07, row[j]!, -0.4).lerp(spot(1, 0.07, row[j]!, -0.4), t);
  const pane: number[] = []; for (let j = 0; j < 9; j++) for (const v of [at(j, 0), at(j, 1), at(j + 1, 1), at(j, 0), at(j + 1, 1), at(j + 1, 0)]) pane.push(v.x, v.y, v.z);
  m.lit(() => m.add(mesh(pane), GLASS), 0.75);
  for (const t of [0.12, 0.31, 0.5, 0.69, 0.88]) for (let j = 0; j < 8; j += 2) { const a = at(j, t), b = at(j + 2, t); m.beam(BRONZE, [a.x, a.y, a.z - 0.25], [b.x, b.y, b.z - 0.25], 0.26); }
  for (const j of [2, 4, 6]) { const a = at(j, 0), b = at(j, 1); m.beam(BRONZE, [a.x, a.y, a.z - 0.25], [b.x, b.y, b.z - 0.25], 0.26); }
}
/** A hall: three roofs to the harbour, each over the next, and one back to the city. */
function hall(m: Stage, k: number): void {
  const s = (v: number): number => v * k;
  m.box(GRANITE, s(17), 2.4, s(50), 0, -0.6, s(4)).box(DARK, s(12), s(5), s(34), 0, 0, s(4));
  shell(m, [s(8.6), s(-19)], [s(17.5), s(-33)], [s(7), s(-12)]);
  shell(m, [s(11.4), s(-4)], [s(29), s(-20.5)], [s(10), s(8)]);
  shell(m, [s(10), s(11)], [s(22), s(-1)], [s(8), s(20)]);
  m.at(0, 0, 0, Math.PI, () => shell(m, [s(8.6), s(-23)], [s(16), s(-33)], [s(6), s(-14)]));
}

function build(): BufferGeometry {
  const m = new Stage();
  // The broadwalk, the podium of pink granite, and the great stair up from the city.
  m.add(slab([[-31, -34], [-24, -47], [-8, -51], [10, -51], [25, -46], [32, -32], [33, 38], [27, 50], [-28, 50], [-32, 40]], 10), PALE, 0, -7.4, 0);
  m.add(slab([[-27, -29], [-21, -40], [-7, -44], [9, -44], [22, -39], [28, -27], [28, 33], [-27, 33]], 5), GRANITE, 0, 2.4, 0).add(slab([[-24, -24], [-19, -35], [-6, -39], [8, -39], [20, -34], [25, -23], [25, 30], [-24, 30]], 2.2), GRANITE, 0, 7.2, 0);
  stairs(m, PALE, 46, 6.8, 13, 15, 0, 2.5, 43, Math.PI);
  for (const s of [-1, 1]) { m.box(GRANITE, 2.2, 6.4, 13.6, s * 24.4, 2, 36.4); for (const z of spread(15, 48)) m.pane(DARK, 2.3, 1.7, s * 27.6 + 0.4, 4.4, z + 4, (s * Math.PI) / 2, 'flat', 0.35); }
  for (const [a, b] of [[[-27, -29], [-21, -40]], [[-21, -40], [-7, -44]], [[-7, -44], [9, -44]], [[9, -44], [22, -39]], [[22, -39], [28, -27]]] as const) m.lit(() => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); m.box(DARK, l * 0.86, 1.8, 0.5, (a[0] + b[0]) / 2, 4.6, (a[1] + b[1]) / 2, { y: -Math.atan2(b[1] - a[1], b[0] - a[0]) }); }, 0.6);
  m.at(-11.6, 9.4, -2, 0.07, () => hall(m, 1)); m.at(12.6, 9.4, -1, -0.09, () => hall(m, 0.84));
  // The restaurant's own small pair, by the stair.
  m.at(-21.4, 9.2, 27, 0.07, () => { m.box(DARK, 5, 2, 8, 0, 0, 0); shell(m, [4.4, -1.6], [7.4, -7], [3, 3.4]); m.at(0, 0, 0, Math.PI, () => shell(m, [4, -2.6], [6.4, -7], [2.6, 2])); });
  for (const s of [-1, 1]) for (const z of spread(12, 70)) { m.box(BRONZE, 0.22, 2.6, 0.22, s * 30.4, 2.6, z); m.lit(() => m.box(LAMP, 0.7, 0.7, 0.7, s * 30.4, 5.1, z)); }
  for (const x of spread(9, 40)) m.box('#fff1d6', 2, 0.25, 2, x, 5.2, 47).box(BRONZE, 0.2, 2.6, 0.2, x, 2.6, 47);
  return m.build();
}

export default { name: 'Sydney Opera House', place: 'Sydney', lat: -33.8568, lon: 151.2153, turn: 12, keep: 48, afloat: true, build } satisfies Landmark;
