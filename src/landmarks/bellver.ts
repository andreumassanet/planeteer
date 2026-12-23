import { TorusGeometry, type BufferGeometry } from 'three';
import type { Landmark } from './landmark.ts';
import { around, oval, random, Stage } from './parts.ts';

const GOLD = '#f0c281', PALE = '#fbdca4', DARK = '#c98f5c', GLASS = '#46507a', PINE = '#3f7a58', LIGHT = '#5f8f50', EARTH = '#d9b27c';
const PI = Math.PI;

/** Bellver: a round castle about a round court, three towers on its wall, the keep apart on the north. */
function build(): BufferGeometry {
  const m = new Stage(), next = random(7);
  m.crag(LIGHT, oval(26, 42, 42, 0.05, 3), [[-26, 1.25], [-12, 1.12], [-2, 1], [0.6, 0.84]], 1.4, 4);
  // The dry moat between its outer bank and the battered foot of the wall.
  m.lathe(EARTH, [[33, -4], [32, 2.2], [29.6, 2.2], [28.4, -1], [18, -1]], 0, 0, 0, 40).lathe(DARK, [[23, -2], [20, 5.4]], 0, 0, 0, 40).lathe(GOLD, [[20, 5.2], [19.4, 17]], 0, 0, 0, 40).lathe(PALE, [[19.8, 6], [20.3, 6], [20.3, 6.7], [19.6, 6.7]], 0, 0, 0, 40).lathe(PALE, [[19.3, 16], [20.2, 17.4]], 0, 0, 0, 40);
  m.lathe(PALE, [[20.2, 17.4], [20.2, 18.4], [19, 18.4], [19, 17.4], [10.6, 16.6]], 0, 0, 0, 40);
  for (const a of around(36)) m.box(PALE, 1.7, 1.3, 1, Math.cos(a) * 19.6, 18.3, Math.sin(a) * 19.6, { y: PI / 2 - a });
  for (const a of around(24, 0.13)) m.window(GLASS, 0.9, 2, Math.cos(a) * 19.6, 12, Math.sin(a) * 19.6, PI / 2 - a, 'pointed', PALE);
  // The court: round arches below, pointed ones on slim columns above, a well in the middle.
  m.post(PALE, 14, 14, 3, 0, -1.2, 0, 32).lit(() => m.lathe(DARK, [[14, 1], [14, 16.5]], 0, 0, 0, 32), 0.6);
  const n = 21, pitch = (2 * PI * 10.9) / n;
  for (const a of around(n)) m.at(Math.cos(a) * 10.8, 0.8, Math.sin(a) * 10.8, -PI / 2 - a, () => { m.arcade(GOLD, 1, pitch + 0.05, 7.6, pitch * 0.7, 6.2, 1).arcade(PALE, 1, pitch + 0.05, 7.8, pitch * 0.74, 6.4, 0.8, 0, 7.6, 0, 0, 'pointed').column(PALE, 0.26, 4.4, 0, 7.6, -0.3, 6); });
  m.add(new TorusGeometry(10.9, 0.5, 4, 40).rotateX(PI / 2), PALE, 0, 8.4, 0).post(DARK, 1.6, 1.6, 1.4, 0, 1.7, 0, 12).post(GLASS, 1.1, 1.1, 0.2, 0, 3, 0, 12);
  for (const a of [0, PI / 2, PI]) {
    const x = Math.cos(a) * 20.4, z = Math.sin(a) * 20.4;
    m.post(DARK, 6.6, 5, 7, x, -2, z, 20).post(GOLD, 5, 4.7, 16.4, x, 4.8, z, 20).post(PALE, 4.9, 5.4, 1, x, 20.8, z, 20);
    for (const b of around(12)) m.box(PALE, 1.5, 1.3, 0.8, x + Math.cos(b) * 4.9, 21.6, z + Math.sin(b) * 4.9, { y: PI / 2 - b }); for (const b of [-0.8, 0, 0.8]) m.window(GLASS, 0.8, 1.9, x + Math.cos(a + b) * 4.8, 14, z + Math.sin(a + b) * 4.8, PI / 2 - a - b, 'round');
  }
  for (const a of around(4, PI / 4)) m.post(GOLD, 2, 1.8, 14, Math.cos(a) * 20, 4, Math.sin(a) * 20, 12).post(PALE, 2.1, 2.1, 0.7, Math.cos(a) * 20, 17.6, Math.sin(a) * 20, 12);
  // The keep, joined to the roof by one high arch.
  m.post(DARK, 8, 6.4, 7, 0, -4, -31, 24).post(GOLD, 6.2, 5.6, 28, 0, 2.6, -31, 24).post(PALE, 6.1, 6.1, 0.8, 0, 20, -31, 24).post(PALE, 5.7, 6.7, 1.6, 0, 30, -31, 24).post(PALE, 6.7, 6.7, 1.4, 0, 31.6, -31, 24);
  for (const a of around(14)) m.box(PALE, 1.7, 1.5, 0.9, Math.cos(a) * 6.2, 32.9, -31 + Math.sin(a) * 6.2, { y: PI / 2 - a }); for (const a of around(6, 0.5)) for (const y of [11, 24]) m.window(GLASS, 0.9, 2.2, Math.cos(a) * 5.75, y, -31 + Math.sin(a) * 5.75, PI / 2 - a, 'pointed', PALE);
  m.arcade(PALE, 1, 9, 6, 6.6, 4.6, 2.6, 1.3, 11.4, -22.6, PI / 2, 'pointed', 8).post(PALE, 0.2, 0.12, 7, 0, 33, -31, 5).box('#d8492f', 3, 1.9, 0.16, 1.6, 37.6, -31);
  for (let i = 0; i < 70; i++) { const a = next() * PI * 2, r = 36 + next() * 8; if (Math.abs(a - PI / 2) < 0.14) continue; m.tree(Math.cos(a) * r, -1 - (r - 36) * 0.3, Math.sin(a) * r, 2.2 + next() * 1.1, i % 3 ? PINE : LIGHT); }
  m.box(EARTH, 5, 4, 24, 0, -2.4, 34, { x: 0.02 });
  return m.build();
}

export default { name: 'Castell de Bellver', place: 'Palma', lat: 39.56385, lon: 2.61929, turn: 0, keep: 46, lift: 1, build } satisfies Landmark;
