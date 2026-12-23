/** How each part of the world builds: its houses, its colours, and the buildings that tell the country. */
import {
  ARCADE, AWNING, BELL, BLANK, blocks, CHIMNEY, CONE, DECK, DOME, DORMER, DRUM, FLAT, FRAMED, GABLE, GLASS, HIP, LANCETS, MANSARD, MINARET, NOTHING, ONION, PANELS, PEAK, PIERS,
  PLANT, PORCH, RIBBON, rounds, SASH, SHIKHARA, SHOJI, SHUTTERS, SLITS, STILTS, SWEPT, SWEPT_HIP, TERRACE,
} from './houses.ts';

/** Where the next building stands: pieces are laid out in its own units, front towards +z. */
export class Put {
  x = 0; y = 0; z = 0; turn = 0; foot = 0; stay = 0; seed = 0; lit = 0; size = 1; high = 0;
  private c = 1; private s = 0;
  at(x: number, y: number, z: number, turn: number, foot: number, stay: number, seed: number): this {
    this.x = x; this.y = y; this.z = z; this.turn = turn; this.foot = foot; this.stay = stay; this.seed = seed; this.lit = 0; this.size = 1; this.high = 0;
    this.c = Math.cos(turn); this.s = Math.sin(turn);
    return this;
  }
  private put(pile: typeof blocks, x: number, y: number, z: number, w: number, h: number, d: number, rise: number, wall: number, glaze: number, top: number, kind: number, trim: number, extra: number, turn: number): void {
    const k = this.size, grounded = y <= 0;
    // Only what touches the ground reaches down to it.
    const base = grounded ? this.y : this.y + this.foot + y * k, tall = h * k + (grounded ? this.foot : 0);
    pile.add(this.x + (this.c * x + this.s * z) * k, base, this.z + (this.c * z - this.s * x) * k, this.turn + turn, w * k, tall, d * k, rise * k, wall, glaze, top, kind, trim, extra + this.lit, this.stay, this.seed, grounded ? this.foot : 0);
    this.high = Math.max(this.high, base + tall + (pile === blocks ? Math.abs(rise) * k : 0));
  }
  block(x: number, y: number, z: number, w: number, h: number, d: number, rise: number, wall: number, glaze: number, top: number, kind: number, trim: number, extra = NOTHING, turn = 0): this {
    this.put(blocks, x, y, z, w, h, d, rise, wall, glaze, top, kind, trim, extra, turn); return this;
  }
  round(x: number, y: number, z: number, w: number, h: number, colour: number, kind: number, glaze = BLANK, trim = colour): this {
    this.put(rounds, x, y, z, w, h, w, 0, colour, glaze, colour, kind, trim, NOTHING, 0); return this;
  }
}
type Dice = () => number;
type Civic = (p: Put, s: Style, r: Dice) => void;
/** Share in a village, share in a city, roof, rise, storeys low and high, width, depth, ridge along the depth, walls, extra, its odds. */
type Shape = [number, number, number, number, number, number, number, number, boolean, number, number, number];

export interface Style {
  walls: number[]; roofs: number[]; decks: number[]; trims: number[];
  shapes: Shape[]; civics: Civic[];
  /** Plot width and depth, plots to a block, street width, how far houses stand apart (0 joined), how straight the plan is (1 a grid). */
  plot: [number, number]; row: number; street: number; apart: number; grid: number;
  /** Height the middle of a city of millions reaches in towers, and how it builds them. */
  towers: number; tower: number;
}
const hex = (list: string): number[] => list.split(' ').map(h => parseInt(h, 16));
export const pick = <T>(list: T[], v: number): T => list[Math.floor(v * list.length) % list.length]!;

const WHITE = 0xfdf3e0, GOLD = 0xe9b13f, COPPER = 0x6fa58c, STONE = 0xead5b0, BRICK = 0xb85f47, SLATE = 0x5b6687, VERMILION = 0xd9482f;

// --- the building that tells the country

const campanile: Civic = (p, s, r) => {
  const wall = pick([STONE, 0xf2c98f, WHITE], r()), roof = s.roofs[0]!;
  p.block(0, 0, -2, 12, 11, 24, -5, wall, LANCETS, roof, GABLE, roof).block(0, 0, 10.5, 13, 14, 1.6, -4, wall, BLANK, roof, GABLE, roof);
  p.block(9.5, 0, 6, 6, 25, 6, 5, wall, ARCADE, roof, PEAK, 0x7a4d3f);
};
const duomo: Civic = (p, s, r) => {
  const wall = pick([STONE, WHITE, 0xf0bf8a], r()), roof = s.roofs[0]!;
  p.block(0, 0, 3, 13, 12, 24, -4.5, wall, LANCETS, roof, GABLE, roof).block(0, 0, -6, 25, 11, 10, 4, wall, LANCETS, roof, GABLE, roof).block(0, 0, -6, 13, 16, 13, 1, wall, BLANK, roof, FLAT, roof);
  p.round(0, 17, -6, 11.5, 4, wall, DRUM, ARCADE, 0x7a4d3f).round(0, 21, -6, 12, 7, roof, DOME).round(0, 27.5, -6, 2.6, 4, wall, ONION);
};
const steeple = (wall: number, roof: number, tall: number): Civic => p => {
  p.block(0, 0, -3, 11, 11, 24, -8, wall, LANCETS, roof, GABLE, roof).block(0, 0, -5, 22, 10, 8, 6, wall, LANCETS, roof, GABLE, roof);
  p.block(0, 0, 11, 7.5, 19, 7.5, tall, wall, LANCETS, roof, PEAK, roof);
};
const onionTower: Civic = (p, _s, r) => {
  const wall = pick([WHITE, 0xf6dc9a], r());
  p.block(0, 0, -3, 12, 10, 23, -7, wall, LANCETS, 0xc9694a, GABLE, 0xc9694a).block(0, 0, 10.5, 7, 21, 7, 1, wall, ARCADE, COPPER, FLAT, 0x8a5a44).round(0, 22, 10.5, 8.4, 10, COPPER, ONION);
};
const guildhall: Civic = (p, s, r) => {
  const wall = s.walls[0]!;
  p.block(0, 0, 0, 26, 12, 12, 7, wall, SASH, SLATE, HIP, WHITE, DORMER).block(0, 0, 3, 8, 24, 8, 3, wall, SASH, SLATE, HIP, WHITE).round(0, 26, 3, 4.6, 8, r() < 0.6 ? COPPER : GOLD, ONION);
};
const stave: Civic = p => {
  const wall = 0x6d4236, roof = 0x3f3f4d;
  p.block(0, 0, 0, 16, 6, 22, -5, wall, BLANK, roof, SWEPT, roof).block(0, 8, 0, 10, 5, 15, -6, wall, SHOJI, roof, SWEPT, roof).block(0, 17, 0, 5, 4, 5, 9, wall, BLANK, roof, PEAK, roof);
};
const clapboard: Civic = (p, _s, r) => {
  const roof = pick([0x5b6687, 0x8a5a55, COPPER], r());
  p.block(0, 0, -2, 11, 8, 20, -6, WHITE, LANCETS, roof, GABLE, roof).block(0, 0, 8, 6, 15, 6, 1, WHITE, LANCETS, WHITE, FLAT, roof).block(0, 16, 8, 4.4, 4, 4.4, 9, WHITE, ARCADE, roof, PEAK, roof);
};
const courthouse: Civic = (p, s) => {
  p.block(0, 0, 0, 30, 11, 14, 1.2, STONE, ARCADE, s.decks[0]!, FLAT, STONE).block(0, 0, 6, 12, 12, 7, -4, WHITE, PIERS, STONE, GABLE, STONE).block(0, 12, 0, 11, 4, 11, 1, STONE, BLANK, STONE, FLAT, STONE);
  p.round(0, 17, 0, 9.5, 6, WHITE, DRUM, PIERS, SLATE).round(0, 23, 0, 9.8, 7, COPPER, DOME).round(0, 29.5, 0, 2.2, 5, GOLD, ONION);
};
const waterTower: Civic = (p, _s, r) => {
  p.round(0, 0, 0, 3.2, 17, 0xd9dccf, DRUM).round(0, 16, 0, 10.5, 6, pick([WHITE, 0x86b7b4, 0xe08a62], r()), DRUM).round(0, 22, 0, 11, 3.4, 0xd9dccf, CONE);
};
const baroque: Civic = (p, _s, r) => {
  const wall = pick([0xf7cf6a, WHITE, 0xf2a98a, 0x9fc4d6], r()), dome = pick([0xd98a4a, COPPER, WHITE], r());
  p.block(0, 0, -3, 13, 12, 24, 1, wall, LANCETS, 0xd9a67c, FLAT, WHITE).block(0, 0, 9.5, 11, 15, 3, -4, WHITE, ARCADE, wall, GABLE, 0x7a4d3f);
  for (const x of [-7.6, 7.6]) p.block(x, 0, 9.5, 5.4, 19, 5.4, 0.8, wall, ARCADE, WHITE, FLAT, 0x7a4d3f).round(x, 19.8, 9.5, 5.4, 5.5, dome, DOME);
  p.round(0, 13, -8, 11, 7.5, dome, DOME);
};
const mosque = (wall: number, dome: number, square: boolean): Civic => p => {
  p.block(0, 0, 0, 24, 8, 20, 0.9, wall, ARCADE, wall, FLAT, 0x5f8f86).block(0, 0, -2, 13, 11.5, 13, 0.8, wall, ARCADE, wall, FLAT, 0x5f8f86).round(0, 12.3, -2, 12, 8, dome, DOME);
  if (square) p.block(13.5, 0, 7, 6, 27, 6, 0.9, 0xe0a070, SLITS, wall, FLAT, 0x5f8f86).block(13.5, 27.9, 7, 3, 5, 3, 0.6, 0xe0a070, BLANK, wall, FLAT, wall).round(13.5, 33.5, 7, 3, 3, COPPER, DOME);
  else for (const x of [-13.5, 13.5]) p.round(x, 0, 9, 4, 31, wall, MINARET);
};
const huts: Civic = (p, _s, r) => {
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + r() * 0.4, x = Math.cos(a) * 11, z = Math.sin(a) * 11; p.round(x, 0, z, 7, 4, pick([0xd98d5b, 0xefc58a, 0xc9704c], r()), DRUM).round(x, 3.9, z, 9.6, 5.4, 0xc9a35f, CONE); }
};
const chapel: Civic = (p, s, r) => { const wall = pick([WHITE, 0x8fc3c4, 0xf4c65f], r()); p.block(0, 0, 0, 11, 7, 20, -4.5, wall, LANCETS, s.roofs[1]!, GABLE, s.roofs[1]!).block(0, 0, 10.5, 5, 14, 5, 5, wall, LANCETS, s.roofs[0]!, PEAK, s.roofs[0]!); };
const mandir: Civic = (p, _s, r) => {
  const stone = pick([0xf0b27a, WHITE, 0xe98b62, 0xf3cf9a], r());
  p.block(0, 0, 0, 20, 2.4, 30, 0.4, 0xe2bd92, BLANK, 0xe2bd92, FLAT, stone).round(0, 2, -6, 13, 25, stone, SHIKHARA).round(0, 26.6, -6, 4, 3.4, GOLD, ONION).block(0, 0, 5, 11, 8, 12, 0.8, stone, ARCADE, stone, FLAT, VERMILION).round(0, 8.8, 5, 9.5, 6, stone, SHIKHARA);
};
const stupa = (body: number): Civic => (p, _s, r) => {
  p.block(0, 0, 0, 22, 3, 22, 0.6, WHITE, BLANK, 0xe8cfa2, FLAT, WHITE).round(0, 3.4, 0, 18, 27 + r() * 6, body, BELL);
  for (const [x, z] of [[-9, -9], [9, -9], [9, 9], [-9, 9]] as const) p.round(x, 3.4, z, 4, 7, body, BELL);
};
const wat: Civic = (p, _s, r) => {
  const roof = pick([0xd8583a, 0xe08a35, 0x3f8a6a], r());
  p.block(0, 0, 0, 15, 8, 26, -7, WHITE, PIERS, roof, SWEPT, GOLD).block(0, 10.5, 0, 10, 2.6, 20, -8, WHITE, BLANK, roof, SWEPT, GOLD).block(0, 0, 0, 20, 4.5, 18, -4, WHITE, BLANK, roof, SWEPT, GOLD).round(15, 0, -8, 8, 21, GOLD, BELL);
};
const tiers = (count: number, wall: number, roof: number, trim: number, glaze: number, slim: number): Civic => p => {
  p.block(0, 0, 0, 17, 1.8, 17, 0.4, 0xddc6a0, BLANK, 0xddc6a0, FLAT, trim);
  for (let i = 0, y = 1.8; i < count; i++, y += 5.7) { const w = 12.5 * slim ** i; p.block(0, y, 0, w, 4.2, w, i === count - 1 ? 5 : 2.6, wall, glaze, roof, SWEPT_HIP, trim); }
  p.round(0, 1.8 + count * 5.7 + 2, 0, 1.6, 8, GOLD, CONE);
};
const hall = (wall: number, roof: number): Civic => p => {
  p.block(0, 0, 0, 34, 2.4, 24, 0.4, STONE, BLANK, STONE, FLAT, STONE).block(0, 2.4, 0, 27, 7, 15, 3.4, wall, PIERS, roof, SWEPT_HIP, VERMILION).block(0, 11.2, 0, 20, 3.2, 10, 5.5, wall, SHOJI, roof, SWEPT, VERMILION);
};
const shrine: Civic = p => {
  p.block(0, 0, -5, 16, 6.5, 12, 7, WHITE, SHOJI, 0x5f7686, SWEPT, VERMILION, DECK);
  for (const x of [-5, 5]) p.round(x, 0, 13, 1.7, 11, VERMILION, DRUM);
  p.block(0, 8.2, 13, 11.5, 1, 1, 0.1, VERMILION, BLANK, VERMILION, FLAT, VERMILION).block(0, 10.6, 13, 15.5, 1.1, 1.5, 0.7, VERMILION, BLANK, 0x3d4358, SWEPT, VERMILION);
};
const sobor: Civic = (p, _s, r) => {
  const wall = pick([WHITE, 0xf4c978, 0xd9705a], r()), dome = pick([GOLD, 0x4f7fb5, COPPER], r());
  p.block(0, 0, 0, 17, 13, 17, 1, wall, LANCETS, 0xb8c0a8, FLAT, WHITE).block(0, 0, 11.5, 9, 8, 8, -4, wall, ARCADE, COPPER, GABLE, WHITE);
  p.round(0, 14, 0, 5.6, 7, wall, DRUM, LANCETS, SLATE).round(0, 20.8, 0, 8.4, 10, dome, ONION);
  for (const [x, z] of [[-5.6, -5.6], [5.6, -5.6], [5.6, 5.6], [-5.6, 5.6]] as const) p.round(x, 14, z, 3.4, 4.6, wall, DRUM).round(x, 18.4, z, 5, 6.4, dome, ONION);
};

// --- the twelve ways

const mediterranean: Style = {
  walls: hex('fbe8c4 f4c787 f0ab7f fff4de e8b89a f7d9a0'), roofs: hex('d1663f e8894f c85a3c dd7747'), decks: hex('edcda4 e5b78f f3dcb8'), trims: hex('35766a 85543f 4a7fa0 5f8a58'),
  shapes: [[5, 3, GABLE, 0.3, 2, 4, 1, 1, false, SHUTTERS, CHIMNEY, 0.35], [2, 2, HIP, 0.3, 2, 5, 1, 1.05, false, SHUTTERS, AWNING, 0.4], [1.4, 3.4, FLAT, 0.06, 2, 6, 1, 1.05, false, SHUTTERS, TERRACE, 0.6], [1, 0.4, GABLE, 0.3, 1, 2, 0.8, 0.8, true, SHUTTERS, NOTHING, 0]],
  civics: [campanile, campanile, duomo], plot: [11.4, 10.6], row: 6, street: 6.5, apart: 0, grid: 0.35, towers: 26, tower: 2,
};
const brick: Style = {
  walls: hex('b8604a cb7a58 a2523f 8d5246 e2c9a0 d79a72'), roofs: hex('5b6687 6d5a68 a95840 4f5a75'), decks: hex('8f93a0 a99c93'), trims: hex('fdf1dc f3dcae 3f6a7c 2f5a52'),
  shapes: [[4, 4, GABLE, 0.55, 2, 3, 0.86, 1, false, SASH, CHIMNEY, 1], [2, 3, GABLE, 0.7, 2, 4, 0.8, 1.1, true, SASH, CHIMNEY, 0.6], [1, 1.4, MANSARD, 0.42, 2, 4, 1, 1.05, false, SASH, AWNING, 0.6], [0, 1.4, FLAT, 0.07, 3, 5, 1.05, 1.1, false, SASH, PLANT, 0.5]],
  civics: [steeple(0xcab08c, SLATE, 17), steeple(BRICK, SLATE, 14), guildhall], plot: [9.8, 11], row: 8, street: 7, apart: 0, grid: 0.4, towers: 26, tower: 1,
};
const alpine: Style = {
  ...brick, walls: hex('fbeccb f6d58d f3b98c e6dcc0 cfe0c9 fdf4e2'), roofs: hex('c9694a b35a45 a65246 d97f55'), trims: hex('6a4638 7a4d3f 3f6e58 b04a3a'),
  shapes: [[4, 2, GABLE, 0.68, 2, 3, 1, 1, false, FRAMED, CHIMNEY, 0.7], [3, 2, GABLE, 0.75, 2, 4, 0.9, 1.1, true, FRAMED, CHIMNEY, 0.5], [2, 3, HIP, 0.6, 2, 4, 1, 1.05, false, SASH, DORMER, 0.7], [0, 2, MANSARD, 0.45, 3, 4, 1.05, 1.1, false, SASH, AWNING, 0.5]],
  civics: [onionTower, steeple(WHITE, 0xb35a45, 15), guildhall], row: 6, apart: 0.08,
};
const paris: Style = {
  ...mediterranean, walls: hex('f3e2c2 ead2ab f8ecd4 e6cba6'), roofs: hex('6e7f9e 7f8fa9 5f6f92'), decks: hex('a9b0b8'), trims: hex('fff6e4 b9a07f 56657f'),
  shapes: [[5, 1, GABLE, 0.6, 2, 3, 1, 1, false, SHUTTERS, CHIMNEY, 1], [2, 8, MANSARD, 0.44, 2, 6, 1.02, 1.1, false, SASH, CHIMNEY, 0.8], [0.6, 2, MANSARD, 0.5, 2, 6, 1.02, 1.1, false, SASH, AWNING, 1]],
  civics: [steeple(0xe8d6b4, SLATE, 14), duomo], plot: [12, 11.5], row: 6, street: 7.5, towers: 0,
};
const cyclades: Style = {
  ...mediterranean, walls: hex('fffaf0 fff6e4 fdf0dc fff8ea f7e2c4'), decks: hex('f6ead6 efdfc6'), trims: hex('2f74b0 3f8fc0 2f74b0 c9563f'),
  shapes: [[5, 5, FLAT, 0.07, 1, 4, 1, 1, false, SHUTTERS, TERRACE, 0.7], [1.4, 1.5, HIP, 0.28, 1, 3, 1, 1, false, SHUTTERS, NOTHING, 0]],
  civics: [p => { p.block(0, 0, 0, 13, 9, 18, 0.8, 0xfffaf0, LANCETS, 0xfffaf0, FLAT, 0x2f74b0).round(0, 9.8, -2, 10.5, 7, 0x2f7ab8, DOME).block(6, 0, 10, 5, 15, 2.4, -2.5, 0xfffaf0, ARCADE, 0xfffaf0, GABLE, 0x2f74b0); }], row: 5, street: 5.5, grid: 0.15,
};
const timber: Style = {
  walls: hex('b2432f e0a33e fbf3e2 c5563a 7d9aa0 efc86b'), roofs: hex('4a4f63 5d4a4c 8a4a3c 3f5560'), decks: hex('8a8f9c'), trims: hex('fff8ea fff8ea fdf0d6'),
  shapes: [[5, 3, GABLE, 0.72, 2, 3, 0.95, 0.95, false, SASH, CHIMNEY, 0.9], [3, 3.4, GABLE, 0.8, 2, 4, 0.8, 1.05, true, SASH, CHIMNEY, 0.6], [1, 2, HIP, 0.5, 2, 4, 1, 1, false, SASH, DORMER, 0.8], [0, 1.2, MANSARD, 0.42, 3, 4, 1.1, 1, false, SASH, AWNING, 0.4]],
  civics: [steeple(WHITE, 0x3f5560, 18), steeple(0xb2432f, 0x4a4f63, 15), stave], plot: [11.5, 11], row: 6, street: 7, apart: 0.16, grid: 0.35, towers: 14, tower: 1,
};
const suburb: Style = {
  walls: hex('fdf3e0 f3d79a 9fbfc4 d98f6a c9d3b0 e9b7a0'), roofs: hex('7a6a72 5f6a80 a0604c 8c8478'), decks: hex('cbb79a b7ab9d d9c6a6'), trims: hex('fff8ea c05a40 3f6a7c fff8ea'),
  shapes: [[5, 1, GABLE, 0.42, 1, 2, 1, 0.9, false, SASH, PORCH, 0.8], [3, 1, HIP, 0.38, 1, 2, 1.05, 0.9, false, SASH, CHIMNEY, 0.8], [2, 0.6, GABLE, 0.6, 2, 2, 0.8, 0.95, true, SASH, PORCH, 0.9], [0.2, 2.2, FLAT, 0.07, 2, 5, 1.1, 1.1, false, RIBBON, AWNING, 0.6]],
  civics: [clapboard, clapboard, waterTower, courthouse], plot: [14, 12.5], row: 7, street: 9, apart: 0.24, grid: 1, towers: 62, tower: 0,
};
const latin: Style = {
  walls: hex('f7c552 ee8a66 6fb3b0 fdf0d6 e9709a 8fb8dc f3a24e'), roofs: hex('d06a42 bf5a3c dd8450'), decks: hex('d8a987 c99a80 e6c3a0'), trims: hex('fff6e4 3f7f8c 8a4a3c 2f6a5c'),
  shapes: [[5, 2, GABLE, 0.27, 1, 2, 1, 1, false, SHUTTERS, NOTHING, 0], [2, 1.5, HIP, 0.27, 1, 3, 1.05, 1.05, false, SHUTTERS, AWNING, 0.4], [2, 3.4, FLAT, 0.07, 1, 4, 1, 1.05, false, SHUTTERS, TERRACE, 0.7], [0, 1, FLAT, 0.05, 4, 8, 1.1, 1.05, false, PANELS, PLANT, 0.7]],
  civics: [baroque], plot: [11, 11.4], row: 6, street: 6.5, apart: 0, grid: 0.9, towers: 48, tower: 2,
};
const medina: Style = {
  walls: hex('eeb183 e39a6c f7dcb2 f2c79a fbeed4 d98a62'), roofs: hex('e6b98c'), decks: hex('f0cfa2 e3b184 f7dfba'), trims: hex('3f8f86 7a4d3f 3f77a0 9a5a3c'),
  shapes: [[6, 5, FLAT, 0.07, 1, 3, 1, 1, false, SLITS, TERRACE, 0.7], [1.5, 1.4, FLAT, 0.07, 2, 4, 0.8, 1.1, false, SLITS, NOTHING, 0], [0, 0.9, FLAT, 0.06, 2, 5, 1.1, 1.1, false, SHUTTERS, TERRACE, 0.8]],
  civics: [mosque(0xf7e2bd, 0x5fa59a, false), mosque(WHITE, WHITE, false), mosque(0xf0c998, GOLD, false)], plot: [10.6, 10.4], row: 7, street: 4.6, apart: 0, grid: 0.2, towers: 22, tower: 3,
};
const maghreb: Style = { ...medina, civics: [mosque(0xf3d3a4, COPPER, true), mosque(WHITE, COPPER, true)], towers: 0 };
const tin: Style = {
  walls: hex('e58a4e f0c25c 7fb7b4 d9694a f8e2b8 9ac089'), roofs: hex('b9b6b8 c8674a a08478 8fa9b8 c9a35f'), decks: hex('c9a98a d9bf9c'), trims: hex('3f7f8c fdf0d6 8a4a3c d9482f'),
  shapes: [[5, 3, GABLE, 0.26, 1, 1, 0.85, 0.85, false, SLITS, NOTHING, 0], [3, 3, HIP, 0.36, 1, 2, 0.9, 0.9, false, SHUTTERS, PORCH, 0.4], [0.3, 2.6, FLAT, 0.07, 1, 5, 1.1, 1.05, false, PANELS, TERRACE, 0.5]],
  civics: [chapel, chapel, huts], plot: [12.4, 11.6], row: 6, street: 7.5, apart: 0.26, grid: 0.4, towers: 30, tower: 1,
};
const bazaar: Style = {
  walls: hex('f59a5c f7cf62 e8718a 78bdb6 fdeccb 9fb0dc f2b48c'), roofs: hex('cf6641 b5573f'), decks: hex('e3c09a d8ad88 efd6b2'), trims: hex('3f8f9c fff3dc c0503c 4a6fa8'),
  shapes: [[6, 6, FLAT, 0.07, 1, 5, 1, 1.05, false, PANELS, TERRACE, 0.95], [2, 2.4, FLAT, 0.07, 2, 6, 0.8, 1.1, false, SHUTTERS, AWNING, 0.6], [2.4, 0.5, GABLE, 0.3, 1, 2, 1, 1, false, SLITS, NOTHING, 0]],
  civics: [mandir, mandir, mosque(WHITE, WHITE, false)], plot: [10.4, 11], row: 7, street: 5, apart: 0.03, grid: 0.3, towers: 30, tower: 2,
};
const stilt: Style = {
  walls: hex('b8714a d99a5c 8f5a44 f3dcae 7fb0a0 e8b56a'), roofs: hex('b8553c 8a5a4a d07a45 4f7f74 a8864f'), decks: hex('d9b893 c9a68a'), trims: hex('fdf0d6 e9b13f 3f7f74'),
  shapes: [[6, 1.6, GABLE, 0.75, 1, 1, 0.95, 0.95, false, STILTS, DECK, 0.8], [3, 1.6, SWEPT, 0.62, 1, 2, 0.95, 0.95, true, STILTS, DECK, 0.5], [0.6, 3, HIP, 0.5, 2, 3, 0.9, 1.05, false, SHUTTERS, AWNING, 0.8], [0.2, 2.2, FLAT, 0.07, 2, 5, 0.86, 1.1, false, PANELS, TERRACE, 0.7]],
  civics: [wat, stupa(GOLD), wat], plot: [12, 11.6], row: 6, street: 7, apart: 0.14, grid: 0.35, towers: 48, tower: 1,
};
const tong: Style = {
  walls: hex('f3e6cc cbb9a5 e2d0b4 b98a72 fbf1dc a9a3a4'), roofs: hex('5f6a7c 74798a 4f5a6c 6a6272'), decks: hex('b9b2ac c9b9a2'), trims: hex('b5402f 3f7f78 7a4336 d99a3f'),
  shapes: [[6, 2, SWEPT, 0.5, 1, 2, 1, 0.95, false, SHOJI, NOTHING, 0], [2, 2, GABLE, 0.42, 1, 3, 1, 1, false, SASH, AWNING, 0.5], [0.8, 5, FLAT, 0.05, 3, 9, 1.05, 0.9, false, PANELS, PLANT, 0.8]],
  civics: [tiers(6, 0xe8a07a, 0x3f7f78, VERMILION, ARCADE, 0.9), hall(0xc64a36, 0xe0a13a), hall(0xc64a36, 0x4f7f78)], plot: [11.6, 11], row: 6, street: 7, apart: 0.05, grid: 0.85, towers: 84, tower: 2,
};
const machiya: Style = {
  walls: hex('7a5546 f3e4c8 a0755a 5f4a48 d9bf9c e9d8bc'), roofs: hex('54708a 647e92 48607a 6a6f84'), decks: hex('b5b3ae c6bba8'), trims: hex('3f3a48 c0503c 47688c fff3dc'),
  shapes: [[5, 3, SWEPT, 0.46, 1, 2, 0.95, 1.05, false, SHOJI, NOTHING, 0], [3, 2, HIP, 0.42, 2, 2, 0.95, 1, false, SHOJI, AWNING, 0.4], [1.4, 1.6, GABLE, 0.45, 2, 2, 0.86, 1, true, SASH, NOTHING, 0], [0.3, 2.6, FLAT, 0.06, 2, 6, 0.95, 1.05, false, RIBBON, PLANT, 0.7]],
  civics: [shrine, shrine, tiers(5, WHITE, 0x54708a, VERMILION, SHOJI, 0.9)], plot: [10.2, 10.8], row: 7, street: 5.2, apart: 0.06, grid: 0.7, towers: 58, tower: 4,
};
const block: Style = {
  walls: hex('fbe9c4 e9b45f 8fb0a6 dfcdb4 e79a78 b9c4c6'), roofs: hex('8a4a40 5f7a70 6a6472 b9603f'), decks: hex('a9a39c bcae9a'), trims: hex('fff6e4 d9775a 4f86a0 fff6e4'),
  shapes: [[5, 0.8, GABLE, 0.6, 1, 2, 0.9, 0.95, false, SASH, CHIMNEY, 0.7], [2.4, 0.8, GABLE, 0.65, 1, 2, 0.85, 1, true, FRAMED, CHIMNEY, 0.7], [0.5, 3.4, FLAT, 0.05, 4, 7, 2.05, 0.86, false, PANELS, PLANT, 0.7], [0.4, 3, HIP, 0.36, 2, 4, 1.05, 1.05, false, SASH, DORMER, 0.5]],
  civics: [sobor], plot: [12.4, 11.4], row: 6, street: 8, apart: 0.12, grid: 0.7, towers: 30, tower: 2,
};

/** In the order the atlas numbers them, and the countries that build their own way. */
const STYLES = [mediterranean, brick, timber, suburb, latin, medina, tin, bazaar, stilt, tong, machiya, block];
const western: Style = { ...block, civics: [onionTower, steeple(0xc9694a, SLATE, 15), guildhall] };
const OWN: Record<string, Style> = {
  GR: cyclades, CY: cyclades, MA: maghreb, DZ: maghreb, TN: maghreb, EH: maghreb,
  ...Object.fromEntries(['DE', 'AT', 'CH', 'CZ', 'SI', 'LI', 'LU'].map(iso => [iso, alpine])),
  ...Object.fromEntries(['PL', 'HU', 'SK', 'LT', 'LV', 'EE'].map(iso => [iso, western])),
  TR: { ...mediterranean, civics: [mosque(STONE, 0x8a9db0, false)] },
  LK: { ...bazaar, civics: [stupa(WHITE), mandir] }, NP: { ...bazaar, civics: [tiers(4, 0xb8604a, 0x8a4a3c, GOLD, SHOJI, 0.8), stupa(WHITE)] }, BT: { ...bazaar, civics: [tiers(3, WHITE, 0xb5573f, GOLD, SHOJI, 0.84)] },
  PK: { ...bazaar, civics: [mosque(0xd9785a, WHITE, false), mosque(WHITE, COPPER, false)] }, BD: { ...bazaar, civics: [mosque(WHITE, COPPER, false)] },
  ID: { ...stilt, civics: [mosque(WHITE, 0x4f86a0, false), tiers(5, 0x8f5a44, 0x4a4148, GOLD, SHOJI, 0.84), mosque(0xf3dcae, GOLD, false)] }, MY: { ...stilt, civics: [mosque(WHITE, 0x4f86a0, false)] }, PH: { ...stilt, civics: [baroque] },
};
/** France roofs itself in slate and zinc north of the Loire. */
export const styleOf = (iso: string, number: number, lat: number): Style => iso === 'FR' && lat > 46.3 ? paris : OWN[iso] ?? STYLES[number] ?? mediterranean;

// --- what cities pile up

const PALE = hex('f5e3c4 e8c79c f2d3a8 d9a27c fbeed6 c98868'), CROWN = [COPPER, GOLD, 0xb8604a, SLATE], TINT = hex('5fa3b0 4f86a0 86b7b4 3f6f94 a0c4c4');
export const FLATS = hex('fbe9c4 f0b98c 9fc4bf f6d58d e9a58c d9dccf');

/** One tower on a plot `w` by `d`: 0 old New York, 1 glass, 2 slabs of flats, 3 needles, 4 plain and gridded. */
export function tower(p: Put, w: number, d: number, tall: number, manner: number, r: Dice): void {
  const v = r(), wall = pick(PALE, r()), tint = pick(TINT, r());
  if (manner === 0 && v < 0.66) {
    const crown = pick(CROWN, r()), steps = tall > 46 ? 3 : 2, slim = 0.7 + r() * 0.1;
    let y = 0;
    for (let i = 0; i < steps; i++) {
      const top = tall * (i === steps - 1 ? 1 : i ? 0.8 : 0.42 + v * 0.3), k = slim ** i, last = i === steps - 1;
      p.block(0, y, 0, w * k, top - y, d * k, last && v < 0.4 ? w * k * (0.5 + v * 2) : 0.8, wall, PIERS, last && v < 0.4 ? crown : wall, last && v < 0.4 ? PEAK : FLAT, crown);
      y = top + (last && v < 0.4 ? 0 : 0.8);
    }
    if (v < 0.2) p.round(0, tall + w * 0.32, 0, 1.6, tall * 0.2, GOLD, CONE);
    else if (v > 0.5) p.block(0, y, 0, w * 0.3, 5, d * 0.3, 4, wall, BLANK, crown, PEAK, crown);
  } else if (manner === 2 || (manner === 1 && v < 0.2) || (manner === 4 && v < 0.35)) {
    const face = pick(FLATS, r()), deep = v < 0.5 ? 0.55 : 0.8;
    p.block(0, 0, 0, w, tall, d * deep, 0.9, face, r() < 0.6 ? PANELS : RIBBON, 0xc9b9a2, FLAT, pick(FLATS, r()), PLANT);
  } else if (manner === 4) {
    p.block(0, 0, 0, w, tall * 0.94, d, 0.9, pick(hex('f3e6cc cfd3cc b9c4c6 e2d0b4'), r()), RIBBON, 0xb5b3ae, FLAT, 0x8f93a0, PLANT);
  } else if (manner === 3 && v < 0.6) {
    p.block(0, 0, 0, w * 0.94, tall * 0.5, d * 0.94, 0.7, wall, GLASS, tint, FLAT, tint).block(0, tall * 0.5, 0, w * 0.74, tall * 0.34, d * 0.74, 0.7, wall, GLASS, tint, FLAT, tint).block(0, tall * 0.84, 0, w * 0.52, tall * 0.1, d * 0.52, tall * 0.12, wall, GLASS, tint, PEAK, tint);
    p.round(0, tall * 1.02, 0, 1.5, tall * 0.2, WHITE, CONE);
  } else if (v > 0.86) p.round(0, 0, 0, Math.min(w, d) * 0.96, tall, wall, DRUM, GLASS, tint);
  else if (v > 0.6) p.block(0, 0, 0, w * 0.92, tall * 0.9, d * 0.92, tall * 0.1, 0xe6efe6, GLASS, tint, v > 0.74 ? HIP : GABLE, tint);
  else p.block(0, 0, 0, w * 0.96, tall * 0.66, d * 0.96, 0.7, 0xe6efe6, GLASS, tint, FLAT, tint).block(0, tall * 0.66, 0, w * 0.72, tall * 0.34, d * 0.76, 0.8, 0xe6efe6, GLASS, tint, FLAT, tint, PLANT);
}

/** Skylines as they stand: lat, lon, kilometres across the heart, units tall, manner. */
export const SKYLINES: [number, number, number, number, number][] = [
  [40.7560, -73.9800, 1.7, 150, 0], [40.7085, -74.0105, 0.9, 150, 0], [40.7180, -74.0340, 0.6, 80, 1], [40.6925, -73.9860, 0.6, 62, 0], [40.7480, -73.9440, 0.5, 58, 1], [40.8020, -73.9560, 1.6, 34, 0],
  [41.8820, -87.6300, 1.2, 145, 0], [41.8960, -87.6220, 0.9, 118, 1], [34.0505, -118.2560, 0.8, 92, 1], [37.7925, -122.4000, 0.8, 98, 0], [47.6070, -122.3350, 0.8, 92, 1], [25.7690, -80.1900, 1.1, 78, 2], [29.7590, -95.3670, 0.8, 98, 1], [32.7810, -96.7990, 0.7, 84, 1],
  [33.7600, -84.3870, 0.9, 84, 1], [42.3560, -71.0560, 0.8, 74, 0], [39.9520, -75.1650, 0.8, 90, 0], [36.1147, -115.1728, 1.5, 58, 3], [43.6480, -79.3810, 1.0, 104, 1], [49.2850, -123.1200, 0.9, 56, 1], [45.5010, -73.5690, 0.8, 62, 1], [51.0470, -114.0680, 0.7, 70, 1], [21.2790, -157.8290, 0.9, 40, 2],
  [22.2810, 114.1580, 1.3, 128, 1], [22.2790, 114.1760, 1.2, 86, 2], [22.2840, 114.2050, 1.6, 66, 2], [22.2830, 114.1360, 1.0, 66, 2], [22.3050, 114.1650, 1.8, 84, 2], [22.3260, 114.1690, 2.0, 60, 2], [22.3700, 114.1100, 1.6, 66, 2], [22.5370, 114.0560, 2.2, 122, 1], [22.5430, 114.1130, 1.4, 92, 1],
  [31.2380, 121.5010, 1.0, 165, 3], [31.2310, 121.4720, 2.2, 82, 0], [31.2200, 121.4300, 2.4, 70, 2], [39.9130, 116.4600, 1.6, 98, 1], [23.1190, 113.3220, 1.6, 130, 1], [29.5600, 106.5780, 1.4, 104, 2], [30.6570, 104.0660, 1.6, 74, 1], [30.5800, 114.2700, 1.6, 84, 2], [39.1200, 117.2000, 1.4, 92, 1], [32.0430, 118.7780, 1.2, 82, 1],
  [35.6905, 139.6930, 0.9, 94, 4], [35.6800, 139.7660, 1.2, 74, 4], [35.6640, 139.7380, 1.5, 72, 1], [35.6590, 139.7020, 0.7, 62, 4], [35.7290, 139.7160, 0.6, 60, 4], [34.7000, 135.4950, 0.9, 76, 4], [34.6460, 135.5130, 0.6, 72, 4], [35.4560, 139.6310, 0.7, 72, 4], [35.1700, 136.8840, 0.6, 72, 4],
  [37.4990, 127.0280, 1.6, 74, 4], [37.5250, 126.9250, 0.8, 82, 1], [37.5670, 126.9800, 1.0, 62, 4], [35.1600, 129.1500, 0.9, 98, 1], [25.0360, 121.5640, 0.8, 76, 1], [1.2840, 103.8510, 0.9, 92, 1], [3.1560, 101.7120, 1.0, 98, 1], [13.7250, 100.5300, 1.6, 82, 1], [13.7400, 100.5600, 1.6, 74, 2], [-6.2200, 106.8150, 1.8, 82, 1],
  [14.5560, 121.0230, 1.0, 82, 1], [10.7760, 106.7030, 0.9, 82, 1], [19.0000, 72.8270, 1.6, 74, 2], [12.9720, 77.5960, 1.0, 34, 1], [25.1970, 55.2750, 1.1, 128, 3], [25.0800, 55.1410, 0.9, 124, 3], [25.2150, 55.2800, 1.1, 92, 3], [24.4870, 54.3590, 1.2, 92, 3], [25.3200, 51.5290, 0.8, 90, 3], [24.7110, 46.6740, 1.2, 82, 3], [29.3760, 47.9860, 0.8, 90, 3], [32.0740, 34.7930, 0.8, 66, 1],
  [-23.5610, -46.6560, 1.8, 72, 2], [-23.5460, -46.6370, 1.5, 66, 2], [-23.5950, -46.6860, 1.6, 66, 2], [-23.5650, -46.5600, 1.2, 50, 2], [-22.9060, -43.1770, 0.7, 54, 4], [-12.9950, -38.5150, 1.0, 50, 2], [-8.1130, -34.8930, 1.0, 56, 2], [-34.6000, -58.3700, 0.9, 60, 1], [-33.4170, -70.6060, 0.8, 82, 1], [8.9800, -79.5180, 0.9, 98, 1], [19.4270, -99.1680, 0.9, 74, 1], [10.4950, -66.8790, 0.8, 58, 2], [4.6100, -74.0700, 0.6, 58, 2], [10.4000, -75.5500, 0.5, 56, 2], [25.6500, -100.3550, 0.6, 72, 1],
  [51.5140, -0.0820, 0.5, 84, 1], [51.5040, -0.0190, 0.5, 86, 4], [48.8920, 2.2370, 0.5, 66, 1], [50.1130, 8.6720, 0.6, 82, 1], [52.2310, 21.0020, 0.7, 74, 1], [55.7490, 37.5390, 0.5, 112, 1], [40.4760, -3.6870, 0.3, 82, 1], [38.5370, -0.1180, 0.9, 56, 2], [45.4840, 9.1900, 0.4, 66, 1], [41.0780, 29.0110, 0.7, 70, 1], [43.7390, 7.4270, 0.5, 40, 2], [51.9180, 4.4840, 0.5, 58, 1], [40.3700, 49.8400, 0.7, 56, 3], [51.1280, 71.4300, 0.9, 60, 3],
  [-33.8640, 151.2090, 0.8, 92, 1], [-37.8140, 144.9620, 0.9, 102, 1], [-27.4700, 153.0250, 0.6, 88, 1], [-31.9550, 115.8580, 0.5, 74, 1], [-28.0020, 153.4300, 1.0, 82, 2], [-36.8480, 174.7650, 0.6, 62, 1], [-26.1950, 28.0450, 0.8, 62, 4], [-1.2870, 36.8190, 0.7, 58, 4], [6.4450, 3.4200, 0.8, 44, 1], [-8.8130, 13.2320, 0.7, 48, 2], [5.3230, -4.0190, 0.5, 48, 4], [30.0560, 31.2280, 0.8, 38, 2], [-33.9190, 18.4240, 0.6, 46, 4], [-29.8570, 31.0270, 0.7, 46, 2],
];
