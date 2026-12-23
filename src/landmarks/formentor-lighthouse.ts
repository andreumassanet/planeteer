import type { BufferGeometry } from 'three';
import type { Landmark } from './landmark.ts';
import { around, oval, random, Stage, type P2 } from './parts.ts';

const WHITE = '#fffaea', CREAM = '#fbe3b4', STONE = '#dfb98c', TILE = '#dd7350', GLASS = '#46507a', GREEN = '#3f8f74', PALE = '#ecc79c', SCRUB = '#7f9a58', PINE = '#3f7a58', GOLD = '#f3b53c', PATH = '#eed3a2';
const PI = Math.PI;

/** The light at the end of the cape: a round tower rising from the keepers' house. */
function light(m: Stage): void {
  m.box(STONE, 26, 5, 20, 0, -4.6, 0).box(CREAM, 27, 0.5, 21, 0, 0.3, 0);
  for (const [a, b] of [[[-13, -10], [13, -10]], [[13, -10], [13, 10]], [[-13, 10], [-13, -10]], [[-13, 10], [-3, 10]], [[3, 10], [13, 10]]] as [P2, P2][]) m.wall(WHITE, a, b, 0.8, 1.1, 0.5);
  m.box(WHITE, 17, 5, 10, 0, 0.7, -1).box(CREAM, 17.7, 0.5, 10.7, 0, 5.4, -1).box(WHITE, 17.4, 1, 0.5, 0, 5.8, -5.9).box(WHITE, 17.4, 1, 0.5, 0, 5.8, 3.9).box(WHITE, 0.5, 1, 10, 8.5, 5.8, -1).box(WHITE, 0.5, 1, 10, -8.5, 5.8, -1);
  for (const x of [-8.4, 8.4]) for (const z of [-5.9, 3.9]) m.box(STONE, 0.9, 5, 0.9, x, 0.7, z);
  for (const s of [-1, 1]) { for (const x of [-6, -3, 3, 6]) m.window(GLASS, 1.1, 2.1, x, 2.2, -1 + s * 5, s > 0 ? 0 : PI, 'flat', STONE).box(GREEN, 0.42, 2.1, 0.25, x + 0.85, 2.2, -1 + s * 5.15).box(GREEN, 0.42, 2.1, 0.25, x - 0.85, 2.2, -1 + s * 5.15); for (const z of [-3, 1]) m.window(GLASS, 1.1, 2.1, s * 8.5, 2.2, z, (s * PI) / 2, 'flat', STONE); }
  m.pane(STONE, 2.4, 3.6, 0, 0.7, 4, 0, 'round', 0.3).pane(GREEN, 1.6, 3, 0, 0.7, 4.2, 0, 'round', 0.3);
  // The tower, its gallery and lantern.
  m.box(WHITE, 6.4, 2, 6.4, 0, 5.4, -1).post(WHITE, 2.75, 2.2, 13.6, 0, 6.4, -1, 24).post(STONE, 2.85, 2.8, 0.5, 0, 7.2, -1, 24);
  for (const y of [9.4, 13, 16.4]) for (const a of [0, PI]) m.window(GLASS, 0.6, 1.1, 0, y, -1 + Math.cos(a) * (2.75 - (y - 6.4) * 0.04), a, 'round');
  m.post(STONE, 2.3, 3.1, 0.9, 0, 19.6, -1, 24).post(CREAM, 3.2, 3.2, 0.35, 0, 20.4, -1, 24);
  for (const a of around(14)) m.beam(WHITE, [Math.cos(a) * 3, 20.7, -1 + Math.sin(a) * 3], [Math.cos(a) * 3, 21.9, -1 + Math.sin(a) * 3], 0.13).beam(WHITE, [Math.cos(a) * 3, 21.9, -1 + Math.sin(a) * 3], [Math.cos(a + PI / 7) * 3, 21.9, -1 + Math.sin(a + PI / 7) * 3], 0.15);
  m.post(WHITE, 1.7, 1.7, 1, 0, 20.6, -1, 16).lit(() => m.post('#fff0b8', 1.45, 1.45, 2.4, 0, 21.6, -1, 12), 1);
  for (const a of around(8)) m.beam(GREEN, [Math.cos(a) * 1.55, 21.5, -1 + Math.sin(a) * 1.55], [Math.cos(a + PI / 8) * 1.55, 24, -1 + Math.sin(a + PI / 8) * 1.55], 0.15).beam(GREEN, [Math.cos(a) * 1.55, 21.5, -1 + Math.sin(a) * 1.55], [Math.cos(a - PI / 8) * 1.55, 24, -1 + Math.sin(a - PI / 8) * 1.55], 0.15);
  m.post(GREEN, 1.9, 1.9, 0.3, 0, 23.9, -1, 16).dome(GREEN, 1.75, 1.4, 0, 24.1, -1, 16, 5).ball(GOLD, 0.34, 0, 25.7, -1).post(GOLD, 0.08, 0.05, 1.8, 0, 25.8, -1, 4);
  // Yard: a cistern, a low store, the sundial wall.
  m.box(WHITE, 6, 3, 4, 9.4, 0.7, 7).hip(TILE, 6.6, 1.6, 4.6, 3, 9.4, 3.7, 7).pane(GREEN, 1, 1.9, 9.4, 0.7, 9, 0, 'flat').post(CREAM, 1.3, 1.3, 1.2, -9.6, 0.7, 6.6, 12);
}

/** Grey limestone tilted to the sea. */
function build(): BufferGeometry {
  const m = new Stage(), next = random(12);
  m.crag(PALE, oval(20, 27, 24, 0.12, 6), [[-10, 1.08], [-2, 1], [4, 0.86], [6.4, 0.72]], 3, 5);
  m.crag(SCRUB, oval(20, 24, 20, 0.08, 4), [[2, 1.1], [6.2, 1], [7.2, 0.86]], 1, 19);
  m.at(0, 9.6, -1, 0, () => light(m), 1.25);
  // Steps down to the end of the road on the ridge behind.
  for (let i = 0; i < 9; i++) m.box(i % 2 ? CREAM : PATH, 6, 5, 1.5, 0, 5 - i * 0.42, 12.8 + i * 1.3);
  for (let i = 0; i < 26; i++) { const a = next() * PI * 2, x = Math.cos(a) * 23, z = Math.sin(a) * 19.5; if (z < 9 || Math.abs(x) > 5) m.ball(i % 3 ? SCRUB : PINE, 1.1 + next() * 1.1, x, 6.4, z, [1.2, 0.7, 1]); }
  return m.build();
}

export default { name: 'Far de Formentor', place: 'Mallorca', lat: 39.9596, lon: 3.2104, turn: 40, keep: 30, ground: { base: 34, beds: [{ line: [[0, 5, -4], [0, 4, 30]], flat: 20, skirt: 26, dry: 'scrub' }] }, build } satisfies Landmark;
