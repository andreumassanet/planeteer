import type { BufferGeometry } from 'three';
import type { Landmark } from './landmark.ts';
import { cut, oval, random, spread, Stage, type P2 } from './parts.ts';

const RED = '#f05a33', DEEP = '#c23f30', DARK = '#5c4256', BARK = '#8d6a58', GOLD = '#ffc956', STONE = '#b9a78f', WEED = '#6f8a5c';

/** The great gate at three times the scale of a house, its feet on the sea bed. */
function build(): BufferGeometry {
  const m = new Stage(), roll = random(8);
  /** A beam that sweeps up to its ends. */
  const sweep = (w: number, low: number, h: number, lift: number, lean: number): P2[] => {
    const at = (x: number, y: number): P2 => [x, y + lift * Math.abs(x / (w / 2)) ** 2.6], n = 14, under = spread(n, w).map(x => at(x, low)), over = spread(n, w + lean * 2).map(x => at(x, low + h));
    return [...under, ...over.reverse()];
  };
  for (const s of [-1, 1]) {
    // The main pillars are whole camphor trunks: thick, a little crooked, wide at the root.
    m.lathe(RED, [[3.4, -9], [3.2, 0], [2.7, 2.4], [2.35, 7], [2.2, 14], [2.05, 22]], s * 9.2, 0, 0, 14, { z: s * 0.035 }).lathe(DARK, [[3.5, -9], [3.35, 0.9], [2.95, 2.3], [2.6, 2.4]], s * 9.2, 0, 0, 14, { z: s * 0.035 });
    for (const z of [-1, 1]) {
      m.lathe(RED, [[1.7, -9], [1.5, 0], [1.2, 3], [1.05, 13]], s * 9.4, 0, z * 7.6, 10, { x: -z * 0.05 }).lathe(DARK, [[1.85, -9], [1.65, 0.8], [1.35, 1.9], [1.2, 2]], s * 9.4, 0, z * 7.6, 10, { x: -z * 0.05 });
      m.taper(BARK, 4.4, 4.4, 1.2, 1.2, 1.6, s * 9.4, 13, z * 7);
    }
    m.box(RED, 1, 1.5, 17.6, s * 9.4, 10, 0).box(RED, 0.9, 1.3, 17.2, s * 9.4, 4.6, 0).box(DEEP, 1.3, 0.8, 1.6, s * 9.4, 11.6, 0);
    m.box(DARK, 5.2, 0.7, 5.2, s * 8.5, 21.4, 0);
    m.box(DEEP, 2.4, 1, 1.9, s * 12.4, 15.2, 0);
    for (const z of [-1, 1]) m.lit(() => m.add(cut(Array.from({ length: 10 }, (_, i) => [Math.cos(i * 0.628) * 0.9, Math.sin(i * 0.628) * 0.9] as const), 0.2), GOLD, s * 15.6, 24.6, z * 2.02), 0.5);
  }
  m.box(RED, 27, 2, 1.7, 0, 15, 0);
  m.add(cut(sweep(33, 21.9, 1.9, 1.5, 0.5), 3), RED).add(cut(sweep(35, 23.7, 1.8, 1.7, 0.9), 3.8), DEEP);
  m.add(cut(sweep(37, 25.5, 0.8, 1.9, 0.5), 5.4), BARK).add(cut(sweep(37.4, 26.3, 0.7, 1.95, 0.3), 4), DARK).add(cut(sweep(37.6, 27, 0.6, 2, 0.2), 1.6), BARK);
  m.box(RED, 1.2, 5, 1.2, 0, 17, 0); for (const z of [-1, 1]) m.box(DARK, 3.4, 4.6, 0.5, 0, 17.2, z * 0.9).lit(() => m.box(GOLD, 2.4, 3.4, 0.3, 0, 17.8, z * 1.15), 0.35).box(GOLD, 3.7, 0.4, 0.7, 0, 21.6, z * 0.9);
  // Stones and weed round the feet, bare at low tide.
  for (const s of [-1, 1]) for (let i = 0; i < 15; i++) { const a = roll() * 6.28, d = 3.8 + roll() * 3.4, r = 0.6 + roll() * 0.9; m.crag(i % 3 ? STONE : WEED, oval(6, r, r, 0.2, i), [[-4, 1.6], [0.2, 1], [r * 0.7, 0.5]], 0.2, i, s * 9.3 + Math.cos(a) * d, 0, Math.sin(a) * d * 2); }
  return m.build();
}

export default { name: 'Itsukushima Torii', place: 'Miyajima', lat: 34.2982, lon: 132.3171, turn: 313, keep: 30, afloat: true, build } satisfies Landmark;
