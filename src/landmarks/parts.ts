import { BoxGeometry, BufferAttribute, BufferGeometry, CatmullRomCurve3, ColorManagement, ConeGeometry, CylinderGeometry, ExtrudeGeometry, IcosahedronGeometry, LatheGeometry, Matrix4, Quaternion, SphereGeometry, Shape, TubeGeometry, Vector2, Vector3 } from 'three';
import { Model, type Turn } from '../render/model.ts';

// Colours are display values here too: models are also built in a worker, which has its own switch.
ColorManagement.enabled = false;

export type P2 = readonly [number, number];
export type P3 = readonly [number, number, number];
export type Arch = 'round' | 'pointed' | 'flat';

/** `n` places evenly along a line of length `span` about 0, ends included. */
export const spread = (n: number, span: number): number[] => Array.from({ length: n }, (_, i) => (n < 2 ? 0 : (i / (n - 1) - 0.5) * span));
/** `n` angles round a circle. */
export const around = (n: number, from = 0): number[] => Array.from({ length: n }, (_, i) => from + (i / n) * Math.PI * 2);

export function random(seed: number): () => number {
  let s = seed | 0;
  return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** The same shape with one flat tone a face. */
export function facet(g: BufferGeometry): BufferGeometry {
  const out = g.index ? g.toNonIndexed() : g;
  out.deleteAttribute('normal'); out.computeVertexNormals();
  return out;
}
/** Faces given as triangles of points, flat. */
export function mesh(points: number[]): BufferGeometry {
  const g = new BufferGeometry(), solid: number[] = [], same = (i: number, j: number): boolean => Math.abs(points[i]! - points[j]!) + Math.abs(points[i + 1]! - points[j + 1]!) + Math.abs(points[i + 2]! - points[j + 2]!) < 1e-5;
  for (let i = 0; i < points.length; i += 9) if (!same(i, i + 3) && !same(i + 3, i + 6) && !same(i, i + 6)) for (let k = 0; k < 9; k++) solid.push(points[i + k]!);
  g.setAttribute('position', new BufferAttribute(new Float32Array(solid), 3)); g.computeVertexNormals();
  return g;
}
const quad = (out: number[], a: P3, b: P3, c: P3, d: P3): void => { out.push(...a, ...b, ...c, ...a, ...c, ...d); };

/** Outline of an opening on y = 0, from the foot at +x over the crown to the foot at -x. */
function outline(w: number, h: number, kind: Arch, parts: number): P2[] {
  const r = w / 2;
  if (kind === 'flat') return [[r, 0], [r, h], [-r, h], [-r, 0]];
  const rise = Math.min(h, kind === 'round' ? r : w * 0.866), curve: P2[] = [];
  for (let i = 0; i <= parts; i++) {
    if (kind === 'round') { const a = (i / parts) * Math.PI; curve.push([Math.cos(a) * r, h - rise + Math.sin(a) * rise]); }
    else { const t = (i / parts) * 2 - 1, a = (1 - Math.abs(t)) * (Math.PI / 3), x = Math.cos(a) * w - r; curve.push([t < 0 ? x : -x, h - rise + (Math.sin(a) / 0.866) * rise]); }
  }
  return [[r, 0], ...curve, [-r, 0]];
}

/** An irregular ring of points about 0, for a rock's plan. */
export function oval(n: number, rx: number, rz: number, rough = 0.12, seed = 1): P2[] {
  const next = random(seed);
  return around(n).map(a => { const k = 1 + (next() - 0.5) * 2 * rough; return [Math.cos(a) * rx * k, Math.sin(a) * rz * k] as const; });
}

/**
 * A model with frames inside frames and the pieces buildings repeat. Panes and arcades
 * face +z before their yaw; a yaw of PI faces the model's front, PI / 2 faces +x.
 */
export class Stage extends Model {
  private frame = new Matrix4();

  override add(geometry: BufferGeometry, colour: string, x = 0, y = 0, z = 0, turn: Turn = {}): this {
    const g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    if (turn.x) g.rotateX(turn.x);
    if (turn.z) g.rotateZ(turn.z);
    if (turn.y) g.rotateY(turn.y);
    g.translate(x, y, z).applyMatrix4(this.frame);
    if (this.frame.determinant() < 0) for (const name of ['position', 'normal']) {
      const v = g.getAttribute(name).array as Float32Array;
      for (let i = 0; i < v.length; i += 9) for (let k = 0; k < 3; k++) { const t = v[i + 3 + k]!; v[i + 3 + k] = v[i + 6 + k]!; v[i + 6 + k] = t; }
    }
    return super.add(g, colour);
  }
  /** Draws in a frame of its own; a negative scale mirrors. */
  at(x: number, y: number, z: number, turn: number | Turn, draw: () => void, scale: number | P3 = 1): this {
    const kept = this.frame.clone(), r = typeof turn === 'number' ? { y: turn } : turn, s = typeof scale === 'number' ? [scale, scale, scale] as const : scale;
    const m = new Matrix4().makeTranslation(x, y, z);
    if (r.y) m.multiply(new Matrix4().makeRotationY(r.y));
    if (r.z) m.multiply(new Matrix4().makeRotationZ(r.z));
    if (r.x) m.multiply(new Matrix4().makeRotationX(r.x));
    this.frame.multiply(m.scale(new Vector3(...s)));
    draw(); this.frame = kept;
    return this;
  }
  /** Everything drawn inside lights at night. */
  lit(draw: () => void, glow = 0.9): this { const kept = this.glow; this.glow = glow; draw(); this.glow = kept; return this; }

  override post(colour: string, low: number, high: number, h: number, x = 0, y = 0, z = 0, sides = 12, turn?: Turn): this {
    const g = new CylinderGeometry(high, low, h, sides).translate(0, h / 2, 0);
    return this.add(sides <= 8 ? facet(g) : g, colour, x, y, z, turn);
  }
  override spire(colour: string, r: number, h: number, x = 0, y = 0, z = 0, sides = 8, turn?: Turn): this {
    const g = new ConeGeometry(r, h, sides, 1, true).translate(0, h / 2, 0);
    return this.add(sides <= 8 ? facet(g) : g, colour, x, y, z, turn);
  }
  /** Coarser the smaller it is. */
  override ball(colour: string, r: number, x = 0, y = 0, z = 0, squash: [number, number, number] = [1, 1, 1], turn?: Turn): this {
    const n = r < 0.7 ? 6 : r < 1.6 ? 8 : r < 4 ? 14 : 20;
    return this.add(new SphereGeometry(r, n, Math.round(n * 0.65)).scale(...squash), colour, x, y, z, turn);
  }
  /** A post without its ends: cheap in rows. */
  column(colour: string, r: number, h: number, x = 0, y = 0, z = 0, sides = 8, high = r * 0.86): this {
    return this.add(new CylinderGeometry(high, r, h, sides, 1, true).translate(0, h / 2, 0), colour, x, y, z);
  }
  /** One flat four-cornered face, seen from both sides. */
  face(colour: string, a: P3, b: P3, c: P3, d: P3): this { const out: number[] = []; quad(out, a, b, c, d); return this.add(mesh(out), colour); }
  /** A square bar from one point to another. */
  beam(colour: string, a: P3, b: P3, thick: number): this {
    const from = new Vector3(...a), way = new Vector3(...b).sub(from), long = way.length();
    const g = facet(new CylinderGeometry(thick * 0.707, thick * 0.707, long, 4, 1, true).rotateY(Math.PI / 4).translate(0, long / 2, 0));
    g.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), way.divideScalar(long)));
    return this.add(g, colour, ...a);
  }
  /** A block whose top is another size than its foot; a top of 0 is a pyramid. */
  taper(colour: string, w: number, d: number, topW: number, topD: number, h: number, x = 0, y = 0, z = 0, turn?: Turn): this {
    const g = new BoxGeometry(1, h, 1).translate(0, h / 2, 0).toNonIndexed(), p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) { const top = p.getY(i) > h / 2; p.setX(i, p.getX(i) * (top ? topW : w)); p.setZ(i, p.getZ(i) * (top ? topD : d)); }
    return this.add(facet(g), colour, x, y, z, turn);
  }
  /** A roof with its ridge along x: `ridge` as long as `w` makes gables, shorter makes hips. */
  hip(colour: string, w: number, h: number, d: number, ridge: number, x = 0, y = 0, z = 0, turn?: Turn): this {
    const a = w / 2, b = d / 2, r = ridge / 2, out: number[] = [];
    quad(out, [-a, 0, b], [a, 0, b], [r, h, 0], [-r, h, 0]); quad(out, [a, 0, -b], [-a, 0, -b], [-r, h, 0], [r, h, 0]);
    out.push(a, 0, b, a, 0, -b, r, h, 0, -a, 0, -b, -a, 0, b, -r, h, 0);
    return this.add(mesh(out), colour, x, y, z, turn);
  }
  /** A turned profile of [radius, height] points, from the foot up. */
  lathe(colour: string, profile: readonly P2[], x = 0, y = 0, z = 0, sides = 20, turn?: Turn): this {
    const g = new LatheGeometry(profile.map(p => new Vector2(Math.max(p[0], 0), p[1])), sides);
    return this.add(sides <= 8 ? facet(g) : g, colour, x, y, z, turn);
  }
  /** Half a ball, `h` high. */
  dome(colour: string, r: number, h: number, x = 0, y = 0, z = 0, sides = 20, rings = 7): this {
    return this.lathe(colour, Array.from({ length: rings + 1 }, (_, i) => { const a = (i / rings) * (Math.PI / 2); return [Math.cos(a) * r, Math.sin(a) * h] as const; }), x, y, z, sides);
  }
  /** A thin panel standing on `y`, proud of its wall by `depth`: a window, a door, its trim. */
  pane(colour: string, w: number, h: number, x: number, y: number, z: number, yaw = 0, kind: Arch = 'flat', depth = 0.3, parts = 6): this {
    const o = outline(w, h, kind, parts), out: number[] = [];
    for (let i = 1; i < o.length - 1; i++) out.push(o[0]![0], o[0]![1], depth, o[i]![0], o[i]![1], depth, o[i + 1]![0], o[i + 1]![1], depth);
    for (let i = 0; i < o.length - 1; i++) { const [ax, ay] = o[i]!, [bx, by] = o[i + 1]!; quad(out, [ax, ay, 0], [bx, by, 0], [bx, by, depth], [ax, ay, depth]); }
    return this.add(mesh(out), colour, x, y, z, { y: yaw });
  }
  /** A window that lights at night, with a paler surround when `trim` is given. */
  window(colour: string, w: number, h: number, x: number, y: number, z: number, yaw = 0, kind: Arch = 'round', trim?: string): this {
    if (trim) this.pane(trim, w + 0.7, h + 0.4, x, y - 0.1, z, yaw, kind, 0.2, 4);
    return this.lit(() => this.pane(colour, w, h, x, y, z, yaw, kind, 0.4, 4));
  }
  /** A wall of `n` open arches along x, centred, `pitch` apart, its front at z = 0 and its back at -`depth`. */
  arcade(colour: string, n: number, pitch: number, h: number, w: number, open: number, depth: number, x = 0, y = 0, z = 0, yaw = 0, kind: Arch = 'round', parts = 6): this {
    const o = outline(w, open, kind, parts), out: number[] = [], a = pitch / 2;
    for (let k = 0; k < n; k++) {
      const c = (k - (n - 1) / 2) * pitch, r = w / 2;
      for (const [f, s] of [[0, 1], [-depth, -1]] as const) {
        const face = (x0: number, y0: number, x1: number, y1: number): void => {
          if (s > 0) quad(out, [c + x0, y0, f], [c + x1, y1, f], [c + x1, h, f], [c + x0, h, f]);
          else quad(out, [c + x1, y1, f], [c + x0, y0, f], [c + x0, h, f], [c + x1, h, f]);
        };
        face(-a, 0, -r, 0); face(r, 0, a, 0);
        for (let i = 1; i < o.length - 2; i++) face(o[i + 1]![0], o[i + 1]![1], o[i]![0], o[i]![1]);
      }
      for (let i = 0; i < o.length - 1; i++) { const [ax, ay] = o[i]!, [bx, by] = o[i + 1]!; quad(out, [c + ax, ay, 0], [c + ax, ay, -depth], [c + bx, by, -depth], [c + bx, by, 0]); }
    }
    const l = (n * pitch) / 2;
    quad(out, [-l, h, 0], [l, h, 0], [l, h, -depth], [-l, h, -depth]);
    quad(out, [l, 0, 0], [l, 0, -depth], [l, h, -depth], [l, h, 0]); quad(out, [-l, 0, -depth], [-l, 0, 0], [-l, h, 0], [-l, h, -depth]);
    return this.add(mesh(out), colour, x, y, z, { y: yaw });
  }
  /** Teeth along the top of a wall between two points of the plan. */
  merlons(colour: string, a: P2, b: P2, y: number, size = 1, h = 1.2, thick = 0.8): this {
    const dx = b[0] - a[0], dz = b[1] - a[1], long = Math.hypot(dx, dz), n = Math.max(1, Math.round(long / size / 2));
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; this.box(colour, size, h, thick, a[0] + dx * t, y, a[1] + dz * t, { y: -Math.atan2(dz, dx) }); }
    return this;
  }
  /** A straight wall between two points of the plan. */
  wall(colour: string, a: P2, b: P2, y: number, h: number, thick: number): this {
    const dx = b[0] - a[0], dz = b[1] - a[1];
    return this.box(colour, Math.hypot(dx, dz) + thick * 0.5, h, thick, (a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2, { y: -Math.atan2(dz, dx) });
  }
  /** Rock: a plan pushed in and out at each [height, size] level, broken into facets, closed on top. */
  crag(colour: string, plan: readonly P2[], levels: readonly P2[], rough = 1, seed = 3, x = 0, y = 0, z = 0): this {
    const next = random(seed), out: number[] = [], n = plan.length;
    const rings = levels.map(([h, k], l) => plan.map(([px, pz]) => {
      const j = l === levels.length - 1 ? 0 : (next() - 0.5) * 2 * rough, r = Math.hypot(px, pz) || 1;
      return [px * k + (px / r) * j, h + (l && l < levels.length - 1 ? (next() - 0.5) * rough : 0), pz * k + (pz / r) * j] as const;
    }));
    for (let l = 0; l < rings.length - 1; l++) for (let i = 0; i < n; i++) { const a = rings[l]!, b = rings[l + 1]!, j = (i + 1) % n; quad(out, a[j]!, a[i]!, b[i]!, b[j]!); }
    const top = rings[rings.length - 1]!, h = levels[levels.length - 1]![0];
    for (let i = 0; i < n; i++) out.push(...top[(i + 1) % n]!, ...top[i]!, 0, h, 0);
    return this.add(mesh(out), colour, x, y, z);
  }
  cypress(x: number, y: number, z: number, h = 8, colour = '#2f6650'): this {
    return this.lathe(colour, [[0, 0], [h * 0.12, h * 0.12], [h * 0.13, h * 0.35], [h * 0.07, h * 0.75], [0, h]], x, y, z, 7);
  }
  /** A round-headed tree. */
  tree(x: number, y: number, z: number, r = 2.4, colour = '#4f8a50'): this {
    this.column('#8a5a44', r * 0.16, r, x, y, z, 5);
    return this.add(facet(new IcosahedronGeometry(r, 1).scale(1, 0.86, 1)), colour, x, y + r * 1.55, z, { y: x * 3 + z });
  }
  fir(x: number, y: number, z: number, h = 8, colour = '#2b5f55'): this {
    return this.spire(colour, h * 0.24, h * 0.62, x, y + h * 0.1, z, 7).spire(colour, h * 0.17, h * 0.55, x, y + h * 0.45, z, 7);
  }
}

/** One ring of a loft: height, half width, half depth, and where its middle is. */
export type Ring = readonly [y: number, rx: number, rz?: number, x?: number, z?: number];
function skin(points: number[], faces: number[], crisp = false): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(points), 3)); g.setIndex(faces);
  if (crisp) return facet(g);
  g.computeVertexNormals();
  return g;
}
/**
 * A skin over rings given from the ground up, its ends closed unless `open`. `power` 2 is an ellipse, more is squarer;
 * `ripple` scales the radius by angle (0 is +z, a quarter turn is +x) and by height 0..1.
 */
export function loft(rings: readonly Ring[], sides = 16, o: { power?: number; ripple?: (angle: number, t: number) => number; crisp?: boolean; phase?: number; open?: boolean } = {}): BufferGeometry {
  const p: number[] = [], f: number[] = [], e = 2 / (o.power ?? 2), n = rings.length;
  const bow = (v: number): number => Math.sign(v) * Math.abs(v) ** e;
  rings.forEach(([y, rx, rz = rx, x = 0, z = 0], j) => around(sides, o.phase).forEach(a => {
    const k = o.ripple?.(a, j / (n - 1)) ?? 1;
    p.push(x + bow(Math.sin(a)) * rx * k, y, z + bow(Math.cos(a)) * rz * k);
  }));
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < sides; i++) { const a = j * sides + i, b = j * sides + ((i + 1) % sides); f.push(a, b, b + sides, a, b + sides, a + sides); }
  if (!o.open) for (const j of [0, n - 1]) {
    const [y, rx, , x = 0, z = 0] = rings[j]!, c = p.length / 3;
    if (rx < 0.02) continue;
    p.push(x, y, z, ...p.slice(j * sides * 3, (j + 1) * sides * 3));
    for (let i = 0; i < sides; i++) { const a = c + 1 + i, b = c + 1 + ((i + 1) % sides); f.push(c, j ? a : b, j ? b : a); }
  }
  return skin(p, f, o.crisp);
}
/** A plan of [x, z] corners raised to `h`. */
export function slab(plan: readonly P2[], h: number): BufferGeometry {
  return new ExtrudeGeometry(new Shape(plan.map(([x, z]) => new Vector2(x, -z))), { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2);
}
/** An outline of [x, y] corners `d` thick, its middle on z = 0. */
export function cut(line: readonly P2[], d: number): BufferGeometry {
  return new ExtrudeGeometry(new Shape(line.map(([x, y]) => new Vector2(x, y))), { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2);
}
/** A road on masonry from the end of a bridge down into the ground: from the origin along +x, by points of [x, height of the road]. */
export function ramp(m: Stage, line: readonly P2[], wide: number, stone: string, pale: string, road: string, shade: string): void {
  const end = line.at(-1)![0], high = (x: number): number => { const i = Math.max(line.findIndex(p => p[0] >= x), 1), [a, b] = line[i - 1]!, [c, d] = line[i]!; return b + ((x - a) / (c - a)) * (d - b); };
  const strip = (low: number, top: number, d: number, colour: string, z = 0): void => { m.add(cut([...line.map(([x, y]): P2 => [x, y + low]), ...line.map(([x, y]): P2 => [x, y + top]).reverse()], d), colour, 0, 0, z); };
  m.add(cut([[line[0]![0], -9], [end, -9], ...line.map(([x, y]): P2 => [x, y - 0.2]).reverse()], wide), stone);
  strip(-0.2, 0, wide - 1, road); strip(0, 0.06, 0.24, pale);
  for (const s of [-1, 1]) {
    strip(-0.7, 0.9, 0.6, pale, (s * wide) / 2);
    // Blind arches, as deep as the ground lets them show.
    for (let x = line[0]![0] + 3.4; x < end - 3; x += 5.6) if (high(x + 1.7) > 2) m.pane(shade, 3.4, high(x + 1.7) + 3.8, x, -5, (s * wide) / 2, s > 0 ? 0 : Math.PI, 'round', 0.12);
  }
}
/** Rounds of ground, for `clear`, along a line in the model. */
export const along = ([ax, az]: P2, [bx, bz]: P2, r: number): P3[] => { const n = Math.ceil(Math.hypot(bx - ax, bz - az) / r); return Array.from({ length: n + 1 }, (_, i): P3 => [ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n, r]); };
/** A round line through points. */
export const cord = (points: readonly P3[], r: number, sides = 6, steps = points.length * 4): BufferGeometry =>
  new TubeGeometry(new CatmullRomCurve3(points.map(p => new Vector3(...p))), steps, r, sides);

/** Flat panes, `nx` by `ny` at a pitch of dx, dy, each w by h, facing +z before the yaw: a tower's windows, a share of them lit. */
export function panes(m: Model, colour: string, [nx, ny, dx, dy, w, h]: readonly [number, number, number, number, number, number], x: number, y: number, z: number, yaw = 0, lit = 0.45): void {
  const roll = random(nx * 7 + ny * 13 + x * 31 + y * 5 + z * 17), dark: number[] = [], light: number[] = [], kept = m.glow;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const a = (i - (nx - 1) / 2) * dx - w / 2, b = j * dy;
    quad(roll() < lit ? light : dark, [a, b, 0], [a + w, b, 0], [a + w, b + h, 0], [a, b + h, 0]);
  }
  if (dark.length) m.add(mesh(dark), colour, x, y, z, { y: yaw });
  m.glow = 0.9;
  if (light.length) m.add(mesh(light), colour, x, y, z, { y: yaw });
  m.glow = kept;
}

export interface Eaves { ridge?: P2; sag?: number; flare?: number; thick?: number; ribs?: number }
/**
 * A tiled roof of the East, its eaves w by d on y = 0, climbing `h` to a ridge. It sags and its corners
 * lift. Tiles, then the fascia and soffit under them, then `ribs` raised rows of tile.
 */
export function eaves(m: Model, tile: string, under: string, w: number, d: number, h: number, x = 0, y = 0, z = 0, o: Eaves = {}, rows = tile): void {
  const [rw, rd] = o.ridge ?? [0, 0], sag = o.sag ?? 1.4, flare = o.flare ?? h * 0.18, thick = o.thick ?? 0.4, nu = 8, nv = 3;
  const top: number[] = [], tops: number[] = [], low: number[] = [], lows: number[] = [], rib: number[] = [], ribs: number[] = [];
  for (let side = 0; side < 4; side++) {
    const long = side % 2 ? d : w, ridge = side % 2 ? rd : rw, out = side % 2 ? w : d, inner = side % 2 ? rw : rd, sign = side < 2 ? 0.5 : -0.5;
    const spot = (s: number, t: number, up = 0): P3 => {
      const u = s * (long + (ridge - long) * t) * sign, v = (out + (inner - out) * t) * sign, high = h * t ** sag + flare * Math.abs(s) ** 3.5 * (1 - t) ** 2 + up;
      return side % 2 ? [v, high, -u] : [u, high, v];
    };
    const base = top.length / 3, foot = low.length / 3;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) top.push(...spot((i / nu) * 2 - 1, j / nv));
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = base + j * (nu + 1) + i; tops.push(a, a + 1, a + nu + 2, a, a + nu + 2, a + nu + 1); }
    for (let i = 0; i <= nu; i++) { const s = (i / nu) * 2 - 1; low.push(...spot(s, 0), ...spot(s, 0, -thick), ...spot(s, 0.35, -thick - h * 0.35 ** sag)); }
    for (let i = 0; i < nu; i++) for (const k of [0, 1]) { const a = foot + i * 3 + k; lows.push(a + 1, a + 4, a + 3, a + 1, a + 3, a); }
    const n = Math.round(((o.ribs ?? 0) * long) / Math.max(w, d));
    for (let i = 1; i < n; i++) {
      // Rows run square to the eave and stop at the hip.
      const c = (i / n) * 2 - 1, end = Math.abs(c) * long > ridge ? (1 - Math.abs(c)) / (1 - ridge / long) : 1, r = Math.min(0.28, long / n / 5), k = rib.length / 3;
      for (let j = 0; j <= 2; j++) {
        const t = (j / 2) * end * 0.98, wide = Math.max(long + (ridge - long) * t, 0.01), s = (c * long) / wide, ds = (r * 2) / wide;
        rib.push(...spot(s - ds, t), ...spot(s, t, r * 1.3), ...spot(s + ds, t));
      }
      for (let j = 0; j < 2; j++) for (const q of [0, 1]) { const a = k + j * 3 + q; ribs.push(a, a + 1, a + 4, a, a + 4, a + 3); }
    }
  }
  m.add(skin(top, tops), tile, x, y, z).add(skin(low, lows, true), under, x, y, z);
  if (rib.length) m.add(skin(rib, ribs, true), rows, x, y, z);
}
/** A flight of `n` steps climbing from z = 0 toward +z before its yaw. */
export function stairs(m: Model, colour: string, w: number, h: number, run: number, n: number, x: number, y: number, z: number, yaw = 0): void {
  const line: P2[] = [[0, -1]];
  for (let i = 0; i < n; i++) line.push([(i * run) / n, ((i + 1) * h) / n], [((i + 1) * run) / n, ((i + 1) * h) / n]);
  m.add(cut([...line, [run, -1]], w).rotateY(-Math.PI / 2), colour, x, y, z, { y: yaw });
}
export function palm(m: Model, x: number, y: number, z: number, s = 1, colour = '#5f9a4c'): void {
  m.post('#a97c50', 0.35 * s, 0.22 * s, 7 * s, x, y - 0.5, z, 5);
  const out: number[] = [], t = 6.4 * s + y;
  for (const a of around(7, x)) {
    const c = Math.cos(a) * s, q = Math.sin(a) * s, left: P3 = [x + c * 1.6 - q * 0.6, t + 0.7 * s, z + q * 1.6 + c * 0.6], right: P3 = [x + c * 1.6 + q * 0.6, t + 0.7 * s, z + q * 1.6 - c * 0.6];
    quad(out, [x, t, z], left, [x + c * 3.2, t - 1.1 * s, z + q * 3.2], right);
  }
  m.add(mesh(out), colour);
}
