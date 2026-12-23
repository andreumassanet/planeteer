/** Towns: where the survey says the ground is built on, streets are laid out and houses stand along them. */
import { BufferAttribute, BufferGeometry, Group, Mesh, Points, type PerspectiveCamera } from 'three';
import { shared } from '../render/glsl.ts';
import type { Atlas } from './atlas.ts';
import { across, kilometres, latOf, lonOf, scaleAt, wrap, xOf, zOf } from './chart.ts';
import { type Chunk, Chunks } from './chunks.ts';
import { BLANK, blocks, DRUM, FLAT, type Heap, houseMaterial, lampMaterial, LIT, PANELS, RIBBON, rounds, standing } from './houses.ts';
import type { Layers } from './layers.ts';
import type { Verge } from './planting.ts';
import { FLATS, pick, Put, SKYLINES, type Style, styleOf, tower } from './styles.ts';

/** Units: how far squares reach, how far a house and a tower are seen, and where small things are left out. */
const REACH = 5000, HOUSE_SEEN = 2900, TOWER_SEEN = 5600, FINE = 430;
/** Map units between the hearts of districts; every district has its own streets. */
const DISTRICT = 384, FARM = 128;
/** A layer present wherever anything is built: what is read there is the same for everyone. */
const SURVEY = 2;
const TOPS = 24, KM = 104.7;
/** How built up a place is changes slowly: it is reckoned on a lattice this wide. */
const LATTICE = 64;

const LAWN = 0x7da152, LAWNS = [0x8bb05a, 0x7fa653];

interface Place { x: number; z: number; thousands: number; radius: number; weight: number; iso: string }
interface Spot { x: number; z: number; radius: number; tall: number; manner: number }
interface Near<T> { of: T; x: number; z: number; scale: number }
interface District { x: number; z: number; key: number; turn: number; core: number; tall: number; manner: number; style: Style; civic: number; clear: number; taste: number; park: boolean; wide: number; deep: number; row: number; street: number }
interface Block {
  chunk: Chunk<Block>; grade: number; grown: number; group: Group;
  houses: Mesh | null; bodies: Mesh | null; lamps: Points | null; heap: Heap | null; heapRound: Heap | null; tops: Float32Array;
}

export interface Towns {
  group: Group;
  update(x: number, z: number, camera: PerspectiveCamera, dt: number): void;
  /** Units the tallest roof thereabouts stands over the ground. */
  top(x: number, z: number): number;
  /** Moves a tree to the side of the street or into the park where it was sown; 0 where it has no place. */
  verge: Verge;
  /** Whether a house stands there, or will: no place for a tree. */
  built(x: number, z: number): boolean;
}

const clamp = (v: number, a = 0, b = 1): number => Math.min(Math.max(v, a), b);
const mix = (a: number, b: number, k: number): number => a + (b - a) * k;
let state = 0;
const roll = (): number => { state = (state + 0x6d2b79f5) | 0; let t = Math.imul(state ^ (state >>> 15), 1 | state); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** A quarter mostly keeps to one colour; the rest please themselves. */
const lean = (taste: number, share: number): number => { const own = roll(); return roll() < share ? taste : own; };
const cast = (a: number, b: number, c = 0): void => { state = Math.imul(a, 73856093) ^ Math.imul(b, 19349663) ^ Math.imul(c, 83492791); roll(); };

export function createTowns(layers: Layers, atlas: Atlas, taken: (x: number, z: number) => boolean): Towns {
  const group = new Group(), material = houseMaterial(), lampPaint = lampMaterial();
  const numbers = new Map(atlas.countries.map(c => [c.iso, c.style])), ground = new Float32Array(6), put = new Put();
  const skylines: Spot[] = SKYLINES.map(([lat, lon, km, tall, manner]) => ({ x: xOf(lon), z: zOf(lat), radius: km * KM, tall, manner }));
  const degrees = new Map<string, { places: Place[]; spots: Spot[] }>(), districts = new Map<number, District>();
  const waiting = new Set<Block>();
  let size = 0, turn = false;

  /** The towns and skylines of a square degree and those round it. */
  function known(lat: number, lon: number): { places: Place[]; spots: Spot[] } {
    const key = `${Math.floor(lat)}:${Math.floor(lon)}`;
    let found = degrees.get(key);
    if (found) return found;
    found = { places: [], spots: [] };
    for (const s of skylines) if (Math.abs(latOf(s.z) - lat) < 2 && Math.abs(across(s.x, xOf(lon))) < 2 ** 16) found.spots.push(s);
    for (const t of atlas.around(lat, lon)) {
      const x = xOf(t.lon), z = zOf(t.lat), style = styleOf(t.iso, numbers.get(t.iso) ?? 0, t.lat), size = Math.log10(Math.max(t.thousands, 1));
      found.places.push({ x, z, thousands: t.thousands, iso: t.iso, radius: 45 + KM * 0.25 * Math.sqrt(t.thousands), weight: clamp(0.3 + size * 0.2 + (t.capital ? 0.08 : 0)) });
      const high = style.towers * (style.towers === 62 ? clamp((size - 1.3) / 1.8) : clamp((size - 2.4) / 1.6));
      if (high < 12 || skylines.some(s => Math.abs(s.z - z) < 4000 && kilometres(t.lat, t.lon, latOf(s.z), lonOf(s.x)) < 14)) continue;
      found.spots.push({ x, z, radius: clamp(KM * 0.045 * Math.sqrt(t.thousands), 45, 190), tall: high, manner: style.tower });
    }
    degrees.set(key, found);
    return found;
  }
  /** How much the middle of a town a point is, 0 to 1. */
  function coreAt(x: number, z: number, near: Near<Place>[]): number {
    let most = 0;
    for (const { of, x: px, z: pz, scale } of near) { const d = Math.hypot(px - x, pz - z) * scale / of.radius; if (d < 1) most = Math.max(most, of.weight * (1 - d) ** 0.8); }
    return most;
  }
  let manner = 0;
  function tallAt(x: number, z: number, near: Near<Spot>[]): number {
    let most = 0;
    for (const { of, x: px, z: pz, scale } of near) { const d = Math.hypot(px - x, pz - z) * scale / of.radius; if (d < 2.2) { const v = of.tall * Math.exp(-d * d * 0.9); if (v > most) { most = v; manner = of.manner; } } }
    return most;
  }
  const nearOf = <T extends { x: number; z: number; radius: number }>(list: T[], x: number, z: number, reach: number, scale: number): Near<T>[] => {
    const out: Near<T>[] = [];
    for (const of of list) { const dx = across(of.x, x), dz = of.z - z; if (Math.hypot(dx, dz) * scale < of.radius * 2.3 + reach) out.push({ of, x: dx, z: dz, scale }); }
    return out;
  };

  function district(i: number, j: number): District {
    const count = Math.ceil(2 ** 22 / DISTRICT), wide = ((i % count) + count) % count, key = j * count + wide, kept = districts.get(key);
    if (kept) return kept;
    cast(wide, j, 5);
    let x = (wide + 0.22 + roll() * 0.56) * DISTRICT, z = (j + 0.22 + roll() * 0.56) * DISTRICT;
    const chance = roll(), wild = roll(), tilt = roll(), { places, spots } = known(latOf(z), lonOf(x));
    // The heart of a town is the heart of its district.
    let own: Place | null = null;
    for (const p of places) if (Math.floor(p.x / DISTRICT) === wide && Math.floor(p.z / DISTRICT) === j && (!own || p.thousands > own.thousands)) own = p;
    if (own) { x = clamp(own.x, (wide + 0.12) * DISTRICT, (wide + 0.88) * DISTRICT); z = clamp(own.z, (j + 0.12) * DISTRICT, (j + 0.88) * DISTRICT); }
    const lat = latOf(z), lon = lonOf(x), scale = scaleAt(z), country = atlas.country(lat, lon);
    let iso = own?.iso ?? country?.iso ?? '';
    if (!iso || iso === '-99') { let best = 1e9; for (const p of places) { const d = Math.hypot(across(p.x, x), p.z - z); if (d < best) { best = d; iso = p.iso; } } }
    const style = styleOf(iso, numbers.get(iso) ?? country?.style ?? 0, lat);
    const core = coreAt(0, 0, nearOf(places, x, z, 0, scale)), tall = tallAt(0, 0, nearOf(spots, x, z, 0, scale));

    // Streets run along the shore, or along the slope; elsewhere the quarter shares one direction.
    const step = 40, at = (dx: number, dz: number, k: number): number => { sure = layers.sample(SURVEY, x + dx, z + dz, ground) && sure; return ground[k]!; };
    let sure = true, turn: number;
    const coast = at(0, 0, 1), high = ground[0]!, lived = ground[2]!, wet = ground[4]!;
    const cx = at(step, 0, 1) - at(-step, 0, 1), cz = at(0, step, 1) - at(0, -step, 1), hx = at(step, 0, 0) - at(-step, 0, 0), hz = at(0, step, 0) - at(0, -step, 0), steep = Math.hypot(hx, hz) / (step * 2 * scale);
    if (Math.abs(coast) < (style.grid > 0.8 ? 130 : 260) && Math.hypot(cx, cz) > step * 0.5) turn = Math.atan2(cz, cx) + Math.PI / 2;
    else if (steep > (style.grid > 0.8 ? 0.16 : 0.08)) turn = Math.atan2(hz, hx) + Math.PI / 2;
    else { cast(wide >> 3, j >> 3, 9); turn = (style === styleOf('US', 3, 0) ? 0 : roll() * Math.PI) + (wild - 0.5) * (1 - style.grid) * 2.6 + (tilt - 0.5) * 0.12 * (1 - style.grid); }
    const good = high > 0.6 && coast > 16 && wet < 0.2 && steep < 0.35 && lived > (own ? 0.12 : 0.4) && tall < 40;
    const civic = !good ? 0 : own ? (own.thousands > 150 ? 1.25 : 1) : chance < 0.34 && core > 0.04 ? 0.86 : 0;
    const downtown = tall > 20, park = !civic && sure && core > 0.2 && tall < 60 && steep < 0.12 && coast > 30 && wild < 0.05 + core * 0.09;
    const made: District = { x, z, key, turn, core, tall, manner, style, civic, park, wide: downtown ? 20.5 : style.plot[0], deep: downtown ? 20 : style.plot[1], row: downtown ? 3 : style.row, street: downtown ? 9 : style.street, clear: civic ? 20 * civic + (own ? 9 : 2) : 0, taste: tilt };
    if (sure) { if (districts.size > 9000) districts.clear(); districts.set(key, made); }
    return made;
  }

  /** Whether a block, three rows deep, was never built on. */
  const green = (d: District, b: number, sweep: number): boolean => { if (d.park) return true; if (d.core < 0.12) return false; cast(d.key, b, sweep + 991); return roll() < 0.05 + d.core * 0.07; };
  /** Half the width of the avenue round a quarter, in units. */
  const avenue = (core: number, downtown: boolean): number => downtown ? 14 : 7.5 + core * 13;

  const verge: Verge = at => {
    const i = Math.floor(at.x / DISTRICT), j = Math.floor(at.z / DISTRICT);
    let d: District | null = null, best = 1e18;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const o = district(i + a, j + b), far = across(o.x, at.x) ** 2 + (o.z - at.z) ** 2; if (far < best) { best = far; d = o; } }
    if (!d) return 0;
    const own = scaleAt(d.z), hx = across(at.x, d.x), hz = at.z - d.z, downtown = d.tall > 20, half = avenue(d.core, downtown);
    if (d.clear && Math.sqrt(best) * own < d.clear - 3) return 0;
    let edge = 1e9, nx = 0, nz = 0;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
      const o = district(i + a, j + b);
      if (o === d) continue;
      const ox = across(o.x, d.x), oz = o.z - d.z, wide = Math.max(Math.hypot(ox, oz), 1), gap = wide / 2 - (hx * ox + hz * oz) / wide;
      if (gap < edge) { edge = gap; nx = ox / wide; nz = oz / wide; }
    }
    // Two lines of trees down an avenue.
    if (edge * own < half) { const move = (half - 3.2) / own - edge; at.x = wrap(at.x - nx * move); at.z -= nz * move; return 1; }
    const c = Math.cos(d.turn), s = Math.sin(d.turn), along = d.row * d.wide + d.street, back = d.deep * 2 + d.street, sweep = back * 3 + d.street * 1.3;
    let u = (hx * c + hz * s) * own, v = (hz * c - hx * s) * own;
    const row = Math.floor(v / sweep), b = Math.floor(u / along);
    if (green(d, b, row)) return 2;
    const inside = v - row * sweep, r = inside % back, e = u - b * along, kerb = d.street / 2 - 0.6;
    if (inside < back * 3) {
      const dv = r < back / 2 ? kerb - r : back - kerb - r, du = e < along / 2 ? kerb - e : along - kerb - e;
      if (Math.abs(dv) < Math.abs(du)) v += dv; else u += du;
    }
    at.x = wrap(d.x + (u * c - v * s) / own); at.z = d.z + (u * s + v * c) / own;
    return 1;
  };

  /** Lays out one square. Everything in it is reckoned in map units from its corner, so it is the same whoever comes. */
  function lay(chunk: Chunk<Block>, block: Block): void {
    const { x: X, z: Z, size: side, scale } = chunk, l = Math.min(chunk.grade, SURVEY), small = l < SURVEY, midX = X + side / 2, midZ = Z + side / 2;
    const { places, spots } = known(latOf(midZ), lonOf(midX)), nearPlaces = nearOf(places, X, Z, side * scale * 1.5, scale), nearSpots = nearOf(spots, X, Z, side * scale * 1.5, scale);
    const lamps: number[] = [], tops = block.tops.fill(0), seen = Math.min(HOUSE_SEEN, 4200 * scale), cell = side / TOPS;
    let low = 1e9, high = 0;
    const sample = (x: number, z: number): boolean => layers.sample(l, X + x, Z + z, ground);
    /** Lowest ground under a footprint, and into `drop` how much it falls; below zero if any of it is wet. */
    let drop = 0;
    const footing = (x: number, z: number, wide: number, deep: number, c: number, s: number): number => {
      let least = 1e9, most = -1e9;
      for (let k = 0; k < 4; k++) {
        const u = (k & 1 ? wide : -wide) / 2 / scale, v = (k & 2 ? deep : -deep) / 2 / scale;
        if (!sample(x + u * c - v * s, z + u * s + v * c) || ground[4]! > 0.42) return -1;
        least = Math.min(least, ground[0]!); most = Math.max(most, ground[0]!);
      }
      drop = most - least;
      return least;
    };
    const crown = (x: number, z: number, wide: number): void => {
      const r = wide / 2 / scale;
      for (let j = Math.max(Math.floor((z - r) / cell), 0); j <= Math.min(Math.floor((z + r) / cell), TOPS - 1); j++) for (let i = Math.max(Math.floor((x - r) / cell), 0); i <= Math.min(Math.floor((x + r) / cell), TOPS - 1); i++) tops[j * TOPS + i] = Math.max(tops[j * TOPS + i]!, put.high);
      low = Math.min(low, put.y); high = Math.max(high, put.high);
    };
    const house = (style: Style, taste: number, x: number, z: number, turn: number, core: number, wide: number, deep: number, base: number, shapes = style.shapes, kind = -1): void => {
      if (kind < 0) {
        // Only the very middle builds as a city does.
        const city = clamp((core - 0.42) / 0.5) ** 1.3;
        let sum = 0;
        for (const s of shapes) sum += mix(s[0], s[1], city);
        let v = roll() * sum;
        for (kind = 0; kind < shapes.length - 1 && (v -= mix(shapes[kind]![0], shapes[kind]![1], city)) > 0;) kind++;
      }
      const [, , roof, rise, lo, hi, wf, df, across, glaze, extra, odds] = shapes[kind]!, joined = style.apart < 0.05 && core > 0.2;
      const w = joined ? wide : wide * Math.min(wf, 1.1) * (1 - style.apart * (1 - core * 0.6)) * (0.92 + roll() * 0.08), d = deep * df * (0.84 + roll() * 0.1);
      const floors = Math.round(lo + (hi - lo) * clamp(core * 1.05) * (0.45 + 0.75 * roll())), h = floors * 3 + 0.4 + roll() * 0.6, c = Math.cos(turn), s = Math.sin(turn), out = (deep - d) / 2 / scale;
      const stay = seen * (0.5 + 0.5 * roll()) * (1 + clamp((h - 9) / 30) * 0.5);
      put.at((x + s * out) * scale, base - 0.6, (z + c * out) * scale, turn, drop + 0.6, stay, roll());
      put.block(0, 0, 0, w, h, d, (across ? -w : d) * rise, pick(roof === FLAT && (glaze === PANELS || glaze === RIBBON) && roll() < 0.7 ? FLATS : style.walls, lean(taste, 0.45)), glaze, pick(roof === FLAT ? style.decks : style.roofs, lean(taste * 7.3 % 1, 0.7)), roof, pick(style.trims, roll()), roll() < odds ? extra : 0);
      crown(x, z, Math.max(w, d));
    };

    // Core and skyline on the lattice, which is the chart's and not the square's.
    const gx = Math.floor(X / LATTICE), gz = Math.floor(Z / LATTICE), over = Math.floor((X + side) / LATTICE) - gx + 2, cores = new Float32Array(over * over), talls = new Float32Array(over * over);
    for (let j = 0; j < over; j++) for (let i = 0; i < over; i++) { const x = (gx + i) * LATTICE - X, z = (gz + j) * LATTICE - Z; cores[j * over + i] = coreAt(x, z, nearPlaces); talls[j * over + i] = tallAt(x, z, nearSpots); }
    const between = (grid: Float32Array, x: number, z: number): number => {
      const u = (X + x) / LATTICE - gx, v = (Z + z) / LATTICE - gz, i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, o = j * over + i;
      return (grid[o]! * (1 - f) + grid[o + 1]! * f) * (1 - g) + (grid[o + over]! * (1 - f) + grid[o + over + 1]! * f) * g;
    };

    const list: { d: District; x: number; z: number }[] = [];
    for (let j = Math.floor(Z / DISTRICT) - 1; j <= Math.floor((Z + side) / DISTRICT) + 1; j++) for (let i = Math.floor(X / DISTRICT) - 1; i <= Math.floor((X + side) / DISTRICT) + 1; i++) {
      const d = district(i, j);
      list.push({ d, x: across(d.x, X), z: d.z - Z });
    }
    for (const { d, x: hx, z: hz } of list) {
      const out = Math.hypot(Math.max(-hx, 0, hx - side), Math.max(-hz, 0, hz - side));
      if (out > DISTRICT * 1.2) continue;
      const { style } = d, own = scaleAt(d.z), downtown = d.tall > 20, c = Math.cos(d.turn), s = Math.sin(d.turn);
      if (!small && !downtown && !d.civic) continue;
      if (d.civic && hx >= 0 && hz >= 0 && hx < side && hz < side && !taken(d.x, d.z)) {
        const base = footing(hx, hz, 22 * d.civic, 26 * d.civic, c, s);
        if (base > 0.3 && drop < 10) {
          cast(d.key, 77);
          put.at(hx * scale, base - 0.6, hz * scale, -d.turn, drop + 0.6, d.civic > 0.9 ? 4400 : 3200, roll());
          put.size = d.civic; put.lit = LIT;
          const which = pick(style.civics, roll());
          which(put, style, roll);
          crown(hx, hz, 24 * d.civic);
          for (const a of [0.8, 2.4, 3.9, 5.5]) lamps.push((hx + Math.cos(a) * 17 / scale) * scale, base + drop / 2 + 3, (hz + Math.sin(a) * 17 / scale) * scale);
        }
      }
      if (!small && !downtown) continue;
      const { wide, deep, row, street } = d, along = row * wide + street, back = deep * 2 + street, sweep = back * 3 + street * 1.3;
      const rivals = list.filter(o => o.d !== d && Math.hypot(o.x - hx, o.z - hz) < DISTRICT * 2.6).map(o => ({ x: o.x, z: o.z, half: 0.5 / Math.max(Math.hypot(o.x - hx, o.z - hz), 1) }));
      // The part of the quarter's own plan that can fall in this square.
      let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
      for (let k = 0; k < 4; k++) { const px = ((k & 1 ? side : 0) - hx) * own, pz = ((k & 2 ? side : 0) - hz) * own, u = px * c + pz * s, v = pz * c - px * s; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
      const most = DISTRICT * 1.3 * own;
      u0 = Math.max(u0, -most); u1 = Math.min(u1, most); v0 = Math.max(v0, -most); v1 = Math.min(v1, most);
      for (let k = Math.floor(v0 / sweep) * 3; k < Math.floor(v1 / sweep) * 3 + 3; k++) for (let face = 0; face < 2; face++) for (let b = Math.floor(u0 / along); b <= Math.floor(u1 / along); b++) for (let n = 0, park = green(d, b, Math.floor(k / 3)); n < row; n++) {
        let u = b * along + street / 2 + (n + 0.5) * wide, v = Math.floor(k / 3) * sweep + (((k % 3) + 3) % 3) * back + street / 2 + (face + 0.5) * deep;
        const px = hx + (u * c - v * s) / own, pz = hz + (u * s + v * c) / own;
        if (px < 0 || pz < 0 || px >= side || pz >= side) continue;
        // The nearest heart owns it; between two quarters runs an avenue.
        const mine = (px - hx) ** 2 + (pz - hz) ** 2;
        if (Math.sqrt(mine) * own < d.clear) continue;
        let edge = 1e9;
        for (const o of rivals) { const a = px - o.x, b = pz - o.z, gap = (a * a + b * b - mine) * o.half; if (gap < edge) edge = gap; if (edge < 0) break; }
        if (edge < 0) continue;
        const core = between(cores, px, pz);
        if (edge * own < avenue(d.core, downtown)) continue;
        cast(d.key, k * 2 + face, b * row + n);
        const luck = roll(), dice = roll(), tall = between(talls, px, pz), rises = tall > 14 && dice < (downtown ? 0.3 + 0.62 * clamp(tall / 80) : 0.16);
        if (!small && !rises) continue;
        if (!sample(px, pz) || ground[2]! < 0.42 || ground[1]! < (ground[2]! > 0.7 ? 3.6 : 6) || ground[4]! > 0.3) continue;
        if (park) {
          // Lawns, a sandy walk through the middle, and a pond.
          const walk = n === row >> 1, pond = !walk && face === 0 && ((k % 3) + 3) % 3 === 1 && n === (row >> 1) - 1 && row > 4, edges = (n === 0 || n === row - 1 ? street / 2 : 0), base = footing(px, pz, wide + edges, deep, c, s);
          if (base < 0.3 || drop > 4 || taken(wrap(X + px), Z + pz)) continue;
          put.at(px * scale, base - 0.6, pz * scale, -d.turn, drop + 0.6, seen * 1.5, roll());
          put.block(0, 0, 0, wide + edges, 0.35, deep + street / 2, 0.04, walk ? 0xe6cfa0 : LAWN, BLANK, walk ? 0xe6cfa0 : LAWNS[Math.floor(d.taste * 7 + b * 3 + (k >> 1) + n * 0.4) & 1]!, FLAT, LAWN);
          if (pond) put.round(0, 0.5, 0, wide * 1.9, 0.3, 0x5aa6b4, DRUM);
          if (walk && !face) lamps.push(px * scale, base + drop / 2 + 3, pz * scale);
          continue;
        }
        const lived = ground[2]!, bank = ground[1]!, loose = clamp((0.34 - core) / 0.3) * (1 - style.grid * 0.6);
        if (luck > 0.98 - loose * 0.34 - clamp((0.75 - lived) / 0.33) * 0.4) continue;
        if (taken(wrap(X + px), Z + pz)) continue;
        let turn = -d.turn + (face ? 0 : Math.PI), x = px, z = pz;
        if (loose > 0 && !rises) { x += (roll() - 0.5) * loose * 5 / scale; z += (roll() - 0.5) * loose * 5 / scale; turn += (roll() - 0.5) * loose * 0.7; }
        const base = footing(x, z, wide * 0.9, deep * 0.9, Math.cos(turn), -Math.sin(turn));
        if (base < 0.3 || drop > (rises ? 15 : 9)) continue;
        if (dice > 0.5 || (downtown && dice > 0.3)) { const o = (deep / 2 + street * 0.35) / scale; lamps.push((x + Math.sin(turn) * o) * scale, base + drop / 2 + 3, (z + Math.cos(turn) * o) * scale); }
        if (rises) {
          tallAt(px, pz, nearSpots);
          const h = Math.max(tall * (0.4 + 0.72 * roll() ** 1.7), 16), lean = h > 60 ? 0.94 : 0.8;
          put.at(x * scale, base - 0.6, z * scale, turn, drop + 0.6, Math.min(TOWER_SEEN, 2600 + h * 34), roll());
          tower(put, Math.min(wide, 19) * lean, Math.min(deep, 18.5) * lean, h, manner, roll);
          crown(x, z, wide);
        } else if (downtown) {
          // Lower houses fill the blocks between the towers.
          const h = 9 + roll() * 9 + tall * 0.08, w = wide * 0.96;
          put.at(x * scale, base - 0.6, z * scale, turn, drop + 0.6, seen * (0.8 + roll() * 0.4), roll());
          put.block(0, 0, 0, w, h, deep * 0.94, 0.8, pick(style.walls, roll()), roll() < 0.5 ? PANELS : style.shapes[0]![9], pick(style.decks, roll()), FLAT, pick(style.trims, roll()), roll() < 0.5 ? 4 : 7);
          crown(x, z, wide);
        } else house(style, d.taste, x, z, turn, Math.max(core, bank < 34 ? core * 1.3 : 0), wide, deep, base);
      }
    }

    // Farms, alone among their fields.
    if (small) for (let j = Math.floor(Z / FARM); j < (Z + side) / FARM; j++) for (let i = Math.floor(X / FARM); i < (X + side) / FARM; i++) {
      cast(i, j, 31);
      if (roll() > 0.15) continue;
      const x = (i + 0.2 + roll() * 0.6) * FARM - X, z = (j + 0.2 + roll() * 0.6) * FARM - Z;
      if (x < 0 || z < 0 || x >= side || z >= side || !sample(x, z) || ground[3]! < 0.55 || ground[2]! > 0.2 || ground[1]! < 16 || taken(wrap(X + x), Z + z)) continue;
      const { style } = district(Math.floor((X + x) / DISTRICT), Math.floor((Z + z) / DISTRICT)), turn = roll() * 6.28, c = Math.cos(turn), s = Math.sin(turn);
      let base = footing(x, z, 11, 11, c, -s);
      if (base < 0.3 || drop > 6) continue;
      house(style, roll(), x, z, turn, 0, style.plot[0], style.plot[1], base, style.shapes, 0);
      lamps.push(x * scale, base + 5, z * scale);
      const bx = x + (c * 15 + s * 3) / scale, bz = z + (c * 3 - s * 15) / scale;
      base = footing(bx, bz, 9, 15, c, -s);
      if (base > 0.3 && drop < 6) house(style, roll(), bx, bz, turn + 1.57, 0, style.plot[0] * 0.9, style.plot[1] * 1.15, base, style.shapes, Math.min(roll() < 0.7 ? 0 : 1, style.shapes.length - 1));
    }
    chunk.low = Math.min(low, high); chunk.high = high; block.grade = chunk.grade;
    raise(block, blocks.finish(), rounds.finish(), lamps);
  }

  const scrap = (heap: Heap | null): void => { for (const g of [heap?.near, heap?.far]) if (g) { g.deleteAttribute('position'); g.deleteAttribute('part'); g.dispose(); } };
  function strip(block: Block): void {
    scrap(block.heap); scrap(block.heapRound); block.lamps?.geometry.dispose();
    block.group.clear(); block.houses = block.bodies = block.lamps = block.heap = block.heapRound = null;
  }
  function raise(block: Block, heap: Heap | null, heapRound: Heap | null, lamps: number[]): void {
    strip(block);
    const stand = <T extends Mesh | Points>(thing: T): T => { thing.frustumCulled = false; block.group.add(thing); return thing; };
    block.heap = heap; block.heapRound = heapRound;
    if (heap) block.houses = stand(new Mesh(heap.near, material));
    if (heapRound) block.bodies = stand(new Mesh(heapRound.near, material));
    if (lamps.length) { block.lamps = stand(new Points(new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(lamps), 3)), lampPaint)); block.lamps.layers.set(1); block.lamps.renderOrder = 5; }
  }

  const chunks = new Chunks<Block>(layers, {
    side: 380, reach: REACH,
    make(chunk) {
      size = chunk.size;
      const block: Block = { chunk, grade: chunk.grade, grown: 0, group: new Group(), houses: null, bodies: null, lamps: null, heap: null, heapRound: null, tops: new Float32Array(TOPS * TOPS) };
      group.add(block.group);
      lay(chunk, block);
      return block;
    },
    // Only finer ground is worth building again on, one square a frame.
    reseat(block, chunk) { if (chunk.grade < block.grade) waiting.add(block); },
    drop(block) { strip(block); group.remove(block.group); waiting.delete(block); },
  });
  /** The tallest roof over the sea round a point, 0 where nothing stands. */
  function roofAt(x: number, z: number, reach: number): number {
    if (!size) return 0;
    let most = 0;
    const cell = size / TOPS, i = Math.floor(wrap(x) / cell), j = Math.floor(z / cell);
    for (let b = -reach; b <= reach; b++) for (let a = -reach; a <= reach; a++) {
      const u = i + a, v = j + b, held = chunks.live.get(`${Math.floor(u / TOPS)}:${Math.floor(v / TOPS)}`)?.held;
      if (held) most = Math.max(most, held.tops[(((v % TOPS) + TOPS) % TOPS) * TOPS + (((u % TOPS) + TOPS) % TOPS)]!);
    }
    return most;
  }

  return {
    group, verge,
    update(x, z, camera, dt) {
      // Far squares and lamps are on a layer the shadow camera does not look at.
      camera.layers.enable(1);
      lampPaint.uniforms.uTall!.value = Math.min(innerHeight * devicePixelRatio, 1100);
      // Behind the curtain there is time; in the air one square a frame, new and finer ones by turns.
      const rush = layers.settled() < 0.8 ? 9 : 1.2, before = chunks.live.size, began = performance.now();
      chunks.update(x, z, camera, rush);
      turn = !turn;
      if (turn || chunks.live.size <= before) do {
        let next: Block | null = null;
        for (const b of waiting) if (!next || b.chunk.far < next.chunk.far) next = b;
        if (!next) break;
        waiting.delete(next); lay(next.chunk, next);
      } while (performance.now() - began < rush);
      const now = scaleAt(z), night = shared.uNight.value > 0.25;
      for (const chunk of chunks.live.values()) {
        const block = chunk.held;
        if (!block) continue;
        const k = now / chunk.scale, near = Math.max(chunk.far - chunk.size * now * 0.72, 0), casts = near < 640, { houses, bodies, lamps, group: g } = block;
        block.grown = Math.min(1, block.grown + dt / 1.1);
        g.visible = chunk.seen || casts;
        if (!g.visible) continue;
        g.position.copy(chunk.at); g.scale.set(k, block.grown, k);
        if (houses) {
          const fine = near < FINE;
          houses.geometry = fine ? block.heap!.near : block.heap!.far!;
          (houses.geometry as Heap['near']).instanceCount = standing(block.heap!.stays, near);
          houses.layers.set(casts ? 0 : 1);
        }
        if (bodies) { (bodies.geometry as Heap['near']).instanceCount = standing(block.heapRound!.stays, near); bodies.layers.set(casts ? 0 : 1); }
        if (lamps) lamps.visible = night && chunk.seen;
      }
    },
    top(x, z) { const roof = roofAt(x, z, 1); return roof ? Math.max(roof - Math.max(layers.height(x, z), 0), 0) : 0; },
    built(x, z) { return roofAt(x, z, 0) > 0 || layers.cover(x, z).built > 0.45; },
  };
}
