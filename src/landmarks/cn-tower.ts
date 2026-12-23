import type { BufferGeometry } from 'three';
import type { Landmark } from './landmark.ts';
import { around, loft, oval, panes, random, slab, spread, Stage } from './parts.ts';

const STONE = '#eedcbd', SHADE = '#c0a99a', WHITE = '#fffaf0', GLASS = '#5b7bab', DARK = '#46507f', RED = '#ee5a3c', PAVE = '#e6cd9f', LAWN = '#8fbb60', WATER = '#4eb0bf';

/** The shaft from the ground: a six-sided core with three long legs that close into it as it climbs. */
function shaft(m: Stage): void {
  const legs = (y: number): number => 15.5 * (1 - Math.min(1, y / 172)) ** 1.9 + 4.6;
  m.post(STONE, 4.9, 3.7, 228, 0, -4, 0, 6);
  for (let k = 0; k < 3; k++) m.at(0, 0, 0, (k * Math.PI * 2) / 3, () => {
    for (let i = 0; i < 12; i++) { const a = i ? i * 14.4 : -5, b = (i + 1) * 14.4, p = legs(Math.max(a, 0)), q = legs(b), w = 4.4 - i * 0.14; m.add(loft([[a, w / 2, p / 2, 0, -p / 2], [b, w / 2 - 0.07, q / 2, 0, -q / 2]], 4, { crisp: true, power: 40, phase: Math.PI / 4 }), STONE); }
    // Glass lifts run in the hollows between the legs.
    m.at(0, 0, 0, Math.PI, () => { m.box(DARK, 2.6, 166, 0.8, 0, 2, -4.1); m.lit(() => m.box('#ffb072', 1.7, 3, 1.1, 0, 40 + k * 42, -4.4)); for (let y = 8; y < 166; y += 7) m.box(SHADE, 2.8, 0.4, 1, 0, y, -4.15); });
    for (let y = 14; y < 160; y += 14.4) m.box(SHADE, 3.6, 0.35, 0.4, 0, y, -legs(y) + 0.1);
  });
}

function build(): BufferGeometry {
  const m = new Stage(), roll = random(29);
  shaft(m);
  // The main pod: the white ring of the radome, glazed decks, and a drum above.
  m.lathe(SHADE, [[4, 166], [7.4, 168.6], [8.4, 169.4]], 0, 0, 0, 28).add(loft([[169, 8.6], [169.9, 10.4], [171.4, 11.2], [173, 10.6], [173.8, 9.4]], 32), WHITE);
  m.post(STONE, 9.8, 10.6, 1, 0, 173.6, 0, 32).lit(() => m.post(GLASS, 10.4, 11, 2, 0, 174.6, 0, 32), 0.85).post(WHITE, 11.4, 11.4, 0.7, 0, 176.6, 0, 32).lit(() => m.post(GLASS, 10.8, 10.4, 2, 0, 177.3, 0, 32), 0.85).post(WHITE, 10.9, 10.7, 0.7, 0, 179.3, 0, 32).post(RED, 10, 9.6, 0.8, 0, 180, 0, 32).post(STONE, 8.4, 7.6, 2.6, 0, 180.8, 0, 24).post(WHITE, 5.8, 5.2, 4, 0, 183.2, 0, 16);
  for (const a of around(24)) m.box(WHITE, 0.35, 5, 0.5, Math.sin(a) * 10.95, 174.4, Math.cos(a) * 10.95, { y: a });
  // The upper pod, and the mast in its steps.
  m.lathe(WHITE, [[3.6, 220], [5, 222], [5.2, 223]], 0, 0, 0, 20).lit(() => m.post(GLASS, 5, 4.7, 1.8, 0, 223, 0, 20), 0.85).lathe(WHITE, [[5.1, 224.7], [5, 225.4], [3, 227], [2, 228]], 0, 0, 0, 20);
  for (const [r, y, h, c] of [[1.9, 227, 12, WHITE], [1.5, 239, 9, RED], [1.2, 248, 9, WHITE], [0.8, 257, 8, RED], [0.5, 265, 7, WHITE], [0.22, 272, 5, RED]] as const) m.post(c, r, r * 0.94, h, 0, y, 0, 8);
  for (const y of [70, 120, 219, 239, 256.6]) for (const a of around(3)) m.lit(() => m.box(RED, 0.7, 0.7, 0.7, Math.sin(a) * (y < 200 ? 15.5 * (1 - y / 172) ** 1.9 + 4.9 : 2.1), y, -Math.cos(a) * (y < 200 ? 15.5 * (1 - y / 172) ** 1.9 + 4.9 : 2.1)));
  m.lit(() => { for (const a of around(3, Math.PI)) for (let y = 186; y < 218; y += 5) m.box('#ff8a5c', 0.6, 3, 0.4, Math.sin(a) * 3.7, y, Math.cos(a) * 3.7, { y: a }); }, 0.6);
  // Base hall and plaza, the stadium with its ribbed roof, the round house of the railway.
  m.add(slab(oval(30, 96, 72, 0.03, 5), 7), PAVE, -28, -6.4, 10); m.post(STONE, 21, 20, 5, 0, 0, 0, 6).post(WHITE, 21, 21, 0.7, 0, 4.8, 0, 6).box(GLASS, 16, 3.4, 8, 0, 0.6, -19).box(WHITE, 17, 0.6, 9, 0, 4, -19);
  m.at(-70, 0.6, 20, 0.3, () => {
    m.post(STONE, 42, 41, 13, 0, 0, 0, 36).post(WHITE, 42, 42, 1, 0, 12.4, 0, 36); for (const a of around(36, 0.087)) m.box(SHADE, 1.4, 13, 1.2, Math.sin(a) * 41.6, 0, Math.cos(a) * 41.6, { y: a }).lit(() => m.pane(GLASS, 5, 3, Math.sin(a + 0.087) * 41.1, 7.4, Math.cos(a + 0.087) * 41.1, a + 0.087, 'flat', 0.6), 0.6);
    // Four panels, nested, that slide over one another.
    m.add(loft([[13, 40], [18, 36.4], [23, 28], [26.4, 17], [28, 5], [28.2, 0.03]], 36), WHITE); for (const [z, r] of [[-9, 39.4], [9, 39.4]] as const) for (let i = 0; i < 12; i++) { const at = (t: number): readonly [number, number, number] => { const x = Math.cos(t) * Math.sqrt(r * r - z * z), q = Math.hypot(x, z) / 40; return [x, 13.4 + 15.4 * (1 - q ** 2.1), z] as const; }; m.beam(SHADE, at((i / 12) * Math.PI), at(((i + 1) / 12) * Math.PI), 1.2); }
    for (const x of spread(13, 66)) for (let i = 0; i < 6; i++) { const l = Math.sqrt(Math.max(0, 39 * 39 - x * x)), at = (t: number): readonly [number, number, number] => { const z = l * t, q = Math.hypot(x, z) / 40; return [x, 13.1 + 15.4 * (1 - q ** 2.1), z] as const; }; m.beam('#dcd3cf', at(-1 + i / 3), at(-1 + (i + 1) / 3), 0.4); }
  });
  m.add(slab(oval(20, 26, 15, 0.05, 2), 0.5), LAWN, 24, 0.4, 42).add(slab(oval(18, 11, 6, 0.05, 3), 0.3), WATER, 26, 0.9, 42);
  m.at(38, 0.6, -10, 0, () => { m.box(STONE, 26, 9, 30, 0, 0, 0).box(WHITE, 27, 0.8, 31, 0, 8.6, 0).box(GLASS, 18, 4, 22, 0, 9, 0).box(WHITE, 19, 0.6, 23, 0, 12.8, 0); panes(m, DARK, [8, 2, 3, 3.6, 2.2, 2.4], 0, 1.4, -15.1, Math.PI, 0.6); panes(m, DARK, [8, 2, 3.4, 3.6, 2.4, 2.4], -13.1, 1.4, 0, -Math.PI / 2, 0.6); });
  for (let i = 0; i < 60; i++) { const a = roll() * 6.28, k = 0.78 + roll() * 0.17, x = -28 + Math.cos(a) * 96 * k, z = 10 + Math.sin(a) * 72 * k; if (Math.hypot(x + 70, z - 20) < 45 || Math.hypot(x, z) < 26 || (Math.abs(x - 38) < 16 && Math.abs(z + 10) < 18)) continue; m.tree(x, 0.5, z, 2 + roll() * 1.4, i % 4 ? (i % 3 ? '#579a50' : '#82b054') : '#e8803f'); }
  return m.build();
}

export default { name: 'CN Tower', place: 'Toronto', lat: 43.6426, lon: -79.3871, turn: 340, keep: 96, lift: 0.5, build } satisfies Landmark;
