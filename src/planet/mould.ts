/** Ground shaped to carry what is built on it: the relief gives way to beds laid along lines. */
import { FINEST_ZOOM, metresOf, scaleAt, TILE, xOf, zOf } from './chart.ts';
import { BARE, GRASS, SCRUB, WATER } from './cover.ts';

/** Flat for some units either side of a line of [x, height, z], then easing into the land over the skirt. */
export interface Bed { line: readonly (readonly [x: number, y: number, z: number])[]; flat: number; skirt: number; /** What the water under it turns into. */ dry?: 'bare' | 'grass' | 'scrub'; /** Only ever lowers the ground, and wider in the coarser layers: one of them stands in until the finest is there, and its texels are wider than the bed. */ dug?: boolean }
/** The same on the chart: map units across, and drawn units up from the sea. */
export interface Mould { line: [number, number, number][]; flat: number; skirt: number; dry: number; dug: boolean; box: [number, number, number, number] }

const SIDE = 256, CLASS = { bare: BARE, grass: GRASS, scrub: SCRUB };

export function mouldsOf({ lat, lon, turn, ground }: { lat: number; lon: number; turn: number; ground?: { base: number; beds: readonly Bed[] } }): Mould[] {
  const x = xOf(lon), z = zOf(lat), scale = scaleAt(z), a = (turn * Math.PI) / 180, c = Math.cos(a) / scale, n = Math.sin(a) / scale;
  return (ground?.beds ?? []).map(bed => {
    const line = bed.line.map(([u, y, v]): [number, number, number] => [x + u * c - v * n, ground!.base + y, z + u * n + v * c]), flat = bed.flat / scale, skirt = bed.skirt / scale, far = flat + skirt;
    const xs = line.map(p => p[0]), zs = line.map(p => p[2]);
    return { line, flat, skirt, dry: bed.dry ? CLASS[bed.dry] : 0, dug: bed.dug ?? false, box: [Math.min(...xs) - far, Math.min(...zs) - far, Math.max(...xs) + far, Math.max(...zs) + far] };
  });
}

/** Lays the beds that reach a tile into its heights, in metres, and its cover. */
export function mould(moulds: readonly Mould[], [z, tx, ty]: readonly [number, number, number], metres: Float32Array, cover: Uint8Array): void {
  const size = TILE * 2 ** (FINEST_ZOOM - z), texel = size / SIDE, left = tx * size, top = ty * size;
  for (const { line, flat, skirt, dry, dug, box } of moulds) {
    // Every texel that is mixed into a point of the bed.
    const more = dug ? texel * Math.SQRT2 : 0;
    if (box[2] + more < left || box[0] - more > left + size || box[3] + more < top || box[1] - more > top + size) continue;
    const from = (v: number): number => Math.max(0, Math.floor(v / texel)), to = (v: number): number => Math.min(SIDE - 1, Math.ceil(v / texel));
    for (let v = from(box[1] - more - top); v <= to(box[3] + more - top); v++) for (let u = from(box[0] - more - left); u <= to(box[2] + more - left); u++) {
      const px = left + (u + 0.5) * texel, pz = top + (v + 0.5) * texel;
      let near = Infinity, high = 0;
      for (let i = 0; i < line.length; i++) {
        const a = line[i]!, b = line[Math.min(i + 1, line.length - 1)]!, dx = b[0] - a[0], dz = b[2] - a[2];
        const t = Math.min(Math.max(((px - a[0]) * dx + (pz - a[2]) * dz) / (dx * dx + dz * dz || 1), 0), 1), d = Math.hypot(px - a[0] - dx * t, pz - a[2] - dz * t);
        if (d < near) { near = d; high = a[1] + (b[1] - a[1]) * t; }
      }
      const k = Math.min(Math.max(1 - (near - flat - more) / skirt, 0), 1), w = k * k * (3 - 2 * k), i = v * SIDE + u;
      if (dug) { metres[i] = Math.min(metres[i]!, metres[i]! + (metresOf(high) - metres[i]!) * w); continue; }
      if (!w || (cover[i] === WATER && !dry)) continue;
      if (cover[i] === WATER) { if (w < 0.5) continue; cover[i] = dry; }
      metres[i] = metres[i]! + (metresOf(high) - metres[i]!) * w;
    }
  }
}
