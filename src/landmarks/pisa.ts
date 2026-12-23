import type { BufferGeometry } from 'three';
import type { Landmark } from './landmark.ts';
import { around, spread, Stage } from './parts.ts';

const MARBLE = '#fff0d0', STONE = '#f1d4a4', BAND = '#c9b7a0', GLASS = '#4a5580', LEAD = '#b3bfb4', TILE = '#dd7a4c', GOLD = '#f3b53c', LAWN = '#86b056', PATH = '#ecd6a6', WALL = '#d99a68';
const PI = Math.PI;

/** A ring of little columns under an arcaded wall, at `r`. */
function loggia(m: Stage, r: number, y: number, h: number, n: number): void {
  const pitch = ((r + 0.1) * 2 * PI) / n;
  for (const a of around(n)) m.at(Math.cos(a) * r, y, Math.sin(a) * r, PI / 2 - a, () => {
    m.arcade(MARBLE, 1, pitch + 0.04, h - 0.4, pitch * 0.62, h * 0.8, 0.5, 0, 0, 0, 0, 'round', 5).column(MARBLE, 0.24, h * 0.55, pitch / 2, 0, 0.12, 6);
  });
  m.post(MARBLE, r + 0.35, r + 0.35, 0.5, 0, y + h - 0.45, 0, 30);
}
function tower(m: Stage): void {
  m.post(PATH, 7, 7, 1, 0, -0.9, 0, 24).post(MARBLE, 5, 4.9, 6, 0, -0.6, 0, 30);
  for (const a of around(15)) m.pane(STONE, 1.5, 4.4, Math.cos(a) * 4.88, 0.4, Math.sin(a) * 4.88, PI / 2 - a, 'round', 0.25, 5).column(MARBLE, 0.3, 4.6, Math.cos(a + PI / 15) * 5.1, 0, Math.sin(a + PI / 15) * 5.1, 6);
  m.post(MARBLE, 5.4, 5.4, 0.5, 0, 5.1, 0, 30);
  m.lit(() => m.post(STONE, 3.75, 3.7, 21, 0, 5.2, 0, 24), 0.45);
  for (let i = 0; i < 6; i++) loggia(m, 4.75, 5.6 + i * 3.4, 3.4, 26);
  m.post(MARBLE, 5.2, 5.2, 0.5, 0, 25.9, 0, 30).post(STONE, 3.6, 3.5, 4, 0, 26.2, 0, 20).post(MARBLE, 3.9, 3.9, 0.5, 0, 30, 0, 20).post(LEAD, 3.3, 3.1, 0.6, 0, 30.4, 0, 20);
  for (const a of around(8)) m.window(GLASS, 1.2, 2.6, Math.cos(a) * 3.45, 26.7, Math.sin(a) * 3.45, PI / 2 - a, 'round', MARBLE);
  m.post(MARBLE, 0.12, 0.08, 3.6, 0, 31, 0, 4).box('#d8492f', 1.9, 1.1, 0.12, 1, 33.2, 0);
}
/** The cathedral, its front to -x. */
function duomo(m: Stage): void {
  m.box(PATH, 60, 1, 30, 0, -0.5, 0);
  const wall = (w: number, h: number, d: number, x: number, y: number, z: number): void => { m.box(MARBLE, w, h, d, x, y, z); for (let k = 1; k < 4; k++) m.box(BAND, w + 0.2, h * 0.05, d + 0.2, x, y + (h * k) / 4, z); };
  wall(50, 9, 17, 0, 0.4, 0); m.hip(LEAD, 50, 2.6, 17.6, 50, 0, 9.4, 0); wall(50, 6, 8, 0, 11, 0); m.gable(LEAD, 51, 2.8, 9, 0, 17, 0);
  wall(10, 14, 36, 10, 0.4, 0); m.gable(LEAD, 37, 3, 11, 10, 14.4, 0, { y: PI / 2 });
  m.post(MARBLE, 4.4, 4.4, 13, 25, 0.4, 0, 16).spire(LEAD, 4.8, 3, 25, 13.4, 0, 16);
  for (const s of [-1, 1]) {
    m.post(MARBLE, 3.6, 3.6, 10.6, 10, 0.4, s * 18, 14).spire(LEAD, 4, 2.4, 10, 11, s * 18, 14);
    for (const x of spread(18, 47)) if (Math.abs(x - 10) > 5.2) m.pane(STONE, 1.9, 5.6, x, 1, s * 8.5, s > 0 ? 0 : PI, 'round', 0.3, 4).box(MARBLE, 0.5, 8.4, 0.5, x + 1.38, 0.4, s * 8.6);
    for (const x of spread(16, 46)) if (Math.abs(x - 10) > 5.2) m.window(GLASS, 0.9, 2.4, x, 12.6, s * 4, s > 0 ? 0 : PI, 'round', MARBLE);
  }
  for (const a of around(14)) if (Math.cos(a) > 0) for (const y of [1, 7.4]) m.window(GLASS, 1, 3.4, 25 + Math.cos(a) * 4.4, y, Math.sin(a) * 4.4, PI / 2 - a, 'round', STONE);
  m.post(MARBLE, 5.6, 5.4, 4, 10, 15.6, 0, 12).at(10, 19.4, 0, 0, () => m.dome(LEAD, 5.3, 7.6, 0, 0, 0, 18).post(MARBLE, 0.8, 0.7, 1.6, 0, 7.3, 0, 8).spire(LEAD, 0.9, 1.4, 0, 8.9, 0, 8).ball(GOLD, 0.35, 0, 10.5, 0), [1, 1, 1.25]);
  // The front: blind arches, then four open galleries stepping in to the gable.
  m.at(-25, 0.4, 0, -PI / 2, () => {
    m.box(MARBLE, 17.6, 9.4, 1.4, 0, 0, 0.2).box(MARBLE, 9, 17.6, 1.4, 0, 0, 0.2).gable(MARBLE, 1.4, 3.2, 9.6, 0, 17.4, 0.2, { y: PI / 2 });
    for (const x of spread(7, 15)) m.pane(STONE, 1.8, 6.6, x, 0.4, 0.9, 0, 'round', 0.25, 5);
    for (const x of [-5, 0, 5]) m.window(TILE, 1.5, 4, x, 0.4, 1, 0, 'round');
    for (const [y, w, n] of [[8.2, 17, 15], [11.2, 9.4, 8], [14.2, 9, 8]] as const) { m.box(STONE, w, 2.7, 0.8, 0, y, 0.6); m.arcade(MARBLE, n, w / n, 2.6, (w / n) * 0.66, 2.1, 0.4, 0, y, 1.9, 0, 'round', 4).box(MARBLE, w + 0.6, 0.4, 2, 0, y + 2.55, 1); }
  });
}
function baptistery(m: Stage): void {
  m.post(PATH, 12, 12, 1, 0, -0.9, 0, 32).post(MARBLE, 9.1, 9, 9, 0, 0, 0, 40).post(MARBLE, 9.5, 9.5, 0.6, 0, 8.6, 0, 40);
  for (const a of around(20)) m.pane(STONE, 2, 6.6, Math.cos(a) * 9, 0.8, Math.sin(a) * 9, PI / 2 - a, 'round', 0.25, 5).box(MARBLE, 0.5, 8.6, 0.5, Math.cos(a + PI / 20) * 9.15, 0, Math.sin(a + PI / 20) * 9.15, { y: -a });
  for (const a of around(4)) m.window(TILE, 1.7, 4.4, Math.cos(a) * 9.1, 0.4, Math.sin(a) * 9.1, PI / 2 - a, 'round', BAND);
  m.post(STONE, 8, 8, 5, 0, 9, 0, 30);
  for (const a of around(30)) { m.at(Math.cos(a) * 9.1, 9.1, Math.sin(a) * 9.1, PI / 2 - a, () => m.arcade(MARBLE, 1, 1.94, 3.2, 1.2, 2.6, 0.5, 0, 0, 0, 0, 'round', 4)); if (Math.round(a / (PI / 15)) % 2) m.gable(MARBLE, 0.5, 2.4, 2.4, Math.cos(a) * 9, 12.4, Math.sin(a) * 9, { y: -a }).spire(MARBLE, 0.36, 2.6, Math.cos(a + 0.1) * 9.1, 12.4, Math.sin(a + 0.1) * 9.1, 4); }
  m.post(MARBLE, 8.2, 8, 4.6, 0, 14, 0, 30);
  for (const a of around(20)) m.window(GLASS, 1, 2.4, Math.cos(a) * 8, 15, Math.sin(a) * 8, PI / 2 - a, 'round', STONE);
  m.dome(TILE, 8.4, 8.4, 0, 18.4, 0, 24, 6);
  m.spire(LEAD, 4.6, 7.6, 0, 24.6, 0, 12).post(MARBLE, 0.6, 0.6, 1, 0, 31.6, 0, 8).ball(GOLD, 0.6, 0, 33, 0);
}

function build(): BufferGeometry {
  const m = new Stage();
  m.box(LAWN, 158, 8, 62, 2, -7.4, 0).box(PATH, 154, 0.4, 3.4, 2, 0.4, 25).box(PATH, 3, 0.35, 48, -27.5, 0.4, 1);
  m.at(-58, 0.8, 0, 0, () => baptistery(m), 1.3); m.at(8, 0.8, 0, 0, () => duomo(m), 1.15);
  // The tower stands off the apse and leans a little east of south.
  m.at(63, 0.6, 9, { y: -0.35, x: 0.1 }, () => tower(m), 1.35);
  // The old city wall behind, and its gate.
  m.box(WALL, 158, 7, 1.8, 2, 0, -29).merlons(WALL, [-76, -29], [80, -29], 7, 1.7, 1.5, 1.6);
  for (const x of [-60, -20, 22, 62]) m.box(WALL, 6, 11, 5, x, 0, -29).hip(TILE, 6.6, 2.4, 5.6, 1, x, 11, -29);
  for (const x of [-72, -40, -34, 44, 74]) m.cypress(x, 0.5, -24, 9 + (x % 3));
  for (const x of [40, 47, 76]) m.tree(x, 0.5, -20, 2.8);
  return m.build();
}

export default { name: 'Piazza dei Miracoli', place: 'Pisa', lat: 43.72318, lon: 10.3954, turn: 0, keep: 86, build } satisfies Landmark;
