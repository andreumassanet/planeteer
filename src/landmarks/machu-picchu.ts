import type { BufferGeometry } from 'three';
import type { Landmark } from './landmark.ts';
import { cut, oval, random, slab, spread, stairs, Stage, type P2 } from './parts.ts';

const STONE = '#e6d6b8', PALE = '#fbeccb', SHADE = '#b39c8d', GRASS = '#9cc25c', DEEP = '#6da352', THATCH = '#d9a45c', ROCK = '#8c8f86', DARK = '#4d4a68';

/** A roofless house: two gables, two low walls, the doors in one of them. */
function house(m: Stage, x: number, y: number, z: number, w: number, d: number, yaw: number, roofed: boolean): void {
  m.at(x, y, z, yaw, () => {
    const g = cut([[-d / 2, -3], [d / 2, -3], [d / 2, 2.4], [0, 4.6], [-d / 2, 2.4]], 0.7).rotateY(Math.PI / 2);
    for (const s of [-1, 1]) m.add(g, STONE, (s * (w - 0.7)) / 2, 0, 0).box(SHADE, w - 1, 5.2, 0.6, 0, -3, s * (d / 2 - 0.3));
    for (const s of spread(w > 6 ? 3 : 2, w * 0.52)) m.pane(DARK, 0.75, 1.6, s, 0.1, d / 2, 0);
    if (roofed) m.gable(THATCH, w + 0.8, 3, d + 1.4, 0, 2.1, 0); else m.box(DEEP, w - 1, 0.4, d - 1, 0, 0, 0);
  });
}

function build(): BufferGeometry {
  const m = new Stage(), roll = random(12), plan = oval(26, 27, 66, 0.07, 8);
  const at = (k: number, dx = 0): P2[] => plan.map(([x, z]) => [x * k + dx + (x > 0 ? (k - 1) * 22 : 0), z * (1 + (k - 1) * 0.42)] as const);
  // The ridge falls away in walled terraces, the eastern side wider.
  m.crag(ROCK, at(1.95), [[-130, 2.7], [-62, 1.5], [-44, 1.14], [-30, 0.98]], 3, 2);
  for (let i = 12; i >= 1; i--) { const y = -i * 2.5; m.add(slab(at(1 + i * 0.075), 3), i % 2 ? STONE : SHADE, 0, y - 3, 0).add(slab(at(0.988 + i * 0.075), 0.4), i % 3 ? GRASS : DEEP, 0, y - 0.1, 0); }
  m.add(slab(at(1), 4), STONE, 0, -4, 0).add(slab(at(0.98), 0.4), GRASS, 0, -0.1, 0);
  // West side: the sacred plaza and the stepped hill of the Intihuatana.
  for (let i = 0; i < 6; i++) { const k = 1 - i * 0.13; m.add(slab(oval(15, 12 * k, 17 * k, 0.06, 4), 2.2), i % 2 ? SHADE : STONE, -11, i * 1.9, -20).add(slab(oval(15, 11.6 * k, 16.5 * k, 0.06, 4), 0.3), GRASS, -11, i * 1.9 + 2.05, -20); }
  m.box(STONE, 4.4, 1.2, 3.4, -11, 11.4, -20, { y: 0.3 }).taper(PALE, 1.6, 1.4, 0.9, 0.8, 2.4, -11, 12.4, -20, { y: 0.3 });
  stairs(m, PALE, 2.4, 11, 13, 16, 1.2, 0.2, -20, -Math.PI / 2);
  // The long central plaza, sunk a step.
  m.box(PALE, 13, 0.5, 46, 5, 0.1, -16).box('#b4d56a', 11.6, 0.4, 44, 5, 0.35, -16);
  for (const [z, w] of [[-2, 13], [8, 13]] as const) m.box(STONE, w, 1.2, 0.8, 5, 0.1, z);
  // Quarters: rows of houses on their own low platforms.
  for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) { const x = 14 + r * 4.6, z = -36 + i * 8.2 + r; if (Math.hypot(x / 27, z / 66) < 0.93 + r * 0.05) { m.box(SHADE, 4.4, 3, 7.6, x + 0.3, -1.6 - r * 0.5, z); house(m, x, 1.4 - r * 0.5, z, 6.6, 3.7, Math.PI / 2, roll() > 0.78); } }
  for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) { const x = -18 + r * 6.4, z = 6 + i * 6.6; m.box(STONE, 6.2, 2, 6.2, x, -0.8, z); house(m, x, 1.2, z, 5, 4.4, r % 2 ? Math.PI / 2 : 0, roll() > 0.84); }
  // The three-windowed temple and the round Temple of the Sun.
  m.box(STONE, 8.5, 4.4, 0.9, -10, 0.2, -1); for (const x of spread(3, 5)) m.pane(DARK, 1.2, 1.7, -10 + x, 1.8, -1.45, Math.PI);
  m.post(PALE, 3.5, 3.1, 5.6, 5, 0, 14, 16).post(DARK, 2.5, 2.5, 0.2, 5, 5.55, 14, 16);
  for (const a of [-0.6, 0.5, 1.6]) m.pane(DARK, 0.8, 1.3, 5 + Math.sin(a) * 3.2, 2.8, 14 + Math.cos(a) * 3.2, a);
  // Farming terraces step up to the south, the watchman's hut above them.
  for (let i = 0; i < 9; i++) m.box(i % 2 ? STONE : SHADE, 40 - i * 2.4, 2.4 + i * 1.7, 2.8, -1 - i * 0.6, -1, 33 + i * 2.7).box(i % 3 ? GRASS : DEEP, 39.4 - i * 2.4, 0.3, 2.5, -1 - i * 0.6, 1.35 + i * 1.7, 33.2 + i * 2.7);
  m.box(STONE, 20, 16.7, 9, -6, -1, 60).box(GRASS, 19.4, 0.3, 8.4, -6, 15.6, 60);
  house(m, -5, 16, 60, 6.5, 4.6, 0, true);
  stairs(m, PALE, 1.8, 16, 25, 26, 10, 0, 31.5);
  // Huayna Picchu stands over the north end.
  const horn = oval(15, 25, 22, 0.14, 11);
  m.crag(DEEP, horn, [[-110, 2.9], [-50, 2], [-16, 1.42], [4, 1.05], [22, 0.74], [38, 0.44], [49, 0.17], [53, 0.05]], 3.4, 7, 4, 0, -92);
  m.crag(ROCK, oval(11, 15, 12, 0.12, 3), [[-6, 1.7], [16, 1.35], [32, 0.95], [43, 0.4]], 2.6, 9, 10, 0, -84);
  m.crag(DEEP, oval(11, 15, 13, 0.12, 5), [[-46, 2.1], [-8, 1.25], [12, 0.8], [21, 0.12]], 2.6, 4, -20, 0, -82);
  for (let i = 0; i < 70; i++) { const a = roll() * 6.28, k = 1.05 + roll() * 0.8, x = Math.cos(a) * 27 * k + (Math.cos(a) > 0 ? (k - 1) * 22 : 0), z = Math.sin(a) * 66 * (1 + (k - 1) * 0.42); m.tree(x, -((k - 1) / 0.075) * 2.5 + (k > 1.9 ? -4 : 0), z, 1.5 + roll() * 1.2, i % 2 ? '#4f8c50' : '#6ba24f'); }
  return m.build();
}

export default { name: 'Machu Picchu', place: 'Cusco', lat: -13.1615, lon: -72.5455, turn: 349, keep: 95, lift: 13, build } satisfies Landmark;
