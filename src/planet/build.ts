/** The builder's hand: where the next piece goes, and the parts a house may have. */
import {
  BARE, BASIN, BIT, BLANK, BLOOM, BUSH, CLAY, CLOTH, CONE, DECK, DOME, DRUM, FLAT, GRAVEL, HIP, LAMP, LAWN, LEAF, LEAVES, MASS, NECK, ONION, PANE, piles, PLANKS, PLATE, POOL, RAIL, ROUND, RUBBLE,
  SASH, SCROLL, SLITS, SMALL, SMOOTH, STEPS, STRIPES, THATCH, TILED,
} from './kit.ts';

export type Dice = () => number;
export const hex = (list: string): number[] => list.split(' ').map(h => parseInt(h, 16));
export const pick = <T>(list: readonly T[], v: number): T => list[Math.floor(v * list.length) % list.length]!;
/** A dice of its own for each part of a house, so that one part cannot upset the next. */
let own = 0;
export const seedPart = (seed: number, n: number): void => { own = Math.imul(Math.floor(seed * 4294967296) ^ Math.imul(n + 1, 0x9e3779b9), 0x85ebca6b); };
export const partDice: Dice = () => { own = (own + 0x6d2b79f5) | 0; let t = Math.imul(own ^ (own >>> 15), 1 | own); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** Between two colours. */
export const blend = (a: number, b: number, k: number): number => {
  const at = (s: number): number => Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k) << s;
  return at(16) | at(8) | at(0);
};
export const WHITE = 0xfdf3e0, GOLD = 0xe9b13f, COPPER = 0x6fa58c, STONE = 0xead5b0, BRICKS = 0xb85f47, SLATES = 0x5b6687, VERMILION = 0xd9482f, WOOD = 0x8a5f48, IRON = 0x3d4358, GREEN = 0x6d9a4e, EARTH = 0xc79f78;

/** What a wall and its roof wear: colours, windows and street floor, roofing, and marks. */
export interface Coat { wall: number; look: number; top: number; cover: number; trim: number; marks: number }

/** Where the next building stands: pieces are laid out in its own units, front towards +z, 0 its street floor. */
export class Put {
  x = 0; y = 0; z = 0; turn = 0; foot = 0; stay = 0; seed = 0; lit = 0; size = 1; high = 0;
  /** Which pieces are wanted: the bulk of a building, or what is only worth it from near by. */
  fine = false;
  /** Pieces from now on are small things. */
  near = false;
  private c = 1; private s = 0;
  at(x: number, y: number, z: number, turn: number, foot: number, stay: number, seed: number): this {
    this.x = x; this.y = y; this.z = z; this.turn = turn; this.foot = foot; this.stay = stay; this.seed = seed; this.lit = 0; this.size = 1; this.high = 0; this.near = false;
    this.c = Math.cos(turn); this.s = Math.sin(turn);
    return this;
  }
  /** Small things from here on; false where nobody looks closely, and they may be left out. */
  details(): boolean { this.near = true; return this.fine; }
  private put(kind: number, x: number, y: number, z: number, w: number, h: number, d: number, rise: number, wall: number, look: number, top: number, cover: number, trim: number, marks: number, turn: number, reach: number): void {
    if (this.near !== this.fine) return;
    const k = this.size, grounded = y <= 0;
    // Only what touches the ground reaches down to it.
    const base = grounded ? this.y : this.y + this.foot + y * k, tall = h * k + (grounded ? this.foot : 0);
    piles[kind]!.add(this.x + (this.c * x + this.s * z) * k, base, this.z + (this.c * z - this.s * x) * k, this.turn + turn, w * k, tall, d * k, rise * k, wall, look, top, cover, trim, marks + this.lit, this.near ? reach * k : this.stay, this.seed, grounded ? this.foot : 0);
    if (!this.near) this.high = Math.max(this.high, base + tall + (kind === MASS ? Math.abs(rise) * k : 0));
  }
  /** Walls under a roof. */
  mass(x: number, y: number, z: number, w: number, h: number, d: number, roof: number, rise: number, coat: Coat, turn = 0): this {
    this.put(MASS, x, y, z, w, h, d, rise, coat.wall, coat.look, coat.top, roof + coat.cover * 8, coat.trim, coat.marks, turn, 460); return this;
  }
  /** A small box; `slope` lets its front edge down. */
  bit(x: number, y: number, z: number, w: number, h: number, d: number, colour: number, look = BARE, other = colour, reach = 240, slope = 0, turn = 0): this {
    this.put(BIT, x, y, z, w, h, d, slope, colour, look, other, 0, other, 0, turn, reach); return this;
  }
  round(x: number, y: number, z: number, w: number, h: number, body: number, colour: number, cover = SMOOTH, look = BLANK, trim = colour, marks = 0, reach = 300, d = w): this {
    this.put(ROUND, x, y, z, w, h, d, 0, colour, look, colour, body + cover * 16, trim, marks, 0, reach); return this;
  }
  /** A slab cut to an outline, its face to the front. `windows` up to two, one over the other. */
  plate(x: number, y: number, z: number, w: number, h: number, d: number, outline: number, wall: number, trim: number, marks = 0, windows = 0, turn = 0): this {
    // Its outline must not stretch over the footing, which is a box of its own.
    if (y <= 0 && this.foot > 0) this.put(BIT, x, 0, z, w, 0.02, d, 0, wall, BARE, wall, 0, wall, 0, turn, 460);
    this.put(PLATE, x, Math.max(y, 0.01), z, w, h, d, 0, wall, windows, wall, outline, trim, marks, turn, 460); return this;
  }
}

/** The bulk of a house, once it stands: its width, depth, height to the eaves and rise of its roof, below 0 with the ridge along its depth. */
export interface Bulk { w: number; d: number; h: number; rise: number; roof: number; coat: Coat; core: number; /** At the end of a row: -1 or 1 the free side, 0 in the middle. */ end: number }
export type Part = (p: Put, b: Bulk, r: Dice) => void;

/** Height of the roof over the eaves at a point of the plan. */
const slopeAt = (b: Bulk, x: number, z: number): number => b.roof === FLAT ? 0 : Math.abs(b.rise) * Math.max(1 - (b.rise < 0 ? Math.abs(x) / (b.w / 2) : Math.abs(z) / (b.d / 2)), 0);
const side = (r: Dice): number => (r() < 0.5 ? -1 : 1);

export const chimney = (colour = 0xb9694f, count = 1): Part => (p, b, r) => {
  if (!p.details()) return;
  for (let i = 0, s = side(r); i < count; i++, s = -s) {
    const along = s * (0.26 + r() * 0.12), off = (r() - 0.5) * 0.3, x = (b.rise < 0 ? off : along) * b.w, z = (b.rise < 0 ? along : off) * b.d, foot = slopeAt(b, x, z) * 0.8, top = Math.abs(b.rise) + 1.3 + r() * 0.5;
    p.bit(x, b.h + foot - 0.4, z, 1.5, top - foot + 0.4, 1.5, colour, CLAY, colour, 480).bit(x, b.h + top, z, 1.8, 0.3, 1.8, blend(colour, WHITE, 0.4), BARE, colour, 260).bit(x, b.h + top + 0.3, z, 0.6, 0.7, 0.6, 0xc8694a, BARE, colour, 150);
  }
};
/** Stacks on the walls two houses share, with a row of pots. */
export const stacks = (colour = 0xb9694f, pot = 0xd0754f): Part => (p, b) => {
  if (!p.details()) return;
  for (const s of [-1, 1]) {
    if (s === 1 && b.end !== 1) continue;
    const top = Math.abs(b.rise) + 1.5, x = s * (b.w / 2 - 0.45);
    p.bit(x, b.h, b.d * 0.05, 1, top, 3.6, colour, CLAY, colour, 480);
    for (let i = -1; i <= 1; i++) p.bit(x, b.h + top, b.d * 0.05 + i * 1.1, 0.5, 0.8, 0.5, pot, BARE, pot, 220);
  }
};
/** Windows standing out of the slope to the street, and on some the slope behind. */
export const dormers = (cap: number | null = null, most = 3): Part => (p, b, r) => {
  if (!p.details() || b.rise < 0 || b.roof === FLAT) return;
  const steep = b.roof === 4, count = Math.min(Math.max(Math.floor(b.w / (steep ? 3.4 : 4.2)), 1), most), out = b.d * (steep ? 0.425 : 0.27), foot = steep ? 0.35 : b.rise * 0.32, h = steep ? Math.min(b.rise * 0.52, 2.1) : 1.8, deep = steep ? 1.7 : 2.4;
  for (const s of r() < 0.6 ? [1, -1] : [1]) for (let i = 0; i < count; i++) {
    const x = ((i + 0.5) / count - 0.5) * b.w * 0.9;
    p.bit(x, b.h + foot, s * out, 1.6, h, deep, blend(b.coat.wall, WHITE, 0.35), PANE, 0, 400, 0, s < 0 ? Math.PI : 0).bit(x, b.h + foot + h, s * (out + 0.1), 1.95, 0.3, deep + 0.3, cap ?? b.coat.top, BARE, 0, 400, s * 0.35);
  }
};
/** A balcony across the front at some storeys, `wide` a share of the width. */
export const balcony = (wide: number, colour: number, flowers = false): Part => (p, b, r) => {
  if (!p.details()) return;
  const lift = b.coat.look >= 32 ? 3.8 : 0, floors = Math.max(Math.round((b.h - lift) / 3), 1), x = wide > 0.7 ? 0 : (r() - 0.5) * b.w * (1 - wide) * 0.8;
  for (let i = wide > 0.7 && floors > 2 ? Math.floor(r() * 2) : 0; i < floors; i += wide > 0.7 ? 2 : 1) {
    const y = lift + i * 3;
    if (y < 1) continue;
    p.bit(x, y - 0.25, b.d / 2 + 0.65, b.w * wide, 1.25, 1.3, colour, RAIL, blend(b.coat.wall, IRON, 0.25), 320);
    if (flowers) p.bit(x, y + 0.75, b.d / 2 + 1.35, b.w * wide * 0.94, 0.45, 0.4, 0x4f8a45, BLOOM, pick([0xe2453f, 0xf08aa0, 0xf6c04a], r()), 220);
  }
};
/** Balconies in ranks, as blocks of flats have them. */
export const decks = (colour: number): Part => (p, b) => {
  if (!p.details()) return;
  const count = Math.max(Math.floor(b.w / 7), 1), floors = Math.floor((b.h - 3.8) / 3);
  for (let i = 0; i < count; i++) for (let k = 0; k < Math.min(floors, 8); k++) p.bit(((i + 0.5) / count - 0.5) * b.w, 3.7 + k * 3, b.d / 2 + 0.6, 3, 1.05, 1.2, colour, BARE, colour, 260);
};
/** Striped cloth over the shops. */
export const awning = (colours: number[]): Part => (p, b, r) => {
  if (!p.details()) return;
  const count = Math.max(Math.round(b.w / 5.6), 1), each = b.w / count;
  for (let i = 0; i < count; i++) if (r() < 0.8) p.bit(((i + 0.5) / count - 0.5) * b.w, 2.75, b.d / 2 + 1, each - 0.7, 0.35, 2, pick(colours, r()), STRIPES, WHITE, 300, 0.9);
};
/** A roof on posts before the door; `wide` 1 runs it the whole front. */
export const porch = (wide: number, colour: number, posts: number, look = TILED): Part => (p, b, r) => {
  if (!p.details()) return;
  const w = b.w * wide, x = wide > 0.8 ? 0 : (r() - 0.5) * b.w * 0.3, out = b.d / 2, count = Math.max(Math.round(w / 3), 1);
  p.bit(x, 2.95, out + 1.4, w + 0.7, 0.3, 3.1, colour, look, posts, 380, 0.7).bit(x, 0, out + 1.35, w, 0.35, 2.7, blend(posts, EARTH, 0.4), PLANKS, posts, 260);
  for (let i = 0; i <= count; i++) p.bit(x + (i / count - 0.5) * (w - 0.4), 0.3, out + 2.5, 0.32, 2.4, 0.32, posts, BARE, posts, 260);
  if (wide > 0.8) for (const s of [-1, 1]) p.bit(x + s * w * 0.3, 0.35, out + 2.5, w * 0.36, 0.85, 0.16, posts, RAIL, blend(b.coat.wall, IRON, 0.3), 200);
};
/** Steps up to the door between two low walls. */
export const stoop = (colour: number): Part => (p, b) => {
  if (!p.details()) return;
  const x = -b.w * 0.25;
  for (let i = 0; i < 4; i++) p.bit(x, 0, b.d / 2 + 0.3 + i * 0.5, 2.1, 1.5 - i * 0.38, 0.55, colour, BARE, colour, 220);
  for (const s of [-1, 1]) p.bit(x + s * 1.2, 0, b.d / 2 + 1, 0.3, 1.9, 2, colour, BARE, colour, 220, 1.2);
};
/** A bay of windows, up as many storeys as it is asked. */
export const bay = (floors: number, top: number | null = null): Part => (p, b, r) => {
  if (!p.details()) return;
  const x = side(r) * b.w * 0.24, h = Math.min(floors * 3.1 + 0.4, b.h - 0.2), c = b.coat;
  p.mass(x, 0, b.d / 2 + 0.55, 3.1, h, 1.6, HIP, 0.9, { ...c, look: SASH, wall: blend(c.wall, WHITE, 0.3), top: top ?? c.top, marks: 0 });
};
/** A wing to the back, under a roof of its own. */
export const wing = (share = 0.5): Part => (p, b, r) => {
  const s = b.end || side(r), w = b.w * (0.4 + r() * 0.12), d = b.d * share, h = Math.max(Math.min(b.h - 2.6, b.h * 0.78), 2.6);
  p.mass(s * (b.w - w) / 2, 0, -b.d / 2 - d / 2 + 0.4, w, h, d + 0.8, b.roof === FLAT ? FLAT : b.roof === HIP ? HIP : b.roof, b.roof === FLAT ? 0.7 : -Math.abs(b.rise) * 0.62, { ...b.coat, look: b.coat.look & 31 });
};
/** A shed against the back or the side. */
export const shed = (colour: number | null = null, look = TILED): Part => (p, b, r) => {
  if (!p.details()) return;
  const x = (r() - 0.5) * b.w * 0.4, w = b.w * 0.42;
  p.bit(x, 0, -b.d / 2 - 1.3, w, 2.4, 2.8, blend(b.coat.wall, EARTH, 0.18), BARE, 0, 360).bit(x, 2.5, -b.d / 2 - 1.4, w + 0.7, 0.3, 3.5, colour ?? b.coat.top, look, 0, 360, -1.1);
};
/** Life on a flat roof: the head of the stairs, vines on poles, washing, pots. */
export const roofLife = (cloth: number[], vines = 0.4, tank = 0): Part => (p, b, r) => {
  if (b.roof !== FLAT) return;
  const s = side(r), t = side(r);
  if (r() < 0.75) p.mass(s * b.w * 0.24, b.h, t * b.d * 0.22, b.w * 0.36, 2.9, b.d * 0.34, FLAT, 0.4, { ...b.coat, look: SLITS, marks: 0 });
  if (!p.details()) return;
  const x = -s * b.w * 0.2, z = -t * b.d * 0.16, k = r();
  if (k < vines) {
    for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) p.bit(x + a * 1.7, b.h, z + c * 1.4, 0.24, 2.4, 0.24, WOOD);
    for (let i = -2; i <= 2; i++) p.bit(x + i * 0.95, b.h + 2.4, z, 0.22, 0.22, 3.6, WOOD, BARE, 0, 200);
    p.bit(x - 0.6, b.h + 2.6, z, 2.6, 0.35, 3, 0x6a9a48, BLOOM, pick([0xd9568f, 0x9a5fb0, 0x8fb050], r()), 260);
  } else if (k < vines + 0.4) for (let j = 0; j < 2; j++) {
    p.bit(x, b.h + 2.2, z + j * 1.7 - 0.8, 4.4, 0.07, 0.07, IRON, BARE, 0, 150);
    for (let i = 0; i < 3; i++) p.bit(x - 1.4 + i * 1.4, b.h + 0.9 + r() * 0.3, z + j * 1.7 - 0.8, 1.1, 1.25, 0.08, pick(cloth, r()), CLOTH, WHITE, 220);
  }
  if (r() < tank) p.round(s * b.w * 0.24, b.h + 3.1, t * b.d * 0.22, 1.9, 1.8, DRUM, pick([0x3f4a5a, 0x4f86a0, 0xd9d3c4], r()), SMOOTH, BLANK, 0, 0, 300);
  for (let i = 0; i < 2; i++) p.round((r() - 0.5) * b.w * 0.7, b.h, (r() - 0.5) * b.d * 0.7, 1, 1.1, BUSH, 0x5f8f48, LEAVES, BLANK, 0, 0, 170);
};
/** What modern roofs carry: machines, a hut for the lift, panels to the sun, a garden. */
export const plant = (gardens = 0.3): Part => (p, b, r) => {
  if (b.roof !== FLAT) return;
  const s = side(r), grey = 0xb9b5b0;
  p.mass(s * b.w * 0.18, b.h, -b.d * 0.12, b.w * 0.34, 3, b.d * 0.36, FLAT, 0.35, { wall: blend(b.coat.wall, grey, 0.4), look: BLANK, top: grey, cover: GRAVEL, trim: grey, marks: 0 });
  if (!p.details()) return;
  if (r() < gardens) { p.bit(-s * b.w * 0.24, b.h, 0, b.w * 0.36, 0.5, b.d * 0.7, GREEN, LAWN, 0xd8c39c, 300); for (let i = 0; i < 3; i++) p.round(-s * b.w * (0.14 + 0.2 * r()), b.h + 0.4, (r() - 0.5) * b.d * 0.6, 1.6, 1.6, BUSH, 0x5f8f48, LEAVES, BLANK, 0, 0, 260); }
  else for (let i = 0; i < 3; i++) p.bit(-s * b.w * 0.24, b.h, (i - 1) * b.d * 0.24, i === 1 ? 1.6 : 2.4, 1.1, 1.5, blend(grey, WHITE, r() * 0.6), BARE, 0, 260);
};
/** A barrel for water on four legs, under a cone. */
export const barrel: Part = (p, b, r) => {
  if (b.roof !== FLAT || !p.details()) return;
  const x = side(r) * b.w * 0.24, z = -b.d * 0.2;
  for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) p.bit(x + a, b.h, z + c, 0.3, 2.4, 0.3, IRON, BARE, 0, 420);
  p.round(x, b.h + 2.3, z, 3.3, 3.2, DRUM, 0xa8704e, 5, BLANK, 0, 0, 470).round(x, b.h + 5.4, z, 3.6, 1.5, CONE, 0x6f5a58, SMOOTH, BLANK, 0, 0, 470);
};
/** The gables of the low countries, cut before the roof. */
export const cutGable = (shapes: readonly number[] = [STEPS, NECK, SCROLL]): Part => (p, b, r) => {
  if (b.rise > 0) return;
  const c = b.coat;
  p.details();
  p.plate(0, b.h - 0.6, b.d / 2 + 0.1, b.w + 0.3, -b.rise + 2, 0.5, pick(shapes, r()), c.wall, c.trim, c.marks & 14, 2);
};
/** A round corner under a cap, where a row ends. */
export const turret = (cap: number, colour: number, cover: number): Part => (p, b) => {
  if (!b.end) return;
  const x = b.end * (b.w / 2 - 1.3), z = b.d / 2 - 1.3, w = 5.2;
  p.round(x, 0, z, w, b.h + 0.6, DRUM, b.coat.wall, SMOOTH, b.coat.look, b.coat.trim, b.coat.marks).round(x, b.h + 0.6, z, w + 0.5, Math.abs(b.rise) + 2.6, cap, colour, cover);
  if (p.details()) p.round(x, b.h + Math.abs(b.rise) + 3, z, 0.7, 2.2, CONE, GOLD, SMOOTH, BLANK, 0, 0, 260);
};
/** A window hung out over the street under a small dome. */
export const hung = (colour: number, dome: number): Part => (p, b, r) => {
  if (!p.details() || b.h < 6) return;
  const count = b.w > 9 ? 2 : 1;
  for (let i = 0; i < count; i++) {
    const x = count > 1 ? (i - 0.5) * b.w * 0.5 : (r() - 0.5) * b.w * 0.3, y = b.h > 9 ? 6.8 : 3.8;
    p.bit(x, y - 0.5, b.d / 2 + 0.8, 2.9, 0.5, 1.7, blend(colour, IRON, 0.3), BARE, 0, 300).bit(x, y, b.d / 2 + 0.8, 2.5, 2, 1.5, colour, PANE, 0, 380).round(x, y + 2, b.d / 2 + 0.7, 2.9, 1.5, DOME, dome, SMOOTH, BLANK, 0, 0, 340, 2);
  }
};
/** A dome on four posts at a corner of the roof. */
export const pavilion = (colour: number, dome: number): Part => (p, b, r) => {
  if (b.roof !== FLAT || !p.details()) return;
  const x = side(r) * (b.w / 2 - 1.8), z = b.d / 2 - 1.8;
  for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) p.bit(x + a * 1.1, b.h, z + c * 1.1, 0.4, 2.3, 0.4, colour, BARE, 0, 300);
  p.bit(x, b.h + 2.3, z, 3.2, 0.35, 3.2, colour, BARE, 0, 400).round(x, b.h + 2.6, z, 2.7, 1.9, ONION, dome, SMOOTH, BLANK, 0, 0, 420);
};
/** Washing across the street. */
export const washing = (cloth: number[]): Part => (p, b, r) => {
  if (!p.details() || b.h < 6) return;
  const y = 4.6 + r() * Math.min(b.h - 6, 5), out = b.d / 2 + 2.6;
  p.bit((r() - 0.5) * b.w * 0.6, y + 1.2, out, 0.07, 0.07, 5.2, IRON, BARE, 0, 150);
  for (let i = 0; i < 4; i++) p.bit((r() - 0.5) * 0.2, y + r() * 0.2, b.d / 2 + 0.9 + i * 1.15, 0.95, 1.2, 0.08, pick(cloth, r()), CLOTH, WHITE, 230, 0, Math.PI / 2);
};
/** Legs under a house that stands clear of the ground, a stair and a jar of water. */
export const legs = (lift: number): Part => (p, b, r) => {
  p.mass(0, 0, -0.4, b.w * 0.7, lift, b.d * 0.66, FLAT, 0.05, { wall: 0x5d4650, look: BLANK, top: WOOD, cover: DECK, trim: WOOD, marks: 0 });
  if (!p.details()) return;
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) p.bit((i - 1) * b.w * 0.44, 0, s * b.d * 0.44, 0.45, lift, 0.45, WOOD, BARE, 0, 340);
  for (let i = 0; i < 4; i++) p.bit(b.w * 0.28, 0, b.d / 2 + 1.6 + i * 0.55, 1.7, lift * (1 - i / 4), 0.6, 0xa8785a, BARE, 0, 220);
  p.bit(0, lift - 0.3, b.d / 2 + 0.7, b.w + 0.6, 0.35, 1.9, 0xa8785a, PLANKS, 0, 380).bit(-b.w * 0.16, lift, b.d / 2 + 1.55, b.w * 0.66, 0.9, 0.14, WOOD, RAIL, 0x6d4c42, 240);
  p.round(-b.w * 0.34, 0, b.d / 2 + 2.2, 1.2, 1.2, BUSH, r() < 0.5 ? 0xb9694f : 0x5f8f48, SMOOTH, BLANK, 0, 0, 170);
};
/** A lean roof along the front over the street floor, as a machiya or a shophouse has it. */
export const pent = (colour: number | null, look = TILED, y = 3.2): Part => (p, b) => { if (p.details()) p.bit(0, y, b.d / 2 + 0.9, b.w + 0.5, 0.32, 2.4, colour ?? b.coat.top, look, b.coat.trim, 420, 1); };
/** Cloth or paper lamps over the door. */
export const lanterns = (colour: number): Part => (p, b) => { if (p.details()) for (const s of [-1, 0, 1]) p.bit(s * b.w * 0.3, 1.9, b.d / 2 + 0.7, 0.55, 0.9, 0.55, colour, LAMP, colour, 200); };

/** The ground a house keeps for itself. Everything stands on a slab with a wall round it wherever the land falls away. */
export interface Yard { grass: number; path: number; fence: 'hedge' | 'pickets' | 'wall' | 'none'; wall: number; pool?: number; shrubs?: number }
export function yard(p: Put, plot: Yard, wide: number, deep: number, bulk: Bulk, r: Dice): void {
  if (!p.details()) return;
  p.bit(0, 0, 0, wide, 0.02, deep, plot.grass, LAWN, plot.path, 420);
  const h = plot.fence === 'hedge' ? 1.3 : plot.fence === 'wall' ? 1.6 : 1, look = plot.fence === 'hedge' ? LEAF : plot.fence === 'wall' ? RUBBLE : RAIL, thick = plot.fence === 'pickets' ? 0.14 : 0.6, colour = plot.fence === 'hedge' ? 0x4d7f45 : plot.wall;
  if (plot.fence !== 'none') {
    const gap = 1.6, half = wide / 2 - thick / 2, front = deep / 2 - thick / 2;
    for (const s of [-1, 1]) p.bit(s * (half + gap) / 2, 0.01, front, half - gap, h, thick, colour, look, plot.grass, 300).bit(s * half, 0.01, 0, thick, h, deep, colour, look, plot.grass, 300);
    p.bit(0, 0.01, -front, wide, h, thick, colour, look, plot.grass, 300);
  }
  const back = -(bulk.d / 2 + deep / 2) / 2, free = deep / 2 - bulk.d / 2;
  if (plot.pool && free > 2.6 && r() < plot.pool) p.bit(wide * 0.14, 0.01, back, 4.8, 0.2, Math.min(free * 0.7, 3), 0x5fbccb, POOL, 0xf3e6cf, 340);
  for (let i = 0; i < (plot.shrubs ?? 2); i++) { const s = side(r); p.round(s * wide * (0.3 + r() * 0.13), 0, (r() < 0.6 ? 1 : -1) * (deep / 2 - 1.5 - r()), 1.5 + r(), 1.5 + r() * 0.8, BUSH, pick([0x5f8f48, 0x4d7f45, 0x86a552], r()), LEAVES, BLANK, pick([0xe46a7a, 0xf6d25a, 0xfaf0e0], r()), r() < 0.6 ? 64 : 0, 240); }
}

/** A fountain, as large as it is asked. */
export function fountain(p: Put, x: number, z: number, w: number, stone: number): void {
  p.round(x, 0, z, w, w * 0.26, BASIN, stone, SMOOTH, BLANK, 0, 0, 420).round(x, 0.02, z, w * 0.84, w * 0.09, DRUM, 0x66b3c4, SMOOTH, BLANK, 0, 0, 380).round(x, w * 0.24, z, w * 0.3, w * 0.1, BASIN, stone, SMOOTH, BLANK, 0, 0, 260);
}
/** A round hut under thatch, and a square one. */
export function hut(p: Put, x: number, z: number, w: number, wall: number, thatch: number, trim: number): void {
  p.round(x, 0, z, w, w * 0.5, DRUM, wall, SMOOTH, SMALL, trim, 12).round(x, w * 0.46, z, w * 1.42, w * 0.72, CONE, thatch, THATCH);
}
