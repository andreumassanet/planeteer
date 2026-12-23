/** Clouds as a painter builds them: heads upon heads over a flat base, then one skin over the lot. */
import { stream } from './random.ts';

/** A head: its middle, its radius, how flat it lies. The cloud is about two units long and stands on y = 0. */
export interface Head { x: number; y: number; z: number; r: number; flat: number }
export const KINDS = ['scrap', 'heap', 'bank', 'tower'] as const;
export type Kind = (typeof KINDS)[number];
/** Every shape there is: its kind and the seed it grows from. */
export const SHAPES: readonly [Kind, number][] = [
  ['scrap', 3], ['scrap', 11], ['heap', 5], ['heap', 23], ['heap', 42], ['heap', 77], ['bank', 8], ['bank', 31], ['tower', 13], ['tower', 64],
];
/** Cells along a shape at each distance. */
export const GRAINS = [64, 40, 24] as const;

export interface Skin { position: Float32Array; normal: Int8Array; broad: Int8Array; index: Uint32Array }

/** The few great heads that give a cloud its outline. */
export function headsOf(kind: Kind, seed: number): Head[] {
  const next = stream(seed * 7919 + kind.length), heads: Head[] = [], spread = (a: number, b: number): number => a + (b - a) * next();
  const put = (x: number, y: number, z: number, r: number, flat = 1): void => void heads.push({ x, y, z, r, flat });
  if (kind === 'scrap') {
    for (let i = 0; i < 6; i++) { const a = -0.75 + i * 0.3 + spread(-0.06, 0.06); put(a, spread(0.02, 0.1), spread(-0.16, 0.16), spread(0.16, 0.29) * (1.1 - Math.abs(a) * 0.55), 0.7); }
    return heads;
  }
  if (kind === 'heap' || kind === 'bank') {
    // One crown over the others, never in the middle, or the outline is a loaf.
    const main = spread(0.12, 0.38) * (next() < 0.5 ? -1 : 1), high = kind === 'heap' ? 1 : 0.8;
    put(main, 0.36 * high, spread(-0.06, 0.06), 0.4); put(main + spread(-0.1, 0.1), 0.68 * high, spread(-0.08, 0.08), 0.24);
    for (let i = 0; i < (kind === 'bank' ? 9 : 6); i++) {
      const a = (i + 0.5) / (kind === 'bank' ? 9 : 6) * 1.64 - 0.82 + spread(-0.08, 0.08), near = Math.exp(-(((a - main) / 0.42) ** 2));
      put(a, 0.08 + 0.12 * near + (kind === 'bank' ? spread(0, 0.14) : 0), spread(-0.2, 0.2), (0.17 + 0.12 * near + 0.06 * next()) * (1.12 - Math.abs(a) * 0.4));
    }
    for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.28 + spread(-0.3, 0.3); put(Math.cos(a) * 0.72, 0.05, Math.sin(a) * 0.4, spread(0.18, 0.27), 0.6); }
    if (kind === 'bank') { const second = -main * spread(1.1, 1.7); put(second, 0.24, 0, 0.3); put(second + spread(-0.1, 0.1), 0.45, 0, 0.17); }
    return heads;
  }
  // A tower is a castle of turrets on a wide cloud, each a stack of domes; the whole of it leans with the wind.
  const lean = spread(0.08, 0.2), main = spread(-0.2, 0.1), tall = 1.12;
  for (let i = 0; i < 9; i++) { const a = -0.86 + i * 0.215 + spread(-0.05, 0.05); put(a, 0.07 + 0.16 * (1 - a * a), spread(-0.24, 0.24), spread(0.2, 0.28) * (1.2 - Math.abs(a) * 0.5)); }
  const turret = (at: number, high: number, wide: number): void => {
    const n = Math.max(Math.round((high / wide) * 1.9), 2);
    for (let i = 0; i < n; i++) { const t = i / (n - 1); put(at + lean * high * t * t + (i % 2 ? 0.09 : -0.09) * wide * 2, 0.2 + t * (high - wide * 0.6), spread(-0.08, 0.08), wide * (1.06 - 0.22 * t)); }
  };
  turret(main, tall, 0.36); turret(main + spread(0.34, 0.46), tall * spread(0.5, 0.68), 0.29); turret(main - spread(0.34, 0.46), tall * spread(0.34, 0.52), 0.27);
  return heads;
}

/** Smaller heads all over the great ones. */
function grow(kind: Kind, seed: number): Head[] {
  const next = stream(seed * 104729 + 7), heads = headsOf(kind, seed), all = [...heads], golden = Math.PI * (3 - Math.sqrt(5));
  const sprout = (from: Head[], count: number, least: number, most: number): Head[] => from.flatMap(h => {
    if (h.flat < 0.56) return [];
    const turn = next() * 6.28;
    return Array.from({ length: count }, (_, i): Head => {
      // Evenly round the upper side: chance leaves holes and crowds.
      const up = 1 - ((i + 0.5) / count) * 1.35 + (next() - 0.5) * 0.2, side = Math.sqrt(Math.max(1 - up * up, 0)), a = turn + i * golden, r = h.r * (least + (most - least) * next());
      return { x: h.x + Math.cos(a) * side * h.r * 0.86, y: h.y + up * h.r * 0.86 * h.flat, z: h.z + Math.sin(a) * side * h.r * 0.86, r, flat: 1 };
    }).filter(c => c.y > 0.03);
  });
  all.push(...sprout(heads, kind === 'scrap' ? 6 : 11, 0.34, 0.6));
  return all;
}

export function sculpt(kind: Kind, seed: number, grain: number): Skin {
  const heads = grow(kind, seed), low = [9, 9, 9], top = [-9, -9, -9];
  for (const h of heads) [h.x, h.y, h.z].forEach((v, k) => { const r = h.r * (k === 1 ? h.flat : 1); low[k] = Math.min(low[k]!, v - r); top[k] = Math.max(top[k]!, v + r); });
  low[1] = -0.04;
  const step = (top[0]! - low[0]!) / grain, pad = 3 * step, size = top.map((v, k) => Math.ceil((v - low[k]! + pad * 2) / step) + 1), [nx, ny, nz] = size as [number, number, number], origin = low.map(v => v - pad);
  const at = (i: number, j: number, k: number): number => i + nx * (j + ny * k), field = new Float32Array(nx * ny * nz).fill(4 * step);
  for (const h of heads) {
    // Heads finer than the grid are left to finer grids.
    if (h.r < step * 0.8) continue;
    const reach = h.r + step * 4, blend = h.r * (h.flat < 0.56 ? 0.45 : 0.2) + step * 0.3, range = [h.x, h.y, h.z].map((v, k) => [Math.max(Math.floor((v - reach - origin[k]!) / step), 0), Math.min(Math.ceil((v + reach - origin[k]!) / step), size[k]! - 1)] as const);
    for (let k = range[2]![0]; k <= range[2]![1]; k++) for (let j = range[1]![0]; j <= range[1]![1]; j++) for (let i = range[0]![0]; i <= range[0]![1]; i++) {
      const dx = origin[0]! + i * step - h.x, dy = (origin[1]! + j * step - h.y) / h.flat, dz = origin[2]! + k * step - h.z;
      const d = (Math.sqrt(dx * dx + dy * dy + dz * dz) - h.r) * (h.flat + 1) * 0.5, q = at(i, j, k), was = field[q]!, mix = Math.min(Math.max(0.5 + (0.5 * (was - d)) / blend, 0), 1);
      field[q] = was + (d - was) * mix - blend * mix * (1 - mix);
    }
  }
  // The base is where the air turns to cloud: one level, hardly broken.
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = origin[0]! + i * step, y = origin[1]! + j * step, z = origin[2]! + k * step, q = at(i, j, k), cut = 0.02 * Math.sin(x * 9 + z * 5) + 0.014 * Math.sin(z * 14 - x * 4) - y, d = field[q]!, blend = 0.07;
    const mix = Math.min(Math.max(0.5 + (0.5 * (cut - d)) / blend, 0), 1);
    field[q] = d + (cut - d) * mix + blend * mix * (1 - mix);
  }
  // How much cloud there is round about: it lies in the hollows and thins out over the crowns.
  let soft = Float32Array.from(field, d => Math.min(Math.max(0.5 - d / step, 0), 1)), spare = new Float32Array(soft.length);
  const wide = Math.max(Math.round(0.15 / step), 1), strides = [1, nx, nx * ny];
  for (let pass = 0; pass < 2; pass++) for (let axis = 0; axis < 3; axis++) {
    const n = size[axis]!, s = strides[axis]!, others = [0, 1, 2].filter(a => a !== axis);
    for (let v = 0; v < size[others[1]!]!; v++) for (let u = 0; u < size[others[0]!]!; u++) {
      const from = u * strides[others[0]!]! + v * strides[others[1]!]!; let sum = 0;
      for (let i = -wide; i < n; i++) { if (i + wide < n) sum += soft[from + (i + wide) * s]!; if (i - wide - 1 >= 0) sum -= soft[from + (i - wide - 1) * s]!; if (i >= 0) spare[from + i * s] = sum / (2 * wide + 1); }
    }
    [soft, spare] = [spare, soft];
  }
  return skin(field, soft, size as [number, number, number], origin, step, top[1]!);
}

/** One smooth skin where the field crosses zero: a point in every cell it passes, a square for every edge it cuts. */
function skin(field: Float32Array, soft: Float32Array, [nx, ny, nz]: [number, number, number], origin: number[], step: number, tall: number): Skin {
  const slope = (f: Float32Array, q: number, s: number): number => f[q + s]! - f[q - s]!, sy = nx, sz = nx * ny, points: number[] = [], normal: number[] = [], broad: number[] = [], index: number[] = [], own = new Int32Array(field.length).fill(-1);
  const corners = [0, 1, sy, sy + 1, sz, sz + 1, sz + sy, sz + sy + 1], edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]] as const;
  const push = (into: number[], x: number, y: number, z: number, w: number): void => { const l = 127 / (Math.hypot(x, y, z) || 1); into.push(x * l, y * l, z * l, Math.min(Math.max(w, 0), 1) * 127); };
  for (let k = 1; k < nz - 2; k++) for (let j = 1; j < ny - 2; j++) for (let i = 1; i < nx - 2; i++) {
    const q = i + sy * j + sz * k; let mask = 0;
    for (let c = 0; c < 8; c++) if (field[q + corners[c]!]! < 0) mask |= 1 << c;
    if (!mask || mask === 255) continue;
    let x = 0, y = 0, z = 0, n = 0;
    for (const [a, b] of edges) {
      if (((mask >> a) & 1) === ((mask >> b) & 1)) continue;
      const u = field[q + corners[a]!]!, t = u / (u - field[q + corners[b]!]!);
      x += (a & 1) + ((b & 1) - (a & 1)) * t; y += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; n++;
    }
    x /= n; y /= n; z /= n;
    own[q] = points.length / 3; points.push(origin[0]! + (i + x) * step, origin[1]! + (j + y) * step, origin[2]! + (k + z) * step);
    const near = q + Math.round(x) + sy * Math.round(y) + sz * Math.round(z);
    push(normal, slope(field, near, 1), slope(field, near, sy), slope(field, near, sz), soft[near]!);
    push(broad, -slope(soft, near, 1), -slope(soft, near, sy), -slope(soft, near, sz), points[points.length - 2]! / tall);
  }
  for (let k = 2; k < nz - 2; k++) for (let j = 2; j < ny - 2; j++) for (let i = 2; i < nx - 2; i++) {
    const q = i + sy * j + sz * k, inside = field[q]! < 0;
    [[1, sy, sz], [sy, sz, 1], [sz, 1, sy]].forEach(([way, a, b]) => {
      if (field[q + way!]! < 0 === inside) return;
      const p = own[q]!, r = own[q - a!]!, s = own[q - a! - b!]!, t = own[q - b!]!;
      if (p < 0 || r < 0 || s < 0 || t < 0) return;
      if (inside) index.push(p, r, s, p, s, t); else index.push(p, s, r, p, t, s);
    });
  }
  return { position: new Float32Array(points), normal: new Int8Array(normal), broad: new Int8Array(broad), index: new Uint32Array(index) };
}
