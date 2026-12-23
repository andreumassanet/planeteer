/** The kit a town is built from: walls under a roof, small boxes, turned bodies and cut plates, piled up a square at a time. */
import { BufferAttribute, BufferGeometry, InstancedBufferAttribute, InstancedBufferGeometry } from 'three';

/** Roofs. The ridge runs along the width; a negative rise turns it along the depth. */
export const FLAT = 0, GABLE = 1, HIP = 2, PEAK = 3, MANSARD = 4, SWEPT = 5, SWEPT_HIP = 6, VAULT = 7;
/** What a roof is laid with. */
export const TILE = 0, SLATE = 1, ZINC = 2, THATCH = 3, TIN = 4, SHAKES = 5, GLAZED = 6, PANES = 7, TURF = 8, DECK = 9, GRAVEL = 10, SMOOTH = 11, LEAVES = 12;
/** Bodies turned on a lathe. */
export const DOME = 0, ONION = 1, CONE = 2, MINARET = 3, BELL = 4, SHIKHARA = 5, DRUM = 6, BOWL = 7, SILO = 8, BASIN = 9, BUSH = 10, RIBS = 11, TURRET = 12;
/** Plates cut to an outline. */
export const STEPS = 0, NECK = 1, SCROLL = 2, MISSION = 3, ARCH = 4, HORSESHOE = 5, HORSEHEAD = 6, PEDIMENT = 7, SPAN = 8;
/** Windows. */
export const BLANK = 0, SHUTTERS = 1, SASH = 2, RIBBON = 3, PIERS = 4, GLASS = 5, PANELS = 6, LATTICE = 7, SMALL = 8, SLITS = 9, ARCADE = 10, LANCETS = 11, FRENCH = 12, CHALET = 13, POINTED = 14, LOGGIA = 15;
/** The storey on the street: like the rest, a door, shops, arches, wide doors, or a stone foot under timber. */
export const PLAIN = 0, DOOR = 32, SHOPS = 64, ARCHES = 96, GATES = 128, STONE_FOOT = 160;
/** Marks on a wall, added up: its stuff, then what trims it. `LIT` stands it in floodlight. */
export const LIT = 1, PLASTER = 0, BRICK = 2, BOARDS = 4, ASHLAR = 6, TIMBER = 8, STAVES = 10, ADOBE = 12, QUOINS = 16, COURSES = 32, FLOWERS = 64, DARK = 128;
/** What is painted on a small box. */
export const BARE = 0, RAIL = 1, STRIPES = 2, PLANKS = 3, LEAF = 4, BLOOM = 5, PANE = 6, PAVED = 7, LAWN = 8, RUBBLE = 9, POOL = 10, CLOTH = 11, TILED = 12, THATCHED = 13, CLAY = 14, LAMP = 15;

/** Radius and height at each ring, for each body. */
export const RINGS = 7;
export const LATHE: number[][] = [
  [1, 0, 0.98, 0.2, 0.9, 0.44, 0.74, 0.68, 0.5, 0.87, 0.25, 0.97, 0, 1],
  [0.7, 0, 0.98, 0.16, 1, 0.3, 0.76, 0.5, 0.34, 0.68, 0.09, 0.84, 0, 1],
  [1, 0, 0.84, 0.16, 0.67, 0.33, 0.5, 0.5, 0.33, 0.67, 0.16, 0.84, 0, 1],
  [0.76, 0, 0.66, 0.72, 1, 0.75, 1, 0.79, 0.52, 0.8, 0.5, 0.91, 0, 1],
  [1, 0, 1, 0.07, 0.78, 0.14, 0.62, 0.34, 0.22, 0.5, 0.1, 0.66, 0, 1],
  [1, 0, 0.98, 0.24, 0.88, 0.5, 0.66, 0.74, 0.42, 0.88, 0.5, 0.93, 0, 1],
  [1, 0, 1, 0.33, 1, 0.66, 1, 0.985, 0.94, 0.985, 0.94, 1, 0, 1],
  [0.94, 0, 1, 0.86, 1, 1, 0.94, 1, 0.66, 0.2, 0.64, 0.12, 0, 0.12],
  [1, 0, 1, 0.5, 1, 0.82, 0.88, 0.91, 0.62, 0.97, 0.3, 0.995, 0, 1],
  [1, 0, 1, 0.42, 0.88, 0.42, 0.86, 0.26, 0.2, 0.26, 0.12, 0.98, 0, 1],
  [0.72, 0, 1, 0.3, 0.98, 0.55, 0.8, 0.78, 0.52, 0.93, 0.26, 0.99, 0, 1],
  [1, 0, 0.99, 0.12, 0.93, 0.36, 0.8, 0.6, 0.58, 0.8, 0.3, 0.95, 0, 1],
  [1, 0, 1, 0.62, 1.16, 0.64, 1.16, 0.7, 0.62, 0.84, 0.28, 0.93, 0, 1],
];
/** Half an outline from the edge to the middle: how far out, its top and its underside, all as shares. */
export const POINTS = 7;
export const OUTLINE: number[][] = [
  [1, 0.28, 0, 0.76, 0.28, 0, 0.76, 0.52, 0, 0.5, 0.52, 0, 0.5, 0.76, 0, 0.24, 0.76, 0, 0.24, 1, 0],
  [1, 0.1, 0, 0.95, 0.26, 0, 0.62, 0.36, 0, 0.44, 0.5, 0, 0.42, 0.82, 0, 0.5, 0.86, 0, 0, 1, 0],
  [1, 0.16, 0, 0.84, 0.3, 0, 0.78, 0.5, 0, 0.6, 0.62, 0, 0.42, 0.7, 0, 0.36, 0.9, 0, 0, 1, 0],
  [1, 0.5, 0, 0.8, 0.52, 0, 0.7, 0.62, 0, 0.56, 0.74, 0, 0.4, 0.76, 0, 0.3, 0.92, 0, 0, 1, 0],
  [1, 1, 0, 0.74, 1, 0, 0.74, 1, 0.46, 0.66, 1, 0.62, 0.48, 1, 0.76, 0.26, 1, 0.84, 0, 1, 0.87],
  [1, 1, 0, 0.6, 1, 0, 0.6, 1, 0.36, 0.72, 1, 0.52, 0.62, 1, 0.68, 0.34, 1, 0.8, 0, 1, 0.86],
  [1, 0.5, 0, 0.72, 0.5, 0, 0.72, 0.74, 0, 0.42, 0.74, 0, 0.42, 1, 0, 0.2, 1, 0, 0, 1, 0],
  [1, 0.62, 0, 0.98, 0.7, 0, 0.7, 0.78, 0, 0.5, 0.85, 0, 0.34, 0.9, 0, 0.16, 0.95, 0, 0, 1, 0],
  [1, 1, 0, 0.88, 1, 0, 0.8, 1, 0.42, 0.64, 1, 0.6, 0.44, 1, 0.72, 0.22, 1, 0.78, 0, 1, 0.8],
];

type Corner = [x: number, y: number, z: number, part: number];
/** Faces of up to five corners, their corners shared; every face stays flat, for the paint finds its slope itself. */
function shape(faces: Corner[][]): BufferGeometry {
  const at: number[] = [], part: number[] = [], index: number[] = [];
  for (const f of faces) {
    const o = part.length;
    for (const [x, y, z, p] of f) { at.push(x, y, z); part.push(p); }
    for (let i = 1; i < f.length - 1; i++) index.push(o, o + i, o + i + 1);
  }
  const g = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(at), 3)).setAttribute('part', new BufferAttribute(new Float32Array(part), 1));
  g.setIndex(index);
  return g;
}

/** Four sides of a box: part 0 to the front and the back, 1 to the sides; 2 the lid, 3 the underside. */
function box(lid: boolean, under: boolean): Corner[][] {
  const h = 0.5;
  const faces: Corner[][] = [
    [[-h, 0, h, 0], [h, 0, h, 0], [h, 1, h, 0], [-h, 1, h, 0]], [[h, 0, -h, 0], [-h, 0, -h, 0], [-h, 1, -h, 0], [h, 1, -h, 0]],
    [[h, 0, h, 1], [h, 0, -h, 1], [h, 1, -h, 1], [h, 1, h, 1]], [[-h, 0, -h, 1], [-h, 0, h, 1], [-h, 1, h, 1], [-h, 1, -h, 1]],
  ];
  if (lid) faces.push([[-h, 1, h, 2], [h, 1, h, 2], [h, 1, -h, 2], [-h, 1, -h, 2]]);
  if (under) faces.push([[-h, 0, -h, 3], [h, 0, -h, 3], [h, 0, h, 3], [-h, 0, h, 3]]);
  return faces;
}
/**
 * Roof corners are (side, ring, side): ring 0 the eaves, 1 half way, 2 the ridge, 3 hangs under the eaves. Parts: 2 a slope, 3 an end,
 * and near by 4 the board along the eaves, 5 the one across a hipped end, 6 the boards up a gable (rings from 4 hang), 7 the ceiling under the eaves.
 */
function roof(rich: boolean): Corner[][] {
  const faces: Corner[][] = [];
  for (const s of [1, -1]) {
    // Between its corners an eave has two more points, or the corners of a swept roof could not rise.
    const along = (rich ? [-1, -0.6, 0.6, 1] : [-1, 1]).map((x): Corner => [x * s, 0, s, 2]), across = (rich ? [1, 0.6, -0.6, -1] : [1, -1]).map((z): Corner => [s, 0, z * s, 3]);
    faces.push([[-s, 1, s, 2], ...along, [s, 1, s, 2], [s, 2, s, 2], [-s, 2, s, 2]], [[s, 1, s, 3], ...across, [s, 1, -s, 3], [s, 2, -s, 3], [s, 2, s, 3]]);
    if (!rich) continue;
    for (const [line, part] of [[along, 4], [across, 5]] as const) for (let i = 0; i < 3; i++) {
      const [a, b] = [line[i]!, line[i + 1]!];
      faces.push([[a[0], 3, a[2], part], [b[0], 3, b[2], part], [b[0], 0, b[2], part], [a[0], 0, a[2], part]]);
    }
    for (const t of [1, -1]) for (let r = 0; r < 2; r++) { const low = t === s ? r : r + 1, up = t === s ? r + 1 : r; faces.push([[s, low + 4, t, 6], [s, up + 4, t, 6], [s, up, t, 6], [s, low, t, 6]]); }
  }
  if (rich) faces.push([[-1, 0, -1, 7], [1, 0, -1, 7], [1, 0, 1, 7], [-1, 0, 1, 7]]);
  return faces;
}
function lathe(sides: number, step: number): Corner[][] {
  const faces: Corner[][] = [];
  for (let i = 0; i < sides; i++) for (let r = 0; r < RINGS - 1; r += step) {
    const a = i / sides, b = (i + 1) / sides, up = Math.min(r + step, RINGS - 1), f: Corner[] = [[b, r, 0, 0], [a, r, 0, 0], [a, up, 0, 0]];
    if (up < RINGS - 1) f.push([b, up, 0, 0]);
    faces.push(f);
  }
  return faces;
}
/** Corners are (point, top or underside, front or back): part 0 a face, 1 the edge over it, 2 the edge under it. */
function plate(): Corner[][] {
  const faces: Corner[][] = [];
  for (const s of [1, -1]) for (let i = 0; i < POINTS - 1; i++) {
    const a = i * s + (s < 0 ? -100 : 0), b = (i + 1) * s + (s < 0 ? -100 : 0);
    for (const z of [0.5, -0.5]) faces.push([[a, 0, z, 0], [b, 0, z, 0], [b, 1, z, 0], [a, 1, z, 0]]);
    faces.push([[a, 1, 0.5, 1], [b, 1, 0.5, 1], [b, 1, -0.5, 1], [a, 1, -0.5, 1]], [[a, 0, 0.5, 2], [b, 0, 0.5, 2], [b, 0, -0.5, 2], [a, 0, -0.5, 2]]);
  }
  return faces;
}
/** A house a few dabs high: eight corners of wall, a lid with four more on the eaves and four on the ridge. */
function speck(): BufferGeometry {
  const at = [[-0.5, 0, 0.5], [0.5, 0, 0.5], [0.5, 0, -0.5], [-0.5, 0, -0.5], [-0.5, 1, 0.5], [0.5, 1, 0.5], [0.5, 1, -0.5], [-0.5, 1, -0.5], [-1, 0, 1], [1, 0, 1], [1, 0, -1], [-1, 0, -1], [-1, 9, 1], [1, 9, 1], [1, 9, -1], [-1, 9, -1]];
  const index: number[] = [];
  for (const o of [0, 8]) for (let i = 0; i < 4; i++) { const a = o + i, b = o + ((i + 1) % 4); index.push(a, b, b + 4, a, b + 4, a + 4); }
  index.push(12, 13, 14, 12, 14, 15);
  const g = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(at.flat()), 3));
  g.setAttribute('part', new BufferAttribute(new Float32Array(at.map((_, i) => (i < 8 ? 0 : 2))), 1)).setIndex(index);
  return g;
}

/** The kinds of piece, each with a coat of its own, and its shapes from the nearest to the farthest. */
export const MASS = 0, BIT = 1, ROUND = 2, PLATE = 3;
const KIT: BufferGeometry[][] = [
  [shape([...box(false, false), ...roof(true)]), shape([...box(false, false), ...roof(false)]), speck()],
  [shape(box(true, true))],
  [shape(lathe(16, 1)), shape(lathe(8, 2))],
  [shape(plate())],
];

/** Pieces of one kind in one square: its shapes, all on the same numbers, the plainest once more to cast with, and how far off each piece is still seen, the longest first. */
export interface Heap { shapes: InstancedBufferGeometry[]; shade: InstancedBufferGeometry; stays: Float32Array }
const STRIDE = 17, MOST = 6000;

/** Pieces of a square, collected in any order. */
export class Pile {
  count = 0;
  private readonly kind: number;
  private readonly rows = new Float32Array(MOST * STRIDE);
  constructor(kind: number) { this.kind = kind; }

  /** Colours are 0xrrggbb, each with a small number of its own. `stay` is how far off it is seen, `foot` how much of the wall is footing. */
  add(x: number, y: number, z: number, turn: number, w: number, h: number, d: number, rise: number, wall: number, look: number, top: number, cover: number, trim: number, marks: number, stay: number, seed: number, foot: number): void {
    if (this.count >= MOST) return;
    let o = this.count++ * STRIDE;
    const s = this.rows;
    s[o++] = x; s[o++] = y; s[o++] = z; s[o++] = turn; s[o++] = w; s[o++] = h; s[o++] = d; s[o++] = rise;
    s[o++] = wall; s[o++] = look; s[o++] = top; s[o++] = cover; s[o++] = trim; s[o++] = marks; s[o++] = stay; s[o++] = seed; s[o] = foot;
  }

  finish(): Heap | null {
    const n = this.count, s = this.rows;
    this.count = 0;
    if (!n) return null;
    // One number each: how long it stays seen, then its place in the pile.
    const keys = new Float64Array(n), stays = new Float32Array(n);
    for (let i = 0; i < n; i++) keys[i] = (16383 - Math.min(Math.floor(s[i * STRIDE + 14]!), 16383)) * 8192 + i;
    keys.sort();
    const at = new Float32Array(n * 4), size = new Float32Array(n * 4), wall = new Uint8Array(n * 4), top = new Uint8Array(n * 4), trim = new Uint8Array(n * 4), more = new Float32Array(n * 3);
    const colour = (to: Uint8Array, i: number, rgb: number, w: number): void => { to[i] = rgb >> 16; to[i + 1] = (rgb >> 8) & 255; to[i + 2] = rgb & 255; to[i + 3] = w; };
    for (let i = 0; i < n; i++) {
      const o = (keys[i]! % 8192) * STRIDE;
      for (let k = 0; k < 4; k++) { at[i * 4 + k] = s[o + k]!; size[i * 4 + k] = s[o + 4 + k]!; }
      colour(wall, i * 4, s[o + 8]!, s[o + 9]!); colour(top, i * 4, s[o + 10]!, s[o + 11]!); colour(trim, i * 4, s[o + 12]!, s[o + 13]!);
      more[i * 3] = stays[i] = s[o + 14]!; more[i * 3 + 1] = s[o + 15]!; more[i * 3 + 2] = s[o + 16]!;
    }
    const own = { iAt: new InstancedBufferAttribute(at, 4), iSize: new InstancedBufferAttribute(size, 4), iWall: new InstancedBufferAttribute(wall, 4, true), iTop: new InstancedBufferAttribute(top, 4, true), iTrim: new InstancedBufferAttribute(trim, 4, true), iMore: new InstancedBufferAttribute(more, 3) };
    const kinds = KIT[this.kind]!, dress = (base: BufferGeometry): InstancedBufferGeometry => {
      const g = new InstancedBufferGeometry();
      for (const name of ['position', 'part']) g.setAttribute(name, base.getAttribute(name));
      for (const [name, a] of Object.entries(own)) g.setAttribute(name, a);
      g.setIndex(base.index);
      g.instanceCount = n;
      return g;
    };
    return { stays, shapes: kinds.map(dress), shade: dress(kinds[kinds.length - 1]!) };
  }
}
export const piles = [MASS, BIT, ROUND, PLATE].map(kind => new Pile(kind));

/** How many of a heap are still up when its nearest edge is `far` away. */
export function standing(stays: Float32Array, far: number): number {
  let a = 0, b = stays.length;
  while (a < b) { const m = (a + b) >> 1; if (stays[m]! > far) a = m + 1; else b = m; }
  return a;
}

/** Lets go of a heap without throwing away the shapes every heap shares. */
export function scrap(heap: Heap): void {
  for (const g of [...heap.shapes, heap.shade]) { g.deleteAttribute('position'); g.deleteAttribute('part'); g.setIndex(null); g.dispose(); }
}
