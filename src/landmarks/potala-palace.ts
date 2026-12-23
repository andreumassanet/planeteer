import type { BufferGeometry } from 'three';
import type { Landmark } from './landmark.ts';
import { cut, eaves, oval, panes, random, Stage } from './parts.ts';

const WHITE = '#fff4e0', RED = '#b8473f', BAND = '#7c3444', DARK = '#453a5e', CURTAIN = '#f4e3c6', GOLD = '#ffbf3c', ROWS = '#ffdb7a', ROCK = '#bf9d7f', LAWN = '#93b662', PAVE = '#ecd2a0', LEAF = '#5c9b55';

/** A block with battered walls: black-framed windows under white curtains, a dark band of willow under the roof. */
function ward(m: Stage, x: number, y: number, z: number, w: number, d: number, h: number, colour = WHITE, rows = Math.floor((h - 5) / 4.4), front = true): void {
  const lean = h * 0.07;
  m.at(x, y, z, 0, () => {
    m.taper(colour, w + lean * 2, d + lean * 2, w, d, h, 0, 0, 0).box(colour === RED ? BAND : RED, w + 0.5, 2.2, d + 0.5, 0, h - 2.6, 0).box(WHITE, w + 0.9, 0.5, d + 0.9, 0, h - 0.5, 0).box(WHITE, w + 0.9, 0.35, d + 0.9, 0, h - 3, 0).box(PAVE, w - 1.6, 0.3, d - 1.6, 0, h - 0.1, 0);
    for (const [wide, out, yaw] of [[w, d, Math.PI], [w, d, 0], [d, w, Math.PI / 2], [d, w, -Math.PI / 2]] as const) if (front || yaw !== Math.PI) m.at(0, 0, 0, yaw, () => {
      const n = Math.max(1, Math.floor((wide - 1) / 4));
      for (let r = 0; r < rows; r++) {
        const v = h - 6.6 - r * 4.4, wall = out / 2 + lean * (1 - v / h), pitch = n > 1 ? (wide - 4) / (n - 1) : 1;
        panes(m, DARK, [n, 1, pitch, 1, 1.9, 2.7], 0, v - 0.2, wall + 0.18, 0, 0.3); panes(m, CURTAIN, [n, 1, pitch, 1, 2.3, 0.8], 0, v + 2, wall + 0.34, 0, 0);
      }
    });
  });
}
/** A round bastion at an end of the palace. */
function bastion(m: Stage, x: number, y: number, z: number, r: number, h: number): void {
  m.post(WHITE, r * 1.12, r, h, x, y, z, 20).post(RED, r + 0.3, r + 0.3, 2.2, x, y + h - 2.6, z, 20).post(WHITE, r + 0.5, r + 0.5, 0.5, x, y + h - 0.4, z, 20);
  for (const a of [2, 2.5, 3.1, 3.7, 4.3]) for (let v = y + 5; v < y + h - 5; v += 4.6) m.pane(DARK, 1.3, 2.2, x + Math.sin(a) * r * 1.03, v, z + Math.cos(a) * r * 1.03, a, 'flat', 0.35);
}
/** A gilded roof on its red lantern. */
function gilt(m: Stage, x: number, y: number, z: number, w: number, d: number): void {
  m.box(BAND, w * 0.8, 2.4, d * 0.8, x, y, z).lit(() => eaves(m, GOLD, ROWS, w + 1.6, d + 1.6, d * 0.42, x, y + 2.4, z, { ridge: [w * 0.55, 0.2], flare: 0.7, ribs: 14 }, ROWS), 0.4);
  for (const s of [-1, 0, 1]) m.lathe(GOLD, [[0.5, 0], [0.25, 0.5], [0.5, 0.9], [0, 2]], x + s * w * 0.26, y + 2.2 + d * 0.42, z, 7);
}
/** A walled ramp seen from the front, from one end to the other. */
function ramp(m: Stage, x0: number, y0: number, x1: number, y1: number, z: number): void {
  const l = Math.min(x0, x1) === x0 ? [[x0, -8], [x1, -8], [x1, y1], [x0, y0]] as const : [[x1, -8], [x0, -8], [x0, y0], [x1, y1]] as const;
  m.add(cut(l, 5), WHITE, 0, 0, z); m.beam(RED, [x0, y0 + 0.9, z - 2.3], [x1, y1 + 0.9, z - 2.3], 1.1).beam(WHITE, [x0, y0 + 1.6, z - 2.3], [x1, y1 + 1.6, z - 2.3], 0.8);
  const n = Math.round(Math.abs(x1 - x0) / 1.5); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; m.box(PAVE, 0.7, 0.5, 4, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z + 0.4); }
}

function build(): BufferGeometry {
  const m = new Stage(), roll = random(41), hill = oval(26, 88, 38, 0.06, 7);
  m.crag(ROCK, hill, [[-26, 1.32], [0, 1.12], [9, 0.98], [18, 0.86], [23, 0.76]], 2.2, 3, 0, 0, 4);
  m.crag(LAWN, hill, [[-20, 1.34], [-2, 1.17], [3, 1.1], [5, 1.02]], 1.2, 8, 0, 0, 4);
  // White wards climb the hill in front, from the east round to the west.
  ward(m, -66, 10, 2, 18, 20, 25); ward(m, -49, 12, 0, 21, 27, 33); ward(m, -29, 12, 0, 24, 31, 40);
  ward(m, 37, 11, 1, 26, 28, 32); ward(m, 58, 9, 3, 20, 22, 25); bastion(m, -77, 8, 2, 7.6, 22); bastion(m, 70, 6, 3, 7.4, 23);
  ward(m, 3, 8, -3, 44, 36, 22, WHITE, 3); ward(m, -12, 9, -17, 12, 12, 17); ward(m, 21, 9, -17, 14, 12, 16);
  // The Red Palace, thirteen floors to its roofs of gold.
  ward(m, 4, 28, 0, 39, 32, 32, RED, 5); m.at(4, 28, -16, 0, () => { m.box(CURTAIN, 8, 17, 0.6, 0, 7.4, -1.3).box(DARK, 6.6, 15, 0.8, 0, 8, -1.4); for (let i = 0; i < 4; i++) m.box(GOLD, 8, 0.5, 1.4, 0, 9.6 + i * 3.7, -1.6); });
  ward(m, 4, 58, 5, 30, 18, 6, RED, 0);
  gilt(m, -5, 63.6, 5, 9, 7); gilt(m, 5.4, 63.6, 5, 10, 8); gilt(m, 15.4, 63.6, 5, 8, 6.4); gilt(m, -10, 59.8, -9.6, 7, 5); gilt(m, 18, 59.8, -9.6, 7, 5); gilt(m, -29, 51.6, 4, 9, 7);
  for (const x of [-14.4, 22.4]) for (const z of [-15, 15]) m.lit(() => m.post(GOLD, 0.9, 0.9, 2.8, x, 59.8, z, 10).lathe(GOLD, [[1.1, 0], [0.3, 0.6], [0, 1.6]], x, 62.6, z, 8), 0.4);
  // Zigzag stairs down to the walled village and the square.
  ramp(m, 58, 0, 18, 9, -46); ramp(m, 18, 9, 48, 17, -40.5); ramp(m, 48, 17, 24, 23, -35);
  ramp(m, -62, 0, -20, 10, -46); ramp(m, -20, 10, -54, 19, -40.5); ramp(m, -54, 19, -26, 25, -35);
  for (const [x, y, z] of [[17, 9, -43], [49.5, 17, -38], [-19, 10, -43], [-55.5, 19, -38]] as const) m.box(WHITE, 6, y + 8, 11, x, -6.6, z).box(RED, 6.4, 1, 11.4, x, y + 1.2, z);
  for (const [x, w, h] of [[-4, 26, 15], [6, 16, 21]] as const) m.taper(WHITE, w + 2, 10, w, 7, h + 7, x, -6, -30).box(RED, w + 0.5, 1.5, 7.5, x, h - 1, -30);
  m.box(PAVE, 176, 6, 36, 0, -5.6, -66).box('#f8e5bb', 60, 0.3, 26, 0, 0.45, -68); m.box(WHITE, 170, 5, 2.4, 0, 0, -52).box(RED, 170.4, 1, 2.8, 0, 4.6, -52);
  for (const x of [-80, 0, 80]) { m.taper(WHITE, 13, 8, 11.4, 6.6, 8, x, 0, -52).box(RED, 12, 1.4, 7.2, x, 7.4, -52).pane(DARK, 4, 5, x, 0, -56, Math.PI); eaves(m, GOLD, ROWS, 13, 8, 2.6, x, 9, -52, { ridge: [7, 0.2], ribs: 10 }, ROWS); }
  for (let i = 0; i < 14; i++) { const x = -74 + i * 11.4; if (Math.abs(x) > 9) m.box(WHITE, 8, 3.6 + roll() * 2, 5, x, 0, -57.5 + 12.5 * (i % 2 ? 0 : 1) - (i % 2 ? 4 : 0)); }
  m.taper(WHITE, 5, 5, 3.6, 3.6, 3, 0, 0.4, -70).box(WHITE, 1.7, 12, 1.7, 0, 3.4, -70).lit(() => m.box(GOLD, 2.1, 0.8, 2.1, 0, 15.2, -70), 0.4);
  for (let i = 0; i < 48; i++) { const s = roll() > 0.5 ? 1 : -1; m.tree(s * (12 + roll() * 74), 0.3, -62 - roll() * 19, 1.8 + roll(), i % 3 ? LEAF : '#83b058'); }
  for (let i = 0; i < 34; i++) { const a = roll() * Math.PI; m.tree(Math.cos(a) * 98, 0, 6 + Math.sin(a) * 42, 2 + roll(), LEAF); }
  return m.build();
}

export default { name: 'Potala Palace', place: 'Lhasa', lat: 29.6578, lon: 91.1172, turn: 180, keep: 112, lift: -12, build } satisfies Landmark;
