import type { BufferGeometry } from 'three';
import type { Landmark } from './landmark.ts';
import { around, spread, Stage, type P2 } from './parts.ts';

const STONE = '#eabd84', PALE = '#fbe2b2', OLD = '#cb9468', GLASS = '#3d5680', SLOT = '#a06f60', WHITE = '#fff6e0', RED = '#e0583c', GOLD = '#f3b53c', GREEN = '#6fa35a', PLAZA = '#e8cd9c', LAWN = '#8fb35c';
const PI = Math.PI;

/** A tapering bell tower: ribs run up it, tall slits stand in the bays between. `r` its foot, `h` to the root of its pinnacle. */
function bell(m: Stage, colour: string, r: number, h: number, sides: number, rows: number, x: number, z: number, y = 0, low = 0.36): void {
  const at = (t: number): number => r * (1 - 0.78 * t ** 2.4), profile: P2[] = Array.from({ length: 9 }, (_, i) => [at(i / 8), (i / 8) * h]);
  m.at(x, y, z, 0, () => {
    m.lathe(colour, profile, 0, 0, 0, sides * 2);
    for (let k = 0; k < sides; k++) {
      const a = (k / sides) * PI * 2, b = a + PI / sides;
      for (let i = 0; i < 4; i++) { const t = low + ((1 - low) * i) / 4, u = low + ((1 - low) * (i + 1)) / 4; m.beam(colour, [Math.sin(b) * at(t), t * h, Math.cos(b) * at(t)], [Math.sin(b) * at(u), u * h, Math.cos(b) * at(u)], r * 0.2 * (1 - u * 0.45)); }
      for (let i = 0; i < rows; i++) {
        const pitch = (0.95 - low) / rows, t = low + 0.02 + i * pitch, tall = pitch * 0.8 * h, foot = at(t), lean = Math.atan((foot - at(t + pitch * 0.8)) / tall);
        m.at(Math.sin(a) * foot * 0.985, t * h, Math.cos(a) * foot * 0.985, { y: a, x: -lean }, () => m.lit(() => m.pane(SLOT, (foot * 1.7) / sides, tall, 0, 0, 0, 0, 'pointed', 0.16, 2), 0.6));
      }
    }
    for (const t of [low - 0.02, 0.97]) m.post(PALE, at(t) + 0.3, at(t) + 0.25, 0.7, 0, t * h - 0.4, 0, sides * 2);
  });
}
/** An apostle's tower with its coloured mitre. */
function apostle(m: Stage, colour: string, h: number, x: number, z: number): void {
  bell(m, colour, 2.75, h, 6, 5, x, z);
  m.post(RED, 0.75, 0.55, 1.8, x, h, z, 6).ball(GOLD, 1, x, h + 2.4, z).post(WHITE, 0.7, 0.9, 1.6, x, h + 3, z, 6).ball(GOLD, 0.65, x, h + 5, z).spire(WHITE, 0.45, 1.8, x, h + 5.3, z, 4);
  for (const a of around(4)) m.ball(WHITE, 0.42, x + Math.cos(a) * 1.05, h + 3.4, z + Math.sin(a) * 1.05);
}
/** Four towers over a porch that faces +z. */
function porch(m: Stage, colour: string, low: number, high: number, bare: boolean): void {
  for (const s of [-1, 1]) { apostle(m, colour, high, s * 2.9, -1.4); apostle(m, colour, low, s * 8.4, 0); }
  m.box(colour, 20, 17, 4, 0, 0, -2);
  if (bare) {
    for (const x of spread(6, 17)) m.beam(PALE, [x * 1.25, 0, 7.5], [x * 0.86, 13.5, 1.6], 0.95);
    m.box(PALE, 17.5, 1.6, 7, 0, 13, 1.4, { x: 0.18 });
    for (const x of spread(15, 14)) m.beam(PALE, [x, 14.6, 2.6], [x * 0.9, 19 - Math.abs(x) * 0.45, 0.8], 0.45);
    m.beam(PALE, [-8.2, 16, 1], [0, 21, 0.6], 1).beam(PALE, [8.2, 16, 1], [0, 21, 0.6], 1);
  } else {
    m.hip(colour, 7.6, 15, 7, 0.4, 0, 14, 0); m.hip(OLD, 6, 9, 6.6, 0.4, -6.6, 10, 0.6).hip(OLD, 6, 9, 6.6, 0.4, 6.6, 10, 0.6);
    m.spire(GREEN, 1.9, 7, 0, 27, 0, 8); for (const a of around(6)) m.ball(WHITE, 0.4, Math.cos(a) * 1.3, 29, Math.sin(a) * 1.3);
    for (const x of spread(7, 17)) m.spire(PALE, 0.8, 5 + (x % 2), x, 15, 1.4, 5);
    for (const x of [-3.7, 3.7]) m.column(OLD, 0.7, 13, x, 0, 2.6, 8);
  }
  for (const [x, w, h] of [[0, 5.4, 11], [-6.5, 3.6, 8], [6.5, 3.6, 8]] as const) m.pane(bare ? PALE : OLD, w + 1.6, h + 1.6, x, 0, 0, 0, 'pointed', bare ? 0.5 : 2.4).window(GLASS, w, h, x, 0, bare ? 0.25 : 2.2, 0, 'pointed');
}

function build(): BufferGeometry {
  const m = new Stage();
  m.box(PLAZA, 66, 12, 74, 0, -11.2, 0).box(PALE, 46, 0.8, 58, 0, 0.6, 2);
  // Nave, aisles, transept; the front is -z.
  m.box(STONE, 24, 14, 34, 0, 1, -11).box(PALE, 24.8, 0.8, 34.6, 0, 14.6, -11).box(STONE, 15, 23, 34, 0, 1, -11).box(STONE, 32, 23, 14, 0, 1, 8);
  m.gable(OLD, 35, 5, 15.6, 0, 24, -11, { y: PI / 2 }).gable(OLD, 32, 5, 14.6, 0, 24, 8);
  m.post(STONE, 12, 12, 14, 0, 1, 14, 14).post(PALE, 12.4, 12.4, 0.8, 0, 14.6, 14, 14).post(STONE, 8.4, 8.4, 21, 0, 1, 15, 12);
  const fruit = [RED, GOLD, GREEN, '#e58a3a'];
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) {
    const z = -25.4 + i * 5.2;
    m.box(PALE, 1.4, 17, 1.1, s * 12.4, 1, z - 2.6).spire(PALE, 0.95, 5, s * 12.4, 18, z - 2.6, 4);
    m.window(GLASS, 2.5, 9, s * 12, 3.5, z, (s * PI) / 2, 'pointed', PALE).post(PALE, 1.2, 1.2, 0.6, s * 12.1, 11.3, z, 12, { z: PI / 2 });
    m.hip(STONE, 4.6, 5, 2.4, 0.2, s * 11.4, 15.2, z, { y: PI / 2 }).ball(fruit[(i + (s > 0 ? 2 : 0)) % 4]!, 1, s * 11.4, 20.8, z);
    m.window(GLASS, 2.3, 6, s * 7.5, 16.6, z, (s * PI) / 2, 'pointed', PALE).beam(PALE, [s * 12, 14, z - 2.6], [s * 7.4, 22, z - 2.6], 0.9);
    m.hip(PALE, 4.4, 4.4, 2, 0.2, s * 7, 24, z, { y: PI / 2 });
  }
  for (const a of around(12)) if (Math.sin(a) > -0.1) {
    const x = Math.cos(a), z = Math.sin(a);
    m.window(GLASS, 2.6, 9.5, x * 11.7, 3.4, 14 + z * 11.7, PI / 2 - a, 'pointed', PALE).window(GLASS, 1.8, 5, x * 8.1, 16, 15 + z * 8.1, PI / 2 - a, 'pointed');
    m.box(PALE, 1.2, 16, 1.2, Math.cos(a + PI / 12) * 12.2, 1, 14 + Math.sin(a + PI / 12) * 12.2).spire(OLD, 1, 7, Math.cos(a + PI / 12) * 12.2, 17, 14 + Math.sin(a + PI / 12) * 12.2, 5);
  }
  m.at(-17.4, 1, 8, -PI / 2, () => porch(m, OLD, 45, 51, false)); m.at(17.4, 1, 8, PI / 2, () => porch(m, STONE, 47, 53, true)); m.at(0, 1, -29.4, PI, () => porch(m, STONE, 51, 57, false));
  // The crossing: Jesus, the evangelists round him, Mary behind.
  bell(m, STONE, 5.6, 58, 8, 5, 0, 8, 22, 0.1);
  m.post(PALE, 1.9, 1.7, 1.4, 0, 79.6, 8, 8);
  m.lit(() => { m.box(WHITE, 1.7, 9.4, 1.7, 0, 81, 8).box(WHITE, 6, 1.7, 1.7, 0, 85.3, 8).box(WHITE, 1.7, 1.7, 6, 0, 85.3, 8); }, 0.75);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    bell(m, PALE, 3.5, 42, 6, 4, sx * 6.6, 8 + sz * 6.6, 22, 0.1);
    m.lit(() => m.ball(WHITE, 1, sx * 6.6, 65, 8 + sz * 6.6).spire(WHITE, 0.8, 3.4, sx * 6.6, 65.4, 8 + sz * 6.6, 6), 0.5);
  }
  bell(m, PALE, 4.4, 46, 8, 4, 0, 20.5, 20, 0.14);
  m.post(PALE, 0.7, 0.4, 3, 0, 65.6, 20.5, 6);
  m.lit(() => { for (const y of [0, PI / 2]) for (const a of around(8)) m.at(0, 70, 20.5, { y, z: a }, () => m.spire(WHITE, 0.75, 3.6, 0, 0, 0, 4)); m.ball(WHITE, 1.2, 0, 70, 20.5); }, 1);
  for (const s of [-1, 1]) { m.box(LAWN, 9, 0.4, 22, s * 27.5, 0.7, -20).box(LAWN, 9, 0.4, 12, s * 27.5, 0.7, 28); for (const z of [-28, -21, -14, 25, 31]) m.tree(s * 27.5, 1, z, 2.6); }
  return m.build();
}

export default { name: 'Sagrada Família', place: 'Barcelona', lat: 41.40352, lon: 2.17434, turn: 135, keep: 52, lift: 2.5, build } satisfies Landmark;
