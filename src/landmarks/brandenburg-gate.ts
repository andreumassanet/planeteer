import type { BufferGeometry } from 'three';
import type { Landmark } from './landmark.ts';
import { around, spread, Stage } from './parts.ts';

const STONE = '#f0cf98', PALE = '#fde8bd', DARK = '#c99a70', COPPER = '#6fb39a', DEEP = '#4f8f80', GOLD = '#f3b53c', GLASS = '#46507a', PAVE = '#e2c79c', PATH = '#f1dcae', LAWN = '#86b056', ROOF = '#a3a39c';
const PI = Math.PI;

/** A fluted column on its base, standing on `y`. */
const column = (m: Stage, x: number, y: number, z: number, h: number, r: number): void => {
  m.post(PALE, r * 1.3, r * 1.2, h * 0.05, x, y, z, 12).column(PALE, r, h * 0.9, x, y + h * 0.05, z, 12, r * 0.82).box(PALE, r * 2.3, h * 0.05, r * 2.3, x, y + h * 0.95, z);
};
/** A horse at a canter toward -z. */
function horse(m: Stage, x: number, lift: number): void {
  m.at(x, lift, 0, 0, () => {
    m.ball(COPPER, 0.78, 0, 1.75, 0, [0.62, 0.72, 1.35]).beam(COPPER, [0, 1.9, -0.7], [0, 3, -1.35], 0.52).beam(COPPER, [0, 3.05, -1.2], [0, 2.7, -1.95], 0.36).beam(DEEP, [0, 2.1, -0.5], [0, 3.15, -1.1], 0.24);
    for (const s of [-0.28, 0.28]) m.beam(COPPER, [s, 1.4, 0.8], [s, 0, 0.6 + s], 0.24).beam(COPPER, [s, 1.5, -0.7], [s, 0.95 - s, -1.5], 0.22).beam(COPPER, [s, 0.95 - s, -1.5], [s, 0.2 - s, -1.3], 0.18);
    m.beam(DEEP, [0, 2, 0.95], [0, 1, 1.6], 0.24);
  });
}
function gate(m: Stage): void {
  // Six columns a side, a wall behind each pair, five ways through; the middle one is wider.
  const xs = [-13.2, -8.4, -3.3, 3.3, 8.4, 13.2];
  m.box(PALE, 31, 0.6, 8.6, 0, 0, 0);
  m.lit(() => {
    for (const x of xs) { for (const z of [-3.1, 3.1]) column(m, x, 0.6, z, 6.9, 0.84); }
  }, 0.5);
  m.lit(() => { for (const x of xs) m.box(STONE, 1.1, 6.9, 5, x, 0.6, 0).box(PALE, 1.35, 1.2, 5.1, x, 0.6, 0); }, 0.16);
  m.box(DARK, 28, 0.35, 6, 0, 7.15, 0).box(STONE, 29.4, 1.2, 8.2, 0, 7.5, 0);
  for (const s of [-1, 1]) {
    for (const x of spread(24, 28)) m.box(DARK, 0.42, 0.75, 0.3, x, 8.75, s * 4.1);
    for (const x of spread(12, 26)) m.box(PALE, 0.9, 0.7, 0.24, x, 8.78, s * 4.12);
  }
  m.box(STONE, 29.2, 0.95, 8, 0, 8.7, 0).box(PALE, 30.6, 0.45, 9.2, 0, 9.6, 0);
  // The attic steps up to the chariot.
  m.box(STONE, 22, 0.7, 7.4, 0, 10, 0).box(STONE, 19, 0.7, 6.8, 0, 10.65, 0).box(PALE, 13.2, 2, 6.2, 0, 10.6, 0).box(PALE, 14, 0.35, 7, 0, 12.5, 0);
  for (const s of [-1, 1]) { m.pane(DARK, 11.2, 1.2, 0, 11.05, s * 3.1, s > 0 ? 0 : PI, 'flat', 0.14); for (const x of spread(11, 10)) m.pane(PALE, 0.5, 0.8 + (x % 2 ? 0.2 : 0), x, 11.05, s * 3.2, s > 0 ? 0 : PI, 'round', 0.2, 4); }
  m.box(STONE, 7, 0.7, 4.8, 0, 12.7, 0);
  m.lit(() => m.at(0, 13.3, -0.4, 0, () => {
    for (const [x, y] of [[-2.1, 0.1], [-0.72, 0.25], [0.72, 0.25], [2.1, 0.1]] as const) horse(m, x, y);
    m.box(DEEP, 1.8, 0.4, 1.6, 0, 0.9, 2.2).lathe(COPPER, [[1, 0], [1.15, 1.3]], 0, 1, 2.2, 10).box(DEEP, 3.4, 0.24, 0.24, 0, 0.75, 2.3);
    for (const s of [-1, 1]) m.post(COPPER, 0.85, 0.85, 0.26, s * 1.45, 0.85, 2.3, 12, { z: PI / 2 });
    m.lathe(COPPER, [[0.62, 0], [0.5, 1.2], [0.34, 1.9], [0.46, 2.4], [0.16, 2.9], [0.28, 3.2], [0, 3.6]], 0, 1.2, 2.2, 10);
    for (const s of [-1, 1]) m.hip(COPPER, 2.3, 0.3, 1.3, 1, s * 1.1, 3.1, 2.7, { z: s * 0.95, x: 0.3 });
    m.beam(COPPER, [0.3, 3.5, 2.1], [0.8, 3.3, 1.2], 0.24).beam(GOLD, [0.8, 1.4, 1.2], [0.8, 6.2, 1.2], 0.16);
    for (const a of around(8)) m.beam(GOLD, [0.8 + Math.cos(a) * 0.62, 5.5 + Math.sin(a) * 0.62, 1.2], [0.8 + Math.cos(a + PI / 4) * 0.62, 5.5 + Math.sin(a + PI / 4) * 0.62, 1.2], 0.18);
    m.box(DEEP, 0.24, 0.85, 0.18, 0.8, 5, 1.2).box(DEEP, 0.75, 0.24, 0.18, 0.8, 5.5, 1.2).hip(GOLD, 1.5, 0.55, 0.3, 0.5, 0.8, 6.2, 1.2);
  }), 0.3);
}
/** The temple-fronted lodges that step forward on either hand. */
function lodge(m: Stage): void {
  m.box(PALE, 9, 0.6, 13, 0, 0, 0).box(STONE, 5.6, 5.2, 11, 0, 0.6, 0);
  m.lit(() => { for (const s of [-1, 1]) { for (const z of spread(6, 11.4)) column(m, s * 3.6, 0.6, z, 5, 0.5); for (const x of [-1.2, 1.2]) column(m, x, 0.6, s * 5.7, 5, 0.5); } }, 0.4);
  m.box(STONE, 8.4, 0.9, 12.6, 0, 5.6, 0).box(PALE, 9, 0.35, 13.2, 0, 6.5, 0).gable(ROOF, 13, 1.7, 8.8, 0, 6.8, 0, { y: PI / 2 });
  for (const s of [-1, 1]) m.gable(PALE, 0.4, 1.8, 8.8, 0, 6.8, s * 6.5, { y: PI / 2 }).window(GLASS, 1.2, 2.8, 0, 0.6, s * 5.5, s > 0 ? 0 : PI, 'flat');
}

/** The gate looks east down Unter den Linden, at -z. */
function build(): BufferGeometry {
  const m = new Stage();
  m.box(PAVE, 104, 7, 92, 0, -6.4, 0).box(PATH, 13, 0.3, 92.4, 0, 0.55, 0);
  for (let i = 0; i < 6; i++) m.box(PATH, 104.3, 0.25, 0.8, 0, 0.5, -42 + i * 7);
  for (const s of [-1, 1]) { m.box(PALE, 24, 0.8, 19, s * 27, 0.5, -30).box(LAWN, 22.6, 0.4, 17.6, s * 27, 1, -30).post(PALE, 4.6, 4.6, 1, s * 27, 1, -30, 16).post('#5fb0c4', 4, 4, 0.4, s * 27, 1.8, -30, 16).lathe('#e4f6f0', [[1.6, 0], [1.1, 2], [0, 3.6]], s * 27, 2, -30, 8); }
  m.at(0, 0.7, 4, 0, () => { gate(m); for (const s of [-1, 1]) { m.at(s * 21.4, 0, -1.6, 0, () => lodge(m)); m.box(STONE, 3.4, 5, 5, s * 16.8, 0, 0.6).box(PALE, 3.6, 0.5, 5.6, s * 16.8, 5, 0.6); } }, 1.82);
  for (const s of [-1, 1]) { for (const x of [14, 22, 30, 38, 46]) m.tree(s * x, 0.4, 33 + (x % 4), 3.3, x % 4 ? '#4f8a50' : '#639f56'); for (const x of [18, 28, 38, 47]) m.tree(s * x, 0.4, 41, 3.5); for (const z of [-40, -24, 24]) m.post('#5f5a78', 0.24, 0.18, 6, s * 10, 0.5, z, 6).lit(() => m.ball('#ffe9b8', 0.7, s * 10, 6.9, z)); }
  return m.build();
}

export default { name: 'Brandenburg Gate', place: 'Berlin', lat: 52.51627, lon: 13.3777, turn: 84, keep: 62, lift: 1, build } satisfies Landmark;
