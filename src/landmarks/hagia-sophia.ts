import type { BufferGeometry } from 'three';
import type { Landmark } from './landmark.ts';
import { around, spread, Stage, type P2 } from './parts.ts';

const WALL = '#eda27a', PALE = '#fbd8a8', STONE = '#fbeccb', LEAD = '#a9bab6', GLASS = '#46507a', GOLD = '#f3b53c', BRICK = '#d9714e', PAVE = '#e6cba0', LAWN = '#86b056';
const PI = Math.PI;

function crescent(m: Stage, x: number, y: number, z: number, s = 1): void {
  m.post(GOLD, 0.16 * s, 0.1 * s, 2 * s, x, y, z, 5).ball(GOLD, 0.42 * s, x, y + 0.6 * s, z);
  const h = y + 2.6 * s; for (let i = 0; i < 6; i++) { const a = -0.6 + (i / 6) * (PI + 1.2) + PI, b = a + (PI + 1.2) / 6; m.beam(GOLD, [x + Math.cos(a) * 0.75 * s, h + Math.sin(a) * 0.75 * s, z], [x + Math.cos(b) * 0.75 * s, h + Math.sin(b) * 0.75 * s, z], 0.26 * s); }
}
/** A shallow lead dome on a ring of windows. */
function drum(m: Stage, r: number, y: number, x: number, z: number, n: number, low: number, rise: number, from = 0, to = PI * 2): void {
  m.post(PALE, r, r, low, x, y, z, 32).post(STONE, r * 1.04, r * 1.04, 0.4, x, y + low - 0.2, z, 32).dome(LEAD, r * 1.01, rise, x, y + low, z, 32, 7);
  for (let i = 0; i < n; i++) { const a = from + ((i + 0.5) / n) * (to - from); m.window(GLASS, (r * (to - from)) / n * 0.5, low * 0.72, x + Math.cos(a) * r, y + 0.25, z + Math.sin(a) * r, PI / 2 - a, 'round'); }
}
function minaret(m: Stage, x: number, z: number, colour: string, r: number, h: number): void {
  m.at(x, 0, z, 0, () => {
    m.box(colour, r * 2.5, 9, r * 2.5).taper(colour, r * 2.5, r * 2.5, r * 1.7, r * 1.7, 2, 0, 9, 0).post(colour, r, r * 0.92, h - 11, 0, 10.4, 0, 14);
    m.post(STONE, r, r * 1.55, 1.1, 0, h - 6.6, 0, 14).lit(() => m.post(STONE, r * 1.6, r * 1.6, 0.9, 0, h - 5.5, 0, 14), 0.75).post(STONE, r * 0.8, r * 0.8, 6, 0, h - 5, 0, 12);
    m.spire(LEAD, r * 1.02, 8, 0, h + 1, 0, 14); crescent(m, 0, h + 8.6, 0, 0.8);
  });
}

function church(m: Stage): void {
  // Two storeys of aisles about the nave; the way in is -z, the apse +z.
  m.box(WALL, 37, 11.6, 34, 0, 0, 1).box(STONE, 37.8, 0.7, 34.8, 0, 11.2, 1).box(LEAD, 36, 0.8, 33, 0, 11.8, 1);
  m.box(WALL, 32, 8.4, 6, 0, 0, -18.4).hip(LEAD, 32.8, 1.8, 6.8, 30, 0, 8.4, -18.4).box(PALE, 34, 5.4, 5, 0, 0, -23).hip(LEAD, 34.8, 1.6, 5.8, 32, 0, 5.4, -23);
  for (const x of spread(9, 29)) m.window(GLASS, 1.7, 3, x, 0.8, -25.5, PI, 'round', STONE).window(GLASS, 1.4, 2, x, 6, -21.4, PI, 'round');
  for (const x of [-10, 10]) m.box(PALE, 2.6, 11, 9, x, 0, -23).hip(LEAD, 2.8, 1, 9.2, 2.8, x, 11, -23);
  for (const s of [-1, 1]) {
    for (const z of spread(8, 28)) m.window(GLASS, 1.6, 3.2, s * 18.5, 1, z + 1, (s * PI) / 2, 'round', STONE).window(GLASS, 1.6, 3.2, s * 18.5, 6.6, z + 1, (s * PI) / 2, 'round', STONE);
    // The great buttress towers, and between them the arch and its wall of windows.
    for (const z of [-8.4, 10.4]) m.box(WALL, 11.5, 19.6, 4.4, s * 13.8, 0, z).hip(LEAD, 12, 1.8, 5, 9, s * 13.8, 19.6, z).box(STONE, 11.8, 0.5, 4.8, s * 13.8, 19.2, z).window(GLASS, 1.2, 2.4, s * 19.5, 14.4, z, (s * PI) / 2, 'round');
    m.at(s * 8.6, 0, 1, (s * PI) / 2, () => {
      m.pane(STONE, 14.6, 8.8, 0, 11.6, 0.2, 0, 'round', 1.6, 14).pane(WALL, 12.6, 7.7, 0, 11.6, 1.7, 0, 'round', 0.35, 14);
      for (const x of spread(7, 9.6)) m.window(GLASS, 0.95, 2, x, 12.6, 2.05, 0, 'round'); for (const x of spread(5, 6)) m.window(GLASS, 0.95, 2.1, x, 15.6, 2.05, 0, 'round');
    });
  }
  // Nave cube, half domes fore and aft with their lesser shells, the dome over all.
  m.box(WALL, 18, 9, 17.6, 0, 11.6, 1).box(STONE, 18.8, 0.7, 18.4, 0, 20.2, 1);
  for (const s of [-1, 1]) {
    const mid = 1 + s * 8.4, from = s > 0 ? 0.25 : PI + 0.25, to = from + PI - 0.5;
    drum(m, 8.3, 11.8, 0, mid, 7, 2.6, 6.2, from, to);
    for (const x of [-7.4, 7.4]) drum(m, 4.2, 11.4, x, mid + s * 5, 4, 1.8, 3, x > 0 ? from - 0.4 : from + 0.9, x > 0 ? from + 1.7 : to + 0.4);
  }
  m.post(WALL, 4.6, 4.6, 12, 0, 0, 19, 8).spire(LEAD, 5, 2.6, 0, 12, 19, 8); for (const a of [0.6, PI / 2, PI - 0.6]) m.window(GLASS, 1.6, 3.4, Math.cos(a) * 4.35, 5, 19 + Math.sin(a) * 4.35, PI / 2 - a, 'round', STONE);
  m.lit(() => m.post(PALE, 8.5, 8.4, 2.4, 0, 20.8, 1, 40), 0.35); m.post(STONE, 9.2, 9.2, 0.5, 0, 20.7, 1, 32);
  for (const a of around(24)) m.window(GLASS, 0.95, 2, Math.cos(a) * 8.4, 21.1, 1 + Math.sin(a) * 8.4, PI / 2 - a, 'round').box(PALE, 0.9, 2.5, 1.3, Math.cos(a + PI / 24) * 8.7, 21, 1 + Math.sin(a + PI / 24) * 8.7, { y: PI / 2 - a - PI / 24 });
  const curve: P2[] = Array.from({ length: 9 }, (_, i) => { const t = 0.36 + (i / 8) * (PI / 2 - 0.36); return [Math.cos(t) * 9.5, 20.9 + Math.sin(t) * 7.6]; });
  m.lathe(LEAD, curve, 0, 0, 1, 40); m.at(0, 0, 1, 0, () => crescent(m, 0, 28.2, 0, 1.5));
  for (const a of around(16)) for (let i = 0; i < 6; i++) { const p = curve[i]!, q = curve[i + 1]!, c = Math.cos(a), z = Math.sin(a); m.beam('#c3cec4', [c * p[0], p[1], 1 + z * p[0]], [c * q[0], q[1], 1 + z * q[0]], 0.32); }
}

function build(): BufferGeometry {
  const m = new Stage();
  m.box(PAVE, 88, 19, 88, 0, -18.4, 0).box(LAWN, 14, 0.5, 60, -34, 0.4, 6).box(LAWN, 26, 0.5, 9, 26, 0.4, -39);
  m.at(0, 0.5, 0, 0, () => {
    church(m);
    minaret(m, -20, -21.5, STONE, 1.7, 33); minaret(m, 20, -21.5, STONE, 1.7, 33); minaret(m, 20, 20.5, BRICK, 1.45, 32); minaret(m, -20, 20.5, STONE, 1.3, 33);
    // The sultans' tombs and the fountain on the south side.
    for (const [x, z, r] of [[27, -12, 4.2], [28, -1, 4.6], [27, 10, 3.8]] as const) { m.post(STONE, r, r, 5.4, x, 0, z, 8).post(PALE, r * 1.06, r * 1.06, 0.5, x, 5.2, z, 8).dome(LEAD, r * 0.94, r * 0.8, x, 5.7, z, 16, 5); for (const a of around(8, PI / 8)) m.window(GLASS, 1, 2.2, x + Math.cos(a) * r * 0.93, 1.4, z + Math.sin(a) * r * 0.93, PI / 2 - a, 'round'); crescent(m, x, 5.5 + r * 0.8, z, 0.6); }
    m.post(STONE, 2.8, 2.8, 0.7, 18, 0, -31, 8).post('#5fb0c4', 2, 2, 1.4, 18, 0.4, -31, 8).spire(LEAD, 3.6, 1.8, 18, 4, -31, 8); for (const a of around(8)) m.column(STONE, 0.2, 3.6, 18 + Math.cos(a) * 2.6, 0.5, -31 + Math.sin(a) * 2.6, 5);
    m.wall(PALE, [-33, -36], [10, -36], 0, 2.2, 1);
  }, 1.28);
  for (const z of spread(6, 50)) m.at(0, 0, 0, 0, () => (Math.round(z / 10) % 2 ? m.cypress(-34, 0.8, z + 6, 12) : m.tree(-34, 0.8, z + 6, 3.4)));
  for (const x of [17, 25, 34]) m.tree(x, 0.8, -40, 3); for (const x of [-26, -8, 10, 28]) m.tree(x, 0.5, 40, 3.2);
  return m.build();
}

export default { name: 'Hagia Sophia', place: 'Istanbul', lat: 41.00848, lon: 28.97995, turn: 304, keep: 60, lift: 2, build } satisfies Landmark;
