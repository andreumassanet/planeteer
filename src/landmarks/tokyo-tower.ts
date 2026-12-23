import type { BufferGeometry } from 'three';
import type { Landmark } from './landmark.ts';
import { random, spread, Stage, type P3 } from './parts.ts';

const RED = '#f0592f', WHITE = '#fff1dc', GLASS = '#5b7ba8', STONE = '#ecd6ae', DARK = '#4d5480', LAMP = '#ffd98c';

/** Half the width of the frame at a height. */
const PROFILE = [[0, 21], [12, 17], [26, 12.6], [44, 8.8], [62, 6.4], [78, 5.2], [100, 3.8], [124, 2.5], [138, 1.5]] as const;
function half(y: number): number {
  for (let i = 1; i < PROFILE.length; i++) { const [a, p] = PROFILE[i - 1]!, [b, q] = PROFILE[i]!; if (y <= b) return p + ((q - p) * (y - a)) / (b - a); }
  return 1.5;
}

function build(): BufferGeometry {
  const m = new Stage(), roll = random(2);
  const tint = (y: number): string => y < 62 ? RED : y < 78 ? WHITE : y < 94 ? RED : y < 108 ? WHITE : y < 126 ? RED : WHITE;
  const stops = [0, 6, 12, 19, 26, 32, 38, 44, 50, 56, 62, 70, 78, 82, 86, 90, 94, 97.5, 101, 104.5, 108, 112, 116, 120, 124, 129, 133.5, 138];
  m.lit(() => {
    for (let i = 1; i < stops.length; i++) {
      const a = stops[i - 1]!, b = stops[i]!, p = half(a), q = half(b), c = tint(a + 0.1), leg = a < 44 ? 1.7 - a * 0.012 : a < 78 ? 1 : 0.62, web = a < 44 ? 0.62 : a < 78 ? 0.5 : 0.34;
      for (let k = 0; k < 4; k++) m.at(0, 0, 0, (k * Math.PI) / 2, () => {
        m.beam(c, [p, a, p], [q, b, q], leg);
        // The lowest stage is open: each leg is a latticed foot, joined by an arch.
        if (b <= 19) {
          const w = 5.2 - a * 0.05, v = 5.2 - b * 0.05;
          for (const [s, t] of [[1, 0], [0, 1]] as const) { const from: P3 = [p - w * s, a, p - w * t], to: P3 = [q - v * s, b, q - v * t]; m.beam(c, from, to, leg * 0.6).beam(c, [p, a, p], to, web).beam(c, from, [q, b, q], web).beam(c, to, [q, b, q], web); }
        } else { m.beam(c, [-p, a, p], [q, b, q], web).beam(c, [p, a, p], [-q, b, q], web).beam(c, [-q, b, q], [q, b, q], web); if (a < 44) m.beam(c, [0, a, p], [0, b, q], web); }
      });
    }
    for (let k = 0; k < 4; k++) m.at(0, 0, 0, (k * Math.PI) / 2, () => { const z = (y: number): number => half(y); for (const s of [-1, 1]) m.beam(RED, [s * 13, 8, z(8)], [s * 9, 15, z(15)], 0.8).beam(RED, [s * 9, 15, z(15)], [0, 19, z(19)], 0.8); m.beam(RED, [-half(19), 19, half(19)], [half(19), 19, half(19)], 1); });
    for (const x of [-1, 1]) for (const z of [-1, 1]) m.beam(WHITE, [x * 1.5, 26, z * 1.5], [x * 1.3, 62, z * 1.3], 0.4);
  }, 0.45);
  m.box(WHITE, 2.6, 54, 2.6, 0, 14, 0);
  // The main deck in two floors, then the upper deck.
  m.taper(WHITE, 13, 13, 17, 17, 2.4, 0, 61, 0).box(WHITE, 17.4, 1, 17.4, 0, 63.2, 0).lit(() => m.box(LAMP, 16.6, 2.4, 16.6, 0, 64.2, 0)).box(WHITE, 17.6, 1.1, 17.6, 0, 66.6, 0).lit(() => m.box(LAMP, 16.4, 2.4, 16.4, 0, 67.6, 0)).box(WHITE, 17.6, 1, 17.6, 0, 70, 0).taper(RED, 14, 14, 11.4, 11.4, 1.6, 0, 71, 0);
  for (let k = 0; k < 4; k++) m.at(0, 0, 0, (k * Math.PI) / 2, () => { for (const x of spread(10, 15.4)) m.box(DARK, 0.4, 5.8, 0.4, x, 64, 8.35); });
  m.post(WHITE, 3.6, 4.7, 1.4, 0, 122.6, 0, 16).lit(() => m.post(LAMP, 4.5, 4.5, 2, 0, 124, 0, 16)).post(WHITE, 4.8, 4.8, 0.8, 0, 126, 0, 16).post(RED, 4, 2.6, 1.4, 0, 126.8, 0, 16);
  m.post(WHITE, 1.1, 0.95, 9, 0, 137, 0, 8).post(RED, 0.85, 0.7, 9, 0, 146, 0, 8).post(WHITE, 0.6, 0.45, 7, 0, 155, 0, 6).post(RED, 0.35, 0.1, 6, 0, 162, 0, 6);
  for (const y of [138, 142, 149, 153]) m.box(RED, 3, 0.5, 3, 0, y, 0, { y: 0.78 });
  // Foot Town under the legs, four white pads, the trees of Shiba.
  m.box('#c9b08a', 66, 6, 60, 0, -5.4, 0).box(STONE, 27, 10, 24, 0, 0, 0).box(WHITE, 28, 0.9, 25, 0, 9.6, 0).box(RED, 28.2, 0.8, 25.2, 0, 6.6, 0);
  for (const s of [-1, 1]) { for (const y of [1.2, 4, 7.6]) for (const x of spread(8, 23)) m.window(GLASS, 2, 1.7, x, y, s * 12, s > 0 ? 0 : Math.PI, 'flat'); for (const z of [-1, 1]) m.taper(STONE, 9, 9, 6, 6, 2.6, s * 19.4, 0, z * 19.4); }
  m.box(WHITE, 12, 0.6, 5, 0, 3.4, -14).box(RED, 12, 0.5, 5.2, 0, 4, -14);
  for (let i = 0; i < 46; i++) { const a = roll() * 6.28, r = 31 + roll() * 12; m.tree(Math.cos(a) * r, 0, Math.sin(a) * r, 2.2 + roll() * 1.5, i % 3 ? '#4f8f52' : '#7bab55'); }
  return m.build();
}

export default { name: 'Tokyo Tower', place: 'Tokyo', lat: 35.6586, lon: 139.7454, turn: 40, keep: 50, lift: 0.5, build } satisfies Landmark;
