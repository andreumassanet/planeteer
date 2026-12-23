import type { BufferGeometry } from 'three';
import type { Landmark } from './landmark.ts';
import { along, ramp, spread, Stage, type P3 } from './parts.ts';

const STONE = '#f0d2a0', PALE = '#fdeac4', DARK = '#c99f78', GLASS = '#3d4a72', SLATE = '#a3a39c', BLUE = '#3f93c9', SKY = '#a9dbe6', GOLD = '#f2b63f', ROAD = '#8a7f8f';
const PI = Math.PI, DECK = 5.4;

/** One of the two river towers, its road running along x. */
function tower(m: Stage): void {
  m.taper(DARK, 16, 29, 13.4, 24, 15, 0, -12, 0);
  for (const s of [-1, 1]) m.post(DARK, 7.8, 6.4, 15, 0, -12, s * 12.4, 6).post(PALE, 6.7, 6.7, 0.7, 0, 3, s * 12.4, 6);
  m.box(PALE, 14, 0.7, 25, 0, 3, 0);
  m.arcade(STONE, 1, 12, 13, 6, 8.6, 11, 5.5, 3.6, 0, PI / 2, 'pointed');
  m.box(STONE, 11, 16.4, 12, 0, 16.6, 0);
  for (const [k, w, d] of [[0, 11, 6], [1, 12, 5.5], [2, 11, 6], [3, 12, 5.5]] as const) m.at(0, 0, 0, (k * PI) / 2, () => {
    for (const y of [15.6, 21.4, 27.4, 32.6]) m.box(PALE, w, 0.7, 0.7, 0, y, d);
    if (k % 2 === 0) m.window(GLASS, 2.2, 5.6, 0, 7, d, 0, 'pointed', PALE);
    for (const x of [-2.6, 0, 2.6]) m.window(GLASS, 1.4, 3.7, x, 17, d, 0, 'pointed', PALE).window(GLASS, 1.4, 4, x, 22.6, d, 0, 'pointed', PALE);
    // The gabled dormer that breaks each eave.
    m.box(STONE, 5, 5.4, 1.6, 0, 28, d - 0.4).gable(PALE, 2.4, 5, 5.8, 0, 33.3, d - 0.7, { y: PI / 2 }).gable(SLATE, 5, 4, 4.4, 0, 33.3, d - 3.4, { y: PI / 2 }).window(GLASS, 2, 4.4, 0, 29, d + 0.4, 0, 'pointed').spire(GOLD, 0.35, 2.4, 0, 37.9, d - 0.1, 4);
  });
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    m.post(PALE, 1.75, 1.6, 33.4, a * 5.4, 3, b * 5.9, 8).post(STONE, 2.05, 2.05, 1, a * 5.4, 35.6, b * 5.9, 8).spire(SLATE, 1.75, 6, a * 5.4, 36.6, b * 5.9, 8).ball(GOLD, 0.36, a * 5.4, 42.8, b * 5.9);
    for (const y of [10, 17, 23, 29]) m.box(DARK, 0.4, 2.2, 0.4, a * 7.05, y, b * 5.9);
  }
  m.taper(SLATE, 9.6, 10.6, 2, 3.4, 11.5, 0, 33.2, 0).box(PALE, 2.5, 0.8, 4, 0, 44.6, 0);
  for (const s of [-1, 1]) m.spire(GOLD, 0.4, 3.6, 0, 45.2, s * 1.4, 4);
}
/** The smaller gate where the chains come ashore. */
function gate(m: Stage): void {
  m.box(DARK, 11, 13, 18, 0, -9.5, 0).arcade(STONE, 1, 12.6, 13, 6.4, 8.6, 6, 3, 3.5, 0, PI / 2, 'pointed');
  m.box(PALE, 6.8, 0.8, 13.4, 0, 16.2, 0).hip(SLATE, 12, 4.4, 5.4, 8, 0, 17, 0, { y: PI / 2 });
  for (const a of [-1, 1]) for (const b of [-1, 1]) m.post(PALE, 1.2, 1.1, 15.6, a * 3, 3, b * 6.3, 8).spire(SLATE, 1.35, 3.6, a * 3, 18.6, b * 6.3, 8);
  for (const s of [-1, 1]) m.window(GLASS, 2, 3.4, s * 3, 12.7, 0, (s * PI) / 2, 'pointed');
}
/** A lattice between an upper and a lower chord. */
function truss(m: Stage, top: P3[], low: P3[], thick: number): void {
  for (let i = 0; i < top.length - 1; i++) {
    m.beam(BLUE, top[i]!, top[i + 1]!, thick).beam(BLUE, low[i]!, low[i + 1]!, thick);
    m.beam(SKY, low[i]!, top[i + 1]!, thick * 0.6).beam(SKY, top[i]!, low[i + 1]!, thick * 0.6);
  }
}

function build(): BufferGeometry {
  const m = new Stage();
  // The approaches; the river itself is the map's, narrow at this scale, and runs between the towers.
  for (const s of [-1, 1]) {
    m.box(STONE, 28, 14, 11, s * 66, -9.4, 0).box(ROAD, 28.2, 0.4, 8, s * 66, 4.5, 0);
    // Down to the streets, which lie lower on the west bank.
    m.at(0, 0, 0, s > 0 ? 0 : PI, () => ramp(m, s > 0 ? [[79.9, 4.9], [102, 2.4]] : [[79.9, 4.9], [90, 3.9], [121, -0.6]], 11, STONE, PALE, ROAD, DARK));
  }
  for (const s of [-1, 1]) m.at(s * 21, 0, 0, 0, () => tower(m));
  for (const s of [-1, 1]) {
    m.at(s * 59, 0, 0, 0, () => gate(m));
    m.box(ROAD, 44, 0.8, 8, s * 48.6, DECK - 1, 0).box(ROAD, 12, 0.5, 7, s * 21, DECK - 0.6, 0);
    // Bascules closed, a shallow vault of steel under each.
    m.box(ROAD, 15.4, 0.8, 8, s * 7.7, DECK - 1, 0);
    for (const z of [-4.2, 4.2]) {
      m.box(BLUE, 15.4, 1.5, 0.6, s * 7.7, DECK - 1, z).box(SKY, 32, 1.4, 0.6, s * 42, DECK - 0.8, z).beam(BLUE, [s * 15, 2, z], [s * 0.4, DECK - 1, z], 0.9);
      for (const x of spread(6, 13)) m.box(SKY, 0.5, 2.1, 0.75, s * 7.7 + x, DECK - 1, z);
      // The chain: steep from the tower to its knuckle, then up to the gate.
      const long = Array.from({ length: 9 }, (_, i) => { const t = i / 8, x = s * (27 + t * 20), y = 24.5 - 17 * t; return [[x, y + Math.sin(t * PI) * 0.4, z], [x, y - Math.sin(t * PI) * 4 + 0.1, z]] as [P3, P3]; });
      const back = Array.from({ length: 5 }, (_, i) => { const t = i / 4, x = s * (47 + t * 9), y = 7.5 + 6 * t; return [[x, y + Math.sin(t * PI) * 0.5, z], [x, y - Math.sin(t * PI) * 1.6 + 0.1, z]] as [P3, P3]; });
      for (const chain of [long, back]) { truss(m, chain.map(c => c[0]), chain.map(c => c[1]), 0.75); for (const c of chain) if (c[1][1] > DECK + 0.6) m.beam(SKY, c[1], [c[1][0], DECK, z], 0.3); }
    }
    // The high walks.
    const xs = spread(9, 32), z = s * 3.6;
    truss(m, xs.map(x => [x, 27.4, z + s * 0.9]), xs.map(x => [x, 24, z + s * 0.9]), 0.7);
    m.lit(() => m.box(GLASS, 31, 2.6, 1.4, 0, 24.4, z), 0.7).box(PALE, 31, 0.5, 2.2, 0, 27.5, z).box(BLUE, 31, 0.5, 2.2, 0, 23.5, z);
  }
  m.box(GOLD, 2.4, 2.6, 0.5, 0, 26.6, 5).box(GOLD, 2.4, 2.6, 0.5, 0, 26.6, -5);
  for (const s of [-1, 1]) for (const z of [-20, -13, 13, 20]) m.tree(s * 56, 0, z, 2.8);
  return m.build();
}

export default { name: 'Tower Bridge', place: 'London', lat: 51.50552, lon: -0.07536, turn: 293, keep: 78, clear: [...along([-130, 0], [-80, 0], 11), ...along([80, 0], [111, 0], 11)], lift: 2, build } satisfies Landmark;
