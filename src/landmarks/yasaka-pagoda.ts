import type { BufferGeometry } from 'three';
import type { Landmark } from './landmark.ts';
import { eaves, random, spread, stairs, Stage } from './parts.ts';

const WOOD = '#9b5f45', DEEP = '#6f4244', PLASTER = '#fbe7c2', TILE = '#8a93ab', ROWS = '#aab3c3', STONE = '#dcc8a4', BRONZE = '#6da08f', DARK = '#4a4166', PINK = '#ffb3bb', BLOOM = '#ff97a8';

/** One storey of the tower: three bays, a rail, stacked brackets, and its wide roof. */
function storey(m: Stage, y: number, w: number, roof: number, first: boolean): void {
  const h = first ? 4.6 : 3;
  m.box(PLASTER, w, h, w, 0, y, 0);
  for (let k = 0; k < 4; k++) m.at(0, y, 0, (k * Math.PI) / 2, () => {
    for (const x of spread(4, w)) m.box(WOOD, 0.6, h, 0.6, x, 0, w / 2);
    m.box(WOOD, w, 0.45, 0.5, 0, h * 0.82, w / 2).box(WOOD, w, 0.4, 0.5, 0, 0.1, w / 2).box(DEEP, w * 0.27, h * 0.7, 0.4, 0, 0.3, w / 2);
    for (const s of [-1, 1]) m.window(DARK, w * 0.17, h * 0.4, s * w * 0.33, h * 0.32, w / 2, 0, 'flat');
    if (!first) { m.box(WOOD, w + 2.4, 0.3, 1.4, 0, -0.1, w / 2 + 0.6).box(DEEP, w + 2.4, 0.22, 0.22, 0, 1.2, w / 2 + 1.1).box(DEEP, w + 2.4, 0.18, 0.18, 0, 0.7, w / 2 + 1.1); for (const x of spread(7, w + 2.2)) m.box(DEEP, 0.2, 1.3, 0.2, x, 0, w / 2 + 1.1); }
    for (const x of spread(4, w)) m.box(WOOD, 0.7, 0.5, 1.9, x, h - 0.4, w / 2 + 0.7).box(PLASTER, 0.75, 0.4, 0.3, x, h - 0.35, w / 2 + 1.7);
    for (const x of spread(16, roof - 2)) m.box(WOOD, 0.22, 0.25, roof / 2 - w / 2 - 0.5, x, h + 0.05, (roof / 2 + w / 2) / 2 - 0.5);
  });
  m.taper(WOOD, w + 1.6, w + 1.6, w + 4, w + 4, 1, 0, y + h - 0.7, 0);
  eaves(m, TILE, WOOD, roof, roof, first ? 2.7 : 2.6, 0, y + h + 0.6, 0, { ridge: [w - 2, w - 2], flare: 1, ribs: 15, sag: 1.35, thick: 0.55 }, ROWS);
}

function build(): BufferGeometry {
  const m = new Stage(), roll = random(31);
  m.box('#b59a78', 58, 7, 54, 0, -6.2, 0).box('#ead7ae', 56, 0.4, 52, 0, 0.6, 0);
  m.box(STONE, 16, 1.5, 16, 0, 0.8, 0).box(PLASTER, 16.6, 0.4, 16.6, 0, 2, 0); for (let k = 0; k < 4; k++) m.at(0, 0, 0, (k * Math.PI) / 2, () => stairs(m, STONE, 4, 1.5, 1.8, 4, 0, 0.8, -10));
  let y = 2.4;
  [[10.4, 19.4], [9.7, 18.4], [9, 17.4], [8.3, 16.4], [7.6, 15.6]].forEach(([w, roof], i) => { if (i < 4) storey(m, y, w!, roof!, !i); y += i ? 6 : 7.6; });
  y -= 6;
  storey(m, y, 7.6, 15.6, false); eaves(m, TILE, WOOD, 7.2, 7.2, 2.1, 0, y + 5.8, 0, { flare: 0, ribs: 7, sag: 1.1 }, ROWS);
  // The bronze mast: a bowl, nine rings, the water flame and the jewel.
  const top = y + 7.4;
  m.box(BRONZE, 2.4, 1, 2.4, 0, top, 0).lathe(BRONZE, [[1.3, 1], [1.1, 1.8], [0.4, 2.2]], 0, top, 0, 10).post(BRONZE, 0.28, 0.16, 13, 0, top + 1.6, 0, 6);
  for (let i = 0; i < 9; i++) m.post(BRONZE, 1.25 - i * 0.07, 1.25 - i * 0.07, 0.35, 0, top + 2.8 + i * 0.85, 0, 10);
  m.box(BRONZE, 1.6, 1.8, 0.2, 0, top + 11, 0, { y: 0.78 }).box(BRONZE, 1.6, 1.8, 0.2, 0, top + 11, 0, { y: -0.78 }).ball('#ffcf62', 0.5, 0, top + 14, 0);
  // Its walled yard, a gate, and the roofs of Higashiyama round it.
  for (const s of [-1, 1]) for (const [x, z, l, a] of [[s * 16.5, 0, 33, Math.PI / 2], [s * 9.7, s > 0 ? 16.5 : 16.5, 14, 0], [s * 10, -16.5, 13, 0]] as const) m.at(x, 0.8, z, a, () => { m.box(PLASTER, l, 2.4, 0.6, 0, 0, 0).box(WOOD, l, 0.4, 0.8, 0, 0, 0).gable(TILE, l + 0.6, 0.9, 1.9, 0, 2.4, 0); });
  m.box(WOOD, 6.4, 4.4, 2.6, 0, 0.8, -16.5).box(DARK, 3.4, 3.4, 2.8, 0, 0.8, -16.5); eaves(m, TILE, WOOD, 9.6, 5.6, 2.2, 0, 5.2, -16.5, { ridge: [7, 0.2], flare: 0.4, ribs: 10 }, ROWS);
  for (const [x, z, w, d, a] of [[-23, -14, 13, 8, Math.PI / 2], [-23, 3, 14, 8, Math.PI / 2], [-22.5, 19, 11, 8, 0], [23, -15, 12, 8, Math.PI / 2], [23, 2, 15, 8, Math.PI / 2], [22, 19, 12, 8, 0], [0, 21.6, 15, 7.4, 0]] as const) m.at(x, 0.7, z, a, () => {
    m.box(WOOD, w, 4.8, d - 1.2, 0, 0, 0).box(PLASTER, w - 0.6, 1.6, d - 0.9, 0, 3, 0); for (const s of [-1, 1]) for (const u of spread(Math.floor(w / 2.6), w - 3)) m.window(DARK, 1.6, 1.8, u, 0.7, s * (d / 2 - 0.6), s > 0 ? 0 : Math.PI, 'flat');
    m.gable(TILE, w + 1.4, 2.8, d + 1.6, 0, 4.7, 0).box(ROWS, w + 1.6, 0.5, 0.6, 0, 7.3, 0);
  });
  for (let i = 0; i < 16; i++) { const a = i * 0.39 + roll() * 0.2, x = Math.cos(a) * 13, z = Math.sin(a) * 13; if (Math.abs(x) > 4) m.tree(x, 0.8, z, 1.7 + roll() * 0.7, i % 3 ? (i % 2 ? PINK : BLOOM) : '#5c9654'); }
  return m.build();
}

export default { name: 'Yasaka Pagoda', place: 'Kyoto', lat: 34.9986, lon: 135.7792, turn: 180, keep: 36, lift: 0.5, build } satisfies Landmark;
