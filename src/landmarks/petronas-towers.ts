import type { BufferGeometry } from 'three';
import type { Landmark } from './landmark.ts';
import { around, loft, oval, palm, random, slab, spread, Stage } from './parts.ts';

const STEEL = '#e6eef0', GLASS = '#7ea2bf', DEEP = '#4a6796', PALE = '#fff6e2', STONE = '#e8cfa8', LAWN = '#8cba5c', POOL = '#4fb4c0', DARK = '#4b4a78';

/** The plan of the towers: eight points with eight round bays between them. */
const star = (a: number): number => { const p = Math.abs(((a / (Math.PI / 4)) % 1 + 1) % 1 - 0.5) * 2; return p > 0.62 ? 0.9 + (p - 0.62) * 0.3 : 0.9 + 0.075 * Math.cos((p / 0.62) * Math.PI * 0.5); };
const STAGES = [[0, 10, 12.4], [10, 150, 11.6], [150, 174, 10], [174, 192, 8.2], [192, 204, 6.4], [204, 211, 4.4]] as const;

function tower(m: Stage, x: number, back: number): void {
  m.at(x, 0, 0, 0, () => {
    for (const [a, b, r] of STAGES) {
      m.add(loft([[a - (a ? 0.4 : 5), r], [b, r]], 32, { ripple: star }), GLASS);
      m.add(loft([[b - 0.9, r + 0.35], [b + 0.3, r + 0.35]], 32, { ripple: star }), STEEL);
      // Steel sunshades wrap every floor; some of the glass between them is lit at night.
      let i = 0; for (let y = a + 1.4; y < b - 2; y += 3.4, i++) {
        m.add(loft([[y, r + 0.28], [y + 1, r + 0.28]], 32, { ripple: star, open: true }), STEEL);
        if (i % 3 !== 1) m.lit(() => m.add(loft([[y + 1.05, r + 0.08], [y + 2.6, r + 0.08]], 32, { ripple: star, open: true }), i % 2 ? GLASS : DEEP), i % 2 ? 0.75 : 0.35);
      }
    }
    m.lathe(STEEL, [[4, 0], [3.6, 1.6], [2.6, 3.4], [1.5, 4.6], [1.2, 5]], 0, 211, 0, 16);
    for (let i = 0; i < 5; i++) m.post(STEEL, 1.3 - i * 0.15, 1.3 - i * 0.15, 0.4, 0, 216 + i * 1.1, 0, 10);
    m.post(STEEL, 0.7, 0.35, 8, 0, 215, 0, 8).ball(PALE, 0.8, 0, 222.4, 0).post(STEEL, 0.25, 0.06, 5, 0, 222.6, 0, 5);
    // The shorter round annex at each tower's shoulder.
    m.at(Math.sign(x) * 13.4, 0, back, 0, () => { m.post(GLASS, 6.4, 6.4, 90, 0, -4, 0, 20).post(STEEL, 6.8, 6.8, 1.2, 0, 85.6, 0, 20).post(STEEL, 4, 3.6, 3, 0, 86, 0, 16); for (let y = 2, i = 0; y < 84; y += 2.9, i++) { m.add(loft([[y, 6.65], [y + 1, 6.65]], 16, { open: true }), STEEL); if (i % 2) m.lit(() => m.add(loft([[y + 1.05, 6.45], [y + 2.6, 6.45]], 16, { open: true }), DEEP), 0.6); } });
  });
}

function build(): BufferGeometry {
  const m = new Stage(), roll = random(23);
  tower(m, -14.6, 7); tower(m, 14.6, 7);
  // The bridge at the forty-first floor on its two long legs.
  m.box(STEEL, 9, 1, 3.4, 0, 84.6, 0).lit(() => m.box(DEEP, 9, 2.6, 2.6, 0, 85.6, 0)).box(STEEL, 9, 0.7, 3.4, 0, 87.6, 0).lit(() => m.box(DEEP, 9, 1.8, 2.6, 0, 88.3, 0)).box(STEEL, 9, 0.8, 3, 0, 90, 0);
  for (const x of spread(5, 8)) for (const z of [-1.4, 1.4]) m.box(PALE, 0.25, 5.4, 0.25, x, 85, z);
  for (const s of [-1, 1]) for (const z of [-0.8, 0.8]) m.beam(STEEL, [s * 5, 62, z], [0, 84.8, z], 0.7); m.ball(STEEL, 1.1, 0, 84.2, 0);
  // The podium and its arcades, the forecourt, and the lake in the park behind.
  const park = oval(28, 78, 80, 0.03, 5);
  m.add(slab(park, 7), LAWN, 0, -6.4, 14).box(STONE, 78, 0.5, 46, 0, 0.5, -26);
  m.box(STONE, 72, 9, 34, 0, 0, 22).box(PALE, 73.4, 0.9, 35.4, 0, 8.6, 22).box(STONE, 34, 13, 24, 0, 0, 20).box(PALE, 35, 0.9, 25, 0, 12.6, 20).add(loft([[0, 7], [2, 6.4], [3.4, 4.2], [4, 1]], 18), GLASS, 0, 13, 20);
  for (const x of spread(14, 66)) { m.window(DARK, 3, 5.6, x, 1.4, 39, 0, 'round', PALE); if (Math.abs(x) > 26) m.window(DARK, 3, 5.6, x, 1.4, 5, Math.PI, 'round', PALE); }
  m.box(PALE, 15, 1, 9, 0, 6, -13).lit(() => m.box(DEEP, 13, 5.4, 6, 0, 0.8, -12)); for (const x of spread(4, 13)) m.column(STEEL, 0.5, 6, x, 0.4, -16.6, 8);
  const lake = around(26).map(a => [Math.cos(a) * 34 * (1 + 0.14 * Math.cos(2 * a + 1)), Math.sin(a) * 17 * (1 + 0.12 * Math.cos(3 * a))] as const);
  m.add(slab(lake.map(([x, z]) => [x * 1.06, z * 1.1] as const), 0.5), STONE, 0, 0.4, 64).add(slab(lake, 0.3), POOL, 0, 0.8, 64);
  m.lit(() => { for (const c of [-15, 15]) { for (const a of around(12)) m.add(loft([[0, 0.25], [4.5, 0.5], [6, 0.05]], 5), PALE, c + Math.cos(a) * 6, 1, 64 + Math.sin(a) * 5); m.add(loft([[0, 0.5], [8, 1], [11, 0.05]], 6), PALE, c, 1, 64); } }, 0.5);
  m.box(PALE, 17, 0.6, 17, 0, 0.8, -36, { y: 0.785 }).box(POOL, 13, 0.3, 13, 0, 1.3, -36, { y: 0.785 });
  for (let i = 0; i < 56; i++) { const a = roll() * 6.28, r = 48 + roll() * 26, x = Math.cos(a) * r, z = 14 + Math.sin(a) * r; if (((x / 40) ** 2 + ((z - 64) / 22) ** 2) < 1 || (Math.abs(x) < 9 && z < -40)) continue; if (i % 4) m.tree(x, 0.5, z, 2.4 + roll() * 1.5, i % 3 ? '#4d9152' : '#74ab52'); else palm(m, x, 0.5, z, 1.2); }
  for (const s of [-1, 1]) for (const z of spread(5, 34)) palm(m, s * 14, 0.8, -32 + z, 1.1);
  return m.build();
}

export default { name: 'Petronas Towers', place: 'Kuala Lumpur', lat: 3.1579, lon: 101.7116, turn: 305, keep: 86, lift: 0.5, build } satisfies Landmark;
