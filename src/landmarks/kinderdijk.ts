import type { BufferGeometry } from 'three';
import type { Landmark } from './landmark.ts';
import { around, ramp, random, spread, Stage } from './parts.ts';

const THATCH = '#b98a62', DARK = '#96694f', BRICK = '#cf6a48', WHITE = '#fff0d2', SAIL = '#f7dfb0', GLASS = '#46507a', GREEN = '#3f7f64', WATER = '#74b7b6', LIGHT = '#b4dccb', GRASS = '#88a868', REED = '#c9b562', PATH = '#e6cf9c', TILE = '#dd7350', RED = '#d8492f';
const PI = Math.PI;

/** A polder mill, its sails at -z before `yaw`: thatched octagon or round brick. */
function mill(m: Stage, x: number, z: number, yaw: number, spin: number, brick: boolean, s: number, cloth: string): void {
  m.at(x, 0.6, z, yaw, () => {
    m.taper(GRASS, 17, 17, 12, 12, 2.4, 0, -1.4, 0);
    if (brick) m.post(BRICK, 4.9, 3.1, 15.6, 0, 0.8, 0, 18).post(WHITE, 5, 4.9, 0.8, 0, 0.9, 0, 18).post(WHITE, 3.35, 3.35, 0.5, 0, 15.8, 0, 18);
    else {
      m.post(BRICK, 5, 4.7, 3.4, 0, 0.8, 0, 8, { y: PI / 8 }).post(WHITE, 5, 5, 0.5, 0, 4, 0, 8, { y: PI / 8 });
      m.lathe(THATCH, [[5, 4.4], [4.2, 8], [3.5, 12], [3.2, 16.2]], 0, 0, 0, 8, { y: PI / 8 }).post(DARK, 3.45, 3.45, 0.5, 0, 16, 0, 8, { y: PI / 8 });
    }
    for (const a of [0, PI / 2, PI, -PI / 2]) { m.window(GLASS, 1.1, 1.5, Math.sin(a) * 4.55, 1.8, Math.cos(a) * 4.55, a, 'flat', WHITE); m.window(GLASS, 0.9, 1.2, Math.sin(a) * (brick ? 4 : 3.95), 8.4, Math.cos(a) * (brick ? 4 : 3.95), a, 'flat', WHITE); }
    m.pane(GREEN, 1.7, 3, 4.6, 0.8, 1.4, PI / 2, 'flat', 0.7);
    // The cap, tail pole and winch behind.
    m.hip(DARK, 7.4, 3.6, 6, 5.2, 0, 16.4, 0.2, { y: PI / 2 }).box(WHITE, 4.4, 1.2, 0.4, 0, 16.7, -3.7).pane(GREEN, 3.4, 2, 0, 17.4, -3.3, PI, 'round', 0.5);
    for (const e of [-1, 1]) m.beam(WHITE, [e * 3, 17, 2], [0, 2, 9.4], 0.36); m.beam(WHITE, [0, 18, 3.6], [0, 1.8, 9.8], 0.5).beam(WHITE, [-2.6, 9.6, 6], [2.6, 9.6, 6], 0.3);
    // Four sails, a cloth on half of each lattice.
    m.post(DARK, 0.5, 0.5, 3, 0, 18, -5.6, 8, { x: PI / 2 }).ball(RED, 0.85, 0, 18, -5.8);
    for (let k = 0; k < 4; k++) m.at(0, 18, -5.2, { z: spin + (k * PI) / 2 }, () => {
      m.beam(DARK, [0, 0, 0], [0, 14.6, 0], 0.5);
      for (const e of [0, 1.05, 2.1]) m.beam(WHITE, [e, 2.4, 0.1], [e, 14.4, 0.1], 0.2); for (let i = 0; i < 9; i++) m.beam(WHITE, [-0.7, 2.6 + i * 1.46, 0.1], [2.1, 2.6 + i * 1.46, 0.1], 0.2);
      m.box(cloth, 1.9, 9.4, 0.16, 1.1, 4.6, 0.32).box(WHITE, 0.8, 11.6, 0.16, -0.5, 2.6, 0.1);
    });
  }, s);
}
/** A mill keeper's cottage. */
function cottage(m: Stage, x: number, z: number, yaw: number): void {
  m.at(x, 0.6, z, yaw, () => { m.box(BRICK, 8, 3.4, 5.2).hip(TILE, 8.6, 3.4, 6, 8.4, 0, 3.4, 0).box(BRICK, 0.9, 2.4, 0.9, 2.6, 5.4, 0); for (const s of [-1, 1]) { m.gable(BRICK, 0.4, 3, 5, s * 3.9, 3.4, 0); for (const u of [-2.4, 0, 2.4]) m.window(GLASS, 1, 1.6, u, 1, s * 2.6, s > 0 ? 0 : PI, 'flat', WHITE); } });
}

/** Two rows of mills across the boezem, the wind in all their sails alike. */
function build(): BufferGeometry {
  const m = new Stage(), next = random(23);
  m.box(GRASS, 212, 7, 78, 0, -6.6, 0).box(WATER, 212.4, 0.5, 17, 0, 0.2, 0).box(LIGHT, 212.6, 0.4, 3, 0, 0.42, -5.4).box(WATER, 212.4, 0.5, 6, 0, 0.2, 31).box(PATH, 212.2, 0.5, 3.4, 0, 0.4, 13.4);
  for (const [i, x] of [-82, -41, 0, 41, 82].entries()) mill(m, x, -19.5, -0.5, 0.35 + i * 0.27, false, 1.22, i === 1 ? RED : SAIL);
  for (const [i, x] of [-62, -21, 24, 66].entries()) mill(m, x, 22.6, -0.5, 0.6 + i * 0.31, true, 1.1, i === 2 ? RED : SAIL);
  for (const x of [-60, 20, 62]) cottage(m, x, -24, 0.1); cottage(m, -84, 24, PI / 2);
  // Reeds along both banks, little jetties, boats and willows.
  for (let i = 0; i < 150; i++) { const x = (next() - 0.5) * 208, s = next() < 0.5 ? -1 : 1; m.spire(i % 3 ? REED : '#9fae58', 0.75, 2 + next() * 1.6, x, 0.2, s * (8 + next() * 1), 4); }
  for (const x of [-70, -30, 11, 52]) m.box(DARK, 1.6, 0.4, 5, x, 1.1, -8.4).at(x + 4, 0.7, -6, 0.2, () => m.hip(TILE, 5, 0.9, 1.7, 3.4, 0, 1, 0, { x: PI }).box(WHITE, 3, 0.25, 1.2, 0, 0.7, 0));
  for (let i = 0; i < 22; i++) { const x = (next() - 0.5) * 200, s = i % 2 ? 36 : -36; m.tree(x, 0.4, s, 2.2 + next(), i % 3 ? '#6f9f56' : '#4f8a50'); }
  // The white drawbridge over the canal.
  m.at(-103, 0, 0, 0, () => { m.box(PATH, 4, 0.6, 20, 0, 2.2, 0); for (const s of [-1, 1]) m.at(0, 0, 0, (s * PI) / 2, () => ramp(m, [[9.9, 2.8], [21, 0.3]], 4.6, BRICK, WHITE, PATH, DARK)); for (const z of [-3.4, 3.4]) m.box(DARK, 4.4, 3.4, 1, 0, -0.6, z); for (const e of [-1.9, 1.9]) m.box(WHITE, 0.6, 9, 0.6, e, 2.4, 3.6).beam(WHITE, [e, 11.4, 8.6], [e, 10.6, -4], 0.55).beam(WHITE, [e, 10.8, -3.6], [e, 2.9, -3.6], 0.2).box(WHITE, 0.3, 1.2, 20, e, 2.8, 0); m.box(WHITE, 4.6, 0.7, 0.7, 0, 10.8, 3.6).box(WHITE, 4.4, 1, 1.4, 0, 10.8, 8.4); });
  for (const a of around(5)) m.ball('#fff8e6', 0.55, 30 + Math.cos(a) * 5, 1, Math.sin(a) * 3, [1.4, 0.8, 0.8]);
  for (const x of spread(6, 180)) m.box('#fff8e6', 1.7, 1, 0.9, x + 9, 1.2, -32 + (x % 3)).box('#6d5668', 0.6, 0.7, 0.7, x + 10, 1.7, -32 + (x % 3));
  return m.build();
}

export default { name: 'Kinderdijk', place: 'South Holland', lat: 51.8803, lon: 4.6475, turn: 50, keep: 104, lift: 1.4, build } satisfies Landmark;
