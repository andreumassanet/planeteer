import { ExtrudeGeometry, IcosahedronGeometry, Path, Shape, type BufferGeometry } from 'three';
import type { Landmark } from './landmark.ts';
import { around, facet, random, spread, Stage, type P2 } from './parts.ts';

const CLAY = '#e0895f', LIGHT = '#eea678', DARK = '#b9694f', CREAM = '#fbe3b4', STONE = '#f1cf98', TILE = '#c9714f', GLASS = '#46507a', POOL = '#4fa9a8', LEAF = '#4f8a50', WOOD = '#3f7a50', HEDGE = '#8fae5c', EARTH = '#c98f68';
const PI = Math.PI, TOP = 15;

/** A square tower of the wall: slit windows, a brighter crown of merlons. */
function tower(m: Stage, x: number, z: number, w: number, h: number, roof = false, deep = 16): void {
  m.at(x, TOP, z, 0, () => {
    m.taper(CLAY, w + 0.8, w + 0.8, w, w, h + deep, 0, -deep, 0).box(LIGHT, w + 0.35, 0.6, w + 0.35, 0, h - 1.4, 0);
    for (let k = 0; k < 4; k++) m.at(0, 0, 0, (k * PI) / 2, () => { for (const u of w > 7 ? [-w * 0.27, 0, w * 0.27] : [-w * 0.2, w * 0.2]) m.window(GLASS, w * 0.11, w * 0.24, u, h * 0.52, w / 2, 0, 'round', w > 7 ? CREAM : undefined); });
    if (roof) m.hip(TILE, w + 1.2, w * 0.32, w + 1.2, 0, 0, h, 0);
    else { const a = w / 2 - 0.4; for (const s of [-1, 1]) m.merlons(LIGHT, [-a, s * a], [a, s * a], h, 0.9, 1.3, 0.8).merlons(LIGHT, [s * a, -a], [s * a, a], h, 0.9, 1.3, 0.8); }
  });
}
/** A tiled hall along x. */
function hall(m: Stage, x: number, z: number, w: number, d: number, h: number, colour = STONE, yaw = 0): void {
  m.at(x, TOP, z, yaw, () => { m.box(colour, w, h + 2, d, 0, -2, 0).hip(TILE, w + 1.2, d * 0.3, d + 1.2, w - d * 0.55, 0, h, 0); for (const s of [-1, 1]) for (const u of spread(Math.max(2, Math.round(w / 3.6)), w - 3)) m.window(GLASS, 0.9, 1.7, u, h * 0.5, (s * d) / 2, s > 0 ? 0 : PI, 'round'); });
}
/** A row of slender horseshoe arches facing +z, lit from within at night. */
const gallery = (m: Stage, n: number, x: number, z: number, yaw: number, h = 4.4, pitch = 1.7): void => {
  m.at(x, TOP, z, yaw, () => { m.lit(() => m.box(DARK, n * pitch, h, 0.3, 0, 0, -2.6), 0.7).arcade(CREAM, n, pitch, h, pitch * 0.72, h * 0.72, 0.5).box(TILE, n * pitch + 0.8, 0.6, 3.6, 0, h, -1.3); for (const u of spread(n + 1, n * pitch)) m.column(CREAM, 0.17, h * 0.55, u, 0, 0.1, 4); });
};
/** Charles V's square block about a round court. */
function palace(m: Stage, x: number, z: number): void {
  m.at(x, TOP, z, 0, () => {
    const s = 15.5, h = 9.6, plan = new Shape([[-s, -s], [s, -s], [s, s], [-s, s]].map(([a, b]) => ({ x: a!, y: b! }) as never));
    plan.holes.push(new Path().absarc(0, 0, 7.8, 0, PI * 2, true));
    const ring = (y: number, t: number, grow: number, colour: string): void => { m.add(new ExtrudeGeometry(plan, { depth: t, bevelEnabled: false, curveSegments: 14 }).rotateX(-PI / 2).scale(grow, 1, grow), colour, 0, y, 0); };
    ring(-2, h + 1.4, 1, STONE); ring(h - 0.7, 0.8, 1.02, CREAM); m.post(CREAM, 8.4, 8.4, 0.6, 0, -0.1, 0, 28);
    // Roof slopes from the parapet in to the court.
    for (const a of around(28)) { const b = a + PI / 14, edge = (t: number): P2 => { const q = 15 / Math.max(Math.abs(Math.cos(t)), Math.abs(Math.sin(t))); return [Math.cos(t) * q, Math.sin(t) * q]; }, p = edge(a), q = edge(b); m.face(TILE, [p[0], h + 0.25, p[1]], [q[0], h + 0.25, q[1]], [Math.cos(b) * 9.2, h + 1.8, Math.sin(b) * 9.2], [Math.cos(a) * 9.2, h + 1.8, Math.sin(a) * 9.2]).face(CREAM, [Math.cos(b) * 9.2, h + 1.8, Math.sin(b) * 9.2], [Math.cos(a) * 9.2, h + 1.8, Math.sin(a) * 9.2], [Math.cos(a) * 7.8, h, Math.sin(a) * 7.8], [Math.cos(b) * 7.8, h, Math.sin(b) * 7.8]); }
    for (const a of around(24)) for (const y of [0.4, 5]) m.column(CREAM, 0.3, 3.9, Math.cos(a) * 7.3, y, Math.sin(a) * 7.3, 6); m.lathe(CREAM, [[6.9, 0], [7.9, 0], [7.9, 0.7], [6.9, 0.7], [6.9, 0]], 0, 4.3, 0, 28).lathe(CREAM, [[6.9, 0], [7.9, 0], [7.9, 0.7], [6.9, 0.7], [6.9, 0]], 0, 8.9, 0, 28);
    for (let k = 0; k < 4; k++) m.at(0, 0, 0, (k * PI) / 2, () => {
      m.box(CREAM, 31.6, 0.7, 0.6, 0, 4.7, s);
      for (const u of spread(14, 28)) m.box(CREAM, 0.7, 4, 0.5, u, 5.2, s).box(LIGHT, 1.1, 4.2, 0.5, u, 0.2, s);
      for (const u of spread(13, 26)) m.window(GLASS, 0.95, 1.9, u, 6, s, 0, 'flat').window(GLASS, 0.95, 1.6, u, 1.4, s, 0, 'flat');
      if (k % 2 === 0 || k === 3) m.box(CREAM, 7, 9.4, 1.1, 0, 0, s).window(GLASS, 2, 3.6, 0, 0, s + 0.5, 0, 'round', LIGHT).window(GLASS, 1.6, 2.6, 0, 5.6, s + 0.5, 0, 'round', LIGHT);
    });
  });
}

/** The red ridge above the Darro: citadel to the west, Nasrid courts on the north wall, the emperor's palace. */
function build(): BufferGeometry {
  const m = new Stage(), next = random(33);
  const swell = (a: number): number => 1 + 0.045 * Math.sin(a * 3 + 1) + 0.03 * Math.sin(a * 7), hill = around(40).map((a): P2 => [Math.cos(a) * 98 * swell(a), Math.sin(a) * 50 * swell(a)]);
  m.crag(HEDGE, hill, [[-36, 1.2], [-14, 1.12], [-4, 1.04], [3, 0.94], [9, 0.84]], 0.7, 2, 0, 0, 7); m.crag(EARTH, hill, [[2, 0.93], [9, 0.86], [TOP - 1.2, 0.8], [TOP - 0.5, 0.78]], 0.7, 9, 0, 0, 7);
  m.box('#e6c18c', 126, 0.8, 38, 2, TOP - 0.8, 2).box('#e6c18c', 70, 0.8, 16, 0, TOP - 0.75, 28);
  // Curtain wall and its towers; the citadel's prow points west.
  const ring: P2[] = [[-78, -2], [-66, -13], [-44, -17], [-26, -19], [-8, -23], [12, -23], [34, -22], [56, -20], [72, -11], [76, 2], [67, 16], [47, 27], [24, 35], [-6, 38], [-30, 34], [-48, 19], [-66, 12]];
  ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]!; m.wall(CLAY, p, q, TOP - 12, 17, 1.8).wall(LIGHT, p, q, TOP + 4.8, 0.5, 2.1).merlons(LIGHT, p, q, TOP + 5.2, 1.1, 1.3, 1); });
  for (const [x, z, w, h] of [[-66, -13, 6, 9], [-48, 19, 6.4, 9], [34, -22, 6, 10], [56, -20, 6, 9.5], [72, -11, 5.4, 8], [76, 2, 5.4, 9], [67, 16, 6, 8], [47, 27, 5.6, 8], [24, 35, 6, 8], [-30, 34, 6.4, 8.6]] as const) tower(m, x, z, w, h, h === 10);
  // The Alcazaba: the watch tower on the prow, the keep, and the barracks between.
  tower(m, -71, -1, 10, 17); m.at(-71, TOP + 17, -1, 0, () => { m.box(CREAM, 3.4, 4.4, 1.2).pane(GLASS, 1.6, 2.6, 0, 0.6, 0.6, 0, 'round', 0.1).pane(GLASS, 1.6, 2.6, 0, 0.6, -0.6, PI, 'round', 0.1).gable(CREAM, 3.6, 1, 1.4, 0, 4.4, 0).ball('#f3b53c', 0.6, 0, 1.8, 0); for (const [x, c] of [[-4, '#d8492f'], [4, '#f3b53c']] as const) m.post(CREAM, 0.15, 0.1, 7, x, 0, -3, 5).box(c, 2.6, 1.6, 0.16, x + 1.4, 5.2, -3); });
  tower(m, -39, -12, 9, 14); tower(m, -38, 0, 6.4, 10); tower(m, -39, 11, 7, 12);
  m.wall(CLAY, [-39, -12], [-38, 0], TOP, 7, 1.8).wall(CLAY, [-38, 0], [-39, 13], TOP, 7, 1.8).merlons(LIGHT, [-39, -12], [-39, 12], TOP + 7, 1.1, 1.3, 1);
  for (const x of spread(6, 17)) for (const z of [-6.5, 0.2, 6.5]) m.box(z ? DARK : CLAY, 2.5, 1.3, 4.4, x - 54, TOP, z);
  // Comares: its great tower over the valley, the pool of the myrtles before it.
  tower(m, -4, -22, 10.5, 20); hall(m, -4, -14.6, 13, 4.4, 7);
  m.box(CREAM, 13, 0.4, 19, -4, TOP, -3.2).box(POOL, 3.6, 0.3, 15, -4, TOP + 0.3, -3.2).box(LEAF, 1, 1.1, 14, -6.6, TOP + 0.3, -3.2).box(LEAF, 1, 1.1, 14, -1.4, TOP + 0.3, -3.2);
  gallery(m, 7, -4, -10.6, 0); gallery(m, 7, -4, 4.4, PI); hall(m, -12, -3.2, 20, 4, 6, CREAM, PI / 2); hall(m, 3.6, -3.2, 20, 3.6, 6, CREAM, PI / 2); hall(m, -4, 7.8, 13, 3.6, 7.4);
  hall(m, -20, -12, 11, 7, 6.4); hall(m, -20, -3, 11, 6, 5.4); m.box(LEAF, 8, 1, 4, -21, TOP, 4);
  // The lions, in their cloister with two pavilions.
  m.at(16, 0, -5, 0, () => {
    m.box(CREAM, 21, 0.4, 13, 0, TOP, 0); for (const s of [-1, 1]) { gallery(m, 12, 0, s * 6, s > 0 ? PI : 0, 4, 1.6); gallery(m, 7, s * 9.6, 0, s > 0 ? -PI / 2 : PI / 2, 4, 1.6); hall(m, 0, s * 11, 24, 5, 6.6, STONE); m.at(s * 7, TOP + 0.3, 0, 0, () => { for (const a of [-1.6, 1.6]) for (const b of [-1.6, 1.6]) m.column(CREAM, 0.18, 3, a, 0, b, 6); m.box(CREAM, 3.8, 1.2, 3.8, 0, 3, 0).hip(TILE, 4.6, 1.5, 4.6, 0, 0, 4.2, 0); }); }
    m.post(CREAM, 1.7, 1.9, 0.6, 0, TOP + 1.4, 0, 12).post(POOL, 1.5, 1.5, 0.2, 0, TOP + 1.85, 0, 12); for (const a of around(12)) m.box(CREAM, 0.45, 0.9, 0.9, Math.cos(a) * 1.7, TOP + 0.5, Math.sin(a) * 1.7, { y: PI / 2 - a }); for (const a of around(4)) m.box(POOL, 5, 0.15, 0.4, Math.cos(a) * 4.4, TOP + 0.45, Math.sin(a) * 4.4, { y: -a });
    m.post(CREAM, 2.9, 2.9, 3, 0, TOP + 7.2, 11, 8).spire(TILE, 3.4, 2.2, 0, TOP + 10.2, 11, 8).post(CREAM, 2.9, 2.9, 3, 0, TOP + 7.2, -11, 8).spire(TILE, 3.4, 2.2, 0, TOP + 10.2, -11, 8);
  });
  palace(m, -8, 21.6);
  // Santa María, the Partal's pool and its portico, the gardens east.
  hall(m, 24, 19, 20, 8, 9, CREAM); m.box(STONE, 5, 16, 5, 36, TOP, 21).hip(TILE, 5.8, 2.6, 5.8, 0, 36, TOP + 16, 21).window(GLASS, 1.5, 2.6, 36, TOP + 12, 23.5, 0, 'round').window(GLASS, 1.5, 2.6, 36, TOP + 12, 18.5, PI, 'round');
  m.box(POOL, 11, 0.5, 6, 42, TOP + 0.1, -9).box(CREAM, 12.4, 0.35, 7.4, 42, TOP + 0.1, -9); gallery(m, 5, 42, -14.4, 0, 5, 2.4); m.box(CLAY, 13, 6, 3, 42, TOP, -18).hip(TILE, 14, 1.8, 4, 10, 42, TOP + 6, -18);
  for (const x of [50, 57, 64]) for (const z of [-8, -1, 6]) { m.box(HEDGE, 5.4, 1.2, 5, x, TOP, z).box(CREAM, 3, 0.4, 2.6, x, TOP + 1, z); if (z < 0) m.cypress(x + 3.4, TOP, z + 3, 9 + next() * 3); }
  hall(m, 50, 13, 12, 6, 6.6);
  for (const [x, z] of [[-29, 16], [-30, 8], [-30, -8], [11, 29], [30, 4], [36, 2], [34, -6], [46, 3], [-50, 11], [70, 3], [60, 11]] as const) m.cypress(x, TOP, z, 9 + next() * 4);
  // The wood that climbs to the walls, in drifts, and the road that winds up through it to the south gate.
  const slope = (k: number): number => (k > 1.04 ? -4 - (k - 1.04) * 125 : k > 0.94 ? 3 - (k - 0.94) * 70 : 11 - (k - 0.84) * 80), on = (a: number, k: number): P2 => [Math.cos(a) * 98 * k * swell(a), 7 + Math.sin(a) * 50 * k * swell(a)];
  const road = Array.from({ length: 19 }, (_, i) => { const t = i / 18, k = 1.1 - t * 0.26; return { p: on(2.75 - t * 1.5, k), y: slope(k) }; });
  for (let i = 0; i < 18; i++) { const a = road[i]!, b = road[i + 1]!; m.wall('#ecd0a0', a.p, b.p, (a.y + b.y) / 2 - 4, 5.4, 4.2).wall(LIGHT, [a.p[0], a.p[1] + 2.2], [b.p[0], b.p[1] + 2.2], (a.y + b.y) / 2 - 4, 6.2, 0.7); }
  for (let i = 0; i < 300; i++) {
    const a = ((i + next()) / 300) * PI * 2, k = 0.83 + next() * 0.3, [x, z] = on(a, k), r = 2.4 + next() * 2.2;
    if (Math.sin(a * 9 + 1) + next() < -0.45 || road.some(q => Math.hypot(q.p[0] - x, q.p[1] - z) < r * 0.5 + 2.4)) continue;
    m.add(facet(new IcosahedronGeometry(r, 0).scale(1, 0.95, 1)), i % 4 === 0 ? LEAF : i % 7 === 0 ? HEDGE : WOOD, x, slope(k) + r * 0.6, z, { y: i, x: i * 0.7 });
  }
  return m.build();
}

export default { name: 'Alhambra', place: 'Granada', lat: 37.177, lon: -3.5899, turn: 4, keep: 108, lift: 1, build } satisfies Landmark;
