import { BufferAttribute, BufferGeometry, CatmullRomCurve3, CylinderGeometry, Quaternion, SphereGeometry, TorusGeometry, TubeGeometry, Vector3 } from 'three';
import { Model, type Turn } from '../render/model.ts';

export type Point = [number, number, number];
export type Track = (at: number) => number;
export type Surface = (u: number, v: number) => Point;

/** What a painted piece is; the livery decides its colour. A hex colour is a piece no livery touches. */
export const SLOTS = { fixed: 0, hull: 1, wing: 2, fin: 3, float: 4, cowl: 5, tail: 6, accent: 7, body: 8, wingPlain: 9, cloth: 10, dial: 11, wood: 12, turned: 13, blade: 14 } as const;
export type Slot = keyof typeof SLOTS;

/** Pieces of one mesh. Every vertex carries `skin`: where it is on its panel, and the panel's slot. */
export class Kit {
  private readonly model = new Model();
  /** The slot is given by name; `tint` is the colour of the slots that read it (wood, dials). */
  add(g: BufferGeometry, paint: Slot | `#${string}`, x = 0, y = 0, z = 0, turn: Turn = {}, tint = '#ffffff'): this {
    const p = g.getAttribute('position'), spot = g.getAttribute('spot'), skin = new Float32Array(p.count * 4), hex = paint.startsWith('#');
    const slot = hex ? 0 : SLOTS[paint as Slot];
    for (let i = 0; i < p.count; i++) {
      if (spot) skin.set([spot.getX(i), spot.getY(i), spot.getZ(i), slot], i * 4);
      else skin.set([p.getX(i), p.getY(i), p.getZ(i), slot], i * 4);
    }
    const own = new BufferGeometry();
    own.setIndex(g.index); own.setAttribute('position', p); own.setAttribute('normal', g.getAttribute('normal')); own.setAttribute('skin', new BufferAttribute(skin, 4));
    this.model.add(own, hex ? paint : tint, x, y, z, turn);
    return this;
  }
  /** Pieces added inside `draw` shine by themselves at night. */
  lit(glow: number, draw: () => void): this { this.model.glow = glow; draw(); this.model.glow = 0; return this; }
  build(): BufferGeometry { return this.model.build(); }

  rod(paint: Slot | `#${string}`, a: Point, b: Point, r: number, sides = 8): this {
    const d = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), h = d.length(), g = new CylinderGeometry(r, r, h, sides, 1, false).translate(0, h / 2, 0);
    return this.add(turned(g, d), paint, ...a);
  }
  /** A streamlined strut, its long side along z. */
  strut(paint: Slot | `#${string}`, a: Point, b: Point, chord = 0.26, thick = 0.075): this {
    const s: Surface = (u, v) => {
      const t = u * Math.PI * 2, c = Math.cos(t), k = lerp(a, b, v);
      return [k[0] + Math.sin(t) * thick * 0.5 * (1 - 0.35 * c), k[1], k[2] + c * chord * 0.5];
    };
    return this.add(sheet(s, steps(0, 1, 16), [0, 1]), paint);
  }
  pipe(paint: Slot | `#${string}`, points: Point[], r: number, sides = 10, closed = false, fine = 4): this {
    const curve = new CatmullRomCurve3(points.map(p => new Vector3(...p)), closed, 'catmullrom', 0.5);
    this.add(new TubeGeometry(curve, points.length * fine, r, sides, closed), paint);
    if (!closed) for (const [end, near] of [[0, 1], [points.length - 1, points.length - 2]] as const) this.add(turned(new CylinderGeometry(r, r, 0.004, sides), new Vector3(...points[end]!).sub(new Vector3(...points[near]!))), paint, ...points[end]!);
    return this;
  }
  ball(paint: Slot | `#${string}`, r: number, x: number, y: number, z: number, squash: Point = [1, 1, 1], turn?: Turn, detail = 14): this {
    const g = new SphereGeometry(r, detail, Math.ceil(detail * 0.7)).scale(...squash);
    return this.add(g, paint, x, y, z, turn);
  }
  hoop(paint: Slot | `#${string}`, r: number, tube: number, x: number, y: number, z: number, turn?: Turn, sides = 24): this {
    return this.add(new TorusGeometry(r, tube, 8, sides), paint, x, y, z, turn);
  }
}

function turned(g: BufferGeometry, along: Vector3): BufferGeometry {
  const d = along.clone().normalize(), up = new Vector3(0, 1, 0), axis = new Vector3().crossVectors(up, d), m = Math.acos(Math.min(Math.max(d.y, -1), 1));
  if (axis.lengthSq() < 1e-9) return d.y < 0 ? g.rotateX(Math.PI) : g;
  return g.applyQuaternion(quaternion(axis.normalize(), m));
}
const quaternion = (axis: Vector3, angle: number): Quaternion => new Quaternion().setFromAxisAngle(axis, angle);

export const lerp = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const steps = (from: number, to: number, n: number): number[] => Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n);
export const smooth = (a: number, b: number, x: number): number => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };

/** A curve through its points that never overshoots them; with `round`, straight runs with softened corners. */
export function track(points: [number, number][], round = 0): Track {
  const n = points.length, line: Track = x => {
    if (x <= points[0]![0]) return points[0]![1];
    for (let i = 1; i < n; i++) { const [b, q] = points[i]!; if (x <= b) { const [a, p] = points[i - 1]!; return p + ((q - p) * (x - a)) / (b - a); } }
    return points[n - 1]![1];
  };
  if (round) return x => { let s = 0; for (let i = -3; i <= 3; i++) s += line(x + (i / 3) * round); return s / 7; };
  const rise = points.slice(1).map(([x, y], i) => (y - points[i]![1]) / (x - points[i]![0]));
  const slope = points.map((_, i) => { const a = rise[i - 1], b = rise[i]; return a === undefined ? b ?? 0 : b === undefined ? a : a * b <= 0 ? 0 : (2 * a * b) / (a + b); });
  return x => {
    if (x <= points[0]![0]) return points[0]![1];
    for (let i = 1; i < n; i++) {
      const [b, q] = points[i]!;
      if (x <= b) {
        const [a, p] = points[i - 1]!, h = b - a, t = (x - a) / h, t2 = t * t, t3 = t2 * t;
        return p * (2 * t3 - 3 * t2 + 1) + h * slope[i - 1]! * (t3 - 2 * t2 + t) + q * (3 * t2 - 2 * t3) + h * slope[i]! * (t3 - t2);
      }
    }
    return points[n - 1]![1];
  };
}

export interface SheetOptions {
  /** Livery coordinates of a point; its own position by default. */
  spot?: (u: number, v: number, p: Point) => Point;
  /** True for the cells left out, by their middle. */
  hole?: (u: number, v: number) => boolean;
  /** Which way is out; away from the sheet's own middle by default. */
  face?: Point;
}

/** A surface laid over a grid, with the normals of the surface and not of the grid. */
export function sheet(at: Surface, us: number[], vs: number[], { spot, hole, face }: SheetOptions = {}): BufferGeometry {
  const w = us.length, h = vs.length, p = new Float32Array(w * h * 3), n = new Float32Array(w * h * 3), s = new Float32Array(w * h * 3), index: number[] = [];
  const eu = (us[w - 1]! - us[0]!) * 1e-3, ev = (vs[h - 1]! - vs[0]!) * 1e-3, mid: Point = [0, 0, 0];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    // Slopes are taken towards the inside of the sheet, so a crease at its edge stays crisp.
    const u = us[i]!, v = vs[j]!, du = i === w - 1 ? -eu : eu, dv = j === h - 1 ? -ev : ev, k = (j * w + i) * 3, a = at(u, v);
    let b = at(u + du, v), c = at(u, v + dv);
    if (Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) < 1e-7) { const q = at(u, v + dv * 8); b = at(u + du, v + dv * 8); b = [b[0] - q[0] + a[0], b[1] - q[1] + a[1], b[2] - q[2] + a[2]]; }
    if (Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]) < 1e-7) { const q = at(u + du * 8, v); c = at(u + du * 8, v + dv); c = [c[0] - q[0] + a[0], c[1] - q[1] + a[1], c[2] - q[2] + a[2]]; }
    const f = Math.sign(du * dv), ax = (b[0] - a[0]) * f, ay = (b[1] - a[1]) * f, az = (b[2] - a[2]) * f, bx = c[0] - a[0], by = c[1] - a[1], bz = c[2] - a[2];
    const x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, l = Math.hypot(x, y, z) || 1;
    p.set(a, k); n.set([x / l, y / l, z / l], k); s.set(spot ? spot(u, v, a) : a, k);
    mid[0] += a[0]; mid[1] += a[1]; mid[2] += a[2];
  }
  const count = w * h;
  let out = 0;
  for (let k = 0; k < count * 3; k += 3) out += face ? n[k]! * face[0] + n[k + 1]! * face[1] + n[k + 2]! * face[2]
    : n[k]! * (p[k]! - mid[0] / count) + n[k + 1]! * (p[k + 1]! - mid[1] / count) + n[k + 2]! * (p[k + 2]! - mid[2] / count);
  if (out < 0) for (let k = 0; k < n.length; k++) n[k] = -n[k]!;
  for (let j = 0; j < h - 1; j++) for (let i = 0; i < w - 1; i++) {
    if (hole?.((us[i]! + us[i + 1]!) / 2, (vs[j]! + vs[j + 1]!) / 2)) continue;
    const a = j * w + i, b = a + 1, c = a + w, d = c + 1;
    if (out < 0) index.push(a, c, b, b, c, d); else index.push(a, b, c, b, d, c);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(p, 3)); g.setAttribute('normal', new BufferAttribute(n, 3)); g.setAttribute('spot', new BufferAttribute(s, 3));
  g.setIndex(index);
  return g;
}

/** A shape turned round the z axis: pairs of [z, radius]. Smooth along its length, or a crisp edge at every point. */
export function lathe(profile: [number, number][], sides = 32, crisp = false, fine = 4): BufferGeometry[] {
  const spot = (u: number, _: number, p: Point): Point => [p[2], u, Math.hypot(p[0], p[1])], round = steps(0, 1, sides);
  const at = (z: number, r: number, u: number): Point => [Math.sin(u * Math.PI * 2) * r, Math.cos(u * Math.PI * 2) * r, z];
  // The winding of the profile says which side is out: front to back along the outside.
  const along = (curve: (t: number) => [number, number], t0: number, t1: number, n: number): BufferGeometry => {
    const g = sheet((u, v) => { const [z, r] = curve(v); return at(z, r, u); }, round, steps(t0, t1, n), { spot, face: [0, 0, 0] });
    return outward(g, curve, t0, t1);
  };
  if (crisp) return profile.slice(1).map((b, i) => { const a = profile[i]!; return along(t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], 0, 1, 1); });
  const curve = new CatmullRomCurve3(profile.map(([z, r]) => new Vector3(z, r, 0)), false, 'centripetal'), q = new Vector3();
  return [along(t => { curve.getPoint(Math.min(Math.max(t, 0), 1), q); return [q.x, Math.max(q.y, 0)]; }, 0, 1, (profile.length - 1) * fine)];
}

function outward(g: BufferGeometry, curve: (t: number) => [number, number], t0: number, t1: number): BufferGeometry {
  const [z0, r0] = curve(t0), [z1, r1] = curve(t0 + (t1 - t0) * 0.02), n = g.getAttribute('normal'), dz = z1 - z0, dr = r1 - r0;
  // At the top of the turn (x = 0) the outside normal of a front-to-back run points to +y, of a closing run to +z.
  const want = n.getY(0) * dz - n.getZ(0) * dr;
  if (want < 0) flip(g);
  return g;
}

export function flip(g: BufferGeometry): BufferGeometry {
  const n = g.getAttribute('normal').array as Float32Array, i = g.index!.array;
  for (let k = 0; k < n.length; k++) n[k] = -n[k]!;
  for (let k = 0; k < i.length; k += 3) { const a = i[k]!; i[k] = i[k + 1]!; i[k + 1] = a; }
  return g;
}

export interface Hull {
  /** Half width, height over and depth under the centre line, and the line itself, along z. */
  w: Track; top: Track; bottom: Track; y: Track;
  /** 2 is round, 4 is a box with round corners, 1.2 is a keel. */
  over: Track; under: Track;
}

/** The point of a hull at z and an angle: 0 is +x, a quarter turn the top. */
export function hullPoint(h: Hull, z: number, a: number, out = 0): Point {
  const c = Math.cos(a), s = Math.sin(a), p = s > 0 ? h.over(z) : h.under(z), k = (Math.abs(c) ** p + Math.abs(s) ** p) ** (-1 / p);
  return [c * k * (h.w(z) + out), s * k * ((s > 0 ? h.top(z) : h.bottom(z)) + out) + h.y(z), z];
}

/** The angle at which a section of this power reaches `height` of its top. */
export const angleAt = (height: number, power: number): number => Math.atan2(height, (1 - height ** power) ** (1 / power));

/** Part of a hull's skin. The livery reads its length and its height from -1 to 1. */
export const hullSheet = (h: Hull, zs: number[], angles: number[], hole?: (z: number, a: number) => boolean): BufferGeometry =>
  sheet((z, a) => hullPoint(h, z, a), zs, angles, { hole, spot: (z, a, p) => { const d = p[1] - h.y(z); return [z, Math.sin(a) > 0 ? d / h.top(z) : d / h.bottom(z), p[0]]; } });

/** A flat end: a fan of the section at z, looking along `way`. */
export const hullEnd = (h: Hull, z: number, way: 1 | -1, a0 = 0, a1 = Math.PI * 2): BufferGeometry =>
  sheet((a, t) => { const p = hullPoint(h, z, a); return [p[0] * t, h.y(z) + (p[1] - h.y(z)) * t, z]; }, steps(a0, a1, 32), [0, 1], { face: [0, 0, way], spot: (_a, _t, p) => [z, p[1] - h.y(z), p[0]] });

export interface Foil {
  span: number;
  /** Chord, z of the leading edge, rise and thickness over chord, along the span from 0 to 1. */
  chord: Track; lead: Track; rise: Track; thick: Track;
  camber?: number;
  /** From along the span, up and z to the frame. */
  place(along: number, up: number, z: number): Point;
  spot(along: number, z: number, chord: number, p: Point): Point;
}

const half = (x: number): number => 5 * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4);
function foilPoint(f: Foil, t: number, x: number, side: number): Point {
  const c = Math.max(f.chord(t), 1e-3), y = (side * half(x) * f.thick(t) + (f.camber ?? 0) * 4 * x * (1 - x)) * c;
  return f.place(t * f.span, f.rise(t) + y, f.lead(t) + x * c);
}
const foilSpot = (f: Foil, x: (v: number) => number) => (t: number, v: number, p: Point): Point => f.spot(t * f.span, f.lead(t) + x(v) * f.chord(t), x(v), p);

/** A panel of a wing between two chord fractions, closed where it is cut. `ribs` closes its ends. */
export function foil(f: Foil, ts: number[], c0: number, c1: number, ribs = [false, false], n = 9): BufferGeometry[] {
  const made: BufferGeometry[] = [], up = subtract(f.place(0, 1, 0), f.place(0, 0, 0)), out = subtract(f.place(1, 0, 0), f.place(0, 0, 0));
  if (c0 === 0) made.push(sheet((t, q) => foilPoint(f, t, q * q, q < 0 ? -1 : 1), ts, [...steps(-Math.sqrt(c1), 0, n), ...steps(0, Math.sqrt(c1), n).slice(1)], { spot: foilSpot(f, q => q * q) }));
  else for (const side of [1, -1]) made.push(sheet((t, x) => foilPoint(f, t, x, side), ts, steps(c0, c1, 3), { spot: foilSpot(f, x => x), face: up.map(v => v * side) as Point }));
  const web = (x: number, way: number): BufferGeometry => sheet((t, s) => foilPoint(f, t, x, s), ts, [-1, 1], { spot: foilSpot(f, () => x), face: [0, 0, way] });
  if (c0 > 0) made.push(web(c0, -1));
  if (c1 < 1) made.push(web(c1, 1));
  ribs.forEach((on, i) => {
    if (on) made.push(sheet((x, s) => foilPoint(f, ts[i ? ts.length - 1 : 0]!, x, s), steps(Math.max(c0, 1e-4), c1, 8), [-1, 1], { face: out.map(v => v * (i ? 1 : -1)) as Point, spot: (x, _s, p) => f.spot(ts[i ? ts.length - 1 : 0]! * f.span, p[2], x, p) }));
  });
  return made;
}
const subtract = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

/** Spans thickened towards a rounded tip. */
export const toTip = (from: number, n: number): number[] => Array.from({ length: n + 1 }, (_, i) => from + (1 - from) * Math.sin(((i / n) * Math.PI) / 2));
/** 1 along the span and round at the tip, from `at`. */
export const roundTip = (at: number, power = 2.2) => (t: number): number => t <= at ? 1 : Math.sqrt(Math.max(1 - ((t - at) / (1 - at)) ** power, 0.0008));

/** Hinged pieces turn on the line between two points. */
export interface Hinge { at: Vector3; axis: Vector3 }
export const hingeOf = (f: Foil, t0: number, t1: number, c: number): Hinge => {
  const mid = (t: number): Vector3 => new Vector3(...foilPoint(f, t, c, 1)).add(new Vector3(...foilPoint(f, t, c, -1))).multiplyScalar(0.5), a = mid(t0);
  return { at: a, axis: mid(t1).sub(a).normalize() };
};
