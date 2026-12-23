/** Squares of the chart that bring their own life with them, a square a frame. */
import { across, scaleAt, WORLD } from '../planet/chart.ts';
import { stream } from '../planet/random.ts';

export interface Square { x: number; z: number; size: number; /** Units a map unit in it. */ scale: number; roll: () => number }

export class Lattice<T> {
  /** What lives in the squares that are there now. */
  readonly all: T[] = [];
  private readonly held = new Map<number, T[]>();
  private wait = 0;
  private stale = false;

  /**
   * `size` in map units, a power of two; `reach` in units; `make` answers undefined while the ground is not known.
   * A square is sown the same for everyone: `seed` and its place are all that is thrown.
   */
  constructor(private readonly size: number, private readonly reach: number, private readonly seed: number, private readonly make: (square: Square) => T[] | undefined) {}

  update(x: number, z: number): void {
    const { size, held } = this, scale = scaleAt(z), count = WORLD / size, r = Math.ceil(this.reach / scale / size), cx = Math.floor(x / size), cz = Math.floor(z / size);
    if (this.wait-- > 0 && !this.stale) return;
    this.stale = false;
    let best = -1, near = Infinity, i0 = 0, j0 = 0;
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      const u = (((cx + i) % count) + count) % count, v = cz + j, key = v * count + u;
      if (v < 0 || v >= count || held.has(key)) continue;
      const far = Math.hypot(across((u + 0.5) * size, x), (v + 0.5) * size - z) * scale;
      if (far < this.reach && far < near && !this.shy.has(key)) { near = far; best = key; i0 = u; j0 = v; }
    }
    if (best < 0) { this.shy.clear(); this.wait = 20; } else {
      const made = this.make({ x: i0 * size, z: j0 * size, size, scale: scaleAt((j0 + 0.5) * size), roll: stream(Math.imul(i0, 73856093) ^ Math.imul(j0, 19349663) ^ this.seed) });
      if (made) { held.set(best, made); this.all.push(...made); } else this.shy.add(best);
      this.stale = true;
    }
    // What was left behind goes, all of it at once and seldom.
    if (held.size > (r * 2 + 3) ** 2 * 1.2 || this.wait === 20) {
      let gone = false;
      for (const key of held.keys()) if (Math.hypot(across(((key % count) + 0.5) * size, x), (Math.floor(key / count) + 0.5) * size - z) * scale > this.reach * 1.25) { gone ||= held.get(key)!.length > 0; held.delete(key); }
      if (gone) { this.all.length = 0; for (const list of held.values()) this.all.push(...list); }
    }
  }
  /** Squares whose ground is on its way: asked again once the others have had their turn. */
  private readonly shy = new Set<number>();
}
