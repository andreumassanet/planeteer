/** Squares of the chart that come and go round the plane, for whatever is planted or built on it. */
import { Frustum, Matrix4, type PerspectiveCamera, Sphere, Vector3 } from 'three';
import { across, scaleAt, TILE, WORLD } from './chart.ts';
import type { Layers } from './layers.ts';

export interface Chunk<T> {
  /** Its corner on the chart and its side, in map units. */
  readonly x: number; readonly z: number; readonly size: number;
  /** Units a map unit at its middle; what stands in it is laid out in units from the corner. */
  readonly scale: number;
  held: T | null;
  /** Its corner in the drawn frame this frame, its distance from the eye in units, and whether it is in sight. */
  readonly at: Vector3; far: number; seen: boolean;
  /** Lowest and highest units of what stands in it; the maker sets them. */
  low: number; high: number;
  grade: number;
}

export interface Growth<T> {
  /** Side in units, about; the real side is the power of two of map units nearest to it. */
  side: number;
  reach: number;
  /** Fills a square from the ground as it is known now. */
  make(chunk: Chunk<T>): T | null;
  /** The ground got finer or coarser under it: set heights again. */
  reseat?(held: T, chunk: Chunk<T>): void;
  drop(held: T): void;
}

export class Chunks<T> {
  readonly live = new Map<string, Chunk<T>>();
  /** Side of the squares now, in map units. */
  size = 0;
  /** Units to the nearest square that is not there yet; Infinity when none is missing. */
  missing = 0;
  private older = false;
  private readonly frustum = new Frustum();
  private readonly matrix = new Matrix4();
  private readonly ball = new Sphere();

  constructor(private readonly layers: Layers, private readonly growth: Growth<T>) {}

  /** `budget` is in milliseconds: at least one square is made a frame while any is missing. */
  update(x: number, z: number, camera: PerspectiveCamera, budget: number): void {
    const { growth, layers } = this, scale = scaleAt(z), size = 2 ** Math.round(Math.log2(growth.side / scale));
    // A border band, so flying along a latitude where the side changes does not flicker.
    if (this.size !== size && (!this.size || Math.abs(Math.log2(growth.side / scale / this.size)) > 0.6)) {
      // The old squares stay up until the new ones have taken their ground.
      const held = [...this.live];
      this.live.clear();
      for (const [key, c] of held) if (key[0] === '~') { if (c.held) growth.drop(c.held); } else { this.live.set(`~${key}`, c); this.older = true; }
      this.size = size;
    }
    const side = this.size, count = WORLD / side, r = Math.ceil(growth.reach / scale / side);
    const cx = Math.floor(x / side), cz = Math.floor(z / side), began = performance.now();
    this.frustum.setFromProjectionMatrix(this.matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const missing: { key: string; far: number; i: number; j: number }[] = [];
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      const wide = (((cx + i) % count) + count) % count, key = `${wide}:${cz + j}`;
      if (this.live.has(key)) continue;
      const far = Math.hypot(across((wide + 0.5) * side, x), (cz + j + 0.5) * side - z) * scale;
      if (far < growth.reach) missing.push({ key, far, i: wide, j: cz + j });
    }
    let made = 0;
    this.missing = Infinity;
    if (missing.length) {
      missing.sort((a, b) => a.far - b.far);
      for (const m of missing) {
        const mx = (m.i + 0.5) * side, mz = (m.j + 0.5) * side, grade = layers.grade(mx, mz);
        // A square waits for ground worth standing on; the nearest ones for the finest.
        const spent = made > 0 && performance.now() - began > budget;
        const early = grade > (m.far < TILE * scale * 0.9 ? 1 : 2);
        // The nearest come first, so the first one left out is the nearest that is missing.
        if ((spent || early) && this.missing === Infinity) this.missing = m.far;
        if (spent) break;
        if (early) continue;
        const chunk: Chunk<T> = { x: m.i * side, z: m.j * side, size: side, scale: scaleAt(mz), held: null, at: new Vector3(), far: m.far, seen: true, low: 0, high: 60, grade };
        chunk.held = growth.make(chunk);
        this.live.set(m.key, chunk); made++;
      }
    }
    if (this.older && !made) { this.older = false; for (const [key, c] of this.live) if (key[0] === '~') { if (c.held) growth.drop(c.held); this.live.delete(key); } }
    for (const [key, c] of this.live) {
      const half = (c.size * scale) / 2;
      const dx = across(c.x, x) * scale, dz = (c.z - z) * scale;
      c.at.set(dx, 0, dz);
      c.far = Math.hypot(dx + half - camera.position.x, dz + half - camera.position.z);
      if (Math.hypot(dx + half, dz + half) > growth.reach + half * 3) { if (c.held) growth.drop(c.held); this.live.delete(key); continue; }
      if (!c.held) continue;
      this.ball.center.set(dx + half, (c.low + c.high) / 2 - (c.far * c.far) / 130000, dz + half);
      this.ball.radius = half * 1.42 + (c.high - c.low) / 2 + 20;
      c.seen = c.far < half * 2.2 || this.frustum.intersectsSphere(this.ball);
      if (growth.reseat && performance.now() - began < budget) {
        const grade = layers.grade(c.x + c.size / 2, c.z + c.size / 2);
        if (grade !== c.grade) { c.grade = grade; growth.reseat(c.held, c); }
      }
    }
  }
}
