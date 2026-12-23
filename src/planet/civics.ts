/** The buildings that tell the country, one to a square: churches, mosques, temples and town halls. */
import { blend, type Coat, COPPER, type Dice, GOLD, IRON, pick, type Put, SLATES, STONE, VERMILION, WHITE, WOOD } from './build.ts';
import {
  ADOBE, ARCADE, ARCH, ARCHES, ASHLAR, BARE, BELL, BLANK, BOARDS, BRICK, BUSH, CONE, COURSES, DARK, DECK, DOME, DOOR, DRUM, FLAT, FRENCH, GABLE, GLAZED, GRAVEL, HIP, HORSESHOE, LAMP, LANCETS, LATTICE, LEAVES, LOGGIA, MANSARD, MINARET,
  MISSION, ONION, PAVED, PEAK, PEDIMENT, PIERS, POINTED, QUOINS, RIBS, SASH, SHAKES, SHIKHARA, SLATE, SLITS, SMOOTH, STAVES, STEPS, SWEPT, SWEPT_HIP, THATCH, TILE, TIN, VAULT, ZINC,
} from './kit.ts';
import type { Style } from './styles.ts';

export type Civic = (p: Put, s: Style, r: Dice) => void;
const coat = (wall: number, look: number, top: number, cover: number, trim = top, marks = 0): Coat => ({ wall, look, top, cover, trim, marks });

/** A cross, a ball, a weathercock: whatever ends a spire. */
const finial = (p: Put, x: number, y: number, z: number, colour = GOLD, arms = true): void => {
  if (!p.details()) return;
  p.bit(x, y, z, 0.22, 2.4, 0.22, colour, BARE, 0, 420);
  if (arms) p.bit(x, y + 1.4, z, 1.2, 0.22, 0.22, colour, BARE, 0, 420);
};
/** Buttresses along a nave, between its windows. */
const buttresses = (p: Put, wall: number, w: number, h: number, z: number, d: number): void => {
  if (!p.details()) return;
  const count = Math.round(d / 4);
  for (let i = 0; i < count; i++) for (const s of [-1, 1]) p.bit(s * (w / 2 + 0.6), 0, z + ((i + 0.5) / count - 0.5) * d, 1.2, h * 0.8, 0.9, blend(wall, 0xffffff, 0.12), BARE, 0, 420);
};
/** Steps the width of a front. */
const steps = (p: Put, z: number, w: number, colour: number): void => { if (p.details()) for (let i = 0; i < 3; i++) p.bit(0, 0, z + i * 0.7, w + i * 1.2, 1.1 - i * 0.35, 1.2, colour, BARE, 0, 380); };

export const campanile: Civic = (p, s, r) => {
  const wall = pick([STONE, 0xf2c98f, WHITE], r()), roof = s.roofs[0]!, z = 11.6;
  p.mass(0, 0, -2, 11, 13, 26, GABLE, -4, coat(wall, LANCETS, roof, TILE, 0x4f86a0)).mass(0, 0, -2, 19, 7, 23, GABLE, -2.6, coat(wall, LANCETS, roof, TILE, 0x4f86a0)).round(0, 0, -15, 9, 11, DRUM, wall, SMOOTH, LANCETS).round(0, 11, -15, 9.6, 3.6, CONE, roof, TILE);
  p.mass(9.8, 0, 7, 6, 24, 6, FLAT, 0.7, coat(wall, SLITS, wall, DECK, wall, QUOINS + COURSES)).mass(9.8, 24.6, 7, 5, 5.4, 5, PEAK, 5.5, coat(wall, LOGGIA, roof, TILE));
  p.details(); p.plate(0, 0, z, 14, 19, 1.4, PEDIMENT, wall, WHITE, 0, 3);
  if (!p.fine) return;
  p.plate(0, 0, z + 1.1, 4.8, 6.4, 0.9, ARCH, WHITE, WHITE); finial(p, 9.8, 35.4, 7); finial(p, 0, 19, z); steps(p, z + 1.2, 9, 0xe8d6b8);
};
export const duomo: Civic = (p, s, r) => {
  const wall = pick([STONE, WHITE, 0xf0bf8a], r()), roof = s.roofs[0]!, body = coat(wall, LANCETS, roof, TILE, 0x4f86a0);
  p.mass(0, 0, 3, 12, 14, 24, GABLE, -4, body).mass(0, 0, 3, 21, 8, 22, GABLE, -2.6, body).mass(0, 0, -7, 26, 12, 10, GABLE, 3.6, body).mass(0, 0, -7, 13, 18, 13, FLAT, 0.8, coat(wall, BLANK, roof, DECK, wall, QUOINS));
  p.round(0, 18, -7, 11.5, 5, DRUM, wall, SMOOTH, ARCADE).round(0, 23, -7, 12.4, 8, RIBS, roof, TILE).round(0, 30.6, -7, 2.8, 3, DRUM, wall, SMOOTH, ARCADE).round(0, 33.4, -7, 3.2, 3, ONION, roof);
  for (const x of [-9.4, 9.4]) p.mass(x, 0, 13.4, 5, 19, 5, PEAK, 5, coat(wall, LOGGIA, roof, TILE, roof, QUOINS + COURSES));
  p.details(); p.plate(0, 0, 15.2, 14, 19, 1.2, PEDIMENT, wall, WHITE, ASHLAR, 3);
  if (!p.fine) return;
  p.plate(0, 0, 16.2, 4.8, 6.4, 0.9, ARCH, WHITE, WHITE); for (const x of [-4.6, 4.6]) p.plate(x, 0, 15.9, 3.4, 4.4, 0.4, ARCH, WHITE, WHITE).bit(x, 0, 15.75, 2, 3.5, 0.3, 0x6d4636, BARE, 0, 400);
  finial(p, 0, 36.2, -7); finial(p, -9.4, 23.8, 13.4); finial(p, 9.4, 23.8, 13.4); steps(p, 16.8, 15, 0xe8d6b8);
};
export const steeple = (wall: number, roof: number, tall: number): Civic => p => {
  const body = coat(wall, LANCETS, roof, SLATE, 0x4f86a0, wall === WHITE ? 0 : ASHLAR);
  p.mass(0, 0, -3, 10, 12, 25, GABLE, -7, body).mass(0, 0, -3, 17, 6.5, 21, GABLE, -3.4, body).mass(0, 0, -6, 21, 10, 7.5, GABLE, 5.6, body).round(0, 0, -15.6, 8, 10, DRUM, wall, SMOOTH, LANCETS, 0x4f86a0).round(0, 10, -15.6, 8.6, 5, CONE, roof, SLATE);
  p.mass(0, 0, 11.4, 7.4, 21, 7.4, FLAT, 0.7, coat(wall, LANCETS, roof, GRAVEL, 0x4f86a0, QUOINS)).mass(0, 21.4, 11.4, 6.4, 1.2, 6.4, PEAK, tall, coat(wall, BLANK, roof, SLATE));
  buttresses(p, wall, 17, 6.5, -3, 20);
  if (!p.fine) return;
  for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) p.round(a * 3.2, 21.4, 11.4 + c * 3.2, 1.2, 4.4, CONE, roof, SLATE);
  p.plate(0, 0, 15.3, 4.4, 5.4, 0.7, ARCH, blend(wall, WHITE, 0.5), WHITE).bit(0, 0, 15.2, 2.6, 4, 0.5, 0x6d4636, BARE, 0, 400).round(0, 17.2, 14, 2.6, 2.6, DRUM, WHITE); finial(p, 0, 21.8 + tall, 11.4); steps(p, 15.6, 6, 0xd9cbb4);
};
export const onionTower: Civic = (p, _s, r) => {
  const wall = pick([WHITE, 0xf6dc9a], r()), roof = 0xb35a45, green = COPPER;
  p.mass(0, 0, -3, 12, 11, 24, GABLE, -6.6, coat(wall, LANCETS, roof, TILE, 0x4f86a0, QUOINS)).round(0, 0, -15, 9, 9.6, DRUM, wall, SMOOTH, LANCETS).round(0, 9.6, -15, 9.6, 4.4, CONE, roof, TILE);
  p.mass(0, 0, 10.8, 6.8, 22, 6.8, FLAT, 0.8, coat(wall, ARCADE, green, ZINC, 0x8a5a44, QUOINS + COURSES)).round(0, 22.8, 10.8, 8.6, 8, ONION, green, ZINC).round(0, 30, 10.8, 2.2, 2.4, DRUM, wall).round(0, 32.2, 10.8, 3, 3.4, ONION, green);
  if (!p.details()) return;
  p.bit(0, 0, 14.4, 2.6, 3.8, 0.4, 0x6d4636, BARE, 0, 380).round(0, 17, 13.2, 2.8, 2.8, DRUM, WHITE); finial(p, 0, 35.4, 10.8); steps(p, 14.6, 5, 0xd9cbb4);
};
export const guildhall: Civic = (p, s, r) => {
  const wall = s.walls[0]!, trim = s.trims[0]!, top = pick([COPPER, SLATES], r());
  p.mass(0, 0, -1, 28, 12.8, 12, HIP, 6.4, coat(wall, SASH + ARCHES, SLATES, SLATE, trim, QUOINS + COURSES)).mass(0, 0, 2, 7.4, 25, 7.4, FLAT, 0.8, coat(wall, SASH + ARCHES, SLATES, SLATE, trim, QUOINS + COURSES));
  p.mass(0, 25.6, 2, 5.4, 4, 5.4, PEAK, 4, coat(WHITE, LOGGIA, top, ZINC)).round(0, 32.6, 2, 3, 5.4, ONION, r() < 0.6 ? top : GOLD);
  p.details(); for (const x of [-10.6, 10.6]) p.plate(x, 11.6, 5.2, 6.6, 7.4, 0.6, STEPS, wall, WHITE, BRICK, 2);
  if (!p.fine) return;
  p.round(0, 19.6, 4.3, 3.6, 3.6, DRUM, WHITE).bit(2.2, 28, 5.6, 2.6, 1.7, 0.1, VERMILION, 11, WHITE, 380, 1).bit(0.9, 25, 5.6, 0.2, 5, 0.2, IRON, BARE, 0, 380); steps(p, 6.2, 8, 0xd9cbb4);
};
export const stave: Civic = p => {
  const wall = 0x7a4d3a, roof = 0x4a4650, body = coat(wall, BLANK, roof, SHAKES, WOOD, STAVES + DARK);
  p.mass(0, 0, 0, 17, 5, 23, GABLE, -4, body).mass(0, 6, 0, 11, 6, 16, GABLE, -7, coat(wall, LATTICE, roof, SHAKES, WOOD, STAVES + DARK)).mass(0, 16, 0, 5.4, 4, 5.4, PEAK, 2.6, body).mass(0, 21, 0, 3.8, 2.4, 3.8, PEAK, 8, body).mass(0, 0, 12.4, 5, 4, 4, GABLE, -3.4, body);
  finial(p, 0, 31, 0, IRON); finial(p, 0, 19, 8, IRON); finial(p, 0, 19, -8, IRON);
};
export const clapboard: Civic = (p, _s, r) => {
  const roof = pick([0x5b6687, 0x8a5a55, COPPER], r()), body = coat(WHITE, LANCETS, roof, SHAKES, 0x4f86a0, BOARDS);
  p.mass(0, 0, -2, 11, 9, 21, GABLE, -5, body).mass(0, 0, 8.4, 6, 15, 6, FLAT, 0.7, body).mass(0, 15.6, 8.4, 4.4, 4.6, 4.4, PEAK, 10, coat(WHITE, LOGGIA, roof, SHAKES, roof, BOARDS));
  if (!p.details()) return;
  p.plate(0, 6.6, 12.6, 8, 3, 0.6, PEDIMENT, WHITE, WHITE).bit(0, 0, 11.5, 2.2, 3.8, 0.4, 0x7a3f36, BARE, 0, 380); for (const x of [-3.4, -1.7, 1.7, 3.4]) p.bit(x, 0.6, 12.6, 0.5, 6, 0.5, WHITE, BARE, 0, 400);
  finial(p, 0, 30, 8.4); steps(p, 13, 8, 0xd9cbb4);
};
export const courthouse: Civic = (p, s) => {
  p.mass(0, 0, -1, 30, 11, 14, FLAT, 0.9, coat(STONE, SASH + ARCHES, s.decks[0]!, GRAVEL, WHITE, ASHLAR + COURSES)).mass(0, 0, 5.4, 13, 11.6, 7, GABLE, -3.4, coat(WHITE, BLANK, SLATES, ZINC, WHITE)).mass(0, 11.6, -1, 11, 5, 11, FLAT, 0.8, coat(STONE, SASH, STONE, GRAVEL, WHITE, QUOINS));
  p.round(0, 17, -1, 9.6, 6.4, DRUM, WHITE, SMOOTH, PIERS, SLATES).round(0, 23.4, -1, 10, 7, RIBS, COPPER, ZINC).round(0, 30, -1, 2.4, 3, DRUM, WHITE, SMOOTH, ARCADE).round(0, 32.8, -1, 2.6, 3.4, ONION, GOLD);
  if (!p.details()) return;
  for (let i = 0; i < 6; i++) p.round((i - 2.5) * 2.2, 0.9, 10, 1.1, 10, DRUM, WHITE, SMOOTH, BLANK, WHITE, 0, 460);
  p.bit(0, 10.8, 9.6, 13.6, 1, 2.6, WHITE, BARE, 0, 460).bit(12, 11.8, 4, 0.2, 7, 0.2, IRON, BARE, 0, 380).bit(13.7, 16.4, 4, 3, 2, 0.1, VERMILION, 11, WHITE, 380, 1); steps(p, 11, 14, 0xe2d6c2);
};
export const waterTower: Civic = (p, _s, r) => {
  const paint = pick([WHITE, 0x86b7b4, 0xe08a62], r());
  p.round(0, 0, 0, 2.6, 18, DRUM, 0xd9dccf).round(0, 17, 0, 11, 6, DRUM, paint, SMOOTH, BLANK, WHITE, COURSES).round(0, 23, 0, 11.4, 3.4, DOME, blend(paint, WHITE, 0.3), ZINC);
  if (!p.details()) return;
  for (let i = 0; i < 6; i++) { const a = i * 1.047; p.bit(Math.cos(a) * 4.6, 0, Math.sin(a) * 4.6, 0.5, 17.6, 0.5, 0xc9ccc0, BARE, 0, 460); }
  p.round(0, 17, 0, 13, 0.5, DRUM, IRON, SMOOTH, BLANK, 0, 0, 460).round(0, 8.4, 0, 9.6, 0.4, DRUM, 0xc9ccc0, SMOOTH, BLANK, 0, 0, 200);
};
export const baroque: Civic = (p, _s, r) => {
  const wall = pick([0xf7cf6a, WHITE, 0xf2a98a, 0x9fc4d6], r()), dome = pick([0xd98a4a, COPPER, 0x4f86a0], r());
  p.mass(0, 0, -3, 13, 12, 25, GABLE, -3, coat(wall, LANCETS, 0xcf7a4c, TILE, 0x4f86a0, QUOINS)).mass(0, 0, -7, 24, 10, 9, GABLE, 2.6, coat(wall, LANCETS, 0xcf7a4c, TILE, 0x4f86a0, QUOINS)).round(0, 13, -7, 10.4, 4, DRUM, wall, SMOOTH, ARCADE, WHITE).round(0, 17, -7, 11.2, 7, RIBS, dome, TILE).round(0, 23.6, -7, 2.4, 4, ONION, WHITE);
  for (const x of [-8.2, 8.2]) p.mass(x, 0, 9.6, 5.4, 16, 5.4, FLAT, 0.8, coat(wall, SLITS, WHITE, DECK, WHITE, QUOINS + COURSES)).mass(x, 16.6, 9.6, 4.6, 5.2, 4.6, FLAT, 0.6, coat(WHITE, LOGGIA, WHITE, DECK, WHITE, COURSES)).round(x, 22.2, 9.6, 5, 5, DOME, dome, TILE);
  p.details(); p.plate(0, 0, 11.6, 12, 20, 1.4, MISSION, WHITE, wall, 0, 2);
  if (!p.fine) return;
  p.plate(0, 0, 12.5, 4.6, 6, 0.6, ARCH, wall, WHITE).bit(0, 0, 12.4, 2.8, 4.6, 0.4, 0x6d4636, BARE, 0, 400); for (const x of [-4.4, -2.9, 2.9, 4.4]) p.round(x, 0.5, 12.8, 0.9, 9, DRUM, wall);
  finial(p, 0, 20, 11.6); for (const x of [-8.2, 8.2]) finial(p, x, 27, 9.6); steps(p, 13, 12, 0xe8d6b8);
};
export const mosque = (wall: number, dome: number, square: boolean): Civic => p => {
  const tile = 0x3f8f86, body = coat(wall, POINTED + ARCHES, wall, DECK, tile, COURSES);
  p.mass(0, 0, 1, 25, 8, 22, FLAT, 0.9, body).mass(0, 0, -3, 15, 12, 13, FLAT, 0.9, coat(wall, POINTED, wall, DECK, tile, QUOINS)).round(0, 12.6, -3, 12, 3, DRUM, wall, SMOOTH, ARCADE, tile).round(0, 15.6, -3, 12.6, 9, square ? DOME : RIBS, dome, square ? SMOOTH : TILE);
  for (const [x, z] of [[-9.6, -7], [9.6, -7], [-9.6, 9], [9.6, 9]] as const) p.round(x, 8.6, z, 4.4, 3.4, DOME, dome);
  if (square) p.mass(14, 0, 8, 6, 26, 6, FLAT, 0.9, coat(0xe0a070, SLITS, wall, GLAZED, tile, BRICK + QUOINS)).mass(14, 26.8, 8, 3.2, 5.4, 3.2, FLAT, 0.6, coat(0xe0a070, POINTED, wall, DECK, tile)).round(14, 32.6, 8, 3, 3.2, DOME, COPPER);
  else for (const x of [-14.4, 14.4]) p.round(x, 0, 10.6, 3.6, 34, MINARET, wall);
  p.details(); p.plate(0, 0, 12.6, 8, 12, 1.6, HORSESHOE, blend(wall, WHITE, 0.4), tile, 0);
  if (!p.fine) return;
  p.bit(0, 0, 12, 5, 9, 0.6, 0x4a3f52, BARE, 0, 440); finial(p, 0, 24.4, -3, GOLD, false); if (square) finial(p, 14, 35.6, 8, GOLD, false);
  for (let i = 0; i < 9; i++) p.bit((i - 4) * 2.9, 8.8, 12, 1.1, 1, 0.5, wall, BARE, 0, 380);
};
/** Mud walls bristling with beams, three towers on the front. */
export const mudMosque: Civic = (p, s) => {
  const wall = s.walls[0]!, body = coat(wall, SLITS, wall, DECK, WOOD, ADOBE);
  p.mass(0, 0, -2, 25, 9, 18, FLAT, 0.8, body);
  for (const [x, h] of [[-8.6, 14], [0, 18], [8.6, 14]] as const) p.mass(x, 0, 7.4, 5, h, 4.4, PEAK, 5, coat(wall, BLANK, wall, SMOOTH, WOOD, ADOBE));
  if (!p.details()) return;
  for (let i = 0; i < 8; i++) p.bit((i - 3.5) * 3.2, 0, 7.1, 1, 10.4, 1, wall, BARE, 0, 440).round((i - 3.5) * 3.2, 10.4, 7.1, 1.2, 1.8, CONE, wall);
  for (const [x, h] of [[-8.6, 14], [0, 18], [8.6, 14]] as const) { p.bit(x, h + 4.6, 7.4, 0.24, 2, 0.24, WOOD, BARE, 0, 400); for (let k = 1; k < 4; k++) for (let i = -1; i <= 1; i++) p.bit(x + i * 1.4, (h * k) / 4.2 + 1, 9.9, 0.26, 0.26, 1.4, WOOD, BARE, 0, 300); }
};
/** The tree where a village talks: a wide thatch on posts, among huts. */
export const palaver: Civic = (p, s, r) => {
  p.round(0, 2.6, 0, 15, 6.6, CONE, 0xc9a35f, THATCH);
  for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.3, x = Math.cos(a) * 15, z = Math.sin(a) * 15, c = pick(s.walls, r()); p.round(x, 0, z, 6.4, 3.4, DRUM, c, SMOOTH, 8 + DOOR, WHITE, ADOBE).round(x, 3.2, z, 9, 5, CONE, 0xb98f52, THATCH); }
  if (!p.details()) return;
  for (let i = 0; i < 8; i++) { const a = i * 0.785; p.bit(Math.cos(a) * 5.4, 0, Math.sin(a) * 5.4, 0.45, 3.4, 0.45, WOOD, BARE, 0, 400); }
};
export const chapel: Civic = (p, s, r) => {
  const wall = pick([WHITE, 0x8fc3c4, 0xf4c65f], r()), roof = s.roofs[1]!;
  p.mass(0, 0, 0, 11, 7.4, 20, GABLE, -4, coat(wall, LANCETS, roof, TIN, 0x4f86a0, QUOINS)).mass(0, 0, 10.8, 5, 15, 5, PEAK, 5, coat(wall, LOGGIA, s.roofs[0]!, TIN, roof, QUOINS));
  if (!p.details()) return;
  p.bit(0, 0, 13.4, 2, 3.6, 0.4, 0x6d4636, BARE, 0, 380); finial(p, 0, 19.8, 10.8, WHITE); steps(p, 13.4, 5, 0xe2cda8);
};
export const mandir: Civic = (p, _s, r) => {
  const stone = pick([0xf0b27a, WHITE, 0xe98b62, 0xf3cf9a], r()), base = 0xe2bd92;
  p.mass(0, 0, 0, 22, 2.4, 32, FLAT, 0.3, coat(base, BLANK, base, DECK, stone, ASHLAR + COURSES)).round(0, 2.4, -7, 13, 26, SHIKHARA, stone, GRAVEL).round(0, 27.6, -7, 4.2, 3.6, ONION, GOLD);
  p.mass(0, 2.4, 5, 13, 7, 13, FLAT, 0.8, coat(stone, ARCADE, stone, DECK, VERMILION, COURSES)).round(0, 9.8, 5, 10, 7, SHIKHARA, stone, GRAVEL); for (const x of [-6.2, 6.2]) p.round(x, 2.4, -7, 5, 14, SHIKHARA, blend(stone, WHITE, 0.2), GRAVEL);
  if (!p.details()) return;
  for (const [x, z] of [[-9, 13.4], [9, 13.4]] as const) p.round(x, 2.4, z, 2.6, 3, DRUM, stone, SMOOTH, ARCADE).round(x, 5.4, z, 3, 2.4, ONION, stone);
  p.bit(0.9, 29, -7, 2.4, 1.6, 0.1, 0xe8782f, 11, 0xe8782f, 460, 1).bit(-0.3, 30, -7, 0.16, 3, 0.16, WOOD, BARE, 0, 400).plate(0, 2.4, 11.9, 6, 6.4, 0.8, HORSESHOE, blend(stone, WHITE, 0.4), VERMILION); steps(p, 16.4, 8, base);
};
export const stupa = (body: number): Civic => (p, _s, r) => {
  const tall = 28 + r() * 6;
  p.mass(0, 0, 0, 24, 2.4, 24, FLAT, 0.5, coat(WHITE, BLANK, 0xe8cfa2, DECK, WHITE, COURSES)).mass(0, 2.4, 0, 19, 1.8, 19, FLAT, 0.4, coat(WHITE, BLANK, 0xe8cfa2, DECK)).round(0, 4.2, 0, 17, tall, BELL, body);
  for (const [x, z] of [[-9.6, -9.6], [9.6, -9.6], [9.6, 9.6], [-9.6, 9.6]] as const) p.round(x, 2.6, z, 4, 8, BELL, body);
  if (!p.details()) return;
  p.round(0, tall * 0.72 + 4.2, 0, 2.6, 0.6, DRUM, GOLD).round(0, tall + 3.4, 0, 0.9, 3, CONE, GOLD); for (const s of [-1, 1]) for (const x of [-3, 3]) p.bit(x, 0, s * 12.8, 0.7, 3.2, 2.4, WHITE, BARE, 0, 380);
  for (let i = 0; i < 4; i++) for (let k = 1; k < 7; k++) p.bit(Math.cos(i * 1.57 + 0.78) * k * 1.9, tall * 0.7 - k * 2.9 + 4, Math.sin(i * 1.57 + 0.78) * k * 1.9, 0.9, 0.8, 0.1, pick([VERMILION, 0xf6c94f, 0x4f8fc0, WHITE], (k * 0.37) % 1), 11, WHITE, 260);
};
export const wat: Civic = (p, _s, r) => {
  const roof = pick([0xd8583a, 0xe08a35, 0x3f8a6a], r()), body = coat(WHITE, PIERS, roof, GLAZED, GOLD);
  p.mass(0, 0, 0, 26, 1.4, 36, FLAT, 0.4, coat(WHITE, BLANK, 0xe8d6b8, DECK)).mass(0, 1.4, 0, 14, 8, 26, SWEPT, -5, body).mass(0, 11, 0, 11, 2.4, 20, SWEPT, -6.4, { ...body, look: BLANK }).mass(0, 14.6, 0, 8.4, 2, 14, SWEPT, -6, { ...body, look: BLANK }).mass(0, 1.4, 0, 19, 4.4, 22, SWEPT, -3.4, { ...body, look: BLANK }).round(16, 0, -9, 8, 22, BELL, GOLD);
  if (!p.details()) return;
  for (const [y, z] of [[23.2, 7], [20.2, 10], [15.4, 13]] as const) for (const s of [-1, 1]) p.bit(0, y - 1.2, s * (z + 1.6), 0.5, 3.4, 0.5, GOLD, BARE, 0, 440, 0);
  p.plate(0, 1.4, 14.4, 5.6, 7.4, 0.7, HORSESHOE, GOLD, GOLD); for (let i = 0; i < 6; i++) p.round((i - 2.5) * 2.3, 1.4, 15.8, 0.8, 7.6, DRUM, WHITE); steps(p, 18.4, 7, 0xe8d6b8);
};
export const tiers = (count: number, wall: number, roof: number, trim: number, glaze: number, slim: number): Civic => p => {
  p.mass(0, 0, 0, 20, 1.8, 20, FLAT, 0.4, coat(0xddc6a0, BLANK, 0xddc6a0, DECK, trim, ASHLAR));
  for (let i = 0, y = 1.8; i < count; i++, y += 5.9) { const w = 12.5 * slim ** i; p.mass(0, y, 0, w, 4, w, SWEPT_HIP, i === count - 1 ? 4.6 : 2.4, coat(wall, glaze, roof, GLAZED, trim, DARK)); }
  const top = 1.8 + count * 5.9 + 1.6;
  p.round(0, top, 0, 1.5, 8, CONE, GOLD);
  if (!p.details()) return;
  for (let k = 0; k < 4; k++) p.round(0, top + 1 + k * 1.3, 0, 2.6 - k * 0.4, 0.3, DRUM, GOLD);
  for (let i = 0, y = 1.8; i < count; i++, y += 5.9) { const w = 12.5 * slim ** i; for (const s of [-1, 1]) for (const t of [-1, 1]) p.bit(s * (w / 2 + 1.3), y + 2.7, t * (w / 2 + 1.3), 0.4, 0.8, 0.4, GOLD, BARE, 0, 260); p.bit(0, y + 0.2, 0, w + 1.9, 0.8, w + 1.9, trim, 1, wall, 340); }
  steps(p, 10.6, 6, 0xe8d6b8);
};
export const hall = (wall: number, roof: number): Civic => p => {
  const body = coat(wall, PIERS, roof, GLAZED, VERMILION, DARK);
  p.mass(0, 0, 0, 36, 1.6, 26, FLAT, 0.4, coat(STONE, BLANK, STONE, DECK, STONE, ASHLAR)).mass(0, 2, 0, 31, 1.4, 20, FLAT, 0.3, coat(WHITE, BLANK, STONE, DECK, STONE)).mass(0, 3.4, 0, 26, 7, 13, SWEPT_HIP, 3, body).mass(0, 11.6, 0, 20, 3, 9, SWEPT_HIP, 6, { ...body, look: LATTICE });
  for (const s of [-1, 1]) p.mass(s * 15, 0, 13.4, 6, 4, 6, SWEPT_HIP, 3.4, { ...body, look: LATTICE });
  if (!p.details()) return;
  for (let i = 0; i < 8; i++) p.round((i - 3.5) * 3.7, 3.4, 8, 1, 7, DRUM, VERMILION); p.bit(0, 10, 8, 27, 0.9, 0.7, COPPER, BARE, 0, 440).bit(0, 3.4, 10, 30.6, 1, 0.3, WHITE, 1, STONE, 300);
  for (const s of [-1, 1]) p.bit(s * 9.4, 20, 0, 1.2, 1.8, 1, roof, BARE, 0, 400).round(s * 5, 1.6, 12, 1.6, 1.8, BUSH, IRON); steps(p, 12.6, 8, WHITE);
};
export const shrine: Civic = p => {
  p.mass(0, 0, -5, 18, 1.6, 15, FLAT, 0.3, coat(0xb7aca3, BLANK, 0xcfc3b2, DECK, STONE, ASHLAR)).mass(0, 1.6, -5, 13, 5.6, 9, SWEPT, 6.4, coat(WHITE, LATTICE, 0x5f7686, GLAZED, VERMILION, DARK)).mass(0, 1.6, 0.4, 6, 4.6, 4, SWEPT, -3.6, coat(VERMILION, BLANK, 0x5f7686, GLAZED, VERMILION, DARK));
  for (const x of [-5, 5]) p.round(x, 0, 14, 1.5, 11, DRUM, VERMILION);
  p.mass(0, 8, 14, 11.5, 1, 1, FLAT, 0.1, coat(VERMILION, BLANK, VERMILION, SMOOTH)).mass(0, 10.6, 14, 16, 1, 1.4, SWEPT, 0.8, coat(VERMILION, BLANK, 0x3d4358, SMOOTH, VERMILION));
  if (!p.details()) return;
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) p.bit(s * 3.4, 0, 4 + i * 2.6, 0.7, 1.6, 0.7, 0xb7aca3, BARE, 0, 260).bit(s * 3.4, 1.6, 4 + i * 2.6, 0.9, 0.7, 0.9, 0xf6e0b0, LAMP, 0, 300);
  p.bit(0, 1.7, -0.4, 14.6, 0.9, 0.24, VERMILION, 1, WHITE, 300).bit(0, 0, 8, 3, 0.2, 14, 0xd6cfc2, PAVED, 0xb7aca3, 380); steps(p, 2.9, 4, 0xb7aca3); for (const s of [-1, 1]) p.round(s * 8, 0, 4, 3, 2.6, BUSH, 0x5f8f48, LEAVES);
};
export const sobor: Civic = (p, _s, r) => {
  const wall = pick([WHITE, 0xf4c978, 0xd9705a], r()), dome = pick([GOLD, 0x4f7fb5, COPPER], r()), body = coat(wall, LANCETS, COPPER, ZINC, 0x4f86a0, QUOINS);
  p.mass(0, 0, 0, 17, 13, 17, HIP, 2, body).mass(0, 0, 12, 9, 8.6, 9, GABLE, -3.4, { ...body, look: ARCADE }).round(0, 0, -9, 9, 9, DRUM, wall, SMOOTH, LANCETS).round(0, 9, -9, 9.4, 3.4, DOME, COPPER, ZINC).mass(0, 0, 18, 5.4, 17, 5.4, PEAK, 3, { ...body, look: LOGGIA + DOOR, marks: QUOINS + COURSES }).round(0, 19, 18, 3.6, 5, ONION, dome);
  p.round(0, 14, 0, 5.8, 8, DRUM, wall, SMOOTH, LANCETS, SLATES).round(0, 21.8, 0, 8.6, 10, ONION, dome);
  for (const [x, z] of [[-5.6, -5.6], [5.6, -5.6], [5.6, 5.6], [-5.6, 5.6]] as const) p.round(x, 13.4, z, 3.4, 5.6, DRUM, wall, SMOOTH, SLITS).round(x, 18.8, z, 5, 6.4, ONION, dome);
  finial(p, 0, 31.4, 0); finial(p, 0, 23.8, 18); for (const [x, z] of [[-5.6, -5.6], [5.6, -5.6], [5.6, 5.6], [-5.6, 5.6]] as const) finial(p, x, 25, z);
  steps(p, 20.8, 5, 0xe2cda8);
};
export const blueDome: Civic = p => {
  const wall = 0xfffaf0, blue = 0x2f7ab8, body = coat(wall, LANCETS, wall, DECK, blue);
  p.mass(0, 0, 0, 13, 8.6, 18, VAULT, -2.4, body).round(0, 9, -2, 10, 3.4, DRUM, wall, SMOOTH, ARCADE, blue).round(0, 12.4, -2, 10.8, 6.4, DOME, blue).round(-7, 0, -4, 6, 5, DRUM, wall).round(-7, 5, -4, 6.2, 3.4, DOME, wall);
  p.details(); p.plate(6.4, 0, 10.4, 6, 16, 1.4, ARCH, wall, wall).plate(6.4, 16, 10.4, 5, 4.6, 1.4, MISSION, wall, blue);
  if (!p.fine) return;
  p.round(6.4, 9.6, 10.4, 1.8, 2.2, BELL, GOLD); finial(p, 0, 18.6, -2, WHITE); finial(p, 6.4, 20.4, 10.4, WHITE); p.bit(0, 0, 9.4, 2.4, 3.6, 0.4, blue, BARE, 0, 380); steps(p, 9.8, 7, wall);
};

/** What a city of size builds beside its churches: a station under a shed of glass, a ground for its games. */
export const station: Civic = (p, s, r) => {
  const wall = pick([STONE, s.walls[0]!, 0xb8604a], r()), roof = pick([COPPER, SLATES], r());
  p.mass(0, 0, -13, 24, 7, 44, VAULT, -9, coat(0xb9c4c6, PIERS, 0xd9d6cc, 7, 0x4f86a0)).mass(0, 0, 11.4, 34, 11, 7, MANSARD, 4, coat(wall, FRENCH + ARCHES, roof, ZINC, roof, QUOINS + COURSES));
  p.mass(-15, 0, 11.4, 6, 20, 6, PEAK, 7, coat(wall, SASH, roof, ZINC, roof, QUOINS + COURSES)).mass(0, 0, 12.6, 10, 15, 7, GABLE, -3, coat(wall, BLANK, roof, ZINC, roof, QUOINS));
  if (!p.details()) return;
  p.plate(0, 0, 16.4, 9, 13, 0.7, ARCH, blend(wall, WHITE, 0.4), WHITE).bit(0, 0, 16.2, 7, 11, 0.4, 0x4f6a86, 6, WHITE, 460).round(-15, 14.4, 13.7, 3.4, 3.4, DRUM, WHITE).bit(0, 3.8, 18.6, 16, 0.4, 5, IRON, BARE, 0, 420, 0.4);
  for (const x of [-7.4, -2.5, 2.5, 7.4]) p.bit(x, 0, 20.4, 0.3, 3.8, 0.3, IRON, BARE, 0, 300);
};
export const stadium: Civic = (p, s, r) => {
  const colour = pick([0xd9482f, 0x3f6fa0, 0x3f7f6c, 0xe0a33e], r());
  p.round(0, 0, 0, 56, 12, 7, blend(s.walls[0]!, WHITE, 0.5), SMOOTH, ARCADE, colour, COURSES, 0, 44);
  for (const [x, z] of [[-24, -19], [24, -19], [24, 19], [-24, 19]] as const) p.mass(x, 0, z, 1, 24, 1, FLAT, 0.1, coat(0xd9dccf, BLANK, WHITE, SMOOTH)).mass(x * 0.98, 22, z * 0.98, 5, 3.4, 1, FLAT, 0.1, coat(0xf6f0e2, BLANK, WHITE, SMOOTH), Math.atan2(x, z));
};
