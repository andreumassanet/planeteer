import type { BufferGeometry } from 'three';
import type { Landmark } from './landmark.ts';
import { loft, oval, palm, random, slab, spread, stairs, Stage, type P2 } from './parts.ts';

const BRICK = '#d98a5c', DEEP = '#b9654d', PALE = '#efb27c', WHITE = '#fff0d6', CREAM = '#f0d8b4', GOLD = '#ffc23e', DARK = '#57384e', EARTH = '#e6b878', LEAF = '#7ea04e', GREEN = '#5d9150';

const BELL: readonly P2[] = [[1.25, 0], [1.25, 0.2], [1.05, 0.28], [1.1, 0.5], [0.92, 0.75], [0.78, 1.25], [0.52, 1.62], [0.4, 1.72], [0.44, 1.86], [0.33, 1.98], [0.35, 2.1], [0.2, 2.5], [0.08, 3.1], [0, 3.6]];
const SMALL: readonly P2[] = [[1.2, 0], [1.05, 0.5], [0.7, 1.35], [0.38, 1.8], [0, 3.4]];
const bell = (m: Stage, colour: string, r: number, x: number, y: number, z: number, sides = 12): void => { m.lathe(colour, (r < 4 ? SMALL : BELL).map(([a, b]) => [a * r, b * r] as const), x, y, z, sides); };
/** The tall curved tower of the temples, square in plan with notched corners. */
function spire(m: Stage, colour: string, tip: string, r: number, h: number, y: number): void {
  m.add(loft(Array.from({ length: 8 }, (_, i) => { const t = i / 7; return [h * 0.62 * t, r * (1 - 0.62 * t ** 1.7)] as const; }), 16, { power: 5, crisp: true, ripple: a => 0.95 + 0.06 * Math.cos(8 * a) }), colour, 0, y, 0);
  for (let i = 1; i < 6; i++) { const w = r * (1 - 0.62 * (i / 6) ** 1.7) * 1.88; m.box(tip, w, h * 0.02, w, 0, y + (h * 0.62 * i) / 6, 0); }
  bell(m, tip, r * 0.36, 0, y + h * 0.61, 0, 10);
}
/** Terraces, each with bells at its corners and teeth along its edge. */
function steps(m: Stage, colour: string, trim: string, w: number, h: number, n: number, shrink: number, y: number, corner = 1): void {
  for (let i = 0; i < n; i++) {
    const s = w - i * shrink, a = y + i * h; m.box(colour, s, h + 0.1, s, 0, a, 0).box(trim, s + 0.6, 0.4, s + 0.6, 0, a + h - 0.3, 0).box(trim, s + 0.4, 0.4, s + 0.4, 0, a + 0.15, 0);
    if (corner) for (const x of [-1, 1]) for (const z of [-1, 1]) m.spire(trim, 0.85 * corner, 2.4 * corner, x * (s / 2 - 0.9), a + h, z * (s / 2 - 0.9), 5);
    for (let k = 0; k < 4; k++) m.at(0, a + h, 0, (k * Math.PI) / 2, () => { for (const x of spread(Math.floor(s / 6), s - 5)) m.box(colour, 1, 0.8, 0.5, x, 0, s / 2 - 0.3); });
  }
}
/** A porch with a flame-headed arch. */
function porch(m: Stage, colour: string, trim: string, w: number, h: number, z: number, deep: number): void {
  m.box(colour, w, h, deep, 0, 0, z + deep / 2).gable(trim, deep + 0.4, w * 0.4, w + 0.8, 0, h, z + deep / 2, { y: Math.PI / 2 }).pane(trim, w * 0.72, h * 0.96, 0, 0, z + deep, 0, 'pointed', 0.25).pane(DARK, w * 0.42, h * 0.72, 0, 0, z + deep + 0.2, 0, 'pointed', 0.2);
}
const four = (m: Stage, draw: () => void): void => { for (let k = 0; k < 4; k++) m.at(0, 0, 0, (k * Math.PI) / 2, draw); };
const windows = (m: Stage, trim: string, n: number, span: number, y: number, z: number, h = 2.6): void => { for (const x of spread(n, span)) m.pane(trim, 2, h + 0.8, x, y - 0.2, z, 0, 'pointed', 0.2, 4).pane(DARK, 1.1, h, x, y, z + 0.1, 0, 'pointed', 0.25, 4); };

function build(): BufferGeometry {
  const m = new Stage(), roll = random(44), taken: [number, number, number][] = [];
  const put = (x: number, z: number, r: number, yaw: number, scale: number, draw: () => void): void => { taken.push([x, z, r]); m.add(slab(oval(14, r * 1.06, r * 1.06, 0.07, Math.round(x + 200)), 6), EARTH, x, -5.7, z).at(x, 0.3, z, yaw, draw, scale); };
  // Ananda, white and gilded, a cross with a porch to each quarter.
  put(34, -42, 36, 0.06, 1.05, () => {
    m.box(CREAM, 60, 2.2, 60, 0, -0.6, 0); for (const s of [-1, 1]) for (const [w, d, x, z] of [[60, 0.8, 0, s * 29.6], [0.8, 60, s * 29.6, 0]] as const) m.box(WHITE, w, 2.4, d, x, 1.4, z);
    m.box(WHITE, 30, 9, 30, 0, 1.4, 0).box(CREAM, 30.6, 0.6, 30.6, 0, 9.8, 0); four(m, () => { windows(m, CREAM, 4, 22, 3.2, 15); m.at(0, 1.4, 0, 0, () => porch(m, WHITE, CREAM, 8, 8, 14, 9)); });
    steps(m, WHITE, CREAM, 26, 1.9, 4, 3.6, 10.4); m.lit(() => { spire(m, GOLD, '#ffdd80', 5.2, 19, 18); for (const x of [-1, 1]) for (const z of [-1, 1]) bell(m, GOLD, 1.4, x * 12.6, 10.4, z * 12.6, 8); }, 0.4);
  });
  // Thatbyinnyu, the tallest: one great cube on another.
  put(-40, -22, 30, 0.1, 1.08, () => {
    m.box(CREAM, 40, 2, 40, 0, -0.6, 0).box(WHITE, 32, 8, 32, 0, 1.2, 0); four(m, () => { windows(m, CREAM, 6, 26, 3, 16, 3); windows(m, CREAM, 4, 13, 18, 10, 3); });
    m.at(0, 1.2, 0, Math.PI / 2, () => porch(m, WHITE, CREAM, 10, 8, 15, 7)); steps(m, WHITE, CREAM, 29, 1.7, 3, 2.6, 9); m.box(WHITE, 20, 10.4, 20, 0, 14, 0).box(CREAM, 20.6, 0.6, 20.6, 0, 23.8, 0);
    steps(m, WHITE, CREAM, 17.4, 1.6, 3, 2.6, 24.3); m.lit(() => spire(m, CREAM, WHITE, 4.6, 15, 29), 0.3);
  });
  // Dhammayangyi, broad and unfinished, all brick.
  put(44, 48, 36, -0.08, 1.05, () => {
    m.box(DEEP, 52, 1.6, 52, 0, -0.6, 0).box(BRICK, 38, 9, 38, 0, 0.8, 0); four(m, () => { windows(m, PALE, 6, 31, 3, 19, 3.4); m.at(0, 0.8, 0, 0, () => porch(m, BRICK, PALE, 9.4, 8.4, 18, 6)); });
    steps(m, BRICK, PALE, 35, 2.4, 6, 4.4, 9.8); m.box(DEEP, 6.4, 3.4, 6.4, 0, 24, 0).taper(BRICK, 5, 5, 3, 3.4, 2.4, 0.4, 27.2, 0);
  });
  // Shwesandaw: five steep terraces and a white bell.
  put(-28, 52, 24, 0.14, 1.1, () => { steps(m, PALE, WHITE, 30, 3, 5, 3.8, -0.4); four(m, () => stairs(m, WHITE, 3.4, 15, 10.4, 20, 0, -0.4, -17.4)); m.post(WHITE, 6.4, 5.6, 1.8, 0, 14.6, 0, 8); m.lit(() => { bell(m, WHITE, 4.4, 0, 16, 0, 20); m.lathe(GOLD, [[1.1, 0], [0.6, 2.4], [0, 5]], 0, 27, 0, 8); }, 0.3); });
  // A stupa of beaten gold, and a middle-sized temple by the track.
  put(-92, 22, 20, 0, 1, () => { steps(m, GOLD, '#ffe08a', 22, 1.9, 3, 3.6, -0.4, 1.2); m.lit(() => bell(m, GOLD, 5.6, 0, 5.2, 0, 24), 0.55); four(m, () => stairs(m, WHITE, 3, 5.6, 5, 8, 0, -0.4, -12.8)); });
  const shrine = (tone: string, trim: string): void => { m.box(DEEP, 15, 1.2, 15, 0, -0.6, 0).box(tone, 12, 6, 12, 0, 0.5, 0).box(trim, 12.6, 0.5, 12.6, 0, 6.2, 0); four(m, () => windows(m, trim, 2, 7, 2, 6, 2)); m.at(0, 0.5, 0, Math.PI, () => porch(m, tone, trim, 5, 5, 5.4, 4)); steps(m, tone, trim, 10, 1.1, 3, 2, 6.6, 0.7); spire(m, tone, trim, 2.5, 9, 9.8); };
  for (const [x, z, s] of [[94, 4, 1.5], [-86, -44, 1.3], [-4, 14, 1.15], [-72, 74, 1.4], [88, -76, 1.2], [6, 94, 1.2], [-24, -88, 1.35], [94, 78, 1.1]] as const) put(x, z, 13 * s, roll() * 0.3 + (roll() > 0.5 ? Math.PI : 0), s, () => shrine(x > 90 ? PALE : BRICK, x < -80 ? WHITE : PALE));
  // Small stupas and shrines wherever there is room, then scrub and toddy palms.
  for (let i = 0, made = 0; i < 700 && made < 40; i++) {
    const a = roll() * 6.28, r = Math.sqrt(roll()) * 124, x = Math.cos(a) * r, z = Math.sin(a) * r, s = 0.8 + roll() * 0.8; if (taken.some(([u, v, w]) => Math.hypot(u - x, v - z) < w + 5 * s + 1)) continue;
    const tone = made % 5 === 0 ? WHITE : made % 3 ? BRICK : PALE; put(x, z, 5 * s, roll(), s, () => { m.box(DEEP, 7, 1.6, 7, 0, -0.6, 0).box(tone, 5.4, 1.4, 5.4, 0, 0.9, 0); if (made % 2) bell(m, tone, 2, 0, 2.2, 0, 10); else { m.box(tone, 4.4, 3, 4.4, 0, 2, 0).pane(DARK, 1.4, 2.4, 0, 1, -2.7, Math.PI, 'pointed', 0.3); bell(m, tone, 1.5, 0, 5, 0, 8); } }); made++;
  }
  for (let i = 0; i < 84; i++) { const a = roll() * 6.28, r = Math.sqrt(roll()) * 130, x = Math.cos(a) * r, z = Math.sin(a) * r; if (taken.some(([u, v, w]) => Math.hypot(u - x, v - z) < w * 0.98 + 1.5)) continue; if (i % 6) m.tree(x, 0, z, 1.6 + roll() * 1.7, i % 3 ? LEAF : GREEN); else palm(m, x, 0, z, 1.1 + roll() * 0.3, '#87a24c'); }
  return m.build();
}

export default { name: 'Temples of Bagan', place: 'Bagan', lat: 21.1717, lon: 94.8585, turn: 0, keep: 128, ground: { base: 17, beds: [{ line: [[-40, -0.2, 0], [40, -0.2, 0]], flat: 106, skirt: 40, dry: 'grass' }] }, build } satisfies Landmark;
