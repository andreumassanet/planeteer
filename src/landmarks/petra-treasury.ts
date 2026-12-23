import type { BufferGeometry } from 'three';
import type { Landmark } from './landmark.ts';
import { cut, oval, random, slab, spread, Stage } from './parts.ts';

const ROSE = '#ee9a72', PALE = '#ffc79a', DEEP = '#c9695a', WINE = '#a44f55', DARK = '#4f3252', SAND = '#f3c48c';

/** A column with base and leafy capital, its shaft r wide. */
function column(m: Stage, x: number, y: number, z: number, h: number, r: number): void {
  m.box(PALE, r * 2.8, 0.8, r * 2.8, x, y, z).column(ROSE, r, h - 2.6, x, y + 0.8, z, 12, r * 0.88);
  m.lathe(PALE, [[r * 0.9, 0], [r * 1.05, 0.5], [r * 1.05, 0.9], [r * 1.45, 1.6]], x, y + h - 1.9, z, 10).box(PALE, r * 3, 0.45, r * 3, x, y + h - 0.45, z);
}

/** The carved front, 27 wide and 41 high, its wall on z = 0. */
function facade(m: Stage): void {
  m.box(ROSE, 28, 2, 7, 0, -0.6, -2).box(PALE, 12, 0.7, 2.4, 0, 0, -6.4).box(PALE, 12, 0.7, 1.4, 0, 0.7, -6);
  for (const x of [-12, -8.2, -3.9, 3.9, 8.2, 12]) column(m, x, 1.4, Math.abs(x) < 9 ? -4 : -3.2, 15.4, 1.05);
  m.box(DARK, 15.4, 14.6, 0.6, 0, 1.4, 0.4).pane(DEEP, 6.4, 11.4, 0, 1.4, 0, Math.PI, 'flat', 0.4).pane(DARK, 4.4, 9.8, 0, 1.4, -0.3, Math.PI, 'flat', 0.4);
  for (const x of [-5.9, 5.9]) m.pane(DARK, 1.6, 6.4, x, 1.4, -0.1, Math.PI);
  for (const s of [-1, 1]) {
    m.box(DEEP, 3.4, 14, 1, s * 10.1, 1.4, -1.6).box(PALE, 2.4, 1, 1, s * 10.1, 1.6, -2.4);
    m.taper(PALE, 1.5, 1, 1.1, 0.8, 4, s * 10.1, 2.6, -2.4).ball(PALE, 0.6, s * 10.1, 7.2, -2.4);
  }
  // Entablature and the low pediment over the four middle columns.
  m.box(PALE, 27, 1.3, 5, 0, 16.8, -2.6).box(ROSE, 26.4, 1.6, 4.4, 0, 18, -2.4).box(PALE, 28, 0.8, 5.8, 0, 19.5, -2.8);
  for (const x of spread(18, 24.4)) m.box(DEEP, 0.7, 1, 0.5, x, 18.3, -4.7);
  m.add(cut([[-9.8, 0], [9.8, 0], [0, 3.4]], 4.6), ROSE, 0, 20.3, -2.8).add(cut([[-7.4, 0.5], [7.4, 0.5], [0, 2.9]], 4.9), DEEP, 0, 20.3, -2.85);
  for (const s of [-1, 1]) m.beam(PALE, [s * 10.2, 20.5, -2.8], [0, 24, -2.8], 0.9).box(PALE, 0.9, 1.6, 5, s * 10.4, 20.3, -2.8);
  // The upper floor: a round shrine between the halves of a broken pediment.
  m.box(ROSE, 27, 3.6, 3.6, 0, 20.3, -1.4).box(PALE, 27.4, 0.6, 4, 0, 23.6, -1.6);
  for (const s of [-1, 1]) {
    m.box(DEEP, 7.4, 9.4, 1, s * 9.4, 24, -0.4);
    for (const x of [6.4, 12.2]) column(m, s * x, 24.2, -2, 9.2, 0.85);
    m.box(PALE, 7.8, 1.6, 4, s * 9.4, 33.4, -1.7).box(ROSE, 8.4, 0.6, 4.6, s * 9.4, 35, -1.9);
    m.add(cut([[-4.2 * s, 0], [4.2 * s, 0], [-4.2 * s, 3]], 4), ROSE, s * 9.4, 35.5, -1.8).beam(PALE, [s * 13.7, 35.6, -1.9], [s * 5.2, 38.7, -1.9], 0.9);
    m.taper(PALE, 1.6, 1, 1.1, 0.8, 4.4, s * 9.4, 24.4, -1.4).ball(PALE, 0.65, s * 9.4, 29.4, -1.4);
  }
  m.box(DARK, 10, 11, 0.8, 0, 24, 0.3);
  m.post(DEEP, 2.5, 2.5, 9.4, 0, 24.2, -1.8, 16).box(PALE, 1.5, 4.6, 0.7, 0, 25.4, -4.2);
  for (const a of [-1.25, -0.45, 0.45, 1.25]) column(m, Math.sin(a) * 3.3, 24.2, -1.8 - Math.cos(a) * 3.3, 9.2, 0.72);
  m.post(PALE, 4.5, 4.5, 1.5, 0, 33.4, -1.8, 20).post(ROSE, 4.9, 4.9, 0.6, 0, 34.9, -1.8, 20);
  m.lathe(DEEP, [[4.6, 0], [2.6, 1.7], [1, 3.4]], 0, 35.5, -1.8, 20).lathe(PALE, [[1.2, 0], [1, 0.4], [0.6, 0.7], [1.5, 1.9], [1.5, 2.5], [0.7, 3.3], [0.9, 3.6], [0, 4.2]], 0, 38.7, -1.8, 14);
}

function build(): BufferGeometry {
  const m = new Stage(), roll = random(8);
  m.at(0, 0, 0, 0, () => facade(m));
  // The niche: a smooth back, cheeks either side, and a lintel of raw rock.
  m.box(ROSE, 40, 47, 12, 0, -2, 6.6);
  for (const s of [-1, 1]) m.box(DEEP, 5, 48, 13, s * 17, -2, -0.6).crag(ROSE, oval(13, 17, 21, 0.1, 5 + s), [[-14, 1.14], [6, 1.04], [16, 1.02], [27, 0.94], [40, 0.96], [52, 0.78], [57 + s * 3, 0.6]], 2.2, 6 + s, s * 35, 0, 4);
  m.crag(DEEP, oval(15, 36, 15, 0.08, 9), [[-10, 1.1], [30, 1.05], [48, 1], [58, 0.84], [64, 0.55]], 2, 4, 0, 0, 24);
  m.crag(PALE, oval(12, 21, 9, 0.08, 7), [[43.5, 0.98], [47, 1.08], [54, 0.95], [60, 0.6]], 1.4, 5, 0, 0, 5);
  // Bands of darker strata swell out of the cliffs.
  for (const s of [-1, 1]) for (const [y, k, c] of [[11, 1.08, WINE], [23, 1.03, PALE], [35, 1.02, WINE], [46, 0.93, PALE]] as const) m.crag(c, oval(13, 17, 21, 0.1, 5 + s), [[y, k - 0.04], [y + 1, k], [y + 2.4, k], [y + 3.2, k - 0.05]], 0.5, 6 + s, s * 35, 0, 4);
  m.add(slab(oval(18, 34, 20, 0.08, 2), 7), SAND, 0, -6.2, -20);
  for (let i = 0; i < 26; i++) { const s = roll() > 0.5 ? 1 : -1, r = 0.7 + roll() * 2; m.crag(i % 2 ? ROSE : DEEP, oval(7, r, r, 0.2, i), [[-1, 1.1], [r * 0.6, 1], [r * 1.1, 0.5]], 0.3, i, s * (13 + roll() * 17), 0.8, -10 - roll() * 24); }
  for (const [x, z] of [[-20, -26], [-23, -22], [21, -30], [25, -24], [17, -34]] as const) m.tree(x, 0.7, z, 1.5, '#7d9a52');
  return m.build();
}

export default { name: 'The Treasury', place: 'Petra', lat: 30.3222, lon: 35.4515, turn: 72, keep: 58, ground: { base: 236, beds: [{ line: [[-150, 40, 74], [-84, 52, 52], [0, 58, 50], [84, 54, 52], [150, 44, 80]], flat: 20, skirt: 32 }, { line: [[-30, -0.4, -26], [30, -0.4, -26]], flat: 16, skirt: 34 }] }, build } satisfies Landmark;
