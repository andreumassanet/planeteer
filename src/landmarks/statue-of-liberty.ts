import type { BufferGeometry } from 'three';
import type { Landmark } from './landmark.ts';
import { around, cord, loft, oval, random, slab, spread, stairs, Stage, type P2 } from './parts.ts';

const COPPER = '#86cdb2', FOLD = '#5fae98', STONE = '#f1d7a6', PALE = '#fbe9c3', WALL = '#cda678', LAWN = '#94b865', GOLD = '#ffc33d', DARK = '#4b4a72';

/** The figure, its heels on y = 0 and the torch in its right hand. */
function figure(m: Stage): void {
  const folds = (n: number, deep: number) => (a: number, t: number): number => 1 + deep * (1 - t * 0.8) * Math.cos(n * a + t * 2);
  m.add(loft([[0, 2.7, 2.4], [0.5, 2.55, 2.3], [4, 2.25, 2], [8, 2, 1.7], [11, 1.95, 1.5], [12.6, 2.1, 1.4], [13.6, 1.9, 1.2], [14.3, 0.8, 0.75], [15, 0.6, 0.6]], 44, { ripple: folds(11, 0.09) }), COPPER);
  m.add(loft([[3.6, 2.5, 2.25, 0.2, 0], [5.5, 2.45, 2.15, 0.1, 0], [9, 2.2, 1.85], [12, 2.1, 1.55], [13.4, 1.95, 1.3]], 36, { ripple: (a, t) => 1 + 0.07 * Math.cos(9 * a + t * 5) }), FOLD);
  m.add(cord([[-1.9, 13.4, -0.5], [-0.6, 11.4, -1.75], [1, 9.4, -1.9], [2.2, 7.6, -0.9]], 0.42, 6), COPPER).add(cord([[-2, 12.6, -0.6], [-0.7, 10.2, -1.85], [0.8, 8, -2.05], [2.1, 6.2, -1.1]], 0.36, 6), COPPER);
  m.ball(COPPER, 1.05, 1.65, 13.1, 0).post(COPPER, 1.05, 0.72, 3.4, 1.7, 13, 0, 10, { z: -0.16 }).post(FOLD, 0.9, 0.95, 0.5, 2.2, 16, 0, 10, { z: -0.16 });
  m.post(COPPER, 0.5, 0.36, 3.2, 2.25, 16.2, 0, 9, { z: -0.1 });
  m.at(2.6, 19.2, 0, 0, () => {
    m.lathe(COPPER, [[0.2, -0.6], [0.32, 0.4], [0.8, 0.9], [0.95, 1], [0.95, 1.3], [0.5, 1.3], [0.4, 1.7], [0.62, 1.8]], 0, 0, 0, 12);
    m.lit(() => m.lathe(GOLD, [[0.45, 1.75], [0.75, 2.2], [0.6, 2.9], [0.25, 3.5], [0, 4]], 0, 0, 0, 7));
  });
  m.ball(COPPER, 1, -1.75, 12.7, 0).post(COPPER, 0.8, 0.95, 3, -2.1, 9.9, 0.1, 9, { z: -0.12 }).post(COPPER, 0.72, 0.5, 2.6, -2.1, 10, 0, 9, { x: -1.35 });
  m.box(PALE, 2.1, 3.9, 0.45, -2.25, 9.4, -2.1, { x: 0.12, z: 0.18, y: 0.35 });
  m.add(loft([[14.6, 0.55], [15, 0.78, 0.85], [15.8, 0.86, 0.95], [16.6, 0.8, 0.9], [17.1, 0.35, 0.4]], 14), COPPER);
  m.add(loft([[14.8, 0.75, 0.6, 0, 0.35], [15.6, 1, 0.85, 0, 0.3], [16.6, 0.95, 0.85, 0, 0.25], [17.3, 0.3, 0.3, 0, 0.2]], 12), FOLD);
  m.box(FOLD, 0.24, 0.7, 0.3, 0, 15.35, -0.95);
  m.add(loft([[16.25, 1.02, 1.12], [16.9, 1.18, 1.25]], 16), COPPER);
  m.lit(() => { for (const a of spread(7, 1.5)) m.box(GOLD, 0.24, 0.26, 0.1, Math.sin(a) * 1.13, 16.45, -Math.cos(a) * 1.2, { y: -a }); });
  for (const a of spread(7, 2.5)) m.at(0, 16.4, 0.1, { z: -a, x: 0.25 }, () => m.spire(COPPER, 0.3, 2.3, 0, 0.95, 0, 4));
}

/** Fort Wood's eleven points, the pedestal on it, the figure on that. */
function fort(m: Stage): void {
  const star = (r: number, dip: number): P2[] => around(22, Math.PI / 22).map((a, i) => { const k = i % 2 ? r * dip : r; return [Math.cos(a) * k, Math.sin(a) * k] as const; });
  m.add(slab(star(27, 0.74), 7.5), WALL, 0, -1, 0).add(slab(star(27.6, 0.745), 0.9), PALE, 0, 6.4, 0).add(slab(star(25.6, 0.73), 0.5), LAWN, 0, 7, 0);
  m.taper(STONE, 25, 25, 23, 23, 3.4, 0, 6.4, 0).box(PALE, 24, 0.7, 24, 0, 9.8, 0);
  stairs(m, PALE, 7, 3.6, 6, 7, 0, 6.6, -17.5);
  m.taper(STONE, 15, 15, 12.5, 12.5, 3.6, 0, 10.2, 0).box(PALE, 13.4, 0.8, 13.4, 0, 13.8, 0).taper(STONE, 10.8, 10.8, 8.6, 8.6, 10.4, 0, 14.6, 0);
  for (let k = 0; k < 4; k++) m.at(0, 0, 0, (k * Math.PI) / 2, () => {
    m.pane(DARK, 3.6, 4.4, 0, 18.6, 4.55, 0, 'flat', 0.35);
    for (const x of spread(4, 4.8)) m.box(PALE, 0.7, 4.6, 0.8, x, 18.5, 4.95);
    m.box(PALE, 6.4, 0.8, 1.2, 0, 23, 4.7).box(PALE, 6.4, 0.6, 1.2, 0, 17.9, 5);
    m.window(DARK, 1.8, 2.2, 0, 11, 6.9, 0, 'flat');
    for (const x of spread(9, 11)) m.pane(PALE, 0.7, 0.9, x, 14.7, 5.4, 0, 'round', 0.3, 4);
  });
  m.box(PALE, 10.4, 0.9, 10.4, 0, 24.6, 0).box(STONE, 8.4, 0.7, 8.4, 0, 25.4, 0).post(FOLD, 3.4, 3, 0.6, 0, 26, 0, 20);
  m.lit(() => m.at(0, 26.5, 0, 0, () => figure(m)), 0.3);
}

function build(): BufferGeometry {
  const m = new Stage(), roll = random(5), isle = oval(26, 78, 50, 0.05, 4);
  m.crag(WALL, isle, [[-8, 1.02], [1.6, 1]], 0.4).add(slab(isle.map(([x, z]) => [x * 0.975, z * 0.97] as const), 0.8), LAWN, 0, 1.2, 0);
  m.box(PALE, 40, 0.3, 7, 54, 1.95, 0).add(loft([[1.9, 38, 37], [2.2, 38, 37]], 24), PALE).box(PALE, 12, 2.2, 22, 74, -1, 0).box(WALL, 11, 1, 3, 84, 0.5, 8).box(WALL, 11, 1, 3, 84, 0.5, -8);
  m.at(0, 0.6, 0, 0, () => fort(m), 1.3);
  for (let i = 0; i < 46; i++) { const a = roll() * 6.28, r = 0.62 + roll() * 0.28, x = Math.cos(a) * 74 * r, z = Math.sin(a) * 47 * r; if (Math.hypot(x, z) > 39 && Math.abs(z) > 6) m.tree(x, 1.8, z, 1.8 + roll() * 1.3, i % 3 ? '#5b9455' : '#7bab58'); }
  for (const [x, z] of [[-52, 8], [-50, -14], [54, 24]] as const) m.box(PALE, 12, 4, 7, x, 1.5, z).hip('#c96f4c', 13, 3, 8, 7, x, 5.5, z);
  return m.build();
}

export default { name: 'Statue of Liberty', place: 'New York', lat: 40.6892, lon: -74.0445, turn: 149, keep: 90, afloat: true, build } satisfies Landmark;
