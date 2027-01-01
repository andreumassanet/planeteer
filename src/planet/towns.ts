/** Towns: where the survey says the ground is built on, streets are laid out and houses stand along them. */
import { BufferAttribute, BufferGeometry, Group, type Material, Mesh, Points, type PerspectiveCamera } from 'three';
import type { Atlas } from './atlas.ts';
import { pick, Put, yard } from './build.ts';
import { cast, clamp, mix, roll } from './chance.ts';
import { across, latOf, lonOf, scaleAt, wrap } from './chart.ts';
import { type Chunk, Chunks } from './chunks.ts';
import { station, stadium } from './civics.ts';
import { type Heap, LIT, MASS, piles, ROUND, scrap, standing } from './kit.ts';
import { coats, lampMaterial, shades } from './kit-paint.ts';
import type { Layers } from './layers.ts';
import type { Verge } from './planting.ts';
import { avenue, coreAt, createQuarters, DISTRICT, type District, green, nearOf, reached, strides, SURVEY, tallAt } from './quarters.ts';
import { bridge, farmyard, lamp, market, park, pier, quay, rampOf } from './scenes.ts';
import { filler, tower } from './skylines.ts';
import { type Home, raise, type Style } from './styles.ts';
import { shared } from '../render/glsl.ts';

/** Units: how far squares reach, how far small things do, and how far a house and a tower are seen. */
const REACH = 5000, CLOSE = 520, HOUSE_SEEN = 2900, TOWER_SEEN = 5600;
/** Where a house stops casting, and where the shapes give way to simpler ones. */
const CASTS = 600, SHAPES = [240, 950];
const FARM = 128, TOPS = 24, LATTICE = 64;
const LAWNS = [0x8bb05a, 0x7fa653, 0x7da152];

/** A square of town: the bulk of it, or its small things. */
interface Block {
  chunk: Chunk<Block>; fine: boolean; grade: number; /** The layer it stands on; -1 until it is laid. */ laid: number; grown: number; group: Group;
  heaps: (Heap | null)[]; views: (Mesh | null)[]; /** The walls near by once more, in depth alone, so that what they hide is never painted. */ first: Mesh | null; casts: (Mesh | null)[]; lamps: Points | null; tops: Float32Array;
}

export interface Towns {
  group: Group;
  /** Everything a town is painted with, built or not. */
  paints: Material[];
  /** `spare` builds with all there is, behind a curtain, and nothing is seen to grow. */
  update(x: number, z: number, camera: PerspectiveCamera, dt: number, spare: boolean): void;
  /** Units round the eye within which everything stands. */
  stands(): number;
  /** Units the tallest roof thereabouts stands over the ground. */
  top(x: number, z: number): number;
  /** Moves a tree to the side of the street or into the park where it was sown; 0 where it has no place. */
  verge: Verge;
  /** Whether a house stands there, or will: no place for a tree. */
  built(x: number, z: number): boolean;
}

export function createTowns(layers: Layers, atlas: Atlas, taken: (x: number, z: number) => boolean): Towns {
  const group = new Group(), materials = coats(), darks = shades(), lampPaint = lampMaterial(), { known, district, verge } = createQuarters(layers, atlas), ground = new Float32Array(6), put = new Put();
  const waiting = new Set<Block>();
  let size = 0, job: { block: Block; work: Generator<void, void> } | null = null, lastX = 0, lastZ = 0, rush = true;

  /** Lays out one square, a little at a time. Everything in it is reckoned in map units from its corner, so it is the same whoever comes. */
  function* lay(block: Block): Generator<void, void> {
    const { chunk, fine } = block, { x: X, z: Z, size: side, scale } = chunk, l = fine ? Math.max(whole.live.get(`${Math.floor(X / size)}:${Math.floor(Z / size)}`)?.held?.laid ?? 0, 0) : Math.min(chunk.grade, SURVEY), small = l < SURVEY, midX = X + side / 2, midZ = Z + side / 2;
    const { places, spots } = known(latOf(midZ), lonOf(midX)), nearPlaces = nearOf(places, X, Z, side * scale * 1.5, scale), nearSpots = nearOf(spots, X, Z, side * scale * 1.5, scale);
    const lamps: number[] = [], tops = block.tops.fill(0), seen = Math.min(HOUSE_SEEN, 4200 * scale), cell = side / TOPS;
    let low = 1e9, high = 0;
    for (const pile of piles) pile.count = 0;
    put.fine = fine;
    const sample = (x: number, z: number): boolean => layers.sample(l, X + x, Z + z, ground);
    /** Lowest ground under a footprint, and into `drop` how much it falls; below zero if any of it is wet. */
    let drop = 0;
    const footing = (x: number, z: number, wide: number, deep: number, c: number, s: number, dry = true): number => {
      let least = 1e9, most = -1e9;
      for (let k = 0; k < 4; k++) {
        const u = (k & 1 ? wide : -wide) / 2 / scale, v = (k & 2 ? deep : -deep) / 2 / scale;
        if (!sample(x + u * c - v * s, z + u * s + v * c) || (dry && (ground[4]! > 0.42 || ground[1]! < 0.8))) return -1;
        least = Math.min(least, ground[0]!); most = Math.max(most, ground[0]!);
      }
      drop = most - least;
      return least;
    };
    const crown = (x: number, z: number, wide: number): void => {
      if (fine) return;
      const r = wide / 2 / scale;
      for (let j = Math.max(Math.floor((z - r) / cell), 0); j <= Math.min(Math.floor((z + r) / cell), TOPS - 1); j++) for (let i = Math.max(Math.floor((x - r) / cell), 0); i <= Math.min(Math.floor((x + r) / cell), TOPS - 1); i++) tops[j * TOPS + i] = Math.max(tops[j * TOPS + i]!, put.high);
      low = Math.min(low, put.y); high = Math.max(high, put.high);
    };
    /** Stands the builder on a plot: its street floor a step over the highest ground under it. */
    const stand = (x: number, z: number, base: number, turn: number, stay: number): Put => put.at(x * scale, base - 0.6, z * scale, turn, drop + 0.85, stay, roll());
    const light = (x: number, z: number, y: number, post = true): void => { lamps.push(x * scale, y + 3.4, z * scale); if (fine && post) { put.at(x * scale, y, z * scale, 0, 0, 0, 0.5); put.near = true; lamp(put, 0, 0); } };
    const house = (style: Style, taste: number, x: number, z: number, turn: number, core: number, wide: number, deep: number, base: number, end: number, loose: number, home?: Home): void => {
      if (!home) {
        // Only the very middle builds as a city does.
        const city = clamp((core - 0.3) / 0.5) ** 1.2;
        let sum = 0, i = 0;
        for (const h of style.homes) sum += mix(h.odds[0], h.odds[1], city);
        for (let v = roll() * sum; i < style.homes.length - 1 && (v -= mix(style.homes[i]!.odds[0], style.homes[i]!.odds[1], city)) > 0;) i++;
        home = style.homes[i]!;
      }
      const c = Math.cos(turn), s = Math.sin(turn), joined = style.apart < 0.05 && core > 0.16, back = (deep * (1 - home.deep) * (loose > 0.3 ? 0.1 : 0.5) - 0.1) / scale, fall = drop, stay = seen * (0.5 + 0.5 * roll()), seed = roll();
      if (fine) {
        // The plot first: a pavement in town, a garden in a village, held up by a wall where the land falls.
        const town = clamp((core - 0.2) * 5) > seed, w = wide + (town ? 0 : -0.4), d = deep + (town ? style.street * 0.36 : 0), low_ = footing(x, z, w, d, c, -s, false);
        if (low_ > -1 && drop < 5) {
          put.at(x * scale, low_ - 0.6, z * scale, turn, base + fall - low_ + 0.85, 0, seed); put.near = true;
          if (town) put.bit(0, 0, 0, w, 0.02, d, style.pave[0], 7, style.pave[1], 420);
          else yard(put, style.yard, w, d, { w: wide * home.wide * 0.9, d: deep * home.deep, h: 0, rise: 0, roof: 0, coat: { wall: 0, look: 0, top: 0, cover: 0, trim: 0, marks: 0 }, core, end }, roll);
        }
        cast(Math.floor(seed * 1e9), 3);
      } else cast(Math.floor(seed * 1e9), 3);
      put.at((x + s * back) * scale, base - 0.6, (z + c * back) * scale, turn, fall + 0.85, stay * (home.floors[1] > 4 ? 1.25 : 1), seed);
      const bulk = raise(put, style, home, wide, deep, core, taste, end, joined, roll);
      crown(x, z, Math.max(bulk.w, bulk.d));
    };

    // Core and skyline on a lattice, which is the chart's and not the square's.
    const gx = Math.floor(X / LATTICE), gz = Math.floor(Z / LATTICE), over = Math.floor((X + side) / LATTICE) - gx + 2, cores = new Float32Array(over * over), talls = new Float32Array(over * over);
    for (let j = 0; j < over; j++) for (let i = 0; i < over; i++) { const x = (gx + i) * LATTICE - X, z = (gz + j) * LATTICE - Z; cores[j * over + i] = coreAt(x, z, nearPlaces); talls[j * over + i] = tallAt(x, z, nearSpots); }
    const between = (grid: Float32Array, x: number, z: number): number => {
      const u = clamp((X + x) / LATTICE - gx, 0, over - 1.001), v = clamp((Z + z) / LATTICE - gz, 0, over - 1.001), i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, o = j * over + i;
      return (grid[o]! * (1 - f) + grid[o + 1]! * f) * (1 - g) + (grid[o + over]! * (1 - f) + grid[o + over + 1]! * f) * g;
    };
    // Where water meets a town: is there any at all in this square?
    let wet = 0, dry = 0;
    if (small) for (let j = 0; j <= 10; j++) for (let i = 0; i <= 10; i++) if (sample((i / 10) * side, (j / 10) * side)) { if (ground[1]! < 1 || ground[4]! > 0.42) wet++; else if (ground[2]! > 0.35) dry++; }
    yield;

    const list: { d: District; x: number; z: number }[] = [];
    for (let j = Math.floor(Z / DISTRICT) - 1; j <= Math.floor((Z + side) / DISTRICT) + 1; j++) for (let i = Math.floor(X / DISTRICT) - 1; i <= Math.floor((X + side) / DISTRICT) + 1; i++) {
      const d = district(i, j);
      list.push({ d, x: across(d.x, X), z: d.z - Z });
    }
    let count = 0;
    for (const { d, x: hx, z: hz } of list) {
      const out = Math.hypot(Math.max(-hx, 0, hx - side), Math.max(-hz, 0, hz - side));
      if (out > DISTRICT * 1.2) continue;
      const { style, downtown } = d, own = scaleAt(d.z), c = Math.cos(d.turn), s = Math.sin(d.turn);
      if (!small && !downtown && !d.civic) continue;
      if (d.civic && hx >= 0 && hz >= 0 && hx < side && hz < side && !taken(d.x, d.z)) {
        const back = d.heart === 'square' ? d.clear * 0.24 / scale : 0, bx = hx + s * back, bz = hz - c * back, wide = d.heart === 'stadium' ? 54 : 24 * d.civic, deep = d.heart === 'stadium' ? 44 : d.heart === 'station' ? 50 : 30 * d.civic;
        const floor = d.heart === 'square' ? footing(hx, hz, d.clear * 1.4, d.clear * 1.4, c, s, false) : -1, fall = drop, base = footing(bx, bz, wide, deep, c, s);
        if (base > 0.3 && drop < 10) {
          const tilt = drop, level = base + tilt;
          cast(d.key, 78);
          if (fine && floor > 0.3 && fall < 9) { put.at(hx * scale, floor - 0.6, hz * scale, -d.turn, Math.max(level - floor, 0) + 0.85, 0, roll()); market(put, style, d.clear, d.civic > 1.1, roll); }
          for (const a of [0.8, 2.4, 3.9, 5.5]) light(hx + (Math.cos(a) * d.clear * 0.72) / scale, hz + (Math.sin(a) * d.clear * 0.72) / scale, level + 0.25);
          cast(d.key, 77); drop = tilt;
          stand(bx, bz, base, -d.turn, d.civic > 0.9 ? 4400 : 3200);
          put.size = d.heart === 'square' ? d.civic : 1; put.lit = LIT;
          (d.heart === 'station' ? station : d.heart === 'stadium' ? stadium : pick(style.civics, roll()))(put, style, roll);
          crown(bx, bz, 26 * d.civic);
        }
        yield;
      }
      if (!small && !downtown) continue;
      const { wide, deep, row, street } = d, { along, back, sweep } = strides(d);
      const rivals = list.filter(o => o.d !== d && Math.hypot(o.x - hx, o.z - hz) < DISTRICT * 2.6).map(o => ({ x: o.x, z: o.z, half: 0.5 / Math.max(Math.hypot(o.x - hx, o.z - hz), 1) }));
      /** Map units to the edge of the quarter: the nearest heart owns the ground, and between two quarters runs an avenue. */
      const inside = (px: number, pz: number): number => {
        const mine = (px - hx) ** 2 + (pz - hz) ** 2;
        let edge = 1e9;
        for (const o of rivals) { const a = px - o.x, b = pz - o.z, gap = (a * a + b * b - mine) * o.half; if (gap < edge) edge = gap; if (edge < 0) break; }
        return edge;
      };
      // The part of the quarter's own plan that can fall in this square.
      let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
      for (let k = 0; k < 4; k++) { const px = ((k & 1 ? side : 0) - hx) * own, pz = ((k & 2 ? side : 0) - hz) * own, u = px * c + pz * s, v = pz * c - px * s; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
      const most = DISTRICT * 1.3 * own;
      u0 = Math.max(u0, -most); u1 = Math.min(u1, most); v0 = Math.max(v0, -most); v1 = Math.min(v1, most);
      const on = (u: number, v: number): [number, number] => [hx + (u * c - v * s) / own, hz + (u * s + v * c) / own];

      // Where a street comes to a river it goes over it.
      if (wet > 1 && dry > 2 && d.core > 0.05) for (const across_ of [false, true]) {
        const each = across_ ? along * 2 : sweep, from = across_ ? u0 : v0, to = across_ ? u1 : v1, start = (across_ ? v0 : u0) - 70, stop = (across_ ? v1 : u1) + 70;
        for (let m = Math.ceil(from / each); m <= to / each; m++) {
          let bank = NaN, bankY = 0, water = 0;
          for (let t = start; t <= stop; t += 4) {
            const [px, pz] = across_ ? on(m * each, t) : on(t, m * each);
            if (!sample(px, pz)) { bank = NaN; continue; }
            const h = ground[0]!;
            if (ground[4]! > 0.4 && ground[1]! > 2) { water = h; continue; }
            const long = t - bank;
            if (long > 7 && long < 72 && ground[2]! > 0.25 && Math.abs(h - bankY) < 5) {
              const mid = (t + bank) / 2, [qx, qz] = across_ ? on(m * each, mid) : on(mid, m * each), far = across_ ? on(m * each, bank) : on(bank, m * each);
              if (qx >= 0 && qz >= 0 && qx < side && qz < side && inside(px, pz) > 0 && inside(far[0], far[1]) > 0 && !taken(wrap(X + qx), Z + qz)) {
                const y = Math.max(h, bankY, water + 1.8) + 0.3, falls: [number, number] = [y - bankY, y - h];
                // A ramp that would end in the water is no way over it.
                const foot = (at: number, fall: number, way: number): boolean => { const [fx, fz] = across_ ? on(m * each, at + way * (3.5 + rampOf(fall))) : on(at + way * (3.5 + rampOf(fall)), m * each); return !sample(fx, fz) || ground[4]! < 0.4 || ground[1]! < 2; };
                if (!foot(bank, falls[0], -1) || !foot(t, falls[1], 1)) { bank = t; bankY = h; continue; }
                put.at(qx * scale, y, qz * scale, across_ ? -d.turn - Math.PI / 2 : -d.turn, 0, 2400, 0.5);
                bridge(put, style, long + 2, across_ ? 5 : 6.4, y - water, falls);
                low = Math.min(low, water); high = Math.max(high, y + 3);
              }
            }
            bank = t; bankY = h;
          }
          if (++count % 3 === 0) yield;
        }
      }

      for (let k = Math.floor(v0 / sweep) * 3; k < Math.floor(v1 / sweep) * 3 + 3; k++) for (let face = 0; face < 2; face++) for (let b = Math.floor(u0 / along); b <= Math.floor(u1 / along); b++) for (let n = 0, open = green(d, b, Math.floor(k / 3)); n < row; n++) {
        const lane = ((k % 3) + 3) % 3, [px, pz] = on(b * along + street / 2 + (n + 0.5) * wide, Math.floor(k / 3) * sweep + lane * back + street / 2 + (face + 0.5) * deep);
        if (px < 0 || pz < 0 || px >= side || pz >= side) continue;
        if (Math.hypot(px - hx, pz - hz) * own < d.clear + 3) continue;
        const edge = inside(px, pz);
        if (edge * own < avenue(d.core, downtown)) continue;
        if (++count % 10 === 0) yield;
        cast(d.key, k * 2 + face, b * row + n);
        const core = between(cores, px, pz), luck = roll(), dice = roll(), tall = between(talls, px, pz), rises = tall > 14 && dice < (downtown ? 0.3 + 0.62 * clamp(tall / 80) : 0.16);
        if (!small && !rises) continue;
        if (!sample(px, pz) || ground[2]! < 0.42 || ground[1]! < (ground[2]! > 0.7 ? 4.6 : 6) || ground[4]! > 0.3) continue;
        const lived = ground[2]!, bank = ground[1]!;
        if (open) {
          // Lawns, a sandy walk through the middle, a pond, beds and a bandstand.
          const edges = n === 0 || n === row - 1 ? street / 2 : 0, base = footing(px, pz, wide + edges, deep, c, s);
          if (base < 0.3 || drop > 4 || taken(wrap(X + px), Z + pz)) continue;
          const kind = n === row >> 1 ? 1 : n === (row >> 1) - 2 && lane === 1 && !face && row > 5 ? 2 : n === 1 && lane === 0 && face ? 4 : dice < 0.24 ? 3 : 0;
          stand(px, pz, base, -d.turn, seen * 1.5);
          park(put, wide + edges, deep + street / 2, kind, LAWNS[Math.floor(d.taste * 7 + b * 3 + (k >> 1) + n * 0.4) % 2 & 1]!, roll);
          low = Math.min(low, base); high = Math.max(high, base + drop + 6);
          if (kind === 1 && !face) light(px, pz, base + drop + 0.25);
          continue;
        }
        const loose = clamp((0.34 - core) / 0.3) * (1 - style.grid * 0.6);
        if (luck > 0.98 - loose * 0.34 - clamp((0.75 - lived) / 0.33) * 0.4) continue;
        if (taken(wrap(X + px), Z + pz)) continue;
        let turn = -d.turn + (face ? 0 : Math.PI), x = px, z = pz;
        if (loose > 0 && !rises) { x += (roll() - 0.5) * loose * 5 / scale; z += (roll() - 0.5) * loose * 5 / scale; turn += (roll() - 0.5) * loose * 0.7; }
        const base = footing(x, z, wide * 0.9, deep * 0.9, Math.cos(turn), -Math.sin(turn));
        if (base < 0.3 || drop > (rises ? 15 : 6.2)) continue;
        if (dice > 0.5 || (downtown && dice > 0.3)) { const o = (deep / 2 + street * 0.35) / scale, fall = drop; light(x + Math.sin(turn) * o, z + Math.cos(turn) * o, base + drop / 2, core > 0.12); drop = fall; }
        if (rises) {
          tallAt(px, pz, nearSpots);
          const { manner } = reached, h = Math.max(tall * (0.4 + 0.72 * roll() ** 1.7), 16), lean = h > 60 ? 0.94 : 0.84;
          stand(x, z, base, turn, Math.min(TOWER_SEEN, 2600 + h * 34));
          tower(put, Math.min(wide, 19) * lean, Math.min(deep, 18.5) * lean, h, manner, roll);
          crown(x, z, wide);
        } else if (downtown) {
          stand(x, z, base, turn, seen * (0.8 + roll() * 0.4));
          filler(put, wide * 0.96, deep * 0.94, 9 + roll() * 9 + tall * 0.08, style.walls, roll);
          crown(x, z, wide);
        } else house(style, d.taste, x, z, turn, Math.max(core, bank < 34 ? core * 1.3 : 0), wide, deep, base, n === 0 ? (face ? -1 : 1) : n === row - 1 ? (face ? 1 : -1) : 0, loose);
      }
    }

    // The water's edge: the line where the ground gives out, cell by cell, with a quay along it.
    if (fine && wet > 1 && dry > 1) {
      const piers: [number, number][] = [];
      const cells = Math.max(Math.round((side * scale) / 9), 4), step = side / cells, field = new Float32Array((cells + 1) ** 2);
      for (let j = 0; j <= cells; j++) for (let i = 0; i <= cells; i++) field[j * (cells + 1) + i] = sample(i * step, j * step) ? Math.min(ground[1]! - 1.4, (0.4 - ground[4]!) * 12) : 9;
      yield;
      for (let j = 0; j < cells; j++) for (let i = 0; i < cells; i++) {
        const o = j * (cells + 1) + i, f = [field[o]!, field[o + 1]!, field[o + cells + 2]!, field[o + cells + 1]!], cut: [number, number][] = [];
        for (let e = 0; e < 4; e++) { const a = f[e]!, b = f[(e + 1) % 4]!; if (a < 0 !== b < 0) { const t = a / (a - b), [ax, az] = [[0, 0], [1, 0], [1, 1], [0, 1]][e]!, [bx, bz] = [[1, 0], [1, 1], [0, 1], [0, 0]][e]!; cut.push([(i + ax! + (bx! - ax!) * t) * step, (j + az! + (bz! - az!) * t) * step]); } }
        if (cut.length !== 2) continue;
        const [[ax, az], [bx, bz]] = cut as [[number, number], [number, number]], long = Math.hypot(bx - ax, bz - az) * scale, mx = (ax + bx) / 2, mz = (az + bz) / 2;
        if (long < 0.6) continue;
        // Which way the water lies.
        let turn = Math.atan2(-(bz - az), bx - ax), nx = Math.sin(turn), nz = Math.cos(turn);
        if (!sample(mx + (nx * 3) / scale, mz + (nz * 3) / scale)) continue;
        if (Math.min(ground[1]! - 1.4, (0.4 - ground[4]!) * 12) > 0) { turn += Math.PI; nx = -nx; nz = -nz; }
        const core = between(cores, mx, mz), level = ground[4]! > 0.3 ? ground[0]! : 0;
        if (!sample(mx - (nx * 5) / scale, mz - (nz * 5) / scale) || ground[2]! < 0.3 || taken(wrap(X + mx), Z + mz)) continue;
        const bankY = Math.max(ground[0]!, level + 0.9), { style } = district(Math.floor((X + mx) / DISTRICT), Math.floor((Z + mz) / DISTRICT));
        cast(Math.round((X + mx) * 2), Math.round((Z + mz) * 2), 41);
        const jetty = roll() < (core > 0.1 ? 0.13 : 0.05), post = roll() < 0.34;
        if (core > 0.12 && bankY - level < 5) {
          put.at((mx - (nx * 2) / scale) * scale, level - 2.4, (mz - (nz * 2) / scale) * scale, turn, bankY - level + 2.75, 0, roll());
          quay(put, style, long + 1.4, turn, post);
          if (post) lamps.push((mx - nx / scale) * scale, bankY + 3.7, (mz - nz / scale) * scale);
        }
        if (jetty) {
          const reach = 15 + roll() * 16, line = [0, 0.5, 1].map((t): [number, number] => [mx + (nx * reach * t) / scale, mz + (nz * reach * t) / scale]), room = 9 / scale;
          // Room for a hull between any two, and none reaches into the next square, which knows nothing of it.
          const free = line.every(([a, b]) => a > room && b > room && a < side - room && b < side - room && !taken(wrap(X + a), Z + b) && piers.every(([u, v]) => Math.hypot(a - u, b - v) * scale > 26));
          if (free && sample(mx + (nx * (reach + 8)) / scale, mz + (nz * (reach + 8)) / scale) && (ground[1]! < -4 || ground[4]! > 0.8)) { put.at(mx * scale, level + 0.7, mz * scale, turn, 0, 0, roll()); pier(put, reach, core > 0.45, roll); piers.push(...line); }
        }
        if (++count % 6 === 0) yield;
      }
    }

    // Farms, alone among their fields.
    if (small) for (let j = Math.floor(Z / FARM); j < (Z + side) / FARM; j++) for (let i = Math.floor(X / FARM); i < (X + side) / FARM; i++) {
      cast(i, j, 31);
      if (roll() > 0.17) continue;
      const x = (i + 0.2 + roll() * 0.6) * FARM - X, z = (j + 0.2 + roll() * 0.6) * FARM - Z;
      if (x < 0 || z < 0 || x >= side || z >= side || !sample(x, z) || ground[3]! < 0.55 || ground[2]! > 0.2 || ground[1]! < 16 || taken(wrap(X + x), Z + z)) continue;
      const { style } = district(Math.floor((X + x) / DISTRICT), Math.floor((Z + z) / DISTRICT)), turn = roll() * 6.28, c = Math.cos(turn), s = Math.sin(turn);
      const around = footing(x, z, 44, 30, c, -s), wideFall = drop, base = footing(x, z, 12, 12, c, -s);
      if (base < 0.3 || drop > 6) continue;
      const [w, d] = [Math.max(style.plot[0], 11), Math.max(style.plot[1], 11)];
      house(style, roll(), x, z, turn, 0, w, d, base, 0, 1, style.homes[0]!);
      light(x + (s * 9) / scale, z + (c * 9) / scale, base + drop + 0.2, false);
      if (around > 0.3 && wideFall < 5) { put.at(x * scale, around - 0.6, z * scale, turn, base + drop - around + 0.75, seen * 0.9, roll()); farmyard(put, style, roll); crown(x, z, 36); }
      yield;
    }
    yield;
    const heaps: (Heap | null)[] = [];
    for (const pile of piles) { heaps.push(pile.finish()); yield; }
    chunk.low = Math.min(low, high); chunk.high = high; block.laid = l;
    show(block, heaps, lamps);
    // Small things stand on what is under them: they are laid again on the ground the square has now.
    if (!fine) for (const c of close.live.values()) if (c.held && c.held.laid >= 0 && c.held.laid !== l && Math.floor(c.x / size) === Math.floor(X / size) && Math.floor(c.z / size) === Math.floor(Z / size)) waiting.add(c.held);
  }

  function strip(block: Block): void {
    for (const h of block.heaps) if (h) scrap(h);
    block.lamps?.geometry.dispose();
    block.group.clear(); block.heaps = []; block.views = []; block.casts = []; block.first = block.lamps = null;
  }
  function show(block: Block, heaps: (Heap | null)[], lamps: number[]): void {
    strip(block);
    // Layers: 1 is seen and casts nothing, 2 casts and is not seen.
    const mesh = (heap: Heap | null, kind: number, layer: number, coat = (layer === 2 ? darks : materials)[kind]!): Mesh | null => {
      if (!heap) return null;
      const m = new Mesh(layer === 2 ? heap.shade : heap.shapes[0]!, coat);
      m.frustumCulled = false; m.matrixAutoUpdate = false; m.layers.set(layer);
      // Painted before the land: what a house hides is never painted at all.
      m.renderOrder = -5;
      block.group.add(m);
      return m;
    };
    block.heaps = heaps; block.views = heaps.map((h, k) => mesh(h, k, 1)); block.casts = heaps.map((h, k) => mesh(h, k, 2));
    block.first = block.fine ? null : mesh(heaps[MASS]!, MASS, 1, darks[MASS]!); if (block.first) block.first.renderOrder = -6;
    if (!block.fine && lamps.length) {
      block.lamps = new Points(new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(lamps), 3)), lampPaint);
      block.lamps.frustumCulled = false; block.lamps.layers.set(1); block.lamps.renderOrder = 5; block.group.add(block.lamps);
    }
  }

  const growth = (fine: boolean, side: number, reach: number): Chunks<Block> => new Chunks<Block>(layers, {
    side, reach,
    make(chunk) {
      const block: Block = { chunk, fine, grade: chunk.grade, laid: -1, grown: 0, group: new Group(), heaps: [], views: [], casts: [], first: null, lamps: null, tops: new Float32Array(fine ? 0 : TOPS * TOPS) };
      waiting.add(block);
      return block;
    },
    // Only finer ground is worth building again on; small things follow what they stand by.
    reseat(block, chunk) { if (!fine && chunk.grade < block.grade) { block.grade = chunk.grade; waiting.add(block); } },
    drop(block) { strip(block); block.group.removeFromParent(); waiting.delete(block); if (job?.block === block) job = null; },
  });
  const whole = growth(false, 380, REACH), close = growth(true, 190, CLOSE);

  /** The square to lay next: the nearest, but no small things before the houses they belong to. */
  function next(): Block | null {
    let best: Block | null = null, least = 1e9;
    for (const b of waiting) {
      if (b.fine && !((whole.live.get(`${Math.floor(b.chunk.x / size)}:${Math.floor(b.chunk.z / size)}`)?.held?.laid ?? -1) >= 0)) continue;
      const far = b.chunk.far * (b.fine ? 1.6 : 1) + (b.chunk.seen ? 0 : 700);
      if (far < least) { least = far; best = b; }
    }
    return best;
  }
  /** The tallest roof over the sea round a point, 0 where nothing stands. */
  function roofAt(x: number, z: number, reach: number): number {
    if (!size) return 0;
    let most = 0;
    const cell = size / TOPS, i = Math.floor(wrap(x) / cell), j = Math.floor(z / cell);
    for (let b = -reach; b <= reach; b++) for (let a = -reach; a <= reach; a++) {
      const u = i + a, v = j + b, held = whole.live.get(`${Math.floor(u / TOPS)}:${Math.floor(v / TOPS)}`)?.held;
      if (held) most = Math.max(most, held.tops[(((v % TOPS) + TOPS) % TOPS) * TOPS + (((u % TOPS) + TOPS) % TOPS)]!);
    }
    return most;
  }

  function place(block: Block, now: number, dt: number, night: boolean): void {
    const { chunk, group: g, heaps, views, casts, lamps } = block, k = now / chunk.scale, near = Math.max(chunk.far - chunk.size * now * 0.72, 0), shades = near < (block.fine ? 170 : CASTS);
    if (block.laid >= 0) block.grown = Math.min(1, block.grown + dt / (block.fine ? 0.6 : 1.1));
    // Out of sight it is out of the scene, or every frame would go through all of them.
    if (block.laid < 0 || !(chunk.seen || shades)) { g.removeFromParent(); return; }
    if (!g.parent) group.add(g);
    g.position.copy(chunk.at); g.scale.set(k, block.grown, k);
    heaps.forEach((heap, kind) => {
      if (!heap) return;
      // What is small stops casting long before it stops being seen.
      const count = standing(heap.stays, near), dark = shades && (kind === MASS || near < 160) ? standing(heap.stays, near * 2 + 230) : 0, view = views[kind]!, rich = near < (block.fine || kind === ROUND ? (block.fine ? 90 : 240) : SHAPES[0]!);
      const shape = heap.shapes[Math.min(rich ? 0 : near < SHAPES[1]! ? 1 : 2, heap.shapes.length - 1)]!;
      view.visible = chunk.seen && count > 0; casts[kind]!.visible = dark > 0;
      view.geometry = shape; shape.instanceCount = count; heap.shade.instanceCount = dark;
    });
    if (block.first) { block.first.visible = views[MASS]!.visible && near < SHAPES[1]!; block.first.geometry = views[MASS]!.geometry; }
    if (lamps) lamps.visible = night && chunk.seen;
  }

  return {
    group, verge, paints: [...materials, ...darks, lampPaint],
    update(x, z, camera, dt, spare) {
      camera.layers.enable(1);
      lampPaint.uniforms.uTall!.value = Math.min(innerHeight * devicePixelRatio, 1100);
      const now = scaleAt(z), began = performance.now();
      // Set down somewhere else, all the time there is goes into building until the place stands.
      if (Math.hypot(across(x, lastX), z - lastZ) * now > 1500) rush = true;
      lastX = x; lastZ = z;
      whole.update(x, z, camera, spare ? 8 : 2); size = whole.size;
      close.update(x, z, camera, 2);
      const late = layers.settled() < 0.98;
      // Behind the curtain it builds with all it has; once it is up only for what is close by.
      while (performance.now() - began < (spare ? 30 : !rush ? 1.1 : late || (job ?? { block: next() }).block?.chunk.far! < 1400 ? 12 : 3)) {
        if (!job) { const block = next(); if (!block) { if (!late) rush = false; break; } waiting.delete(block); job = { block, work: lay(block) }; }
        if (job.work.next().done) job = null;
      }
      const night = shared.uNight.value > 0.25;
      for (const chunks of [whole, close]) for (const chunk of chunks.live.values()) if (chunk.held) place(chunk.held, now, spare ? 9 : dt, night);
    },
    stands() {
      let least = Math.min(whole.missing, close.missing, job?.block.chunk.far ?? Infinity);
      for (const b of waiting) least = Math.min(least, b.chunk.far);
      return least;
    },
    top(x, z) { const roof = roofAt(x, z, 1); return roof ? Math.max(roof - Math.max(layers.height(x, z), 0), 0) : 0; },
    built(x, z) { return roofAt(x, z, 0) > 0 || layers.cover(x, z).built > 0.45; },
  };
}
