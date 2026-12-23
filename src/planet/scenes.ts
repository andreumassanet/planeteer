/** What a town has besides houses: a market, parks, quays and piers, bridges, and farms out in its fields. */
import { blend, type Coat, fountain, GREEN, hut, IRON, pick, type Put, STONE, WHITE, WOOD, type Dice } from './build.ts';
import { ASHLAR, BARE, BLANK, BLOOM, BOARDS, BUSH, CONE, DECK, DOME, DRUM, FLAT, GABLE, GATES, LAMP, LEAF, LEAVES, PAVED, PEAK, PLANKS, POOL, RAIL, RUBBLE, SHAKES, SILO, SMALL, SMOOTH, SPAN, STRIPES, THATCH, TIN, VAULT, ZINC } from './kit.ts';
import type { Style } from './styles.ts';

const CLOTH = [0xd9482f, 0xe0a33e, 0x3f7f9c, 0x5f8a58, 0xb0567a];

/** A stall under striped cloth, its goods laid out before it. */
function stall(p: Put, x: number, z: number, turn: number, r: Dice): void {
  const c = Math.cos(turn), s = Math.sin(turn), at = (u: number, v: number): [number, number] => [x + c * u + s * v, z + c * v - s * u], colour = pick(CLOTH, r());
  p.bit(x, 2.7, z, 4.2, 0.3, 3, colour, STRIPES, WHITE, 420, 0.7, turn).bit(x, 0, z, 3.7, 1, 1.5, 0xa8785a, PLANKS, 0, 300, 0, turn);
  for (const [u, v] of [[-1.8, 1.1], [1.8, 1.1], [1.8, -1.1], [-1.8, -1.1]] as const) p.bit(...at2(at(u, v), 0), 0.2, 2.8, 0.2, WOOD, BARE, 0, 220, 0, turn);
  for (let i = -1; i <= 1; i++) p.bit(...at2(at(i * 1.15, 0.1), 1), 0.95, 0.35, 1.1, pick([0xe2703a, 0xe9c04a, 0x7a9a4a, 0xc0503c, 0xf3e6cc], r()), BLOOM, WHITE, 200, 0, turn);
}
const at2 = ([x, z]: [number, number], y: number): [number, number, number] => [x, y, z];
export function bench(p: Put, x: number, z: number, turn: number): void { p.bit(x, 0.35, z, 2, 0.2, 0.7, 0xa8785a, PLANKS, 0, 180, 0, turn).bit(x, 0, z, 1.6, 0.36, 0.4, IRON, BARE, 0, 150, 0, turn); }
/** A post in the street with its light. */
export function lamp(p: Put, x: number, z: number): void { p.bit(x, 0, z, 0.24, 3.3, 0.24, IRON, BARE, 0, 230).bit(x, 3.2, z, 0.6, 0.7, 0.6, 0xf6e0b0, LAMP, 0, 230); }

/** The floor of a square and its life. Its building stands at the back; `clear` is how far the houses keep off. */
export function market(p: Put, s: Style, clear: number, grand: boolean, r: Dice): void {
  if (!p.details()) return;
  const side = clear * 1.44, front = side / 2;
  p.bit(0, 0, 0, side, 0.02, side, s.pave[0], PAVED, s.pave[1], 500);
  const water = r() < (grand ? 0.9 : 0.45), stalls = grand ? 10 : 6, spin = r();
  if (water) fountain(p, 0, front - 6.4, grand ? 6.4 : 4.4, blend(s.pave[1], STONE, 0.5));
  else p.bit(0, 0, front - 6.4, 2.4, 1.6, 2.4, s.pave[1], BARE, 0, 380).round(0, 1.6, front - 6.4, 1.3, 4.6, 5, 0x6f8f86, SMOOTH, BLANK, 0, 0, 380);
  for (let i = 0; i < stalls; i++) {
    const s_ = i % 2 ? 1 : -1, k = i >> 1;
    if (r() < 0.82) stall(p, s_ * (front - 3), front - 5 - k * 5.4, (s_ * -Math.PI) / 2, r);
  }
  for (const x of [-0.24, 0.24]) { bench(p, x * side, front - 2.6, Math.PI); if (spin < 0.6) p.bit(x * side, 0, front - 6.8, 3, 0.6, 3, s.pave[1], BARE, 0, 300).bit(x * side, 0.5, front - 6.8, 2.5, 0.6, 2.5, GREEN, BLOOM, pick([0xe2453f, 0xf6c04a, 0xf08aa0], spin / 0.6), 300); }
}

/** One plot of a park: 0 lawn, 1 the walk through its middle, 2 a pond, 3 flower beds, 4 a bandstand. */
export function park(p: Put, w: number, d: number, kind: number, tone: number, r: Dice): void {
  if (kind === 1) p.bit(0, 0, 0, w, 0.02, d, 0xe6cfa0, PAVED, 0xf0dfba, 900);
  else p.bit(0, 0, 0, w, 0.02, d, tone, BARE, 0xc9b58a, 900);
  if (kind === 2) p.round(0, 0.02, 0, w * 1.64, 0.2, DRUM, 0xd9cbb4, SMOOTH, BLANK, 0, 0, 900, d * 1.34).round(0, 0.04, 0, w * 1.5, 0.34, DRUM, 0x5aa6b4, SMOOTH, BLANK, 0, 0, 900, d * 1.2);
  if (kind === 4) p.mass(0, 0, 0, 5.4, 0.9, 5.4, FLAT, 0.1, { wall: STONE, look: BLANK, top: 0xe6cfa0, cover: DECK, trim: WHITE, marks: 0 }).round(0, 4, 0, 7.6, 2.8, CONE, 0x6fa58c, ZINC);
  if (!p.details()) return;
  if (kind === 1) { bench(p, w * 0.36, d * 0.2, -Math.PI / 2); bench(p, -w * 0.36, -d * 0.2, Math.PI / 2); for (const s of [-1, 1]) p.bit(s * (w / 2 - 0.4), 0, 0, 0.7, 0.9, d, 0x4d7f45, LEAF, 0, 300); }
  if (kind === 3) for (let i = 0; i < 3; i++) p.bit((i - 1) * w * 0.3, 0, 0, w * 0.2, 0.55, d * 0.6, 0x5f8f48, BLOOM, pick([0xe2453f, 0xf6c04a, 0xf08aa0, 0xfaf0e0, 0x8a6fc0], r()), 420);
  if (kind === 4) for (let i = 0; i < 6; i++) { const a = i * 1.047; p.bit(Math.cos(a) * 2.8, 0.9, Math.sin(a) * 2.8, 0.26, 3.2, 0.26, WHITE, BARE, 0, 420); }
  if (kind === 0) for (let i = 0; i < 2; i++) p.round((r() - 0.5) * w * 0.8, 0, (r() - 0.5) * d * 0.8, 1.6 + r(), 1.4 + r(), BUSH, 0x5f8f48, LEAVES, BLANK, 0xf08aa0, r() < 0.4 ? 64 : 0, 300);
}

/** A length of quay, `w` along the water, which lies towards +z. */
export function quay(p: Put, s: Style, w: number, turn: number, light: boolean): void {
  if (!p.details()) return;
  p.bit(0, 0, 0, w, 0.02, 5.4, s.pave[0], PAVED, s.pave[1], 500).bit(0, 0.01, 2.5, w, 0.35, 0.5, s.pave[1], BARE, 0, 340);
  if (light) { lamp(p, 0, 1.6); if (turn) bench(p, w * 0.3, 0.8, 0); } else p.bit(0, 0.3, 2.4, 0.5, 0.6, 0.5, IRON, BARE, 0, 160);
}
/** A jetty out over the water towards +z, with fingers where boats lie. */
export function pier(p: Put, long: number, grand: boolean, r: Dice): void {
  if (!p.details()) return;
  const w = grand ? 4 : 2.4, boards = 0xb98a66;
  p.bit(0, 0.3, long / 2, w, 0.4, long, boards, PLANKS, 0, 480);
  for (let z = 2; z < long; z += 4.4) for (const s of [-1, 1]) p.bit(s * (w / 2), -2.6, z, 0.4, 3.9, 0.4, 0x7a5a4a, BARE, 0, 340);
  for (let z = long * 0.45; z < long - 2; z += 6.6) for (const s of [-1, 1]) p.bit(s * (w / 2 + 2.6), 0.25, z, 5.2, 0.35, 1.1, boards, PLANKS, 0, 380).bit(s * (w / 2 + 5), -2.6, z, 0.35, 3.7, 0.35, 0x7a5a4a, BARE, 0, 260);
  const end = r();
  p.bit(0, 0.32, long, w + 3.6, 0.42, 5, boards, PLANKS, 0, 480);
  if (grand || end < 0.35) p.mass(0, 0.7, long, 3.6, 2.6, 3, PEAK, 1.8, { wall: pick([WHITE, 0x4f86a0, 0xd9705a], end * 2.8), look: SMALL, top: 0x5f7f8c, cover: SHAKES, trim: WHITE, marks: BOARDS });
  else lamp(p, w / 2 + 1, long + 1.6);
}
/** Units a ramp takes to come down so far. */
export const rampOf = (fall: number): number => fall > 0.2 ? 3 + fall * 3.6 : 0;
/** A bridge `long` from bank to bank along x, its road where the builder stands, the water `deep` under it and the ground at either end `falls` under it. */
export function bridge(p: Put, s: Style, long: number, wide: number, deep: number, falls: readonly [number, number]): void {
  const spans = Math.max(Math.round(long / 11), 1), each = long / spans, stone = blend(s.pave[1], STONE, 0.4), under = Math.max(deep, 1.6) + 1.4, wood = s.farm === 'court' && long < 24;
  // It is built up from the bed of the river.
  p.y -= under;
  for (let i = 0; i < spans; i++) p.plate(((i + 0.5) / spans - 0.5) * long, 0, 0, each + 0.02, under, wide, SPAN, wood ? 0xb5503c : stone, stone, ASHLAR);
  p.bit(0, under, 0, long + 5, 0.3, wide + 0.5, s.pave[0], PAVED, stone);
  for (const z of [-1, 1]) p.bit(0, under + 0.3, (z * wide) / 2, long + 5, 0.95, 0.5, wood ? 0xc64a36 : stone, wood ? RAIL : BARE, 0x6d4c42);
  // Down to the lower bank by a ramp.
  falls.forEach((fall, i) => { const drop = fall + 0.3, run = rampOf(fall); if (run) p.bit((i ? 1 : -1) * (long / 2 + 2.5 + run / 2), under - fall - 1.6, 0, wide + 0.5, drop + 1.6, run, s.pave[0], PAVED, stone, 460, drop, (i ? 1 : -1) * Math.PI / 2); });
  if (!p.details()) return;
  for (let i = 0; i <= spans; i++) for (const z of [-1, 1]) {
    const x = (i / spans - 0.5) * long;
    p.bit(x, under + 0.3, (z * wide) / 2, 1.1, 1.5, 1.1, stone, BARE, 0, 420).bit(x, under + 1.8, (z * wide) / 2, 0.2, 1.7, 0.2, IRON, BARE, 0, 260).bit(x, under + 3.4, (z * wide) / 2, 0.6, 0.7, 0.6, 0xf6e0b0, LAMP, 0, 260);
    if (i && i < spans) p.bit(x, 0, (z * (wide + 1.2)) / 2, 1.8, under - 0.8, 1.6, stone, RUBBLE, 0, 460);
  }
}

/** What stands round a farmhouse; the house itself is up already, at the middle. */
export function farmyard(p: Put, s: Style, r: Dice): void {
  const old = s.homes[0]!, wall = pick(old.walls ?? s.walls, r()), top = pick(old.tops ?? s.roofs, r()), red = s.farm === 'barn' || s.farm === 'silo', big: Coat = { wall: red ? pick([0xa8453a, 0xb5573f, 0x8a4a44], r()) : wall, look: GATES, top: red ? pick([0x6f6a72, 0x8a857f], r()) : top, cover: red ? TIN : old.cover, trim: WHITE, marks: red ? BOARDS : 0 }, side = r() < 0.5 ? -1 : 1;
  if (s.farm === 'huts') { for (let i = 0; i < 4; i++) { const a = i * 1.3 + r(); hut(p, Math.cos(a) * 11, Math.sin(a) * 11, 3.6 + r() * 2, wall, 0xc9a35f, WHITE); } }
  else if (s.farm === 'silo') { p.mass(side * 19, 0, -5, 13, 5.4, 18, VAULT, -5.6, big).round(side * 28.4, 0, -10, 5, 15, SILO, 0xd9dccf, SMOOTH, BLANK, 0x8f93a0, 32).round(side * 28.4, 0, -3.6, 4.4, 12, SILO, 0xc9ccc0, SMOOTH, BLANK, 0x8f93a0, 32); }
  else if (s.farm === 'barn') p.mass(side * 18, 0, -4, 11, 5, 17, GABLE, -5, big).mass(side * 8, 0, -15, 14, 3.6, 7, GABLE, 3, { ...big, look: SMALL });
  else if (s.farm === 'court') p.mass(side * 13, 0, -2, 6, 3.4, 13, old.roof, -3, { ...big, look: SMALL }).mass(0, 0, -15, 16, 3.4, 5.6, old.roof, 3, { ...big, look: SMALL });
  else p.mass(side * 15, 0, -4, 8, 3.8, 13, GABLE, -2.8, { ...big, look: GATES });
  if (!p.details()) return;
  const ring = side * -13, fence = s.yard.wall, look = s.yard.fence === 'pickets' ? RAIL : RUBBLE;
  // A paddock on the free side, ricks and a cart's worth of crates by the barn.
  for (const z of [-9, 9]) p.bit(ring, 0, z, 15, 1.1, 0.35, fence, look, blend(s.yard.grass, IRON, 0.2), 420); for (const x of [-7.5, 7.5]) p.bit(ring + x, 0, 0, 0.35, 1.1, 18, fence, look, blend(s.yard.grass, IRON, 0.2), 420);
  for (let i = 0; i < 4; i++) { const x = ring + (r() - 0.5) * 11, z = (r() - 0.5) * 14; if (s.farm === 'hay' || s.farm === 'barn' || i < 1) p.round(x, 0, z, 3.4, 3.6, r() < 0.5 ? DOME : CONE, 0xdcb45e, THATCH, BLANK, 0, 0, 480); else p.round(x, 0, z, 2, 1.6, BUSH, 0x5f8f48, LEAVES, BLANK, 0, 0, 300); }
  p.bit(side * 9, 0, 6, 3.4, 0.9, 1.4, 0x8f8a84, POOL, 0x8f8a84, 260).bit(side * 11, 0, 8.4, 1.4, 1.1, 1.4, 0xb98a5f, PLANKS, 0, 220).bit(side * 12.6, 0, 8, 1.2, 0.9, 1.2, 0xb98a5f, PLANKS, 0, 220);
  if (s.farm === 'silo') {
    // The wind draws the water.
    const x = side * -4, z = -16; for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) p.bit(x + a * 1.1, 0, z + c * 1.1, 0.22, 11, 0.22, IRON, BARE, 0, 460);
    for (let i = 0; i < 8; i++) { const a = i * 0.785; p.bit(x + Math.cos(a) * 1.4, 11 + Math.sin(a) * 1.4 - 0.7, z + 1.4, 0.7, 1.4, 0.12, WHITE, BARE, 0, 440); }
    p.round(x + 4, 0, z, 4, 1.6, DRUM, 0xa8704e, 5, BLANK, 0, 0, 380);
  }
}
