/** The plan of every town: quarters with a heart, a direction and streets of their own, the same for whoever comes. */
import { clamp, cast, roll } from './chance.ts';
import type { Atlas } from './atlas.ts';
import { across, kilometres, latOf, lonOf, scaleAt, wrap, xOf, zOf } from './chart.ts';
import type { Layers } from './layers.ts';
import type { Verge } from './planting.ts';
import { SKYLINES } from './skylines.ts';
import { type Style, styleOf, SUBURB } from './styles.ts';

/** Map units between the hearts of districts; every district has its own streets. */
export const DISTRICT = 384;
/** A layer present wherever anything is built: what is read there is the same for everyone. */
export const SURVEY = 2;
const KM = 104.7;

export interface Place { x: number; z: number; thousands: number; radius: number; weight: number; iso: string }
export interface Spot { x: number; z: number; radius: number; tall: number; manner: number }
export interface Near<T> { of: T; x: number; z: number; scale: number }
/** What stands at the heart of a district, if anything does. */
export type Heart = 'none' | 'square' | 'station' | 'stadium';
export interface District {
  x: number; z: number; key: number; turn: number; core: number; tall: number; manner: number; style: Style; downtown: boolean; park: boolean;
  heart: Heart; /** How large its building is, and the round it keeps clear, in units. */ civic: number; clear: number;
  wide: number; deep: number; row: number; street: number; taste: number;
}

/** Block, gap and stride of a quarter's plan: a block is two rows back to back, and every third gap is a wider street. */
export const strides = (d: District): { along: number; back: number; sweep: number } => { const back = d.deep * 2 + d.street; return { along: d.row * d.wide + d.street, back, sweep: back * 3 + d.street * 1.3 }; };
/** Half the width of the avenue round a quarter, in units. */
export const avenue = (core: number, downtown: boolean): number => downtown ? 14 : 7.5 + core * 13;
/** Whether a block, three rows deep, was never built on. */
export const green = (d: District, b: number, sweep: number): boolean => { if (d.park) return true; if (d.core < 0.12) return false; cast(d.key, b, sweep + 991); return roll() < 0.05 + d.core * 0.07; };

export const nearOf = <T extends { x: number; z: number; radius: number }>(list: T[], x: number, z: number, reach: number, scale: number): Near<T>[] => {
  const out: Near<T>[] = [];
  for (const of of list) { const dx = across(of.x, x), dz = of.z - z; if (Math.hypot(dx, dz) * scale < of.radius * 2.3 + reach) out.push({ of, x: dx, z: dz, scale }); }
  return out;
};
/** How much the middle of a town a point is, 0 to 1. */
export function coreAt(x: number, z: number, near: Near<Place>[]): number {
  let most = 0;
  for (const { of, x: px, z: pz, scale } of near) { const d = Math.hypot(px - x, pz - z) * scale / of.radius; if (d < 1) most = Math.max(most, of.weight * (1 - d) ** 0.8); }
  return most;
}
/** How high its towers reach there, and in whose manner. */
export const reached = { manner: 0 };
export function tallAt(x: number, z: number, near: Near<Spot>[]): number {
  let most = 0;
  for (const { of, x: px, z: pz, scale } of near) { const d = Math.hypot(px - x, pz - z) * scale / of.radius; if (d < 2.2) { const v = of.tall * Math.exp(-d * d * 0.9); if (v > most) { most = v; reached.manner = of.manner; } } }
  return most;
}

export interface Quarters {
  /** The towns and skylines of a square degree and those round it. */
  known(lat: number, lon: number): { places: Place[]; spots: Spot[] };
  district(i: number, j: number): District;
  verge: Verge;
}

export function createQuarters(layers: Layers, atlas: Atlas): Quarters {
  const numbers = new Map(atlas.countries.map(c => [c.iso, c.style])), ground = new Float32Array(6);
  const skylines: Spot[] = SKYLINES.map(([lat, lon, km, tall, manner]) => ({ x: xOf(lon), z: zOf(lat), radius: km * KM, tall, manner }));
  const degrees = new Map<string, { places: Place[]; spots: Spot[] }>(), districts = new Map<number, District>();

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
    const style = styleOf(iso, numbers.get(iso) ?? country?.style ?? 0, lat), round = nearOf(places, x, z, 0, scale);
    const core = coreAt(0, 0, round), tall = tallAt(0, 0, nearOf(spots, x, z, 0, scale)), manner = reached.manner;

    // Streets run along the shore, or along the slope; elsewhere the quarter shares one direction.
    const step = 40, at = (dx: number, dz: number, k: number): number => { sure = layers.sample(SURVEY, x + dx, z + dz, ground) && sure; return ground[k]!; };
    let sure = true, turn: number;
    const coast = at(0, 0, 1), high = ground[0]!, lived = ground[2]!, wet = ground[4]!;
    const cx = at(step, 0, 1) - at(-step, 0, 1), cz = at(0, step, 1) - at(0, -step, 1), hx = at(step, 0, 0) - at(-step, 0, 0), hz = at(0, step, 0) - at(0, -step, 0), steep = Math.hypot(hx, hz) / (step * 2 * scale);
    if (Math.abs(coast) < (style.grid > 0.8 ? 130 : 260) && Math.hypot(cx, cz) > step * 0.5) turn = Math.atan2(cz, cx) + Math.PI / 2;
    else if (steep > (style.grid > 0.8 ? 0.16 : 0.08)) turn = Math.atan2(hz, hx) + Math.PI / 2;
    else { cast(wide >> 3, j >> 3, 9); turn = (style === SUBURB ? 0 : roll() * Math.PI) + (wild - 0.5) * (1 - style.grid) * 2.6 + (tilt - 0.5) * 0.12 * (1 - style.grid); }
    const good = high > 0.6 && coast > 16 && wet < 0.2 && steep < 0.35 && lived > (own ? 0.12 : 0.4) && tall < 40;
    const people = round.reduce((sum, p) => Math.max(sum, p.of.thousands), 0), flat = good && !own && steep < 0.09 && coast > 44;
    const heart: Heart = !good ? 'none' : own ? 'square' : flat && people > 500 && core > 0.3 && wild > 0.86 ? 'station' : flat && people > 250 && core > 0.12 && wild > 0.78 && wild < 0.86 ? 'stadium' : chance < 0.34 && core > 0.04 ? 'square' : 'none';
    const civic = heart === 'none' ? 0 : own ? (own.thousands > 150 ? 1.25 : 1) : heart === 'square' ? 0.86 : 1;
    const downtown = tall > 20, park = heart === 'none' && sure && core > 0.2 && tall < 60 && steep < 0.12 && coast > 30 && wild < 0.05 + core * 0.09;
    const made: District = {
      x, z, key, turn, core, tall, manner, style, downtown, park, heart, civic, wide: downtown ? 20.5 : style.plot[0], deep: downtown ? 20 : style.plot[1], row: downtown ? 3 : style.row, street: downtown ? 9 : style.street,
      clear: heart === 'none' ? 0 : heart === 'square' ? 21 * civic + (own ? 10 : 4) : heart === 'station' ? 38 : 35, taste: tilt,
    };
    if (sure) { if (districts.size > 9000) districts.clear(); districts.set(key, made); }
    return made;
  }

  /** Moves a tree to the side of the street, the edge of a square or into the park where it was sown; 0 where it has no place. */
  const verge: Verge = at => {
    const i = Math.floor(at.x / DISTRICT), j = Math.floor(at.z / DISTRICT);
    let d: District | null = null, best = 1e18;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const o = district(i + a, j + b), far = across(o.x, at.x) ** 2 + (o.z - at.z) ** 2; if (far < best) { best = far; d = o; } }
    if (!d) return 0;
    const own = scaleAt(d.z), hx = across(at.x, d.x), hz = at.z - d.z, half = avenue(d.core, d.downtown), away = Math.sqrt(best) * own;
    if (d.clear && away < d.clear + 1) {
      if (d.heart !== 'square' || away < d.clear - 9) return 0;
      const ring = (d.clear - 1.5) / Math.max(away, 1); at.x = wrap(d.x + hx * ring); at.z = d.z + hz * ring;
      return 1;
    }
    let edge = 1e9, nx = 0, nz = 0;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
      const o = district(i + a, j + b);
      if (o === d) continue;
      const ox = across(o.x, d.x), oz = o.z - d.z, wide = Math.max(Math.hypot(ox, oz), 1), gap = wide / 2 - (hx * ox + hz * oz) / wide;
      if (gap < edge) { edge = gap; nx = ox / wide; nz = oz / wide; }
    }
    // Two lines of trees down an avenue.
    if (edge * own < half) { const move = (half - 3.2) / own - edge; at.x = wrap(at.x - nx * move); at.z -= nz * move; return 1; }
    const c = Math.cos(d.turn), s = Math.sin(d.turn), { along, back, sweep } = strides(d);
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
  return { known, district, verge };
}
