/** How each part of the world builds: its houses, their colours, and the ground they stand on. */
import {
  awning, balcony, barrel, bay, type Bulk, chimney, type Coat, COPPER, cutGable, decks, type Dice, dormers, GREEN, hex, hung, hut, IRON, lanterns, legs, partDice, pavilion, pent, pick, plant, porch, type Part, type Put, roofLife,
  seedPart, shed, stacks, STONE, stoop, turret, VERMILION, washing, WHITE, wing, WOOD, type Yard,
} from './build.ts';
import * as civic from './civics.ts';
import type { Civic } from './civics.ts';
import {
  ADOBE, ARCHES, BOARDS, BRICK, CHALET, CONE, COURSES, DARK, DECK, DOME, DOOR, FLAT, FLOWERS, FRENCH, GABLE, GLAZED, GRAVEL, HIP, HORSEHEAD, LATTICE, LOGGIA, MANSARD, MISSION, NECK, PANELS, PEAK, POINTED, QUOINS, RIBBON,
  SASH, SCROLL, SHAKES, SHOPS, SHUTTERS, SLATE, SLITS, SMALL, STAVES, STONE_FOOT, SWEPT, SWEPT_HIP, THATCH, TILE, TIMBER, TIN, TURF, ZINC,
} from './kit.ts';

/** One way to build a house. Widths and depths are shares of the plot; a rise is a share of what the roof spans, below 0 with the gable to the street. */
export interface Home {
  /** How common it is in a village, and in the middle of a city. */
  odds: [number, number];
  wide: number; deep: number; floors: [number, number];
  roof: number; rise: number; cover: number; look: number; marks: number;
  walls?: number[]; tops?: number[];
  /** Units it stands clear of the ground. */
  lift?: number;
  parts: [Part, number][];
}
export interface Style {
  walls: number[]; roofs: number[]; decks: number[]; trims: number[];
  homes: Home[]; civics: Civic[];
  /** The ground of a house in a village, and the pavement of a town with its kerb. */
  yard: Yard; pave: [number, number];
  /** What stands by a farmhouse. */
  farm: 'barn' | 'hay' | 'silo' | 'court' | 'huts' | 'palms';
  /** Plot width and depth, plots to a block, street width, how far houses stand apart (0 joined), how straight the plan is (1 a grid). */
  plot: [number, number]; row: number; street: number; apart: number; grid: number;
  /** Height the middle of a city of millions reaches in towers, and how it builds them. */
  towers: number; tower: number;
}

const CLOTHS = hex('fffaf0 e8604c 4f8fc0 f6c94f f3a6b4 7fb58c'), SHADES = hex('d9482f 2f7a78 e0a33e 3f6fa0');
const home = (odds: [number, number], size: [number, number], floors: [number, number], roof: [number, number, number], look: number, marks: number, parts: [Part, number][], more: Partial<Home> = {}): Home => ({ odds, wide: size[0], deep: size[1], floors, roof: roof[0], rise: roof[1], cover: roof[2], look, marks, parts, ...more });

/** Puts a house up on its plot; `put` is already where it stands. */
export function raise(p: Put, s: Style, h: Home, wide: number, deep: number, core: number, taste: number, end: number, joined: boolean, r: Dice): Bulk {
  // A quarter mostly keeps to one colour; the rest please themselves.
  const lean = (share: number, own = r()): number => (r() < share ? taste : own), w = joined ? wide : wide * Math.min(h.wide, 1.1) * (1 - s.apart * (1 - core * 0.6)) * (0.93 + r() * 0.07), d = deep * h.deep * (0.88 + r() * 0.12);
  const floors = Math.max(Math.round(h.floors[0] + (h.floors[1] - h.floors[0]) * Math.min(core * 1.05, 1) * (0.5 + 0.7 * r())), 1), high = (h.look >= 32 ? 3.8 : 3.2) + (floors - 1) * 3.05 + r() * 0.5, flat = h.roof === FLAT;
  const coat: Coat = { wall: pick(h.walls ?? s.walls, lean(0.45)), look: h.look, top: pick(h.tops ?? (flat ? s.decks : s.roofs), (lean(0.7) * 7.3) % 1), cover: h.cover, trim: pick(s.trims, lean(0.3)), marks: h.marks };
  // Only the middle of a town has shops.
  if ((h.look & 224) === SHOPS && core < 0.24 && r() > core * 2.4) coat.look = (h.look & 31) + DOOR;
  const bulk: Bulk = { w, d, h: high + (h.lift ?? 0), rise: flat ? 0.75 : (h.rise < 0 ? w : d) * h.rise, roof: h.roof, coat, core, end };
  p.mass(0, h.lift ?? 0, 0, w, high, d, h.roof, bulk.rise, coat);
  const seed = r();
  h.parts.forEach(([part, odds], i) => { p.near = false; seedPart(seed, i); if (partDice() < odds) part(p, bulk, partDice); });
  return bulk;
}

const mediterranean: Style = {
  walls: hex('fbe8c4 f4c787 f0ab7f fff4de e8b89a f7d9a0'), roofs: hex('d1663f e8894f c85a3c dd7747'), decks: hex('e3b38f e5b78f f0d2ac'), trims: hex('35766a 85543f 4a7fa0 5f8a58'),
  homes: [
    home([5, 3], [1, 0.82], [2, 4], [GABLE, 0.3, TILE], SHUTTERS + DOOR, FLOWERS, [[chimney(), 0.7], [wing(), 0.4], [washing(CLOTHS), 0.2], [balcony(0.36, IRON, true), 0.3], [shed(), 0.4]]),
    home([2, 3], [1, 0.86], [2, 5], [HIP, 0.3, TILE], SHUTTERS + SHOPS, COURSES + QUOINS, [[awning(SHADES), 0.8], [balcony(0.4, IRON), 0.5], [chimney(), 0.5], [turret(CONE, 0xd1663f, TILE), 0.5]]),
    home([1.2, 2.4], [1, 0.9], [2, 5], [FLAT, 0.06, DECK], SHUTTERS + ARCHES, COURSES + FLOWERS, [[roofLife(CLOTHS, 0.6), 1], [balcony(0.5, IRON), 0.4]]),
    home([1.2, 1], [0.9, 0.8], [2, 3], [GABLE, -0.26, TILE], SHUTTERS + DOOR, QUOINS, [[porch(0.7, 0xd1663f, 0xf6e6c8), 0.6], [chimney(), 0.6], [shed(), 0.6]]),
    home([0.5, 0.9], [1, 0.84], [3, 5], [HIP, 0.28, TILE], LOGGIA + ARCHES, COURSES, [[chimney(), 0.5], [washing(CLOTHS), 0.3]]),
  ],
  civics: [civic.campanile, civic.campanile, civic.duomo], yard: { grass: 0xb9b36a, path: 0xe8cfa2, fence: 'wall', wall: 0xe6cfa4, pool: 0.12, shrubs: 3 }, pave: [0xe2c9a6, 0xf4e4c8], farm: 'hay',
  plot: [11.4, 11.6], row: 6, street: 6.5, apart: 0, grid: 0.35, towers: 26, tower: 2,
};
const brick: Style = {
  walls: hex('b8604a cb7a58 a2523f 8d5246 e2c9a0 d79a72'), roofs: hex('5b6687 6d5a68 a95840 4f5a75'), decks: hex('8f93a0 a99c93'), trims: hex('2f5a52 3f6a7c b0413a 2f3f5c 6a4638'),
  homes: [
    home([4, 4], [1, 0.8], [2, 3], [GABLE, 0.5, SLATE], SASH + DOOR, BRICK + COURSES, [[stacks(), 1], [bay(2), 0.7], [wing(0.42), 0.6], [dormers(null, 1), 0.25]]),
    home([1.4, 2], [1, 0.86], [2, 4], [GABLE, 0.5, SLATE], SASH + SHOPS, BRICK + QUOINS, [[stacks(), 1], [awning(SHADES), 0.5], [dormers(), 0.4]]),
    home([1.6, 0.6], [0.92, 0.82], [2, 2], [GABLE, -0.52, SHAKES], SASH + DOOR, TIMBER, [[bay(1), 0.7], [chimney(), 1], [shed(), 0.5]], { walls: hex('fbeccb f6ead2 f3dcb8') }),
    home([0.2, 1.8], [1, 0.9], [3, 5], [MANSARD, 0.4, SLATE], SASH + SHOPS, BRICK + COURSES + QUOINS, [[dormers(), 1], [stacks(), 0.7], [turret(CONE, 0x5b6687, SLATE), 0.8]]),
  ],
  civics: [civic.steeple(0xcab08c, 0x5b6687, 17), civic.steeple(0xb85f47, 0x5b6687, 14), civic.guildhall], yard: { grass: GREEN, path: 0xc9b79c, fence: 'hedge', wall: 0xb0725a, shrubs: 3 }, pave: [0xb7aca3, 0xd9cfc2], farm: 'barn',
  plot: [8.6, 12.4], row: 10, street: 7, apart: 0, grid: 0.4, towers: 26, tower: 1,
};
const canal: Style = {
  ...brick, walls: hex('9c4f40 b8604a 7d4a44 cb7a58 e8d3ae 6a4a4c d79a72'), roofs: hex('a9503c 5b6687 c0603f 6d5a68'), trims: hex('2f5a52 fdf1dc 2f3f5c b0413a'),
  homes: [
    home([5, 6], [1, 0.9], [2, 4], [GABLE, -0.62, TILE], SASH + DOOR, BRICK + COURSES, [[cutGable(), 1], [chimney(), 0.7], [stoop(0xb7aca3), 0.6], [wing(0.3), 0.3]]),
    home([1, 3], [1, 0.9], [3, 4], [GABLE, -0.6, TILE], SASH + SHOPS, BRICK + COURSES, [[cutGable([NECK, SCROLL]), 1], [awning(SHADES), 0.5]]),
    home([2, 0.6], [1, 0.8], [2, 2], [GABLE, 0.6, THATCH], SASH + DOOR, BRICK, [[chimney(), 1], [dormers(0xc9a35f, 1), 0.6], [shed(), 0.5]], { tops: hex('c2a068 b08c5c') }),
  ],
  civics: [civic.guildhall, civic.steeple(0xb8604a, 0x5b6687, 16)], plot: [7.8, 12.6], row: 10,
};
const alpine: Style = {
  ...brick, walls: hex('fbeccb f6d58d f3b98c e6dcc0 cfe0c9 fdf4e2'), roofs: hex('c9694a b35a45 a65246 d97f55'), trims: hex('6a4638 7a4d3f 3f6e58 b04a3a'),
  homes: [
    home([4, 2.4], [0.94, 0.86], [2, 4], [GABLE, -0.66, TILE], SASH + DOOR, TIMBER + FLOWERS, [[chimney(), 0.8], [shed(), 0.4], [wing(), 0.3]]),
    home([3, 3], [1, 0.84], [2, 4], [GABLE, 0.62, TILE], SHUTTERS + SHOPS, FLOWERS + COURSES, [[dormers(), 0.8], [chimney(), 0.7], [awning(SHADES), 0.4]]),
    home([1.6, 1.4], [1, 0.84], [2, 3], [GABLE, 0.62, TILE], SMALL + STONE_FOOT, TIMBER, [[dormers(null, 2), 0.6], [chimney(), 0.7], [wing(), 0.4]]),
    home([0, 2.2], [1, 0.9], [3, 5], [MANSARD, 0.42, SLATE], SASH + SHOPS, COURSES + QUOINS, [[dormers(), 1], [turret(DOME, 0x6fa58c, ZINC), 0.8], [balcony(0.4, IRON), 0.4]], { tops: hex('7a5a58 5b6687') }),
  ],
  civics: [civic.onionTower, civic.steeple(0xfdf3e0, 0xb35a45, 15), civic.guildhall], yard: { grass: 0x7fa653, path: 0xd8c39c, fence: 'pickets', wall: 0xf0e2c4, shrubs: 3 }, plot: [10.6, 12], row: 6, apart: 0.08,
};
const chalet: Style = {
  ...alpine, walls: hex('b3764c 9c6242 c78a56 8a5640 a86c46'), roofs: hex('7d6a64 8a5a4a 6f6a72 94705a'), trims: hex('b0413a 3f6e58 7a4d3f'),
  homes: [
    home([5, 1.6], [1, 0.9], [2, 3], [GABLE, -0.38, SHAKES], CHALET + STONE_FOOT, STAVES + FLOWERS, [[balcony(0.96, 0x6d4636, true), 0.9], [chimney(0xcab9a5), 1], [shed(), 0.3]]),
    home([2, 3], [1, 0.86], [2, 4], [GABLE, -0.42, TILE], SHUTTERS + DOOR, FLOWERS, [[balcony(0.7, 0x7a4d3a, true), 0.7], [chimney(0xcab9a5), 0.9]], { walls: hex('fbeccb fdf4e2 f3dcb0 f6d9c0') }),
    home([0, 3], [1, 0.88], [3, 5], [HIP, 0.42, TILE], SHUTTERS + SHOPS, COURSES + QUOINS, [[dormers(), 0.8], [awning(SHADES), 0.5], [balcony(0.4, IRON, true), 0.6]], { walls: hex('fbeccb f6d58d f3dcb0 e6dcc0') }),
  ],
  civics: [civic.onionTower, civic.steeple(0xfdf3e0, 0x6d5a58, 18)], plot: [12.4, 12.4], apart: 0.16, farm: 'hay',
};
const paris: Style = {
  ...mediterranean, walls: hex('f3e2c2 ead2ab f8ecd4 e6cba6'), roofs: hex('6e7f9e 7f8fa9 5f6f92'), decks: hex('a9b0b8'), trims: hex('56657f 3f5a6a 8a5a4a 4a6a5c'),
  homes: [
    home([5, 0.6], [1, 0.8], [2, 3], [GABLE, 0.55, SLATE], SHUTTERS + DOOR, QUOINS, [[stacks(0xd9b08a), 1], [dormers(), 0.6], [shed(), 0.5]]),
    home([1, 8], [1.02, 0.86], [3, 6], [MANSARD, 0.4, ZINC], FRENCH + SHOPS, COURSES, [[dormers(0x8a99b3), 1], [stacks(0xe0c09a), 1], [balcony(0.98, IRON), 0.8], [awning(hex('b0413a 2f5a52 2f3f6c d99a3f')), 0.8], [turret(DOME, 0x7486a4, ZINC), 0.9], [wing(0.3), 0.3]]),
    home([1.4, 1], [1, 0.84], [2, 3], [HIP, 0.5, SLATE], SHUTTERS + DOOR, QUOINS + COURSES, [[dormers(), 0.8], [chimney(0xd9b08a, 2), 1]]),
  ],
  civics: [civic.steeple(0xe8d6b4, 0x5b6687, 14), civic.duomo], yard: { grass: GREEN, path: 0xe0cda8, fence: 'wall', wall: 0xe2cfa8, shrubs: 3 }, pave: [0xcfc3b2, 0xe8dcc6], farm: 'barn', plot: [12, 12.4], row: 6, street: 7.5, towers: 0,
};
const cyclades: Style = {
  ...mediterranean, walls: hex('fffaf0 fff6e4 fdf0dc fff8ea f7e2c4'), decks: hex('f6ead6 efdfc6'), trims: hex('2f74b0 3f8fc0 2f74b0 c9563f'),
  homes: [
    home([5, 5], [1, 0.84], [1, 3], [FLAT, 0.07, DECK], SHUTTERS + DOOR, 0, [[roofLife(CLOTHS, 0.8), 1], [stoop(WHITE), 0.6], [shed(0x2f74b0, SHAKES), 0.2]]),
    home([2, 2], [0.8, 0.8], [1, 2], [FLAT, 0.07, DECK], SLITS + DOOR, 0, [[(p): void => { p.round(0, 3.4, 0, 6.4, 3.4, DOME, 0x2f7ab8); }, 0.3], [stoop(WHITE), 0.7], [roofLife(CLOTHS, 0.8), 0.4]]),
    home([1, 1.5], [1, 0.84], [2, 3], [HIP, 0.28, TILE], SHUTTERS + ARCHES, QUOINS, [[balcony(0.4, 0x2f74b0, true), 0.8]]),
  ],
  civics: [civic.blueDome], yard: { grass: 0xc9b98a, path: 0xf6ead6, fence: 'wall', wall: 0xfffaf0, shrubs: 3 }, pave: [0xf0e2ca, 0xfffaf0], row: 5, street: 5.5, grid: 0.15,
};
const timber: Style = {
  ...brick, walls: hex('b2432f e0a33e fbf3e2 c5563a 7d9aa0 efc86b'), roofs: hex('4a4f63 5d4a4c 8a4a3c 3f5560'), decks: hex('8a8f9c'), trims: hex('f6ead2 3f5560 8a4a3c 2f5a52'),
  homes: [
    home([5, 2], [0.95, 0.8], [2, 2], [GABLE, 0.66, TILE], SASH + DOOR, BOARDS + QUOINS, [[chimney(), 1], [porch(0.3, 0x4a4f63, WHITE), 0.8], [wing(), 0.5], [dormers(null, 1), 0.3]]),
    home([3, 3], [0.9, 0.86], [2, 4], [GABLE, -0.74, TILE], SASH + DOOR, BOARDS + QUOINS, [[chimney(), 0.8], [balcony(0.5, WHITE), 0.4], [shed(), 0.5]]),
    home([1.4, 0], [0.9, 0.8], [1, 1], [GABLE, 0.6, TURF], SMALL + DOOR, BOARDS, [[porch(0.5, 0x7fa653, WOOD), 0.7], [chimney(0xb7aca3), 1]], { tops: hex('86a552 7a9a4c'), walls: hex('8a5a44 7a4a3a a0603f') }),
    home([0, 4], [1, 0.9], [3, 5], [HIP, 0.42, TIN], SASH + SHOPS, COURSES + QUOINS, [[dormers(), 0.8], [chimney(), 0.8], [awning(SHADES), 0.4], [turret(CONE, 0x4f7a74, ZINC), 0.8]], { walls: hex('f0c27a f6ead2 e8a07a 9fb8b4 f3d79a'), tops: hex('4f7a74 8a4a3c 4a4f63') }),
  ],
  civics: [civic.steeple(WHITE, 0x3f5560, 18), civic.steeple(0xb2432f, 0x4a4f63, 15), civic.stave], yard: { grass: 0x7fa653, path: 0xd0bf9f, fence: 'pickets', wall: 0xfff8ea, shrubs: 2 }, farm: 'barn', plot: [11.5, 12.4], row: 6, street: 7, apart: 0.16, grid: 0.35, towers: 14, tower: 1,
};
const suburb: Style = {
  ...brick, walls: hex('fdf3e0 f3d79a 9fbfc4 d98f6a c9d3b0 e9b7a0'), roofs: hex('7a6a72 5f6a80 a0604c 8c8478'), decks: hex('cbb79a b7ab9d d9c6a6'), trims: hex('2f5a6c c05a40 3f6a7c 6a4638'),
  homes: [
    home([5, 0.8], [1, 0.62], [1, 2], [GABLE, 0.5, SHAKES], SASH + DOOR, BOARDS, [[porch(0.86, 0x8c8478, WHITE, 0), 0.8], [chimney(), 0.8], [dormers(null, 2), 0.6], [wing(0.36), 0.6]]),
    home([3, 0.8], [1, 0.64], [1, 1], [HIP, 0.42, SHAKES], SASH + DOOR, 0, [[(p, b): void => { p.mass(b.w * 0.36, 0, b.d * 0.42, b.w * 0.42, 2.8, b.d * 0.5, GABLE, -1.9, { ...b.coat, look: 128, trim: WHITE }); }, 0.8], [chimney(), 0.6], [porch(0.34, 0x8c8478, WHITE, 0), 0.5]]),
    home([2, 0.6], [0.8, 0.7], [2, 2], [GABLE, -0.6, SHAKES], SASH + DOOR, BOARDS + QUOINS, [[porch(1, 0x7a6a72, WHITE, 0), 0.9], [chimney(), 1], [bay(2), 0.4]]),
    home([0, 4], [1.04, 0.86], [3, 5], [FLAT, 0.07, GRAVEL], SASH + DOOR, BRICK + COURSES, [[stoop(0x8a5a4a), 0.9], [bay(3), 0.5], [barrel, 0.5], [plant(), 0.4]], { walls: hex('8a4f42 a5604a b8735a 7a4a48 c98f6a') }),
    home([0.2, 3], [1.06, 0.88], [2, 6], [FLAT, 0.07, GRAVEL], SASH + SHOPS, BRICK + QUOINS + COURSES, [[awning(SHADES), 0.9], [barrel, 0.6], [plant(), 0.5]], { walls: hex('b8604a cb7a58 e2c9a0 a5604a d9b08a') }),
    home([0, 1.2], [1.06, 0.9], [3, 7], [FLAT, 0.07, GRAVEL], RIBBON + SHOPS, 0, [[plant(0.6), 1]], { walls: hex('f0e0c4 cbb79a d9a27c 9fbfc4') }),
  ],
  civics: [civic.clapboard, civic.clapboard, civic.waterTower, civic.courthouse], yard: { grass: 0x86ad55, path: 0xe0d2b8, fence: 'pickets', wall: 0xfff8ea, pool: 0.2, shrubs: 3 }, pave: [0xc9beb0, 0xe6dccb], farm: 'silo', plot: [14, 15], row: 7, street: 9, apart: 0.2, grid: 1, towers: 62, tower: 0,
};
const veranda: Style = {
  ...suburb, roofs: hex('c0604a a9b4b4 7f9a94 8f6a62 d0cfc4'),
  homes: [
    home([5, 1.4], [0.94, 0.6], [1, 1], [HIP, 0.4, TIN], SASH + DOOR, BOARDS, [[porch(1, 0xb9c0bc, WHITE, 0), 1], [chimney(), 0.6], [shed(0xa9b4b4, 0), 0.5]]),
    home([2.4, 3], [1, 0.72], [2, 2], [GABLE, 0.42, TIN], SASH + DOOR, BRICK + COURSES, [[balcony(0.98, WHITE), 1], [stacks(), 0.8]]), ...suburb.homes.slice(3)],
  civics: [civic.clapboard, civic.steeple(0xd9b98a, 0x7f8f94, 14), civic.courthouse],
};
const latin: Style = {
  ...mediterranean, walls: hex('f7c552 ee8a66 6fb3b0 fdf0d6 e9709a 8fb8dc f3a24e'), roofs: hex('d06a42 bf5a3c dd8450'), decks: hex('d8a987 c99a80 e6c3a0'), trims: hex('3f7f8c 8a4a3c 2f6a5c 3f5a9a'),
  homes: [
    home([5, 2], [1, 0.8], [1, 2], [GABLE, 0.27, TILE], SHUTTERS + DOOR, QUOINS, [[pent(null), 0.2], [wing(), 0.6], [washing(CLOTHS), 0.15]]),
    home([2, 2.4], [1.02, 0.86], [2, 3], [HIP, 0.27, TILE], FRENCH + ARCHES, QUOINS + COURSES, [[balcony(0.9, 0x6d4636, true), 0.7], [awning(SHADES), 0.3]]),
    home([2.4, 3], [1, 0.86], [1, 4], [FLAT, 0.07, DECK], SHUTTERS + SHOPS, COURSES, [[roofLife(CLOTHS, 0.4, 0.8), 1], [awning(SHADES), 0.6], [(p, b): void => { if (p.details()) p.plate(0, b.h - 0.2, b.d / 2 - 0.1, b.w * 0.8, 2.6, 0.5, MISSION, b.coat.wall, WHITE); }, 0.35]]),
    home([0, 1], [1.04, 0.9], [4, 8], [FLAT, 0.05, GRAVEL], PANELS + SHOPS, 0, [[plant(), 1]]),
  ],
  civics: [civic.baroque], yard: { grass: 0x9aa858, path: 0xe0b88a, fence: 'wall', wall: 0xf6dcb0, shrubs: 3 }, pave: [0xd9bfa4, 0xf0dfc4], farm: 'hay', plot: [11, 12], row: 6, street: 6.5, apart: 0, grid: 0.9, towers: 48, tower: 2,
};
const andean: Style = {
  ...latin, walls: hex('d99a6a c9845a e8b98a fdf0d6 d08a60 f3dcb8'), trims: hex('2f6fa0 2f6fa0 3f7f6c 8a4a3c'),
  homes: [
    home([6, 2], [0.96, 0.76], [1, 2], [GABLE, 0.4, TILE], SMALL + DOOR, ADOBE, [[wing(0.5), 0.7], [shed(), 0.5], [chimney(0xc9845a), 0.3]]),
    home([1.4, 4], [1, 0.84], [2, 3], [GABLE, 0.34, TILE], FRENCH + ARCHES, 0, [[balcony(0.8, 0x2f6fa0, true), 0.9], [awning(SHADES), 0.3]], { walls: hex('fdf0d6 fbe6c4 fff6e4') }),
    home([1, 2.4], [1, 0.86], [2, 5], [FLAT, 0.07, DECK], SASH + SHOPS, BRICK, [[roofLife(CLOTHS, 0.1, 0.7), 1]], { walls: hex('c9704c d98a5e b8604a') }),
  ],
  yard: { grass: 0xb3a45e, path: 0xd9a878, fence: 'wall', wall: 0xd0966a, shrubs: 1 }, plot: [11.4, 12.4], apart: 0.05, towers: 40,
};
const medina: Style = {
  ...mediterranean, walls: hex('eeb183 e39a6c f7dcb2 f2c79a fbeed4 d98a62'), roofs: hex('e6b98c'), decks: hex('f0cfa2 e3b184 f7dfba'), trims: hex('3f8f86 7a4d3f 3f77a0 9a5a3c'),
  homes: [
    home([6, 5], [1, 0.88], [1, 3], [FLAT, 0.07, DECK], SLITS + DOOR, ADOBE, [[roofLife(CLOTHS, 0.45), 0.9], [hung(0x8a5a40, 0xf0cfa2), 0.3], [washing(CLOTHS), 0.15]]),
    home([1.6, 2.4], [0.86, 0.92], [2, 4], [FLAT, 0.07, DECK], POINTED + ARCHES, ADOBE, [[hung(0x7a4d3f, 0x3f8f86), 0.7], [awning(hex('c0503c d9a03f 3f7f78')), 0.7], [roofLife(CLOTHS, 0.6), 0.6]]),
    home([1.4, 1], [1, 0.9], [1, 2], [FLAT, 0.07, TURF], SLITS + DOOR, ADOBE, [[roofLife(CLOTHS, 1), 0.7]]),
  ],
  civics: [civic.mosque(0xf7e2bd, 0x5fa59a, false), civic.mosque(WHITE, WHITE, false), civic.mosque(0xf0c998, 0xe9b13f, false)], yard: { grass: 0xd2ab78, path: 0xe8c79a, fence: 'wall', wall: 0xe6b486, shrubs: 2 }, pave: [0xe0b98c, 0xeccfa6], farm: 'palms', plot: [10.6, 11], row: 7, street: 4.6, apart: 0, grid: 0.2, towers: 22, tower: 3,
};
const maghreb: Style = {
  ...medina, homes: [...medina.homes, home([1, 1.6], [1, 0.9], [2, 3], [HIP, 0.26, GLAZED], POINTED + ARCHES, ADOBE + COURSES, [[hung(0x7a4d3f, 0x4f8a6a), 0.7]], { tops: hex('4f8a6a 3f7f78') })],
  civics: [civic.mosque(0xf3d3a4, COPPER, true), civic.mosque(WHITE, COPPER, true)], towers: 0,
};
const gulf: Style = {
  ...medina, walls: hex('fbeed4 f0d2a4 fff6e4 e6c090 f7e2c0'), trims: hex('3f8f9c 7a5a48 4f86a0'),
  homes: [
    home([4, 3], [0.94, 0.8], [1, 3], [FLAT, 0.07, DECK], POINTED + DOOR, QUOINS, [[(p, b): void => { p.mass(-b.w * 0.24, b.h, -b.d * 0.14, 3, 6, 3, FLAT, 0.5, { ...b.coat, look: SLITS, marks: 0 }); }, 0.35], [roofLife(CLOTHS, 0.6), 0.6]]),
    home([1.5, 4], [1.04, 0.9], [3, 6], [FLAT, 0.07, GRAVEL], PANELS + SHOPS, 0, [[plant(0.5), 1], [decks(0xf6ead2), 0.5]]),
    home([2, 1], [0.94, 0.8], [2, 2], [HIP, 0.26, TILE], POINTED + ARCHES, QUOINS + COURSES, [[porch(0.5, 0xd1663f, WHITE), 0.7]], { tops: hex('c9704c d98a5e') }),
  ],
  yard: { grass: 0xdcbc8c, path: 0xeed9b4, fence: 'wall', wall: 0xf6e4c4, pool: 0.3, shrubs: 3 }, plot: [13, 13], row: 6, street: 8, apart: 0.12, grid: 0.8, towers: 90,
};
const HUTS = hex('d98d5b efc58a c9704c e0a878');
const tin: Style = {
  ...latin, walls: hex('e58a4e f0c25c 7fb7b4 d9694a f8e2b8 9ac089'), roofs: hex('b9b6b8 c8674a a08478 8fa9b8 c9a35f'), decks: hex('c9a98a d9bf9c'), trims: hex('3f7f8c d9482f 8a4a3c 3f5a9a'),
  homes: [
    home([4, 3], [0.86, 0.7], [1, 1], [GABLE, 0.3, TIN], SMALL + DOOR, 0, [[porch(0.9, 0xb9b6b8, 0x8a5f48, 0), 0.6], [shed(0xa08478, 0), 0.5]]),
    home([2.4, 3], [0.92, 0.8], [1, 2], [HIP, 0.34, TIN], SHUTTERS + SHOPS, 0, [[porch(1, 0xc8674a, 0xfdf0d6, 0), 0.6], [awning(SHADES), 0.5]]),
    home([3.4, 0], [0.55, 0.55], [1, 1], [PEAK, 0.7, THATCH], SMALL + DOOR, ADOBE, [[(p, _b, r): void => { const c = pick(HUTS, r()); hut(p, 4.4, -2.6, 4.2, c, 0xc9a35f, WHITE); hut(p, -4.6, -3, 3.4, c, 0xb98f52, WHITE); }, 0.9]], { tops: hex('c9a35f b98f52 d3b070'), walls: HUTS }),
    home([0.2, 2.8], [1.06, 0.88], [1, 5], [FLAT, 0.07, GRAVEL], PANELS + SHOPS, 0, [[roofLife(CLOTHS, 0.1, 0.8), 0.9], [awning(SHADES), 0.6], [decks(0xfdf0d6), 0.4]]),
  ],
  civics: [civic.chapel, civic.chapel, civic.palaver], yard: { grass: 0xcf9a62, path: 0xe2b37c, fence: 'wall', wall: 0xc9845a, shrubs: 3 }, pave: [0xd9b08a, 0xeacba0], farm: 'huts', plot: [12.4, 12.6], row: 6, street: 7.5, apart: 0.24, grid: 0.4, towers: 30, tower: 1,
};
const sahel: Style = {
  ...tin, walls: hex('d9985f c98350 e0a870 cf8f5c'), decks: hex('d9a56e c99058'), trims: hex('7a4d3f 3f77a0 8a5a40'),
  homes: [
    home([5, 5], [0.92, 0.8], [1, 2], [FLAT, 0.07, DECK], SLITS + DOOR, ADOBE, [[(p, b): void => { for (const s of [-1, 1]) p.mass(s * (b.w / 2 - 0.5), 0, b.d / 2, 1.3, b.h + 1.2, 1.3, FLAT, 0.2, { ...b.coat, look: 0 }); if (p.details()) for (let i = -1; i <= 1; i++) p.bit(i * b.w * 0.2, b.h - 0.9, b.d / 2 + 0.4, 0.3, 0.3, 1.2, 0x6d4636); }, 0.7], [roofLife(CLOTHS, 0.1), 0.5]]),
    tin.homes[2]!, home([0.6, 2], [1, 0.86], [1, 3], [FLAT, 0.07, DECK], SHUTTERS + SHOPS, ADOBE, [[awning(SHADES), 0.7], [roofLife(CLOTHS, 0.2, 0.6), 0.8]]),
  ],
  civics: [civic.mudMosque], yard: { grass: 0xd6a56a, path: 0xe2b37c, fence: 'wall', wall: 0xcf8f5c, shrubs: 1 }, street: 6, apart: 0.1, towers: 18,
};
const bazaar: Style = {
  ...latin, walls: hex('f59a5c f7cf62 e8718a 78bdb6 fdeccb 9fb0dc f2b48c'), roofs: hex('cf6641 b5573f'), decks: hex('e3c09a d8ad88 efd6b2'), trims: hex('3f8f9c c0503c 4a6fa8 2f6a5c'),
  homes: [
    home([5, 5], [1, 0.88], [1, 5], [FLAT, 0.07, DECK], SHUTTERS + SHOPS, COURSES, [[roofLife(CLOTHS, 0.2, 0.7), 1], [awning(hex('d9482f e0a33e 3f7f9c 7a4f9a')), 0.8], [balcony(0.5, WHITE), 0.5]]),
    home([1.6, 3], [0.9, 0.9], [2, 5], [FLAT, 0.07, DECK], POINTED + ARCHES, COURSES + QUOINS, [[hung(0xf6d9a8, 0xe9a56a), 0.9], [pavilion(0xf6d9a8, 0xe98b62), 0.8], [roofLife(CLOTHS, 0.2), 0.5]]),
    home([3, 0.4], [1, 0.76], [1, 1], [GABLE, 0.34, TILE], SMALL + DOOR, ADOBE, [[porch(0.9, 0xcf6641, WOOD), 0.7], [shed(0xc9a35f, 13), 0.5]]),
    home([0, 2], [1.04, 0.92], [3, 7], [FLAT, 0.06, GRAVEL], PANELS + SHOPS, 0, [[decks(0xfdeccb), 0.7], [roofLife(CLOTHS, 0.1, 1), 1]]),
  ],
  civics: [civic.mandir, civic.mandir, civic.mosque(WHITE, WHITE, false)], yard: { grass: 0xb9a25c, path: 0xdca878, fence: 'wall', wall: 0xeab98a, shrubs: 2 }, pave: [0xd8b08c, 0xeed2ac], farm: 'hay', plot: [10.4, 11.4], row: 7, street: 5, apart: 0.03, grid: 0.3, towers: 30, tower: 2,
};
const newar: Style = {
  ...bazaar, walls: hex('b8604a c9785a a5523f e0a878 f3dcb8'), roofs: hex('8a4a3c a5573f 6f5a58'), trims: hex('5d3f38 7a4d3f'),
  homes: [home([5, 4], [1, 0.82], [2, 4], [GABLE, 0.4, TILE], LATTICE + SHOPS, BRICK + DARK, [[hung(0x6a4436, 0x8a4a3c), 0.8], [pent(null, 12, 6.6), 0.3], [balcony(0.6, 0x6a4436, true), 0.5]]), home([1, 3], [1, 0.9], [2, 5], [FLAT, 0.07, DECK], SHUTTERS + SHOPS, COURSES, [[roofLife(CLOTHS, 0.3, 0.7), 1]])],
};
const stilt: Style = {
  ...latin, walls: hex('b8714a d99a5c 8f5a44 f3dcae 7fb0a0 e8b56a'), roofs: hex('b8553c 8a5a4a d07a45 4f7f74 a8864f'), decks: hex('d9b893 c9a68a'), trims: hex('3f7f74 e9b13f 8a4a3c'),
  homes: [
    home([5, 1], [0.86, 0.66], [1, 1], [GABLE, 0.72, THATCH], SMALL, STAVES + DARK, [[legs(2.6), 1], [chimney(0x8a5f48, 0), 0]], { lift: 2.6, tops: hex('b08c5c a8864f c2a068') }),
    home([3, 1.4], [0.86, 0.72], [1, 1], [SWEPT, -0.66, TILE], LATTICE, STAVES + DARK, [[legs(2.4), 1]], { lift: 2.4 }),
    home([0.8, 4], [1, 0.9], [2, 3], [GABLE, 0.42, TILE], SHUTTERS + SHOPS, COURSES, [[pent(null), 0.7], [awning(SHADES), 0.6], [balcony(0.8, WHITE), 0.4]]),
    home([0.2, 2.2], [1, 0.92], [2, 5], [FLAT, 0.07, GRAVEL], PANELS + SHOPS, 0, [[roofLife(CLOTHS, 0.5, 0.7), 1], [awning(SHADES), 0.6]]),
  ],
  civics: [civic.wat, civic.stupa(0xe9b13f), civic.wat], yard: { grass: 0x86a552, path: 0xd9b07c, fence: 'pickets', wall: 0xa8785a, shrubs: 4 }, pave: [0xcfb596, 0xe8d6b8], farm: 'hay', plot: [12, 13], row: 6, street: 7, apart: 0.12, grid: 0.35, towers: 48, tower: 1,
};
/** Three low wings and a hall round a court, a gate to the street. */
const court = (p: Put, b: Bulk, r: Dice): void => {
  const low: Coat = { ...b.coat, look: LATTICE }, s = b.w / 2 - 1.5;
  for (const x of [-s, s]) p.mass(x, 0, b.d / 2 + 2.4, 3, 3, 5.6, GABLE, -1.1, low);
  p.mass(0, 0, b.d / 2 + 5.2, b.w, 2.9, 1.8, GABLE, 1, { ...low, look: DOOR });
  if (p.details()) { p.bit(0, 0, b.d / 2 + 2.3, b.w - 6, 0.12, 4.4, 0xcfc3b2, 7, 0xe6dccb).round((r() - 0.5) * 2, 0, b.d / 2 + 2.6, 2, 2.6, 10, 0x6d9a4e, 12, 0, 0xf08aa0, 64); }
};
const tong: Style = {
  ...latin, walls: hex('f3e6cc cbb9a5 e2d0b4 b98a72 fbf1dc a9a3a4'), roofs: hex('5f6a7c 74798a 4f5a6c 6a6272'), decks: hex('b9b2ac c9b9a2'), trims: hex('b5402f 3f7f78 7a4336 d99a3f'),
  homes: [
    home([4, 1.8], [1, 0.42], [1, 1], [SWEPT, 0.72, GLAZED], LATTICE, DARK, [[court, 1]]),
    home([3, 2.2], [1, 0.8], [2, 2], [GABLE, 0.42, GLAZED], SMALL + DOOR, 0, [[(p, b): void => { if (p.details()) for (const s of [-1, 1]) p.plate(s * b.w / 2, b.h - 2.2, 0, b.d + 0.6, b.rise + 3, 0.5, HORSEHEAD, 0xfbf1dc, 0x4f5a6c, 0, 0, Math.PI / 2); }, 0.9], [lanterns(VERMILION), 0.4]], { walls: hex('fbf1dc f3e6cc fdf6e6') }),
    home([2, 3], [1, 0.88], [2, 3], [SWEPT, 0.46, GLAZED], LATTICE + SHOPS, DARK, [[pent(null), 0.9], [lanterns(VERMILION), 0.8], [awning(SHADES), 0.4]]),
    home([0.6, 3], [1.05, 0.86], [3, 7], [FLAT, 0.05, GRAVEL], PANELS + SHOPS, 0, [[plant(), 0.9], [decks(0xf3e6cc), 0.5]]),
  ],
  civics: [civic.tiers(6, 0xe8a07a, 0x3f7f78, VERMILION, 10, 0.9), civic.hall(0xc64a36, 0xe0a13a), civic.hall(0xc64a36, 0x4f7f78)], yard: { grass: 0x9aa65c, path: 0xd3bf9e, fence: 'wall', wall: 0xd9cdb8, shrubs: 2 }, pave: [0xc3b8aa, 0xdcd2c2], farm: 'court', plot: [12, 15], row: 6, street: 7, apart: 0.05, grid: 0.85, towers: 84, tower: 2,
};
const hanok: Style = {
  ...tong, homes: [home([5, 1.4], [0.96, 0.62], [1, 1], [SWEPT_HIP, 0.62, GLAZED], LATTICE, DARK, [[wing(0.5), 0.8]], { walls: hex('fbf1dc f3e6cc') }), ...tong.homes.slice(3), home([1, 2.4], [1, 0.88], [2, 4], [FLAT, 0.05, GRAVEL], SASH + SHOPS, BRICK, [[plant(0.5), 1], [awning(SHADES), 0.4]], { walls: hex('b8604a cbb9a5 a5604a e2d0b4') })],
  civics: [civic.hall(0x8a4a3c, 0x4f5a6c), civic.tiers(3, 0xb5503c, 0x4f6a6c, COPPER, LATTICE, 0.84)], tower: 4,
};
const machiya: Style = {
  ...latin, walls: hex('7a5546 f3e4c8 a0755a 5f4a48 d9bf9c e9d8bc'), roofs: hex('54708a 647e92 48607a 6a6f84'), decks: hex('b5b3ae c6bba8'), trims: hex('3f3a48 c0503c 47688c 7a4d3f'),
  homes: [
    home([5, 5], [0.98, 0.86], [2, 2], [SWEPT, 0.46, GLAZED], LATTICE, BOARDS + DARK, [[pent(null), 1], [lanterns(0xf6e0b0), 0.4], [shed(), 0.4]]),
    home([3, 3], [0.95, 0.8], [2, 2], [SWEPT_HIP, 0.56, GLAZED], LATTICE + DOOR, DARK, [[pent(null, 12, 3.3), 0.8], [wing(0.36), 0.5]], { walls: hex('f3e4c8 fbf1dc e9d8bc') }),
    home([1.6, 1.6], [0.9, 0.8], [2, 2], [GABLE, -0.5, TIN], SASH + DOOR, STAVES, [[balcony(0.7, 0xd9d3c4), 0.6], [shed(), 0.4]]),
    home([0.1, 1.2], [1, 0.9], [2, 6], [FLAT, 0.06, GRAVEL], RIBBON + SHOPS, 0, [[plant(0.4), 1], [awning(SHADES), 0.5], [lanterns(VERMILION), 0.3]], { walls: hex('fbeed4 e9a58c a9c4bf e2d0b4 d98a62 f3dcae') }),
    home([0, 0.8], [0.9, 0.9], [3, 7], [FLAT, 0.06, GRAVEL], PANELS + SHOPS, 0, [[decks(0xf6f0e2), 0.9], [plant(0.2), 0.7]], { walls: hex('f0e6d2 d9cfc2 c9b7a4') }),
  ],
  civics: [civic.shrine, civic.shrine, civic.tiers(5, WHITE, 0x54708a, VERMILION, LATTICE, 0.9)], yard: { grass: 0x8fa65c, path: 0xd3c6ae, fence: 'hedge', wall: 0xe6dac0, shrubs: 4 }, pave: [0xb9b2a8, 0xd6cfc2], farm: 'hay', plot: [10.2, 11.6], row: 7, street: 5.2, apart: 0.06, grid: 0.7, towers: 58, tower: 4,
};
const block: Style = {
  ...brick, walls: hex('fbe9c4 e9b45f 8fb0a6 dfcdb4 e79a78 b9c4c6'), roofs: hex('8a4a40 5f7a70 6a6472 b9603f'), decks: hex('a9a39c bcae9a'), trims: hex('4f86a0 d9775a 3f7f6c f3e6cc'),
  homes: [
    home([5, 0.8], [0.9, 0.76], [1, 2], [GABLE, 0.6, TIN], SHUTTERS + DOOR, BOARDS + FLOWERS, [[chimney(), 0.9], [porch(0.36, 0x5f7a70, WHITE, 0), 0.8], [shed(), 0.5]]),
    home([2.6, 0.8], [0.82, 0.8], [1, 2], [GABLE, -0.62, TIN], CHALET + DOOR, BOARDS + QUOINS, [[chimney(), 0.8], [balcony(0.5, WHITE), 0.3], [wing(), 0.4]], { walls: hex('4f86a0 e9b45f a5604a 6f9a6c c98a4e') }),
    home([0.5, 3.6], [2.05, 0.8], [4, 6], [FLAT, 0.05, GRAVEL], PANELS + DOOR, 0, [[decks(0xf0e2c4), 0.8], [plant(0), 0.8]]),
    home([0.4, 3.4], [1.04, 0.9], [2, 4], [HIP, 0.36, TIN], SASH + SHOPS, COURSES + QUOINS, [[dormers(), 0.5], [chimney(), 0.6], [turret(DOME, 0x5f8a7c, ZINC), 0.8], [balcony(0.4, IRON), 0.4]]),
  ],
  civics: [civic.sobor], yard: { grass: 0x86a552, path: 0xcdb48e, fence: 'pickets', wall: 0x5f8a7c, shrubs: 3 }, pave: [0xbcb0a2, 0xd9cebc], farm: 'barn', plot: [12.4, 12.6], row: 6, street: 8, apart: 0.12, grid: 0.7, towers: 30, tower: 2,
};
const western: Style = { ...block, homes: [...alpine.homes.slice(1), block.homes[2]!, block.homes[0]!], roofs: alpine.roofs, civics: [civic.onionTower, civic.steeple(0xc9694a, 0x5b6687, 15), civic.guildhall] };

/** In the order the atlas numbers them, and the countries that build their own way. */
const STYLES = [mediterranean, brick, timber, suburb, latin, medina, tin, bazaar, stilt, tong, machiya, block];
const all = (list: string, style: Style): [string, Style][] => list.split(' ').map(iso => [iso, style]);
const OWN: Record<string, Style> = Object.fromEntries([
  ...all('GR CY', cyclades), ...all('MA DZ TN EH', maghreb), ...all('DE CZ LU', alpine), ...all('CH AT LI SI AD', chalet), ...all('NL BE DK', canal), ...all('PL HU SK LT LV EE', western),
  ...all('AU NZ', veranda), ...all('PE BO EC', andean), ...all('ML NE BF TD MR SD', sahel), ...all('AE QA KW BH SA OM', gulf), ...all('KR KP', hanok), ...all('NP BT', newar),
  ['TR', { ...mediterranean, homes: [alpine.homes[2]!, ...mediterranean.homes], civics: [civic.mosque(STONE, 0x8a9db0, false)] }],
  ['LK', { ...bazaar, civics: [civic.stupa(WHITE), civic.mandir] }], ['PK', { ...bazaar, civics: [civic.mosque(0xd9785a, WHITE, false), civic.mosque(WHITE, COPPER, false)] }], ['BD', { ...bazaar, civics: [civic.mosque(WHITE, COPPER, false)] }],
  ['ID', { ...stilt, civics: [civic.mosque(WHITE, 0x4f86a0, false), civic.tiers(5, 0x8f5a44, 0x4a4148, 0xe9b13f, LATTICE, 0.84), civic.mosque(0xf3dcae, 0xe9b13f, false)] }], ['MY', { ...stilt, civics: [civic.mosque(WHITE, 0x4f86a0, false)] }], ['PH', { ...stilt, civics: [civic.baroque] }],
] as [string, Style][]);
OWN.NP = { ...newar, civics: [civic.tiers(4, 0xb8604a, 0x8a4a3c, 0xe9b13f, LATTICE, 0.8), civic.stupa(WHITE)] };
OWN.BT = { ...newar, walls: hex('fdf3e0 fbeccb'), civics: [civic.tiers(3, WHITE, 0xb5573f, 0xe9b13f, LATTICE, 0.84)] };
export const SUBURB = suburb;
/** France roofs itself in slate and zinc north of the Loire. */
export const styleOf = (iso: string, number: number, lat: number): Style => iso === 'FR' && lat > 46.3 ? paris : OWN[iso] ?? STYLES[number] ?? mediterranean;

