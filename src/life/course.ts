/** Ways over the water: found once from the survey, then followed by the clock, so everyone sees the same boat in the same place. */
import { LAYERS } from '../render/glsl.ts';
import { scaleAt, TILE, wrap } from '../planet/chart.ts';
import type { Layers } from '../planet/layers.ts';

const seen = new Float32Array(6);

/** The ground read from one layer, the same for everyone. */
export class Survey {
  /** Set when a place was asked for that is not there yet. */
  blind = false;
  constructor(private readonly layers: Layers, readonly layer: number) {}
  private read(x: number, z: number): boolean { const there = this.layers.sample(Math.min(this.layer, LAYERS - 1), wrap(x), z, seen); if (!there) this.blind = true; return there; }
  /** Units of water round a place, up to what the layer can tell: at sea to the shore; on a lake or a river only whether, 1 or 0; negative on land. */
  water(x: number, z: number): number {
    if (!this.read(x, z)) return -1;
    if (seen[1]! < 0) return -seen[1]!;
    return seen[4]! > 0.62 && seen[1]! > 2 ? 1 : -seen[1]! - 0.01;
  }
  /** Units over the sea, and how built up it is. */
  ground(x: number, z: number): { height: number; built: number; woods: number; fields: number } { this.read(x, z); return { height: seen[0]!, built: seen[2]!, woods: seen[5]!, fields: seen[3]! }; }
  /** The way out from the nearest shore, as a step of one unit. */
  out(x: number, z: number): [number, number] {
    const d = (TILE * 2 ** this.layer) / 256, dx = this.water(x + d, z) - this.water(x - d, z), dz = this.water(x, z + d) - this.water(x, z - d), l = Math.hypot(dx, dz) || 1;
    return [dx / l, dz / l];
  }
}

export interface Way { step: number; most: number; /** Units kept from the shore. */ clear: number; /** Radians it may turn at a step. */ turn: number; /** Units between the way out and the way back. */ lane: number }

/** A closed way: out along the water and back beside itself. */
export class Course {
  /** Units round it, about. */
  readonly long: number;
  private readonly n: number;
  constructor(private readonly points: Float64Array, step: number) { this.n = points.length / 2; this.long = this.n * step; }

  /** Place and heading at a share of the way round, into `out`: x and z on the chart, yaw, and how sharply it turns to the left. */
  at(share: number, out: { x: number; z: number; yaw: number; bend: number }): void {
    const { points: p, n } = this, t = ((share % 1) + 1) % 1 * n, i = Math.floor(t) % n, f = t - Math.floor(t), a = ((i + n - 1) % n) * 2, b = i * 2, c = ((i + 1) % n) * 2;
    // A quadratic spline: the corners round themselves.
    const u = 0.5 * (1 - f) ** 2, w = 0.5 * f * f, v = 1 - u - w;
    out.x = p[a]! * u + p[b]! * v + p[c]! * w; out.z = p[a + 1]! * u + p[b + 1]! * v + p[c + 1]! * w;
    const dx = (p[b]! - p[a]!) * (1 - f) + (p[c]! - p[b]!) * f, dz = (p[b + 1]! - p[a + 1]!) * (1 - f) + (p[c + 1]! - p[b + 1]!) * f, ex = p[c]! - 2 * p[b]! + p[a]!, ez = p[c + 1]! - 2 * p[b + 1]! + p[a + 1]!, l2 = dx * dx + dz * dz || 1;
    out.yaw = Math.atan2(-dx, -dz); out.bend = (dz * ex - dx * ez) / l2 / (Math.sqrt(l2) || 1);
  }
}

const ANGLES = [0, 0.25, -0.25, 0.5, -0.5, 0.8, -0.8];
/** Follows the water both ways from a place; null where there is no room, undefined where the survey is not there yet. */
export function trace(survey: Survey, x: number, z: number, first: number, way: Way, wander: () => number): Course | null | undefined {
  const s = scaleAt(z), { step, clear, turn } = way;
  survey.blind = false;
  if (survey.water(x, z) < Math.min(clear, 1) - 0.01) return survey.blind ? undefined : null;
  const good = (px: number, pz: number, a: number): number => {
    const dx = Math.sin(a) / s, dz = -Math.cos(a) / s;
    const ahead = survey.water(px + dx * step, pz + dz * step); if (ahead <= 0) return -1;
    if (ahead > 1) return ahead < clear ? -1 : 1 + Math.min(ahead / (clear * 4), 1) * 0.6;
    // On a river there is no telling how far the bank is: feel for it on both sides and beyond.
    let wet = 0;
    for (const [k, side] of [[2, 0], [1, 1], [1, -1]] as const) if (survey.water(px + dx * step * k - dz * side * clear, pz + dz * step * k + dx * side * clear) > 0) wet++;
    return wet > 1 ? 0.5 + wet * 0.35 : -1;
  };
  // The best of twelve ways to set out, unless one is given.
  let heading = first, best = -1;
  if (Number.isNaN(first)) { const from = wander() * Math.PI; for (let k = 0; k < 12; k++) { const a = from + (k * Math.PI) / 12, both = Math.min(good(x, z, a), good(x, z, a + Math.PI)) + Math.max(good(x, z, a), 0) * 0.1; if (both > best) { best = both; heading = a; } } }
  const arms = [heading, heading + Math.PI].map((from, arm) => {
    const line: number[] = arm ? [] : [x, z];
    let px = x, pz = z, a = from;
    for (let k = 0; k < way.most / 2; k++) {
      let most = 0, next = NaN; const lean = (wander() - 0.5) * 0.5;
      for (const d of ANGLES) { const g = good(px, pz, a + d * turn); if (g < 0) continue; const score = g - Math.abs(d - lean) * 0.35; if (score > most || Number.isNaN(next)) { most = score; next = a + d * turn; } }
      if (Number.isNaN(next)) break;
      a = next; px += (Math.sin(a) * step) / s; pz -= (Math.cos(a) * step) / s; line.push(px, pz);
    }
    return line;
  });
  if (survey.blind) return undefined;
  const line: number[] = [];
  for (let i = arms[1]!.length - 2; i >= 0; i -= 2) line.push(arms[1]![i]!, arms[1]![i + 1]!);
  line.push(...arms[0]!);
  const n = line.length / 2;
  if (n < 5) return null;
  // Out on the right, back on the right of that.
  const loop = new Float64Array(n * 4), lane = way.lane / 2 / s;
  for (let i = 0; i < n; i++) {
    const a = Math.max(i - 1, 0) * 2, b = Math.min(i + 1, n - 1) * 2, dx = line[b]! - line[a]!, dz = line[b + 1]! - line[a + 1]!, l = Math.hypot(dx, dz) || 1, ox = (-dz / l) * lane, oz = (dx / l) * lane, back = (n * 2 - 1 - i) * 2;
    loop[i * 2] = line[i * 2]! + ox; loop[i * 2 + 1] = line[i * 2 + 1]! + oz; loop[back] = line[i * 2]! - ox; loop[back + 1] = line[i * 2 + 1]! - oz;
  }
  return new Course(loop, step);
}
