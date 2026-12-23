import type { BufferGeometry } from 'three';
import type { Landmark } from './landmark.ts';
import { along, cord, loft, spread, Stage, type P3 } from './parts.ts';

const RED = '#e8512f', DEEP = '#bd3a2c', LIGHT = '#ff7a4d', STONE = '#ecd2a2', ROAD = '#6d6a86', LAMP = '#ffd27a';
/** The road runs on at its height until the hills on both shores come up to it. */
const DECK = 20, TOP = 62, HALF = 67, WIDE = 5, NORTH = -252, SOUTH = 226;

function tower(m: Stage, z: number): void {
  m.at(0, 0, z, 0, () => {
    m.add(loft([[-8, 12, 8], [4, 11.5, 7.6]], 20), STONE);
    m.box(STONE, 17, 3, 9, 0, 2, 0);
    for (const x of [-WIDE, WIDE]) {
      // Five lifts, each slimmer than the one under it.
      [[4, 5, 4.6, 16], [20, 4.5, 4.1, 12], [32, 4, 3.6, 10.4], [42.4, 3.5, 3.2, 9.6], [52, 3, 2.8, 9.4]].forEach(([y, d, w, h]) => {
        m.box(RED, w! * 0.62, h!, d!, x, y!, 0).box(RED, w!, h!, d! * 0.62, x, y!, 0).box(DEEP, w! * 0.66, h! - 1.6, 0.3, x, y! + 0.8, d! / 2 + 0.05).box(DEEP, w! * 0.66, h! - 1.6, 0.3, x, y! + 0.8, -d! / 2 - 0.05);
        m.box(LIGHT, w! + 0.3, 0.6, d! * 0.7, x, y! + h! - 0.2, 0);
      });
      m.box(LIGHT, 3.6, 1.2, 4, x, TOP - 0.6, 0);
    }
    for (const y of [31.6, 42, 51.6, 59.6]) {
      m.box(RED, WIDE * 2, 2.8, 2.2, 0, y - 1.5, 0).box(LIGHT, WIDE * 2, 0.5, 2.6, 0, y + 1.1, 0);
      for (const x of spread(6, 6)) m.box(DEEP, 0.5, 1.9, 2.5, x, y - 1, 0);
    }
    for (const s of [-1, 1]) for (const [a, b] of [[5, 11.5], [11.5, 18]] as const) m.beam(RED, [-WIDE, a, s], [WIDE, b, s], 0.6).beam(RED, [WIDE, a, s], [-WIDE, b, s], 0.6);
    m.box(RED, WIDE * 2, 1.4, 2.4, 0, 11, 0);
    m.lit(() => { for (const x of [-WIDE, WIDE]) m.box('#ff6a4a', 0.6, 0.9, 0.6, x, TOP + 0.6, 0); });
  });
}
function build(): BufferGeometry {
  const m = new Stage(), long = SOUTH - NORTH, parts = 10, part = long / parts;
  tower(m, -HALF); tower(m, HALF);
  // In lengths, so that it bends with the planet.
  for (let i = 0; i < parts; i++) {
    const mid = NORTH + (i + 0.5) * part;
    m.box(ROAD, 9, 0.5, part, 0, DECK + 0.2, mid).box(RED, 10, 0.6, part, 0, DECK - 0.5, mid).box(DEEP, 8.6, 0.5, part, 0, DECK - 3, mid);
    for (const x of [-2.2, 0, 2.2]) m.box(STONE, 0.18, 0.2, part, x, DECK + 0.62, mid);
    for (const x of [-WIDE, WIDE]) m.box(LIGHT, 0.4, 1.1, part, x, DECK, mid).box(RED, 0.5, 0.5, part, x, DECK - 3, mid);
  }
  for (const x of [-WIDE, WIDE]) {
    const n = Math.round(long / 4.2), step = long / n;
    for (let i = 0; i < n; i++) { const z = NORTH + i * step, up = i % 2; m.beam(RED, [x, DECK - (up ? 0.4 : 2.8), z], [x, DECK - (up ? 2.8 : 0.4), z + step], 0.42); }
    // The main cable and its hangers.
    const high = (z: number): number => Math.abs(z) <= HALF ? DECK + 2.4 + (TOP - DECK - 1.8) * (z / HALF) ** 2 : DECK + 1 + (TOP - DECK - 0.4) * (1 - (Math.abs(z) - HALF) / 38) ** 1.25;
    const side = (s: number): P3[] => Array.from({ length: 8 }, (_, i) => { const z = s * (HALF + (i / 7) * 37.9); return [x, high(z), z] as const; });
    m.add(cord(Array.from({ length: 23 }, (_, i) => { const z = -HALF + (i / 22) * HALF * 2; return [x, high(z), z] as const; }), 0.42, 6, 60), LIGHT).add(cord(side(1), 0.42, 6, 20), LIGHT).add(cord(side(-1), 0.42, 6, 20), LIGHT);
    for (let z = -HALF - 34; z <= HALF + 34; z += 3.35) if (high(z) > DECK + 2 && Math.abs(Math.abs(z) - HALF) > 2.4) m.box(LIGHT, 0.17, high(z) - DECK - 0.5, 0.17, x, DECK + 0.6, z);
    for (let z = NORTH + 6; z < SOUTH; z += 11) { m.box(DEEP, 0.25, 3.4, 0.25, x * 0.94, DECK + 0.6, z); m.lit(() => m.box(LAMP, 1.1, 0.35, 0.45, x * 0.84, DECK + 3.9, z)); }
  }
  // Pylons at the ends of the side spans, the arch over the fort, and the trestles on shore.
  for (const z of [-HALF - 39, HALF + 39]) for (const x of [-WIDE, WIDE]) m.box(STONE, 4, DECK + 14, 5, x, -8, z).box('#fbe8c0', 4.6, 0.9, 5.6, x, DECK + 6, z).box(DEEP, 0.3, 8, 1.4, x + Math.sign(x) * 1.95, DECK - 6, z);
  for (const [a, b] of [[NORTH + 2, -HALF - 42], [HALF + 42, SOUTH - 1]] as const) for (let z = a; z <= b; z += 7) {
    for (const x of [-3.6, 3.6]) m.box(RED, 0.8, DECK + 14, 0.8, x, -16, z);
    m.beam(RED, [-3.6, 2, z], [3.6, 16, z], 0.4).beam(RED, [3.6, 2, z], [-3.6, 16, z], 0.4);
  }
  return m.build();
}

export default { name: 'Golden Gate Bridge', place: 'San Francisco', lat: 37.82, lon: -122.4785, turn: 355.6, keep: 60, clear: [...along([0, -262], [0, -66], 14), ...along([0, 66], [0, 240], 14)], afloat: true, build } satisfies Landmark;
