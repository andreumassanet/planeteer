import type { BufferGeometry } from 'three';
import type { Landmark } from './landmark.ts';
import { around, loft, oval, palm, panes, random, slab, spread, Stage } from './parts.ts';

const GLASS = '#c3dbe0', DEEP = '#6c93b8', STEEL = '#eef0ea', BAND = '#56699a', PAVE = '#f1ddb4', POOL = '#4fb9c4', FOAM = '#fdfbef';

/** One bay of a wing: a round nose, its flat cheeks back to the core, fins and floors. */
function bay(m: Stage, out: number, r: number, h: number): void {
  m.post(GLASS, r, r, h, 0, 0, -out, 18).box(GLASS, r * 2 - 0.1, h - 0.3, out, 0, 0, -out / 2);
  m.post(STEEL, r + 0.2, r + 0.2, 0.9, 0, h - 0.7, -out, 18).box(STEEL, r * 2 + 0.3, 0.9, out, 0, h - 0.7, -out / 2).post(DEEP, r * 0.7, r * 0.7, 2.4, 0, h, -out + 0.6, 12);
  for (const a of around(8, 0.2)) { const x = Math.sin(a) * r, z = -Math.cos(a) * r; if (z < 0.6) m.box(STEEL, 0.3, h, 0.7, x, 0, z - out, { y: -a }); }
}

function build(): BufferGeometry {
  const m = new Stage(), roll = random(4);
  const heights: number[][] = [[], [], []];
  for (let w = 0; w < 3; w++) m.at(0, 0, 0, (w * Math.PI * 2) / 3, () => {
    for (let i = 0; i < 6; i++) {
      const h = 60 + ((5 - i) * 3 + w) * 13.6, out = 7 + i * 4.7, r = 5.1 - i * 0.2;
      heights[w]!.push(h);
      bay(m, out, r, h);
      const below = i < 5 ? 60 + ((4 - i) * 3 + w) * 13.6 : 0, rows = Math.floor((h - Math.max(below, 0) - 4) / 2.2);
      for (const s of [-1, 1]) { panes(m, DEEP, [2, rows, 2.1, 2.2, 1.5, 1.4], s * (r + 0.05), below + 2, -out + 1.6, (s * Math.PI) / 2, 0.42); for (const z of [-1.5, 0.6, 2.7]) m.box(STEEL, 0.4, h, 0.3, s * r, 0, z - out); }
      for (const a of [-0.55, 0, 0.55]) panes(m, DEEP, [1, rows, 1, 2.2, 1.6, 1.4], Math.sin(a) * (r + 0.08), below + 2, -out - Math.cos(a) * (r + 0.08), Math.PI - a, 0.42);
    }
    // Plant floors ring every wing at the same heights.
    for (const y of [38, 82, 128, 174, 222, 268]) heights[w]!.forEach((h, i) => { if (h > y + 5 && (i === 5 || heights[w]![i + 1]! < y + 4)) m.post(BAND, 5.35 - i * 0.2, 5.35 - i * 0.2, 2.6, 0, y, -7 - i * 4.7, 18).box(BAND, 10.6 - i * 0.4, 2.6, 7 + i * 4.7, 0, y, -(7 + i * 4.7) / 2); });
  });
  m.post(GLASS, 6.4, 6.4, 306, 0, 0, 0, 12).post(STEEL, 6.7, 6.7, 1.2, 0, 305, 0, 12);
  for (const [r, y, h] of [[4.8, 306, 18], [3.7, 324, 16], [2.7, 340, 15], [1.9, 355, 14], [1.2, 369, 14]] as const) {
    m.post(GLASS, r, r, h, 0, y, 0, 12).post(STEEL, r + 0.25, r + 0.25, 0.8, 0, y + h - 0.7, 0, 12);
    for (const a of around(6)) m.box(STEEL, 0.35, h, 0.4, Math.sin(a) * r, y, Math.cos(a) * r, { y: a });
  }
  m.post(STEEL, 0.7, 0.12, 31, 0, 383, 0, 6);
  m.lit(() => m.box('#ff7a55', 0.8, 0.8, 0.8, 0, 413.4, 0));
  // The park at its foot, and the lake with its fountains.
  const park = oval(28, 74, 74, 0.03, 2);
  m.add(slab(park, 7), PAVE, 0, -6, 0);
  const lake = around(24).map(a => [Math.cos(a) * 46 * (1 + 0.16 * Math.cos(3 * a)), Math.sin(a) * 17 + 8 * Math.cos(2 * a)] as const);
  m.add(slab(lake.map(([x, z]) => [x * 1.05, z * 1.08] as const), 0.5), '#fff1cc', 0, 0.9, -48).add(slab(lake, 0.3), POOL, 0, 1.3, -48);
  m.lit(() => { for (const [n, r, h] of [[16, 8, 9], [10, 4.6, 15], [1, 0, 24]] as const) for (const a of around(n)) for (const x of n === 1 ? [0] : [-1, 1]) m.add(loft([[0, 0.25], [h * 0.75, 0.55], [h, 0.05]], 5), FOAM, x * 17 + Math.cos(a) * r, 1.6, -48 + Math.sin(a) * r * 0.8); }, 0.5);
  for (let w = 0; w < 3; w++) m.at(0, 0, 0, (w * Math.PI * 2) / 3 + Math.PI / 3, () => {
    m.add(loft([[0.5, 15, 7, 0, -17], [5.4, 14, 6.4, 0, -17], [6.2, 11, 4.6, 0, -17]], 24), GLASS).add(loft([[2.4, 15, 7.1, 0, -17], [3, 15, 7.1, 0, -17]], 24), STEEL);
    m.add(slab(oval(16, 15, 9, 0.05, w), 0.4), '#8dbb62', 0, 0.9, -36);
  });
  for (let i = 0; i < 44; i++) { const a = roll() * 6.28, r = 38 + roll() * 32, x = Math.cos(a) * r, z = Math.sin(a) * r; if (z > -20 || Math.abs(x) > 56) palm(m, x, 1, z, 0.8 + roll() * 0.3); }
  for (const x of spread(14, 96)) palm(m, x, 1, -68 + Math.abs(x) * 0.42, 0.9);
  return m.build();
}

export default { name: 'Burj Khalifa', place: 'Dubai', lat: 25.1972, lon: 55.2744, turn: 130, keep: 80, lift: 0.5, build } satisfies Landmark;
