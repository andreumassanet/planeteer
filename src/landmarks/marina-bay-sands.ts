import type { BufferGeometry } from 'three';
import type { Landmark } from './landmark.ts';
import { around, cut, loft, palm, panes, random, slab, spread, Stage, type P2 } from './parts.ts';

const WHITE = '#fdf6e6', GLASS = '#86a9c8', DEEP = '#4d6796', SHADE = '#cbbdc4', STONE = '#ecd5ac', LAWN = '#86bd62', POOL = '#46c3cf', MAUVE = '#b0608a', DARK = '#48477a', DECK = 97;

/** One hotel tower: two slabs that stand apart at the ground and lean together, glass to the bay. */
function tower(m: Stage, x: number, splay: number): void {
  const w = 29, back: P2[] = [], face: P2[] = [];
  // The garden slab sweeps out at its foot; the bay slab leans the other way, less.
  for (let i = 0; i <= 12; i++) { const y = (i / 12) * DECK, out = splay * Math.max(0, 1 - y / 58) ** 1.8; back.push([out + 0.4, y]); face.push([out + 6.8, y]); }
  const east = [...back, ...face.reverse()].map(([z, y]) => [-z, y] as const), west: P2[] = [[7.8, 0], [5.8, DECK], [-0.3, DECK], [1.4, 0]];
  m.at(x, 0, 0, 0, () => {
    m.add(cut(east, w - 1.6).rotateY(Math.PI / 2), WHITE).add(cut(west, w).rotateY(Math.PI / 2), WHITE).box(DEEP, w - 4, DECK - 46, 2, 0, 46, 0.4).box(DEEP, w - 5, 16, splay * 0.9, 0, 0, splay * 0.4);
    // Fifty-odd floors in bands: glass toward the city, planted balconies toward the gardens.
    m.at(0, 0, -6.85, { x: -0.0206 }, () => {
      m.at(0, 48.6, 0, 0, () => m.box(GLASS, w - 1, 94, 0.5, 0, -47.2, 0));
      for (const px of spread(7, w - 1.2)) m.box(WHITE, 0.35, 94, 0.9, px, 1.4, -0.1);
      panes(m, DEEP, [12, 36, 2.3, 2.6, 1.7, 1.5], 0, 2.2, -0.32, Math.PI, 0.5);
      for (let i = 0; i < 18; i++) m.box(WHITE, w - 1, 0.45, 0.7, 0, 4 + i * 5.2, -0.1);
    });
    for (let i = 0; i < 34; i++) { const y = 3 + i * 2.7, z = splay * Math.max(0, 1 - y / 58) ** 1.8 + 6.8; m.box(i % 3 ? WHITE : '#9cc470', w - 2.4, 0.9, 1, 0, y, z + 0.3); m.lit(() => m.box(DEEP, w - 3, 1.3, 0.5, 0, y + 1, z), i % 2 ? 0.7 : 0.2); }
    for (const s of [-1, 1]) m.box(SHADE, 0.5, DECK - 50, 4.4, s * (w / 2 - 0.5), 50, 3).box(SHADE, 0.5, 95, 4, s * (w / 2 - 0.1), 1, -3.6);
    m.box(SHADE, w - 6, 3, 11, 0, DECK - 1, 0);
  });
}

function build(): BufferGeometry {
  const m = new Stage(), roll = random(37);
  m.box('#c5ab86', 176, 8, 112, 0, -7.4, 6).box(STONE, 174, 0.4, 110, 0, 0.4, 6).box(LAWN, 172, 0.3, 40, 0, 0.7, 40);
  tower(m, -56, 20); tower(m, -14, 24); tower(m, 28, 28);
  // The park in the sky: a long hull, its bow far out over nothing to the north.
  const long = 85, hull = (k: number): P2[] => [...spread(23, 2).map(t => [t * long * (k > 0.8 ? 1 : 0.985), -9.5 * k * Math.max(0, 1 - Math.abs(t) ** 5) ** 0.6 - 1.4 * t] as const), ...spread(23, 2).reverse().map(t => [t * long * (k > 0.8 ? 1 : 0.985), 9.5 * k * Math.max(0, 1 - Math.abs(t) ** 5) ** 0.6 - 1.4 * t] as const).slice(1, -1)];
  m.add(slab(hull(0.62), 1.6), SHADE, 0, DECK + 1, 0).add(slab(hull(0.86), 1.4), WHITE, 0, DECK + 2.3, 0).add(slab(hull(1), 1.6), WHITE, 0, DECK + 3.5, 0).add(slab(hull(0.94), 0.3), STONE, 0, DECK + 5, 0);
  const top = DECK + 5.3;
  for (const x of [-52, -14, 24]) m.box(WHITE, 34, 0.5, 5, x, top - 0.1, -5.2).lit(() => m.box(POOL, 33, 0.3, 4, x, top + 0.35, -5.4), 0.25);
  for (const x of [-33, 5, 44]) m.box(WHITE, 9, 3.4, 8, x, top, 0.6).lit(() => m.box(DEEP, 9.3, 1.4, 8.3, x, top + 1, 0.6), 0.8).box(SHADE, 10.4, 0.5, 9.4, x, top + 3.3, 0.6);
  m.post(WHITE, 5.4, 5.4, 2.4, 58, top, 0, 18).post(SHADE, 6.2, 6.2, 0.5, 58, top + 2.3, 0, 18);
  for (const x of spread(30, 118)) { const u = x - 12; if (Math.abs(u + 33) > 6 && Math.abs(u - 5) > 6 && Math.abs(u - 44) > 6) palm(m, u, top, 2 + (roll() - 0.5) * 7 + 1.2, 0.5 + roll() * 0.12); }
  for (const x of spread(16, 60)) m.box('#f07c4f', 0.9, 0.3, 1.8, x - 14, top + 0.3, -1.6);
  // Along the bay: the promenade and three shell roofs of the halls.
  m.box(STONE, 150, 2, 12, -8, 0, -44).box(DEEP, 132, 7, 20, -14, 0.4, -29);
  for (const x of [-58, -14, 30]) {
    m.add(cut([[-10, 4], [-9, 10], [0, 14.6], [9, 12], [13, 5.6], [9, 10.6], [0, 13], [-8, 8.4]], 40).rotateY(-Math.PI / 2), WHITE, x, 0, -28);
    for (const u of spread(10, 36)) m.beam(WHITE, [x + u, 4.6, -40.6], [x + u, 9.6, -37], 0.4);
    panes(m, DARK, [14, 2, 2.7, 3, 2.1, 2.2], x, 1, -39.2, Math.PI, 0.7);
  }
  // The lotus of the museum on its pond.
  m.at(66, 0, -34, 0, () => {
    m.post(STONE, 17, 17, 1.4, 0, 0, 0, 24).post(POOL, 15.6, 15.6, 0.3, 0, 1.3, 0, 24).post(DARK, 5, 4, 5, 0, 1.4, 0, 14);
    around(10, 0.3).forEach((a, i) => m.at(0, 0, 0, a, () => { const h = 11 + (Math.cos(a - 2) + 1) * 4.6; m.add(loft([[3, 1.4, 1.3, 0, -3.4], [5.4, 2.5, 1.9, 0, -6.6], [h * 0.72, 3, 1.8, 0, -10.4], [h, 1.9, 1, 0, -12.6]], 10), i % 2 ? WHITE : '#f3e9dc'); m.lit(() => m.add(loft([[0, 1.5, 0.7], [0.3, 1.5, 0.7]], 10), DEEP, 0, h - 0.1, -12.6)); }));
  });
  // Supertrees in the gardens behind.
  for (const [x, z, h] of [[-8, 46, 25], [4, 52, 20], [-20, 53, 21], [-2, 39, 17], [12, 42, 22], [-16, 41, 16], [-28, 45, 18], [22, 50, 16]] as const) {
    m.add(loft([[0.4, 1.7], [h * 0.3, 1.1], [h * 0.72, 1.2], [h * 0.88, 2.6], [h, 6.4]], 12), '#79a25c', x, 0, z);
    m.lit(() => { for (const a of around(14)) m.beam(MAUVE, [x + Math.cos(a) * 1.3, h * 0.66, z + Math.sin(a) * 1.3], [x + Math.cos(a) * 7, h + 1, z + Math.sin(a) * 7], 0.28); m.add(loft([[h + 0.6, 6.6], [h + 1, 6.6]], 14), MAUVE, x, 0, z); }, 0.35);
  }
  m.lit(() => { for (let i = 0; i < 10; i++) { const a = 0.4 + i * 0.27, b = a + 0.27; m.beam('#ffc75a', [-8 + Math.cos(a) * 14, 13, 44 - Math.sin(a) * 10 + 8], [-8 + Math.cos(b) * 14, 13, 44 - Math.sin(b) * 10 + 8], 0.9); } }, 0.7);
  for (let i = 0; i < 70; i++) { const x = (roll() - 0.5) * 164, z = 34 + roll() * 24; if (x < 26 && x > -32) continue; if (i % 3) m.tree(x, 0.9, z, 2 + roll() * 1.4, i % 2 ? '#4f9552' : '#73ad54'); else palm(m, x, 0.9, z, 1.1); }
  for (const x of spread(20, 126)) palm(m, x - 14, 2, -47, 0.85);
  return m.build();
}

export default { name: 'Marina Bay Sands', place: 'Singapore', lat: 1.2834, lon: 103.8607, turn: 292, keep: 95, lift: 0.5, build } satisfies Landmark;
