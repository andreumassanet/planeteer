import { BufferAttribute, BufferGeometry, Group, Mesh, type ShaderMaterial } from 'three';
import { across, scaleAt, xOf, zOf } from '../planet/chart.ts';
import type { Layers } from '../planet/layers.ts';
import { solid } from '../render/model.ts';
import { type Built } from './build.worker.ts';
import { LANDMARKS } from './index.ts';
import type { Landmark } from './landmark.ts';

const GRID = 64, NEAR = 7000, CELL = 2 ** 13;

interface Stood { slug: string; landmark: Landmark; x: number; z: number; scale: number; mesh: Mesh | null; asked: boolean; built: Built | null; y: number; high: number }

/** The landmarks near the plane, on their ground. */
export class Stand {
  readonly group = new Group();
  private readonly material: ShaderMaterial = solid();
  private readonly worker = new Worker(new URL('./build.worker.ts', import.meta.url), { type: 'module' });
  private readonly all: Stood[] = [];
  private readonly cells = new Map<number, Stood[]>();
  /** Rounds of ground kept clear, by cell: where on the chart, and map units. */
  private readonly kept = new Map<number, [number, number, number][]>();
  private wait = 0;
  /** Units to the nearest one that is still being built. */
  missing = 0;

  constructor(private readonly layers: Layers) {
    for (const [slug, landmark] of LANDMARKS) {
      const x = xOf(landmark.lon), z = zOf(landmark.lat), scale = scaleAt(z), a = (landmark.turn * Math.PI) / 180, c = Math.cos(a) / scale, n = Math.sin(a) / scale;
      const clear = [[0, 0, landmark.keep] as const, ...landmark.clear ?? []], stood: Stood = { slug, landmark, x, z, scale, mesh: null, asked: false, built: null, y: 0, high: 0 };
      for (const [u, v, r] of clear) this.reserve(x + u * c - v * n, z + u * n + v * c, r);
      this.all.push(stood);
      this.file(this.cells, stood, x, z, (200 + Math.max(...clear.map(([u, v, r]) => Math.hypot(u, v) + r))) / scale);
    }
    this.worker.onmessage = ({ data }: MessageEvent<Built>) => this.raise(data);
  }

  private key(x: number, z: number): number { return Math.floor(z / CELL) * 1024 + (((Math.floor(x / CELL) % 512) + 512) % 512); }

  /** Puts a thing in every cell within reach of it. */
  private file<T>(cells: Map<number, T[]>, thing: T, x: number, z: number, reach: number): void {
    const n = Math.ceil(reach / CELL);
    for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const key = this.key(x + i * CELL, z + j * CELL), list = cells.get(key); if (list) list.push(thing); else cells.set(key, [thing]); }
  }

  private raise(built: Built): void {
    const stood = this.all.find(s => s.slug === built.slug)!, geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(built.position, 3));
    geometry.setAttribute('normal', new BufferAttribute(built.normal, 3));
    geometry.setAttribute('tint', new BufferAttribute(built.tint, 4));
    const mesh = new Mesh(geometry, this.material);
    // Before the ground, which then is not painted where they stand.
    mesh.renderOrder = -4;
    mesh.frustumCulled = false;
    mesh.rotation.y = (-stood.landmark.turn * Math.PI) / 180;
    stood.mesh = mesh; stood.built = built; stood.high = built.high;
    this.group.add(mesh);
    this.seat(stood);
  }

  private seat(stood: Stood): void { const { ground, afloat, lift = 0 } = stood.landmark; stood.y = ground?.base ?? (afloat ? 0 : Math.max(this.layers.height(stood.x, stood.z), 0)) + lift; }

  update(x: number, z: number, dt: number): void {
    const scale = scaleAt(z), slow = (this.wait -= dt) <= 0;
    if (slow) { this.wait = 0.5; this.missing = Infinity; }
    for (const stood of this.all) {
      if (!slow && !stood.mesh) continue;
      const dx = across(stood.x, x) * scale, dz = (stood.z - z) * scale, far = Math.hypot(dx, dz), reach = NEAR + stood.high * 30;
      if (far < reach && !stood.asked) { stood.asked = true; this.worker.postMessage(stood.slug); }
      if (!stood.mesh) { if (far < reach) this.missing = Math.min(this.missing, far); continue; }
      if (far > reach + 3000) { this.group.remove(stood.mesh); stood.mesh.geometry.dispose(); stood.mesh = null; stood.built = null; stood.asked = false; continue; }
      if (slow) this.seat(stood);
      stood.mesh.position.set(dx, stood.y, dz);
    }
  }

  /** Keeps a round of ground clear, so that nothing else is put there. */
  reserve(x: number, z: number, units: number): void { const r = units / scaleAt(z); this.file(this.kept, [x, z, r], x, z, r + 600); }

  /** Rounds of ground kept clear about a place, four at most: where on the chart, and map units. */
  rounds(x: number, z: number): [number, number, number][] {
    return (this.kept.get(this.key(x, z)) ?? []).filter(([a, b, r]) => Math.hypot(across(a, x), b - z) < r + 600).sort((p, q) => Math.hypot(across(p[0], x), p[1] - z) - Math.hypot(across(q[0], x), q[1] - z)).slice(0, 4);
  }

  /** Whether a place belongs to a landmark, so nothing else is put there. */
  taken(x: number, z: number): boolean {
    for (const [a, b, r] of this.kept.get(this.key(x, z)) ?? []) if (Math.hypot(across(a, x), b - z) < r) return true;
    return false;
  }

  /** Units over the ground that stand there; what can be flown under does not count. */
  top(x: number, z: number): number {
    let most = 0;
    for (const s of this.cells.get(this.key(x, z)) ?? []) {
      if (!s.built) continue;
      const dx = across(x, s.x) * s.scale, dz = (z - s.z) * s.scale, a = (s.landmark.turn * Math.PI) / 180, c = Math.cos(a), n = Math.sin(a);
      const u = Math.floor((((dx * c + dz * n) / s.built.half + 1) / 2) * GRID), v = Math.floor((((dz * c - dx * n) / s.built.half + 1) / 2) * GRID);
      if (u < 0 || v < 0 || u >= GRID || v >= GRID) continue;
      const top = s.built.tops[v * GRID + u]!;
      if (top > 0) most = Math.max(most, s.y + top - Math.max(this.layers.height(x, z), 0));
    }
    return most;
  }

  /** The nearest one and how far it is, in units. */
  nearest(x: number, z: number): { landmark: Landmark; far: number } | null {
    let best: { landmark: Landmark; far: number } | null = null;
    for (const s of this.all) { const far = Math.hypot(across(s.x, x), s.z - z) * s.scale; if (!best || far < best.far) best = { landmark: s.landmark, far }; }
    return best;
  }
}
