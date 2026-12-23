import type { BufferGeometry } from 'three';
import type { Landmark } from './landmark.ts';
import { along, around, oval, ramp, random, spread, Stage, type P2 } from './parts.ts';

const STONE = '#eccd9c', PALE = '#fbe7c0', DARK = '#c79f7c', ROOF = '#8794a0', GLASS = '#46507a', ROCK = '#b79a86', SAND = '#ecd6a4', WET = '#d9bd8c', WOOD = '#4c8653', DEEP = '#2f6658', GOLD = '#f3b53c', RED = '#cf7a5a';
const PI = Math.PI;

/** The slope of the rock: height at a share of its foot's radius. */
const SLOPE: readonly P2[] = [[-6, 1.05], [2, 1], [7, 0.94], [14, 0.8], [23, 0.62], [31, 0.46], [36, 0.4]];
const heightAt = (k: number): number => {
  for (let i = 1; i < SLOPE.length; i++) if (k >= SLOPE[i]![1]) { const a = SLOPE[i - 1]!, b = SLOPE[i]!; return a[0] + ((a[1] - k) / (a[1] - b[1])) * (b[0] - a[0]); }
  return 36;
};

function house(m: Stage, x: number, y: number, z: number, w: number, h: number, d: number, yaw: number, wall: string, roof: string): void {
  m.at(x, y, z, yaw, () => {
    m.box(wall, w, h + 5, d, 0, -5, 0).hip(roof, w + 0.5, d * 0.72, d + 0.7, w + 0.3, 0, h, 0).box(DARK, 0.7, 2.4, 0.7, w * 0.3, h + d * 0.36, 0);
    m.gable(wall, 0.4, d * 0.72 - 0.3, d, w / 2 - 0.1, h, 0).gable(wall, 0.4, d * 0.72 - 0.3, d, -w / 2 + 0.1, h, 0);
    for (const u of spread(2, w * 0.5)) for (let r = 0; r * 2.6 + 2.6 < h + 1; r++) m.window(GLASS, 0.8, 1.2, u, 0.8 + r * 2.4, d / 2, 0, 'flat');
  });
}
/** A range of the monastery: buttresses and tall windows on both long sides, along x. */
function range(m: Stage, x: number, y: number, z: number, w: number, h: number, d: number, bays: number, roof: number, colour = STONE): void {
  m.box(colour, w, h, d, x, y, z).hip(ROOF, w + 0.4, roof, d + 0.8, w - 0.4, x, y + h, z);
  for (const s of [-1, 1]) {
    m.gable(colour, 0.8, roof + 0.5, d, x + s * (w / 2 - 0.1), y + h - 0.1, z);
    for (let i = 0; i <= bays; i++) m.box(PALE, 1, h * 0.92, 1.7, x - w / 2 + 0.5 + (i * (w - 1)) / bays, y, z + s * (d / 2 + 0.3));
    for (let i = 0; i < bays; i++) for (const [q, k] of [[0.62, 0.28], [0.3, 0.2]] as const) m.window(GLASS, 1.1, h * k, x - w / 2 + 0.5 + ((i + 0.5) * (w - 1)) / bays, y + h * q, z + (s * d) / 2, s > 0 ? 0 : PI, 'pointed');
  }
}
/** The abbey church, its nave along x, choir to the east, the spire over the crossing. */
function abbey(m: Stage): void {
  m.box(DARK, 46, 12, 25, 0, -11.4, 0).box(PALE, 47, 0.8, 26, 0, 0, 0);
  for (const s of [-1, 1]) for (const x of spread(10, 43)) m.box(STONE, 1.5, 12, 1.8, x, -12, s * 12.9);
  m.box(STONE, 24, 7, 12, -10, 0.6, 0).hip(ROOF, 24, 2.4, 12.6, 24, -10, 7.6, 0).box(STONE, 24, 12.4, 7, -10, 0.6, 0).hip(ROOF, 24, 4.4, 7.8, 24, -10, 13, 0);
  m.box(STONE, 7, 12, 21, 4, 0.6, 0).hip(ROOF, 21, 4, 7.6, 20.4, 4, 12.6, 0, { y: PI / 2 });
  m.at(-22, 0.6, 0, -PI / 2, () => { m.box(PALE, 12.6, 9, 1, 0, 0, 0).gable(PALE, 1, 5, 7.8, 0, 12.2, 0, { y: PI / 2 }).box(PALE, 7.8, 13, 1, 0, 0, 0); for (const x of [-4.6, 0, 4.6]) m.window(GLASS, 1.8, 4, x, 0, 0.5, 0, 'round', STONE); for (const x of spread(3, 4)) m.window(GLASS, 1, 3.4, x, 7.4, 0.5, 0, 'round', STONE); });
  for (const s of [-1, 1]) for (const x of spread(6, 19)) m.window(GLASS, 1, 2.8, x - 10, 9, s * 3.5, s > 0 ? 0 : PI, 'round').window(GLASS, 1, 2.8, x - 10, 2.6, s * 6, s > 0 ? 0 : PI, 'round');
  // The flamboyant choir: a tall apse in a cage of flyers and pinnacles.
  m.box(STONE, 10, 15, 7.4, 12, 0.6, 0).post(STONE, 3.7, 3.7, 15, 17, 0.6, 0, 12).hip(ROOF, 10, 4.6, 8, 10, 12, 15.6, 0).spire(ROOF, 4.1, 4.6, 17, 15.6, 0, 12).box(STONE, 10, 6.4, 14, 12, 0.6, 0).post(STONE, 7, 7, 6.4, 17, 0.6, 0, 12);
  const feet = [...[8, 12.2, 16.4].flatMap(x => [-1, 1].map(s => [x, s * 7.4, x, s * 3.7] as const)), ...[-1.05, -0.52, 0, 0.52, 1.05].map(a => [17 + Math.cos(a) * 7.6, Math.sin(a) * 7.6, 17 + Math.cos(a) * 3.7, Math.sin(a) * 3.7] as const)];
  for (const [x, z, u, v] of feet) m.box(PALE, 1, 11, 1, x, 0.6, z).spire(PALE, 0.85, 4.4, x, 11.6, z, 4).beam(PALE, [x, 10.8, z], [u, 14.6, v], 0.7).beam(PALE, [x, 8.4, z], [u, 11.6, v], 0.55).spire(PALE, 0.6, 2.6, u, 16, v, 4);
  for (const a of [-0.78, -0.26, 0.26, 0.78]) m.window(GLASS, 1.1, 5.6, 17 + Math.cos(a) * 3.6, 8.6, Math.sin(a) * 3.6, PI / 2 - a, 'pointed');
  for (const s of [-1, 1]) for (const x of [10.1, 14.3]) m.window(GLASS, 1.9, 6, x, 8.2, s * 3.7, s > 0 ? 0 : PI, 'pointed');
  // Tower and spire, and the archangel.
  m.box(STONE, 7.6, 21, 7.6, 4, 0.6, 0).box(PALE, 8.4, 0.7, 8.4, 4, 17, 0).box(PALE, 8.4, 0.8, 8.4, 4, 21.2, 0);
  for (let k = 0; k < 4; k++) m.at(4, 0, 0, (k * PI) / 2, () => { for (const x of [-1.9, 0, 1.9]) m.window(GLASS, 1.1, 3, x, 17.9, 3.8, 0, 'round', PALE); m.gable(PALE, 0.6, 3.4, 4, 0, 22, 3.6, { y: PI / 2 }).spire(PALE, 0.8, 5, 3.6, 22, 3.6, 4); });
  m.taper(ROOF, 7, 7, 3.4, 3.4, 4.2, 4, 22, 0).post(ROOF, 1.9, 0.12, 15, 4, 26, 0, 8);
  m.lit(() => m.lathe(GOLD, [[0.5, 0], [0.35, 1], [0.5, 1.5], [0.2, 2.2], [0, 2.6]], 4, 40.8, 0, 6).beam(GOLD, [4, 42.4, 0], [4.9, 44.2, 0.4], 0.2).hip(GOLD, 2, 1.3, 0.3, 0.8, 4, 42, 0.3), 0.9);
}

function build(): BufferGeometry {
  const m = new Stage(), next = random(17), foot = oval(30, 53, 47, 0.05, 5);
  m.crag(WET, oval(26, 74, 68, 0.1, 2), [[-6, 1], [0.3, 0.92], [0.7, 0.8]], 0.4, 2).crag(SAND, oval(26, 63, 58, 0.08, 9), [[-1, 1], [1.4, 0.93], [1.6, 0.85]], 0.4, 4);
  m.crag(ROCK, foot, SLOPE.map(([y, k]) => [y, k] as const), 2.4, 14);
  m.crag(WOOD, foot, [[4, 0.9], [12, 0.85], [21, 0.67], [30, 0.5], [33, 0.4]], 1.6, 31, 0, 0, -1.6);
  // The ramparts, from the north tower round by the east and south to the west.
  const ring = around(34, -1.25).slice(0, 25).map(a => [Math.cos(a) * 55, Math.sin(a) * 50] as P2);
  for (let i = 0; i < ring.length - 1; i++) { const a = ring[i]!, b = ring[i + 1]!; m.wall(DARK, a, b, -4, 6, 3.4).wall(STONE, a, b, 1, 7.4, 2.8).wall(PALE, a, b, 8, 0.7, 3.6).merlons(PALE, a, b, 8.6, 1.1, 1.3, 2.9); }
  for (const i of [0, 4, 8, 11, 15, 19, 24]) { const [x, z] = ring[i]!; m.post(STONE, 4.3, 3.8, 15, x, -4, z, 14).post(PALE, 4.4, 4.4, 1, x, 10.6, z, 14); if (i % 4) for (const a of around(9)) m.box(PALE, 1.3, 1.4, 0.8, x + Math.cos(a) * 3.8, 11.5, z + Math.sin(a) * 3.8, { y: PI / 2 - a }); else m.spire(ROOF, 4.6, 5.5, x, 11.4, z, 14); m.window(GLASS, 0.8, 1.6, x * 1.074, 6, z * 1.08, Math.atan2(x, z), 'flat'); }
  // The village climbs the south and east behind them.
  const walls = [PALE, STONE, '#f7dcae', '#f1c99a'], roofs = [ROOF, ROOF, '#76848f', RED];
  [[0.9, 17, 0.05], [0.8, 15, 0.12], [0.69, 12, 0.1], [0.59, 8, 0.25]].forEach(([k, n, off], row) => {
    for (let i = 0; i < n!; i++) {
      const a = -0.72 + off! + (i / n!) * 3.25 + next() * 0.05, x = Math.cos(a) * 53 * k!, z = Math.sin(a) * 47 * k!;
      house(m, x, Math.max(heightAt(k!), 3) - 0.6, z, 5 + next() * 2.4, 5 + next() * 3 - row * 0.4, 4.4 + next(), Math.atan2(x, z) + (next() < 0.3 ? PI / 2 : 0), walls[Math.floor(next() * 4)]!, roofs[Math.floor(next() * 4)]!);
    }
  });
  // The parish church half way up, and the gate below it.
  range(m, 26, 17, 26, 11, 6, 6, 3, 3.6, PALE); m.box(PALE, 4, 12, 4, 19, 17, 26).taper(ROOF, 4.6, 4.6, 0, 0, 5, 19, 29, 26);
  m.at(-8, 0, 50.4, 0, () => { m.box(STONE, 10, 15, 6, 0, -2, 0).hip(ROOF, 10.6, 4.6, 6.6, 7, 0, 13, 0).window(GLASS, 3.4, 5.4, 0, 1.4, 3, 0, 'round', PALE); });
  // The woods on the north.
  for (let i = 0; i < 116; i++) { const a = PI * 0.98 + next() * PI * 0.8, k = 0.46 + next() * 0.46; m.tree(Math.cos(a) * 53 * k, heightAt(k) + 1.8, Math.sin(a) * 47 * k, 2.1 + next() * 1.2, i % 3 ? WOOD : DEEP); }
  // The Merveille on the north, the abbot's lodgings and gatehouse on the south and east.
  range(m, 6, 26, -18, 25, 22, 8.6, 7, 5); range(m, -11, 26, -17.6, 13, 17, 8, 4, 4); range(m, 12, 27, 16, 21, 13, 6.4, 6, 4); range(m, -9, 27, 15.6, 16, 11, 6, 5, 3.6);
  m.at(26.6, 25, -3, PI / 2, () => range(m, 0, 0, 0, 19, 15, 6.4, 5, 4)); for (const z of [-15, -6]) m.post(STONE, 2.1, 2, 21, 30.4, 23, z, 12).spire(ROOF, 2.5, 5, 30.4, 44, z, 12);
  for (const s of [-0.5, 0.5]) m.post(PALE, 0.7, 0.6, 9, 14 + s * 3, 50, -18, 6);
  m.at(-2, 41, -1, 0, () => abbey(m));
  // The footbridge comes in over the sand from the south.
  for (let i = 0; i < 8; i++) { const x = -8 + i * i * 0.16, z = 54 + i * 4.4, q = -8 + (i + 1) ** 2 * 0.16; m.wall(PALE, [x, z], [q, z + 4.4], 2.3, 0.6, 3.6); for (const s of [-1.2, 1.2]) m.column(DARK, 0.3, 6, x + s, -3, z, 5); }
  m.at(2.24, 0, 89.2, -1.071, () => ramp(m, [[-0.2, 4.2], [8, 4], [38, 1.2]], 2.6, PALE, PALE, '#d9c39c', DARK));
  return m.build();
}

export default { name: 'Mont-Saint-Michel', place: 'Normandy', lat: 48.63597, lon: -1.51141, turn: 351, keep: 88, clear: along([2, 89], [26, 132], 9), afloat: true, build } satisfies Landmark;
