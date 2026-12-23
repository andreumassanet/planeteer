import type { BufferGeometry } from 'three';
import type { Landmark } from './landmark.ts';
import { spread, Stage, type P3 } from './parts.ts';

const STEEL = '#8d9bb4', LIGHT = '#b4bfce', DEEP = '#66718f', STONE = '#f0d5a4', PALE = '#ffecc6', ROAD = '#75728c', LAMP = '#ffd58a', RED = '#e8603c';
const HALF = 31, WIDE = 4.4, DECK = 13;

/** The Coathanger: its plan is the strait's own, its height the relief's. */
function build(): BufferGeometry {
  const m = new Stage(), n = 28, low = (z: number): number => 3 + 24.5 * (1 - (z / HALF) ** 2), high = (z: number): number => { const t = Math.abs(z / HALF); return 14.6 + 19.4 * (1 - t ** 2.1) + 2.2 * Math.max(0, t - 0.82) / 0.18; };
  const z = (i: number): number => -HALF + (i / n) * HALF * 2;
  m.lit(() => {
    for (const x of [-WIDE, WIDE]) for (let i = 0; i < n; i++) {
      const a = z(i), b = z(i + 1), out = i < n / 2;
      m.beam(STEEL, [x, low(a), a], [x, low(b), b], 0.85).beam(LIGHT, [x, high(a), a], [x, high(b), b], 0.8);
      m.beam(STEEL, [x, low(a), a], [x, high(a), a], 0.42).beam(DEEP, [x, out ? high(a) : low(a), a], [x, out ? low(b) : high(b), b], 0.38);
      if (low(a) > DECK + 1) m.box(LIGHT, 0.26, low(a) - DECK, 0.26, x, DECK, a); else if (low(a) < DECK - 1 && i) m.box(STEEL, 0.4, DECK - low(a), 0.4, x, low(a), a);
    }
    for (let i = 0; i <= n; i++) {
      const a = z(i); m.beam(STEEL, [-WIDE, high(a), a], [WIDE, high(a), a], 0.4); if (low(a) > DECK + 4 || low(a) < DECK - 1) m.beam(STEEL, [-WIDE, low(a), a], [WIDE, low(a), a], 0.4);
      if (i < n) { const b = z(i + 1); m.beam(DEEP, [-WIDE, high(a), a], [WIDE, high(b), b], 0.26).beam(DEEP, [WIDE, high(a), a], [-WIDE, high(b), b], 0.26); }
    }
  }, 0.18);
  m.box(STEEL, 10.6, 0.9, 128, 0, DECK - 0.8, 0).box(ROAD, 9.8, 0.4, 128, 0, DECK, 0); for (const x of [-5.1, 5.1]) m.box(LIGHT, 0.2, 1, 128, x, DECK + 0.1, 0); for (const x of [-2.4, 0, 2.4]) m.box(PALE, 0.14, 0.15, 128, x, DECK + 0.38, 0);
  for (const x of [-4.8, 4.8]) for (const q of spread(16, 122)) m.lit(() => m.box(LAMP, 0.4, 0.4, 0.4, x, DECK + 2.4, q)).box(DEEP, 0.14, 2.3, 0.14, x, DECK + 0.2, q);
  // Granite pylons in pairs at the ends of the arch, on one broad abutment.
  for (const s of [-1, 1]) {
    m.taper(STONE, 16.5, 7.4, 15.4, 6.6, 18.2, 0, -8, s * 34.8).box(PALE, 16, 0.6, 7.2, 0, 9.8, s * 34.8);
    for (const x of [-6.3, 6.3]) m.at(x, 0, s * 34.8, 0, () => {
      m.taper(STONE, 4, 6.2, 3.1, 5, 20, 0, 5, 0).box(PALE, 3.9, 0.8, 5.8, 0, 20, 0).taper(STONE, 2.8, 4.4, 2.3, 3.6, 2.2, 0, 24.6, 0).box(PALE, 2.8, 0.5, 4.2, 0, 26.6, 0);
      for (const e of [-1, 1]) m.pane(DEEP, 0.9, 5, 0, 13.4, e * 2.62, e > 0 ? 0 : Math.PI, 'flat', 0.25).pane(DEEP, 1.4, 3, e * 1.62, 14, 0, (e * Math.PI) / 2, 'round', 0.25);
    });
    // Approach spans on tapering stone piers.
    for (const q of [43.5, 50, 56.5, 63]) { m.taper(STONE, 10.6, 2.4, 9.4, 1.6, DECK + 13.2, 0, -14, s * q); }
    for (const x of [-4, 4]) for (let i = 0; i < 9; i++) { const a = s * (38 + i * 2.9), b = s * (38 + (i + 1) * 2.9), up = i % 2; m.beam(STEEL, [x, up ? DECK - 0.8 : DECK - 3, a], [x, up ? DECK - 3 : DECK - 0.8, b], 0.34); }
    for (const x of [-4, 4]) m.box(STEEL, 0.5, 0.5, 26, x, DECK - 3.2, s * 51);
  }
  // Flags at the crown, and climbers on their way up to them.
  for (const x of [-2.2, 2.2]) m.box(PALE, 0.16, 4.4, 0.16, x, high(0), 0).box(x < 0 ? '#3a5fa8' : RED, 0.15, 1.3, 2.2, x, high(0) + 3, 1.1);
  for (let i = 0; i < 9; i++) { const q = -21 + i * 1.3, p: P3 = [WIDE, high(q) + 0.4, q]; m.box(i % 3 ? '#4a6aa6' : RED, 0.28, 0.75, 0.28, ...p); }
  return m.build();
}

export default { name: 'Harbour Bridge', place: 'Sydney', lat: -33.8523, lon: 151.2108, turn: 20, keep: 34, afloat: true, build } satisfies Landmark;
