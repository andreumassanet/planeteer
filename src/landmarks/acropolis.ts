import type { BufferGeometry } from 'three';
import type { Landmark } from './landmark.ts';
import { around, oval, spread, Stage, type P2 } from './parts.ts';

const MARBLE = '#fbe3b4', PALE = '#fff3d2', OLD = '#dcb888', ROCK = '#d9ab80', LOW = '#b9916c', TOP = '#e6cb98', WALL = '#e3bd8a', SCRUB = '#8a9c58', DARK = '#6d5668';
const PI = Math.PI, HIGH = 19;

/** Doric columns along a line, their capitals joined by an entablature unless it has fallen. */
function doric(m: Stage, a: P2, b: P2, n: number, y: number, h: number, r: number, top = true, gone: number[] = []): void {
  for (let i = 0; i < n; i++) {
    const t = n > 1 ? i / (n - 1) : 0, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, fallen = gone.includes(i);
    m.column(PALE, r, fallen ? h * 0.4 : h * 0.93, x, y, z, 9, fallen ? r * 0.94 : r * 0.78);
    if (!fallen) m.box(PALE, r * 2.3, h * 0.07, r * 2.3, x, y + h * 0.93, z); else m.box(PALE, r * 1.4, 0.1, r * 1.4, x, y + h * 0.4, z);
  }
  if (top) m.wall(MARBLE, a, b, y + h, h * 0.16, r * 1.9).wall(OLD, a, b, y + h * 1.16, h * 0.13, r * 1.7).wall(PALE, a, b, y + h * 1.29, h * 0.06, r * 2.7);
}
/** Eight columns by seventeen, open to the sky, its pediments broken. */
function parthenon(m: Stage): void {
  for (let i = 0; i < 3; i++) m.box(i % 2 ? MARBLE : PALE, 37.4 - i * 0.9, 0.5, 18 - i * 0.9, 0, i * 0.45, 0);
  const x = 16.4, z = 7, y = 1.35, h = 5.4, r = 0.55;
  m.lit(() => {
    doric(m, [-x, -z], [-x, z], 8, y, h, r); doric(m, [x, -z], [x, z], 8, y, h, r);
    doric(m, [-x + 2.05, -z], [x - 2.05, -z], 15, y, h, r); doric(m, [-x + 2.05, z], [x - 2.05, z], 15, y, h, r);
    for (const s of [-1, 1]) doric(m, [s * 13.4, -4.6], [s * 13.4, 4.6], 6, y, h * 0.94, 0.46, true, s > 0 ? [1, 4] : []);
  }, 0.4);
  for (const s of [-1, 1]) { m.box(MARBLE, 22, 4.6, 0.9, -0.5, y, s * 4.7).box(MARBLE, 9, 1.4, 0.9, -7, y + 4.6, s * 4.7); m.box(OLD, 0.9, 5.4, 3, -11.4, y, s * 3.4); }
  m.box(OLD, 0.9, 4, 9, -4.4, y, 0);
  // West pediment nearly whole, the east one only its corners.
  const top = y + h * 1.35;
  m.gable(MARBLE, 1.1, 2.5, 15.6, -x, top, 0, { y: 0 });
  m.at(-x, top, 0, PI / 2, () => m.gable(PALE, 15.8, 0.01, 1.6));
  for (const s of [-1, 1]) {
    m.face(PALE, [x + 0.7, top, s * 7.8], [x + 0.7, top + 1.5, s * 3.2], [x - 0.7, top + 1.5, s * 3.2], [x - 0.7, top, s * 7.8]);
    m.face(MARBLE, [x + 0.7, top, s * 7.8], [x + 0.7, top, s * 3.2], [x + 0.7, top + 1.5, s * 3.2], [x + 0.7, top, s * 7.8]).face(MARBLE, [x - 0.7, top, s * 7.8], [x - 0.7, top, s * 3.2], [x - 0.7, top + 1.5, s * 3.2], [x - 0.7, top, s * 7.8]).face(MARBLE, [x + 0.7, top, s * 3.2], [x - 0.7, top, s * 3.2], [x - 0.7, top + 1.5, s * 3.2], [x + 0.7, top + 1.5, s * 3.2]);
  }
}
function propylaea(m: Stage): void {
  // Front to -x, on a stair, two wings reaching forward.
  for (let i = 0; i < 6; i++) m.box(i % 2 ? MARBLE : PALE, 12, 0.7, 10, -16 + i * 1.7, -4.4 + i * 0.7, 0);
  m.box(PALE, 14, 1, 13, 0, -0.8, 0);
  m.lit(() => { doric(m, [-6, -5], [-6, 5], 6, 0.2, 5.2, 0.52); doric(m, [6, -5], [6, 5], 6, 0.2, 4.8, 0.5); for (const z of [-1.8, 1.8]) doric(m, [-4, z], [1, z], 3, 0.2, 5.8, 0.42); }, 0.4);
  for (const z of [-5.6, 5.6]) m.box(MARBLE, 13, 6.6, 0.9, 0, 0.2, z);
  m.arcade(MARBLE, 5, 2.1, 6, 1.2, 4.2, 0.9, 2, 0.2, 0, PI / 2, 'flat').gable(MARBLE, 6, 2, 12, 3, 7, 0).gable(OLD, 5, 1.6, 12, 3.2, 7.2, 0);
  for (const s of [-1, 1]) { m.box(MARBLE, 9, s < 0 ? 7 : 4.6, 6.6, -9.6, -1.6, s * 10); m.lit(() => doric(m, [-13, s * 6.2], [-6.4, s * 6.2], 3, -0.4, 3.8, 0.36), 0.5); m.box(WALL, 14, 7, 9, -9.8, -8, s * 10.2); }
  // Athena Nike on her bastion.
  m.at(-14, 0, 11.4, 0, () => { m.box(WALL, 7.4, 9.4, 6.4, 0, -9.3, 0).box(PALE, 5.8, 0.4, 4.4, 0, 0, 0).box(MARBLE, 2.8, 2.8, 3, 0, 0.4, 0); m.lit(() => { for (const s of [-1, 1]) doric(m, [s * 2.4, -1.5], [s * 2.4, 1.5], 4, 0.4, 2.7, 0.2); }, 0.4); m.box(MARBLE, 5.6, 0.7, 4, 0, 3.1, 0).gable(PALE, 5.8, 1, 4.2, 0, 3.8, 0); });
}
function erechtheion(m: Stage): void {
  m.box(PALE, 14, 0.8, 7.6, 0, -0.2, 0).box(MARBLE, 11, 4.8, 6, 0, 0.6, 0).box(PALE, 11.8, 0.7, 6.8, 0, 5.3, 0).gable(MARBLE, 1, 1.4, 6.6, -5.2, 6, 0);
  m.lit(() => {
    doric(m, [6.6, -2.6], [6.6, 2.6], 6, 0.6, 4.4, 0.27);
    doric(m, [-4.6, -5.6], [0.2, -5.6], 4, -0.8, 5, 0.32);
    // The porch of the maidens.
    for (const [x, z] of [[-4.6, 5], [-3.2, 5], [-1.8, 5], [-0.4, 5], [-4.6, 3.9], [-0.4, 3.9]] as const) m.lathe(PALE, [[0.42, 0], [0.34, 0.9], [0.24, 1.35], [0.36, 1.75], [0.14, 2], [0.2, 2.2], [0.32, 2.6]], x, 1.5, z, 7);
  }, 0.4);
  m.box(MARBLE, 5.6, 1.5, 2.8, -2.5, 0, 4.2).box(PALE, 5.6, 0.7, 2.8, -2.5, 4.1, 4.2).box(PALE, 6.4, 0.6, 3.6, -2.2, 5, -4.6).box(PALE, 6.4, 0.6, 4, -2.2, -1.2, -4.6);
  for (const x of [-3.6, -1.6, 0.4]) m.window(DARK, 0.8, 1.9, x, 2.8, 3, 0, 'flat');
}
/** A theatre cut in the slope, opening to +z. */
function theatre(m: Stage, r: number, rows: number, whole: boolean): void {
  for (let i = 0; i < rows; i++) for (let k = 0; k < 12; k++) {
    const q = r * (0.33 + (i / rows) * 0.67), a = PI + ((k + 0.5) / 12) * PI;
    m.box((i + (k % 4 === 0 ? 1 : 0)) % 2 ? MARBLE : OLD, (q * PI) / 12 + 0.7, 10 + i * 0.95, r * 0.64 / rows + 0.15, Math.cos(a) * q, -9, Math.sin(a) * q, { y: PI / 2 - a });
  }
  m.post(PALE, r * 0.31, r * 0.31, 9.6, 0, -9, 0, 24);
  if (whole) { m.lit(() => m.box(DARK, r * 1.84, 6.6, 0.6, 0, -1, 5).box(DARK, 14, 3.6, 0.6, 0, 5.6, 5), 0.5); for (const [y, h] of [[-3, 5], [2, 4], [6, 3.6]] as const) if (y < 6) m.arcade(WALL, 11, 2.9, h, 1.6, h * 0.8, 1, 0, y, 6.6, 0); m.arcade(WALL, 5, 2.9, 3.6, 1.6, 2.8, 1, 0, 6, 6.6, 0); }
}

function build(): BufferGeometry {
  const m = new Stage(), plan = oval(26, 70, 34, 0.09, 11).map(([x, z]) => [x, z * (x < -30 ? 0.86 : 1)] as const);
  m.crag(SCRUB, oval(24, 88, 61, 0.05, 5), [[-14, 1.1], [0, 1], [2.3, 0.92], [2.6, 0.7]], 0.8, 8);
  m.crag(LOW, plan, [[-6, 1.14], [5, 1.09], [10, 1.02]], 3.6, 3); m.crag(ROCK, plan, [[4, 1.06], [9, 1.03], [14, 0.96], [HIGH - 0.6, 0.93]], 3.4, 21);
  m.crag(TOP, plan, [[HIGH - 3, 0.915], [HIGH, 0.9]], 0, 1);
  // The circuit wall on the edge of the rock.
  plan.forEach((p, i) => { const q = plan[(i + 1) % plan.length]!; if (p[0] < -50 && q[0] < -50) return; m.wall(WALL, [p[0] * 0.915, p[1] * 0.915], [q[0] * 0.915, q[1] * 0.915], HIGH - 6, 7.6 + (i % 3) * 0.3, 1.6); });
  m.at(14, HIGH, 9, 0.23, () => parthenon(m), 1.42);
  m.at(6, HIGH, -18, 0.12, () => erechtheion(m), 1.35);
  m.at(-50, HIGH - 1, 1, 0.06, () => propylaea(m), 1.15);
  m.at(-30, 2.7, 44, 0, () => theatre(m, 17, 7, true)); m.at(38, 2.6, 44, 0.1, () => theatre(m, 17, 6, false));
  for (const [x, z] of [[-14, -14], [-8, -16], [-22, 4], [48, -8], [52, 6], [40, -14]] as const) m.box(OLD, 3 + (x & 3), 1, 2, x, HIGH - 0.2, z, { y: x }).column(PALE, 0.8, 1.6, x + 3, HIGH, z + 2, 8);
  m.post(PALE, 0.3, 0.2, 9, 58, HIGH, -2, 5).box('#3f7fc0', 4.4, 2.6, 0.2, 60.3, HIGH + 6, -2).box(PALE, 4.4, 0.7, 0.3, 60.3, HIGH + 7, -2);
  for (const a of around(34, 0.1)) { const x = Math.cos(a) * 79, z = Math.sin(a) * 48; if (Math.abs(x + 30) < 20 && z > 0 || Math.abs(x - 38) < 20 && z > 0) continue; if (Math.round(a * 9) % 3) m.tree(x, 2.4, z, 2.3, '#6f8f58'); else m.cypress(x, 2.4, z, 9); }
  for (const x of spread(4, 14)) m.tree(x + 4, 3, 44, 2.3, '#6f8f58');
  return m.build();
}

export default { name: 'Acropolis', place: 'Athens', lat: 37.9716, lon: 23.7261, turn: 0, keep: 92, lift: -15, build } satisfies Landmark;
