import type { BufferGeometry } from 'three';
import type { Landmark } from './landmark.ts';
import { random, spread, stairs, Stage } from './parts.ts';

const STONE = '#f0d9a8', PALE = '#fff0c8', SHADE = '#c9a27a', DARK = '#51476b', LAWN = '#a9bf68', LEAF = '#5c9850';

/** El Castillo at 1 unit to 1.2 m: nine terraces, four stairs, the temple on top. */
function castillo(m: Stage): void {
  const wide = 46, high = 20, n = 9;
  for (let i = 0; i < n; i++) {
    const w = wide - i * 3.35, y = (i * high) / n, h = high / n;
    m.taper(SHADE, w, w, w - 0.9, w - 0.9, h, 0, y, 0).box(STONE, w - 0.5, 0.55, w - 0.5, 0, y + h - 0.5, 0);
    for (let k = 0; k < 4; k++) m.at(0, 0, 0, (k * Math.PI) / 2, () => {
      // Sunk panels either side of the stair, fewer as the terrace shortens.
      const side = w / 2 - 6, c = Math.max(2, Math.round(side / 2.4));
      for (const s of [-1, 1]) for (const x of spread(c, side - side / c)) m.box(PALE, (side / c) * 0.62, h * 0.52, 0.5, s * (5.3 + side / 2) + x, y + 0.35, w / 2 - 0.55, { x: -0.18 });
    });
  }
  for (let k = 0; k < 4; k++) m.at(0, 0, 0, (k * Math.PI) / 2, () => {
    stairs(m, PALE, 7, high, 16.4, 34, 0, 0.1, -wide / 2 - 5.2);
    for (const x of [-4.1, 4.1]) {
      m.beam(STONE, [x, -0.4, -wide / 2 - 5.6], [x, high - 0.4, -wide / 2 + 11.4], 1.5);
      if (k === 0) m.box(PALE, 1.8, 2, 3.4, x, 0, -wide / 2 - 8).taper(PALE, 1.8, 3, 1.4, 1.4, 1.3, x, 2, -wide / 2 - 7.6).box(DARK, 1.9, 0.35, 1.8, x, 0.95, -wide / 2 - 9);
    }
  });
  m.box(STONE, 17.2, 0.8, 17.2, 0, high - 0.1, 0).box(STONE, 12.6, 5.4, 11, 0, high + 0.6, 0).box(PALE, 13.4, 0.7, 11.8, 0, high + 3.6, 0).box(PALE, 13.4, 0.7, 11.8, 0, high + 5.6, 0);
  for (const x of spread(3, 4.4)) m.pane(DARK, 1.3, 3, x, high + 0.6, -5.5, Math.PI);
  for (const r of [0, Math.PI / 2, -Math.PI / 2]) m.at(0, 0, 0, r, () => m.pane(DARK, 1.7, 3, 0, high + 0.6, r ? 6.3 : 5.5));
}

function build(): BufferGeometry {
  const m = new Stage(), roll = random(3);
  m.taper('#c2ad7a', 150, 124, 144, 118, 6.6, 14, -6, -4).box(LAWN, 143, 0.5, 117, 14, 0.3, -4).box('#e6cf96', 9, 0.25, 34, 0, 0.72, -46).box('#e6cf96', 30, 0.25, 8, 42, 0.72, 0);
  m.at(0, 0.7, 0, 0, () => castillo(m));
  // The Temple of the Warriors and its thousand columns, east of the plaza.
  m.at(64, 0.7, -22, -Math.PI / 2, () => {
    for (let i = 0; i < 4; i++) m.taper(SHADE, 26 - i * 2.4, 24 - i * 2.4, 25 - i * 2.4, 23 - i * 2.4, 2, 0, i * 2, 6).box(PALE, 25.4 - i * 2.4, 0.4, 23.4 - i * 2.4, 0, i * 2 + 1.75, 6);
    stairs(m, PALE, 6, 8, 9, 14, 0, 0, -13);
    m.box(STONE, 14, 4.6, 11, 0, 8, 8).box(PALE, 14.8, 0.6, 11.8, 0, 11, 8).pane(DARK, 3.4, 2.8, 0, 8, 2.5, Math.PI);
    for (const x of [-1.2, 1.2]) m.box(PALE, 0.9, 4, 0.9, x, 8, 0).box(PALE, 0.9, 0.9, 1.9, x, 12, -0.4);
    for (let i = 0; i < 12; i++) for (let j = 0; j < 5; j++) if (roll() > 0.06) m.column(STONE, 0.62, 3 + roll() * 0.6, -14.3 + i * 2.6, 0, -10.5 - j * 2.7, 6, 0.6).box(PALE, 1.4, 0.4, 1.4, -14.3 + i * 2.6, 3.3, -10.5 - j * 2.7);
    for (let i = 0; i < 5; i++) for (let j = 0; j < 14; j++) if (roll() > 0.08) m.column(STONE, 0.62, 3 + roll() * 0.6, 17 + i * 2.6, 0, -12 + j * 2.8, 6, 0.6);
  });
  // The platform of Venus to the north and of the jaguars beside it.
  for (const [x, z, w] of [[0, -48, 11], [-26, -34, 9]] as const) {
    m.taper(STONE, w, w, w - 1, w - 1, 2.6, x, 0.6, z).box(PALE, w, 0.5, w, x, 3, z);
    for (let k = 0; k < 4; k++) m.at(x, 0.6, z, (k * Math.PI) / 2, () => stairs(m, PALE, w * 0.36, 2.7, 2.2, 5, 0, 0, -w / 2 - 1.6));
  }
  for (let i = 0; i < 44; i++) { const s = i % 4, t = roll() * 2 - 1, d = 0.86 + roll() * 0.1; m.tree(14 + (s < 2 ? t * 68 : (s === 2 ? 1 : -1) * 72 * d), 0.4, -4 + (s < 2 ? (s ? 1 : -1) * 58 * d : t * 55), 2 + roll() * 1.7, i % 3 ? LEAF : '#7fae52'); }
  return m.build();
}

export default { name: 'Chichén Itzá', place: 'Yucatán', lat: 20.6829, lon: -88.5686, turn: 21, keep: 82, build } satisfies Landmark;
