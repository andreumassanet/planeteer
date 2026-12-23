import type { BufferGeometry } from 'three';
import type { Landmark } from './landmark.ts';
import { Stage, type P2 } from './parts.ts';

const STONE = '#f0cd93', PALE = '#fde6b6', BRICK = '#d58f62', DARK = '#94604f', SEAT = '#e0b27c', SAND = '#efd5a0', PAVE = '#dcc194', LAWN = '#8fb35c';
const BAYS = 80, PI = Math.PI, LONG = 1.21;

/** A point `r` out from the ellipse's own centre; the plan is wider along x. */
const at = (a: number, r: number): P2 => [Math.cos(a) * r * LONG, Math.sin(a) * r];
const angle = (i: number): number => (i / BAYS) * PI * 2;

/** One storey of open arches between two bays, columns and a cornice on its face. */
function storey(m: Stage, from: number, to: number, r: number, y: number, h: number, colour: string, open: boolean): void {
  for (let i = from; i < to; i++) {
    const a = at(angle(i), r), b = at(angle(i + 1), r), long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    m.at((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2, Math.atan2(b[1] - a[1], -(b[0] - a[0])) + PI, () => m.at(0, 0, 0, PI, () => {
      if (open) m.arcade(colour, 1, long + 0.05, h, long * 0.56, h * 0.74, 2.2, 0, 0, 0, 0, 'round', 4);
      else { m.box(colour, long + 0.1, h, 1.8, 0, 0, -0.9); if (i % 2) m.pane(DARK, 0.8, 1.3, 0, h * 0.35, 0, 0, 'flat', 0.12); }
      m.box(PALE, 0.62, h, 0.5, -long / 2, 0, 0.15).box(PALE, long + 0.25, 0.65, 0.8, 0, h - 0.65, 0.2);
    }));
  }
}
/** A sloping band of the ellipse from one radius and height to another. */
function band(m: Stage, colour: string, from: number, to: number, r0: number, y0: number, r1: number, y1: number): void {
  for (let i = from; i < to; i += 2) {
    const [a, b] = [angle(i), angle(Math.min(i + 2, to))], p = at(a, r0), q = at(b, r0), s = at(b, r1), t = at(a, r1);
    m.face(colour, [p[0], y0, p[1]], [q[0], y0, q[1]], [s[0], y1, s[1]], [t[0], y1, t[1]]);
  }
}

/** The amphitheatre: the outer ring stands on the north, the inner one carries the south. */
function build(): BufferGeometry {
  const m = new Stage(), R = 39;
  m.post(PAVE, 56, 54, 12, 0, -11.4, 0, 32).post(LAWN, 13, 12.6, 11.6, -45, -10.85, 27, 14);
  const north = [42, 79] as const;
  m.lit(() => { band(m, DARK, 0, BAYS, R - 7.4, 0.5, R - 7.4, 12.4); band(m, DARK, north[0], north[1], R - 3.4, 0.5, R - 3.4, 19); }, 0.75);
  // Outer ring.
  for (const [y, h] of [[0.6, 6.2], [6.8, 6.1], [12.9, 6.1]] as const) storey(m, north[0], north[1], R, y, h, STONE, true);
  storey(m, north[0], north[1], R, 19, 6.6, STONE, false);
  for (let i = north[0]; i < north[1]; i++) { const p = at(angle(i + 0.5), R + 0.1); m.box(PALE, 0.4, 0.8, 0.4, p[0], 25.6, p[1]); }
  // The brick spurs that hold its two broken ends.
  for (const [i, dir] of [[north[0], -1], [north[1], 1]] as const) for (let k = 0; k < 5; k++) {
    const p = at(angle(i + dir * (k * 0.8 + 0.3)), R - 1), q = at(angle(i + dir * k * 0.8 + dir), R - 1);
    m.box(BRICK, 2.8, 23 - k * 4.4, 3.4, p[0], 0.5, p[1], { y: -Math.atan2(q[1] - p[1], q[0] - p[0]) });
  }
  // Inner ring, two storeys of arches all the way round.
  for (const [y, h] of [[0.6, 6.2], [6.8, 5.8]] as const) storey(m, 0, BAYS, R - 5, y, h, BRICK, true);
  band(m, SEAT, 0, BAYS, R - 7.3, 12.5, R - 4.9, 12.6);
  band(m, SEAT, north[0], north[1], R - 5.4, 19, R - 1.5, 19.1);
  // Ruined upper wall behind the seats, higher where the outer ring stands.
  for (let i = 0; i < BAYS; i++) {
    const inside = i >= north[0] && i < north[1], h = inside ? 6.4 : [0, 1.6, 2.6, 1.2, 3.2, 0.8, 0, 2.2][i % 8]!;
    if (!h) continue;
    const p = at(angle(i), R - 6.6), q = at(angle(i + 1), R - 6.6);
    m.wall(i % 3 ? BRICK : STONE, p, q, 12.4, h, 1.2);
  }
  // Seats in three broken tiers, with the spoke walls showing between them.
  const tiers = [[31.6, 12.6, 26.4, 9], [26.2, 7.8, 21.6, 4.8], [21.4, 4.4, 18.2, 2.6]] as const;
  tiers.forEach(([r0, y0, r1, y1], k) => {
    for (let s = 0; s < 5; s++) { const t0 = s / 5, t1 = (s + 1) / 5, ra = r0 + (r1 - r0) * t0, rb = r0 + (r1 - r0) * t1, ya = y0 + (y1 - y0) * t0; band(m, s % 2 ? SEAT : STONE, 0, BAYS, ra, ya, rb, ya); band(m, BRICK, 0, BAYS, rb, ya, rb, y0 + (y1 - y0) * t1); }
    band(m, PALE, 0, BAYS, r1, y1, r1, y1 - (k < 2 ? 1.2 : 2.2));
  });
  for (let i = 0; i < BAYS; i += 4) { const p = at(angle(i), 31), q = at(angle(i), 18.6); m.beam(BRICK, [p[0], 12.2, p[1]], [q[0], 2.8, q[1]], 0.9); }
  band(m, SAND, 0, BAYS, 18.2, 0.8, 0, 0.8);
  // The cells under the arena floor, open to the sky, and the part that is floored again.
  for (let k = -5; k <= 5; k++) { const x = Math.sqrt(Math.max(0, 1 - (k * 2.7 / 17) ** 2)) * 17 * LONG; m.box(k % 2 ? BRICK : DARK, x * 1.62, 1.5, 0.8, x * 0.14, 0.7, k * 2.7); }
  for (let k = -3; k <= 5; k++) m.box(BRICK, 0.7, 1.3, 24, k * 3, 0.7, 0);
  band(m, PALE, 32, 48, 17.8, 2.5, 9, 2.5);
  for (const [x, z] of [[-50, 22], [-45, 32], [-39, 30], [48, -16], [46, -24]] as const) m.tree(x, 0.6, z, 2.8);
  return m.build();
}

export default { name: 'Colosseum', place: 'Rome', lat: 41.89027, lon: 12.49239, turn: 23, keep: 64, lift: 2.5, build } satisfies Landmark;
