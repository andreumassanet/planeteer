import type { BufferGeometry } from 'three';
import type { Landmark } from './landmark.ts';
import { around, spread, Stage, type P2 } from './parts.ts';

const STONE = '#f3d6a2', PALE = '#fff0cb', GLASS = '#46507a', LEAD = '#a9b7b4', TILE = '#dd9a68', GOLD = '#f3b53c', PAVE = '#e2c69a', WATER = '#5fb0c4';
const PI = Math.PI;

/** A giant order across a front facing +z: columns, entablature, attic. */
function order(m: Stage, w: number, h: number, n: number): void {
  for (const x of spread(n, w - 3)) m.column(PALE, 1.05, h - 2.6, x, 1.6, 0.9, 10).box(PALE, 2.6, 1.6, 2.2, x, 0, 0.8).box(PALE, 2.5, 1, 2.1, x, h - 1.8, 0.9);
  m.box(PALE, w + 0.8, 2.2, 2.6, 0, h - 0.8, 0.8).box(STONE, w, 3.8, 1.4, 0, h + 1.4, 0).box(PALE, w + 0.6, 0.7, 2, 0, h + 5, 0.2);
}
/** The great dome on its drum, base at y = 0. */
function cupola(m: Stage, r: number): void {
  const n = 16;
  m.post(STONE, r * 1.16, r * 1.16, r * 0.24, 0, 0, 0, 24).post(STONE, r * 0.92, r * 0.92, r * 0.9, 0, r * 0.2, 0, 32);
  for (const a of around(n)) {
    const x = Math.cos(a), z = Math.sin(a), b = a + PI / n;
    for (const d of [-0.05, 0.05]) m.column(PALE, r * 0.05, r * 0.56, Math.cos(a + d) * r * 1.05, r * 0.24, Math.sin(a + d) * r * 1.05, 6);
    m.box(PALE, r * 0.22, r * 0.12, r * 0.24, x * r * 1.02, r * 0.79, z * r * 1.02, { y: PI / 2 - a }).box(STONE, r * 0.1, r * 0.56, r * 0.12, x * r * 0.96, r * 0.24, z * r * 0.96, { y: PI / 2 - a });
    m.window(GLASS, r * 0.15, r * 0.4, Math.cos(b) * r * 0.9, r * 0.32, Math.sin(b) * r * 0.9, PI / 2 - b, 'flat', PALE);
    m.window(GLASS, r * 0.09, r * 0.12, Math.cos(b) * r * 0.93, r * 1.42, Math.sin(b) * r * 0.93, PI / 2 - b, 'round', PALE);
  }
  m.post(PALE, r * 1.02, r * 1.02, r * 0.09, 0, r * 0.88, 0, 32).post(STONE, r * 0.97, r * 0.97, r * 0.2, 0, r * 0.96, 0, 32);
  const curve: P2[] = Array.from({ length: 10 }, (_, i) => { const t = (i / 9) * 1.36; return [Math.cos(t) * r * 0.97, r * 1.14 + Math.sin(t) * r * 1.12]; });
  m.lathe(LEAD, curve, 0, 0, 0, 32);
  for (const a of around(n)) for (let i = 0; i < 9; i++) { const p = curve[i]!, q = curve[i + 1]!, x = Math.cos(a), z = Math.sin(a); m.beam(PALE, [x * p[0], p[1], z * p[0]], [x * q[0], q[1], z * q[0]], r * (0.075 - i * 0.004)); }
  const y = r * 2.2;
  m.post(PALE, r * 0.25, r * 0.25, r * 0.06, 0, y, 0, 16);
  m.lit(() => m.post(GLASS, r * 0.12, r * 0.12, r * 0.32, 0, y, 0, 8));
  for (const a of around(8)) m.column(PALE, r * 0.03, r * 0.32, Math.cos(a) * r * 0.18, y + r * 0.05, Math.sin(a) * r * 0.18, 5);
  m.post(PALE, r * 0.22, r * 0.2, r * 0.05, 0, y + r * 0.36, 0, 16).spire(LEAD, r * 0.18, r * 0.28, 0, y + r * 0.4, 0, 12).ball(GOLD, r * 0.06, 0, y + r * 0.7, 0);
  m.box(GOLD, r * 0.03, r * 0.2, r * 0.03, 0, y + r * 0.74, 0).box(GOLD, r * 0.12, r * 0.03, r * 0.03, 0, y + r * 0.86, 0);
}

function basilica(m: Stage): void {
  // The front at z = 0 facing +z; the church runs back to z = -95.
  m.box(STONE, 57, 21, 11, 0, 0, -6);
  m.at(0, 0, -0.4, 0, () => {
    m.lit(() => order(m, 57, 14, 8), 0.4);
    m.gable(PALE, 3, 4.6, 24, 0, 15.6, 1, { y: PI / 2 }).gable(STONE, 3.4, 3, 18, 0, 16.1, 1.1, { y: PI / 2 });
    for (const x of spread(7, 45)) m.window(GLASS, 2.8, 5.6, x, 0, 0.1, 0, x % 15 ? 'flat' : 'round', PALE).window(GLASS, 2.3, 3.2, x, 8, 0.1, 0, 'round', PALE);
    for (const x of spread(13, 50)) m.lit(() => m.post(PALE, 0.55, 0.3, 2.4, x, 20.3, 0.2, 5).ball(PALE, 0.36, x, 23, 0.2), 0.3);
    for (const s of [-1, 1]) m.box(STONE, 8, 3.4, 3, s * 24, 19.6, -1.6).post(GOLD, 1.7, 1.7, 0.4, s * 24, 21.5, 0.1, 16, { x: PI / 2 });
  });
  m.box(STONE, 47, 17, 46, 0, 0, -33).box(PALE, 48, 0.9, 46.5, 0, 16.4, -33).box(STONE, 17, 24, 38, 0, 0, -28).gable(TILE, 39, 4, 18.6, 0, 24, -28, { y: PI / 2 });
  m.box(STONE, 45, 22, 45, 0, 0, -71).box(STONE, 17, 25, 48, 0, 0, -71).box(STONE, 48, 25, 17, 0, 0, -71);
  m.gable(TILE, 49, 3.6, 18, 0, 25, -71).gable(TILE, 49, 3.6, 18, 0, 25, -71, { y: PI / 2 });
  for (const [x, z] of [[0, -95], [-24, -71], [24, -71]] as const) m.post(STONE, 9, 9, 24, x, 0, z, 20).post(PALE, 9.4, 9.4, 1, x, 18, z, 20).post(TILE, 9.2, 4, 2, x, 24, z, 20);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 9; i++) m.box(PALE, 1, 16.6, 1.4, s * 23.6, 0, -13 - i * 5);
    for (let i = 0; i < 8; i++) m.window(GLASS, 1.8, 4.4, s * 23.5, 8.6, -15.5 - i * 5, (s * PI) / 2, 'round', PALE);
    for (let i = 0; i < 5; i++) m.window(GLASS, 2.2, 3.4, s * 8.5, 18.4, -14 - i * 6.6, (s * PI) / 2, 'round', PALE);
    m.at(s * 16, 17, -52, 0, () => cupola(m, 4.6));
  }
  for (const [x, z] of [[0, -95], [-24, -71], [24, -71]] as const) for (const a of around(12)) if (Math.cos(a) * x + Math.sin(a) * (z + 71) > 1 && Math.hypot(x, z + 71)) m.box(PALE, 1.1, 18, 0.9, x + Math.cos(a) * 9, 0, z + Math.sin(a) * 9, { y: PI / 2 - a }).window(GLASS, 1.5, 4, x + Math.cos(a + PI / 12) * 8.9, 10, z + Math.sin(a + PI / 12) * 8.9, PI / 2 - a - PI / 12, 'round', PALE);
  m.box(STONE, 28, 3, 28, 0, 25, -71); m.at(0, 27.4, -71, 0, () => cupola(m, 13));
}
/** One arm of the colonnade: three rows of columns under a flat roof lined with saints. */
function arm(m: Stage): void {
  const rx = 41, rz = 33, from = -1.02, to = 1.02, n = 32, at = (t: number, k: number): P2 => [22 + Math.cos(t) * (rx + k - 13), Math.sin(t) * (rz + k)];
  for (let i = 0; i <= n; i++) {
    const t = from + ((to - from) * i) / n;
    for (const k of [0, 3, 6]) { const p = at(t, k); m.lit(() => m.column(PALE, 0.62, 7, p[0], 1, p[1], 7), 0.4); }
    const s = at(t, 0.2); m.post(PALE, 0.4, 0.22, 1.7, s[0], 10.4, s[1], 5);
    if (i === n) break;
    const u = from + ((to - from) * (i + 1)) / n, a = at(t, 3), b = at(u, 3);
    m.wall(PALE, a, b, 7.9, 1.5, 8.4).wall(TILE, a, b, 9.4, 0.8, 6);
    if (i % 2) { const w = at((t + u) / 2, 6.4); m.lit(() => m.ball('#ffe9b8', 0.4, w[0], 3, w[1]), 0.9); }
  }
  for (const t of [from, to]) { const p = at(t, 3); m.box(PALE, 9.4, 9.8, 5, p[0], 0.6, p[1], { y: -t }); m.gable(STONE, 9.4, 2, 5.4, p[0], 10.4, p[1], { y: -t }); }
}

function build(): BufferGeometry {
  const m = new Stage();
  m.box(PAVE, 66, 14, 118, 0, -13.2, 44).post(PAVE, 66, 65, 14, 0, -13.3, -44, 40);
  // The church, raised on its steps, its front to -z.
  m.at(0, 0.6, 3, PI, () => { for (let i = 0; i < 4; i++) m.box(i % 2 ? PALE : STONE, 60 - i, 0.7, 20 - i * 3, 0, i * 0.6, 6.4); m.at(0, 2.4, 0, 0, () => basilica(m)); });
  m.at(0, 0, -47, 0, () => {
    arm(m); m.at(0, 0, 0, 0, () => arm(m), [-1, 1, 1]);
    for (const a of around(8)) m.box(PALE, 27, 0.25, 0.7, Math.cos(a) * 14.5, 0.75, Math.sin(a) * 14.5, { y: -a });
    m.post(PALE, 4.4, 4.4, 0.9, 0, 0.7, 0, 16).box(STONE, 4, 3.4, 4, 0, 1.4, 0).taper(TILE, 2.4, 2.4, 1.5, 1.5, 15, 0, 4.8, 0).taper(TILE, 1.5, 1.5, 0, 0, 1.4, 0, 19.8, 0).box(GOLD, 0.35, 2, 0.35, 0, 21, 0).box(GOLD, 1.2, 0.35, 0.35, 0, 22, 0);
    for (const s of [-1, 1]) m.post(PALE, 3.8, 3.8, 1, s * 17, 0.7, 0, 16).post(WATER, 3.3, 3.3, 0.4, s * 17, 1.5, 0, 16).post(PALE, 0.7, 0.6, 3.6, s * 17, 1.6, 0, 8).post(PALE, 0.6, 2, 0.7, s * 17, 5, 0, 12).lathe('#e4f6f0', [[1.7, 0], [1.1, 1.3], [0, 2.2]], s * 17, 5.5, 0, 8);
  });
  // The straight wings between the front and the oval.
  for (const s of [-1, 1]) m.box(STONE, 6, 9, 25, s * 34, 0.6, -9, { y: s * -0.3 }).box(TILE, 5, 1, 24, s * 34, 9.6, -9, { y: s * -0.3 });
  for (const [x, z] of [[-34, 60], [-36, 72], [34, 58], [36, 70], [-30, 84], [30, 84]] as const) m.tree(x, 0.8, z, 3.2, '#4a8455');
  return m.build();
}

export default { name: "St Peter's Basilica", place: 'Vatican City', lat: 41.9022, lon: 12.4552, turn: 89, keep: 108, lift: 2, build } satisfies Landmark;
