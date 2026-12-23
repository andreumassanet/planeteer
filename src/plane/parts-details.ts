import type { BufferGeometry } from 'three';
import type { Seat } from './cockpit.ts';
import type { Plan } from './liveries.ts';
import { foil, hullEnd, hullPoint, hullSheet, Kit, lathe, sheet, steps, track, type Foil, type Hinge, type Hull, type Point, type Slot, type Track } from './parts.ts';

export const LEATHER = '#7d472e', STEEL = '#aab0c0', IRON = '#454b66', BRASS = '#d9a441', DARK = '#2b3152', WIRE = '#6a6f88', RUST = '#8f5644', CREAM = '#fff0cf';

/** A frame of aeroplane, built once and shared by every plane that wears it. */
export interface Airframe {
  /** Always drawn; hidden from the pilot's own eye; the panes. */
  outer: BufferGeometry; near: BufferGeometry; glass?: BufferGeometry; screen: BufferGeometry;
  ailerons: [Moving, Moving]; elevator: Moving; rudder: Moving;
  prop: { at: Point; radius: number; spinner: [number, number] };
  plan: Plan;
  tips: [Point, Point]; eye: Point; seat: Seat; waterline: number;
  /** The lowest point of the floats, and how far to each side they are. */
  keel: number; beam: number;
}
export interface Moving { geometry: BufferGeometry; hinge: Hinge }

/** An even grid that keeps the lines it must have. */
export function grid(from: number, to: number, step: number, ...must: number[]): number[] {
  const keep = [from, to, ...must.filter(m => m > from && m < to)], even = steps(from, to, Math.max(Math.round((to - from) / step), 1)).filter(x => keep.every(k => Math.abs(k - x) > step * 0.35));
  return [...keep, ...even].sort((a, b) => a - b).filter((x, i, all) => i === 0 || x - all[i - 1]! > 1e-6);
}

/** Both halves of a wing: `x0` is where it leaves the hull. The lines given are along the span, 0 to 1. */
export function wingFoil(side: number, x0: number, y: number, span: number, spec: { chord: Track; hinge: number; at: number; rise: number; thick?: Track; camber?: number }): Foil {
  const { chord, hinge, at } = spec;
  return {
    span, chord, lead: t => hinge - at * chord(t), rise: t => spec.rise * t * span, thick: spec.thick ?? (() => 0.13), camber: spec.camber ?? 0.022,
    place: (s, up, z) => [side * (x0 + s), y + up, z], spot: (s, z, c) => [side * (x0 + s), z, c],
  };
}
/** A fin that stands on y. The livery reads z, height and chord fraction. */
export function finFoil(y: number, span: number, spec: { chord: Track; hinge: Track; at: number; thick?: number }): Foil {
  const { chord, hinge, at } = spec;
  return { span, chord, lead: t => hinge(t) - at * chord(t), rise: () => 0, thick: () => spec.thick ?? 0.09, place: (s, out, z) => [out, y + s, z], spot: (s, z, c) => [z, s / span, c] };
}

/** A panel with a hinged piece let into its trailing edge between two places of the span. */
export function hinged(kit: Kit, moving: Kit, slot: Slot, f: Foil, ts: number[], t0: number, t1: number, at: number, gap = 0.012): void {
  const inner = ts.filter(t => t < t0 - 1e-6), outer = ts.filter(t => t > t1 + 1e-6), mid = [t0, ...ts.filter(t => t > t0 + 1e-6 && t < t1 - 1e-6), t1];
  if (inner.length) for (const g of foil(f, [...inner, t0], 0, 1, [false, true])) kit.add(g, slot);
  for (const g of foil(f, mid, 0, at - gap)) kit.add(g, slot);
  if (outer.length) for (const g of foil(f, [t1, ...outer], 0, 1, [true, true])) kit.add(g, slot);
  const inset = 0.01 / f.span, free = [...mid]; free[0] = t0 + inset; free[free.length - 1] = t1 - (outer.length ? inset : 0);
  for (const g of foil(f, free, at + gap, 1, [true, true])) moving.add(g, slot);
}

/** A planing body: a deck over a keeled bottom, cut by a step. Floats and boats are the same thing. */
export function planing(kit: Kit, h: Hull, z0: number, step: number, z1: number, lift: number, x: number, slot: Slot, rail: number, deck = true): void {
  const fore = [...steps(0, 1, 13)].map(t => z0 + (step - z0) * t ** 1.6), aft = steps(step, z1, 9), after: Hull = { ...h, bottom: z => Math.max(h.bottom(z) - lift, 0.03) };
  const over = steps(0, Math.PI, 14), under = steps(-Math.PI / 2, 0, 5), port = steps(Math.PI, Math.PI * 1.5, 5);
  if (deck) kit.add(hullSheet(h, [...fore, ...aft.slice(1)], over), slot, x);
  for (const a of [under, port]) kit.add(hullSheet(h, fore, a), slot, x).add(hullSheet(after, aft, a), slot, x);
  // The step: the wall between the two bottoms.
  kit.add(sheet((a, t) => hullPoint(t ? h : after, step, a), steps(Math.PI, Math.PI * 2, 16), [0, 1], { face: [0, 0, 1] }), 'accent', x);
  kit.add(hullEnd(h, z0, -1), slot, x).add(hullEnd(after, z1, 1), slot, x);
  if (rail) {
    for (const a of [0, Math.PI]) kit.pipe('accent', steps(z0 + 0.02, z1 - 0.05, 14).map(z => { const p = hullPoint(h, z, a, rail * 0.2); return [p[0] + x, p[1], p[2]]; }), rail, 5, false, 1);
    const keel = (hull: Hull, from: number, to: number): void => { kit.pipe('accent', steps(from, to, 8).map(z => { const p = hullPoint(hull, z, -Math.PI / 2, rail * 0.1); return [p[0] + x, p[1], p[2]]; }), rail * 0.75, 5, false, 1); };
    keel(h, z0 + 0.05, step); keel(after, step + 0.02, z1 - 0.05);
  }
}

export interface FloatSpec { x: number; y: number; z0: number; step: number; z1: number; w: number; h: number }
/** One of a pair of floats, with its hatches, cleats and water rudder. */
export function twinFloat(kit: Kit, { x, y, z0, step, z1, w, h }: FloatSpec): void {
  const l = z1 - z0, hull: Hull = {
    w: track([[z0, 0.05 * w], [z0 + l * 0.05, 0.42 * w], [z0 + l * 0.2, 0.92 * w], [step, w], [z1 - l * 0.12, 0.42 * w], [z1, 0.16 * w]]),
    y: track([[z0, y + h * 0.62], [z0 + l * 0.12, y + h * 0.24], [z0 + l * 0.3, y], [step, y], [z1, y + h * 0.5]]),
    top: track([[z0, 0.06 * h], [z0 + l * 0.08, 0.42 * h], [z0 + l * 0.3, 0.8 * h], [step, 0.8 * h], [z1, 0.22 * h]]),
    bottom: track([[z0, 0.06 * h], [z0 + l * 0.1, 0.55 * h], [z0 + l * 0.3, h], [step, h], [z1, 0.34 * h]]), over: () => 2.7, under: () => 1.22,
  };
  planing(kit, hull, z0, step, z1, h * 0.2, x, 'float', 0.036);
  const deck = (z: number): number => hull.y(z) + hull.top(z);
  for (const t of [0.3, 0.44, 0.74]) { const z = z0 + l * t; kit.ball(STEEL, 0.1, x, deck(z) - 0.005, z, [1, 0.22, 1], undefined, 12); }
  for (const t of [0.13, 0.86]) { const z = z0 + l * t; kit.rod(IRON, [x, deck(z) - 0.03, z], [x, deck(z) + 0.07, z], 0.022, 6).rod(IRON, [x, deck(z) + 0.07, z - 0.09], [x, deck(z) + 0.07, z + 0.09], 0.022, 6); }
  const foot = hull.y(z1);
  kit.strut('accent', [x, foot + 0.12, z1 + 0.13], [x, foot - h * 0.95, z1 + 0.2], 0.3, 0.05).rod(IRON, [x, foot + 0.16, z1 - 0.12], [x, foot + 0.16, z1 + 0.2], 0.03, 6);
}

/** A radial engine that looks along -z: crankcase, finned cylinders and their pushrods. */
export function radial(kit: Kit, x: number, y: number, z: number, r: number, count = 9): void {
  for (const g of lathe([[-0.42, 0], [-0.42, 0.13], [-0.3, 0.2], [-0.24, 0.31], [0.1, 0.36], [0.3, 0.36]], 16, true)) kit.add(g, STEEL, x, y, z);
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2, s = Math.sin(a), c = Math.cos(a), at = (d: number, side = 0, dz = 0): Point => [x + s * d + c * side, y + c * d - s * side, z + dz];
    kit.rod(IRON, at(r * 0.36), at(r * 0.9), r * 0.13, 6);
    for (let k = 0; k < 4; k++) kit.rod(k === 3 ? STEEL : '#69708c', at(r * (0.5 + k * 0.13)), at(r * (0.54 + k * 0.13)), r * 0.175, 8);
    kit.ball(STEEL, r * 0.12, ...at(r * 0.93), [1, 1, 1.25], undefined, 8);
    for (const side of [-1, 1]) kit.rod(BRASS, at(r * 0.3, side * 0.035, -0.2), at(r * 0.88, side * 0.06, -0.16), 0.016, 4);
  }
}

/** The pilot from the seat up: leather, goggles and a scarf that flies that long behind an open cockpit. */
export function pilot(kit: Kit, eye: Point, scarf: number): void {
  const open = scarf > 0;
  const [x, y, z] = eye, b = (paint: Slot | `#${string}`, r: number, dx: number, dy: number, dz: number, squash?: Point, detail = 14): void => { kit.ball(paint, r, x + dx, y + dy, z + dz, squash, undefined, detail); };
  b(LEATHER, 0.3, 0, -0.74, 0.1, [1.12, 1.35, 0.8]); b(LEATHER, 0.2, 0, -0.47, 0.09, [1.8, 0.75, 0.95]);
  for (const s of [-1, 1]) {
    b(LEATHER, 0.13, s * 0.34, -0.53, 0.06, [1, 1.1, 1], 12);
    kit.rod(LEATHER, [x + s * 0.36, y - 0.55, z + 0.04], [x + s * 0.34, y - 0.86, z - 0.14], 0.09, 10).rod(LEATHER, [x + s * 0.34, y - 0.86, z - 0.14], [x + s * 0.09, y - 0.84, z - 0.46], 0.075, 10);
    b('#4d2f24', 0.085, s * 0.07, -0.83, -0.49, undefined, 10);
    // Goggles.
    kit.hoop(BRASS, 0.066, 0.02, x + s * 0.079, y + 0.012, z - 0.192, { y: -s * 0.24 }, 18); b('#2d5e6d', 0.062, s * 0.079, 0.012, -0.186, [1, 1, 0.45], 12);
    b('#6b3b28', 0.06, s * 0.185, -0.03, 0.02, [0.5, 1.2, 1], 10);
  }
  b('#edb78f', 0.19, 0, -0.02, 0, [0.9, 1.12, 1]); b('#e3a079', 0.034, 0, -0.045, -0.2, [0.8, 1, 0.9], 10);
  b('#8a5233', 0.208, 0, 0.035, 0.034, [0.95, 1.06, 1]);
  kit.hoop('#4d2f24', 0.205, 0.017, x, y + 0.03, z + 0.016, { x: Math.PI / 2 }, 28);
  kit.hoop('accent', 0.125, 0.062, x, y - 0.255, z + 0.03, { x: Math.PI / 2 - 0.12 }, 20);
  const long = scarf || 0.42;
  for (const s of [-1, 1]) kit.add(sheet((u, v) => open
    ? [x + s * 0.05 + (v - 0.5) * 0.04 + s * u * 0.08, y - 0.25 + (v - 0.5) * 0.17 + u * (0.08 + s * 0.09), z + 0.14 + u * long * (s > 0 ? 1 : 0.8)]
    : [x + s * 0.07 + (v - 0.5) * 0.12, y - 0.28 - u * long, z - 0.15 - Math.sin(u * 2.4) * 0.09],
    steps(0, 1, 10), [0, 1], { spot: u => [open ? u : 0, 0, 0], face: open ? [1, 0, 0] : [0, 0, -1] }), 'cloth');
}

/** Blades, hub and spinner round the origin, in the xy plane. */
export function propeller(style: number, radius: number, [cone, long]: [number, number]): BufferGeometry {
  const kit = new Kit(), count = [2, 3, 4][style] ?? 2, wide = radius * [0.15, 0.115, 0.1][style]!, tip = radius * (style === 0 ? 0.88 : 0.84);
  const chord = track(style === 0 ? [[0, 0.38], [0.2, 0.55], [0.55, 1], [0.8, 0.86], [0.95, 0.5], [1, 0.12]] : [[0, 0.34], [0.2, 0.6], [0.5, 1], [0.85, 0.92], [0.97, 0.5], [1, 0.12]]), thick = track([[0, 0.34], [0.25, 0.2], [1, 0.07]]);
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
    kit.add(sheet((u, t) => {
      const q = u * Math.PI * 2, r = radius * (0.08 + 0.92 * t), c = wide * chord(t), turn = 0.95 - 0.62 * t ** 0.7, x = Math.cos(q) * c * 0.75, h = Math.sin(q) * wide * thick(t) * 0.9;
      const px = x * Math.cos(turn) - h * Math.sin(turn), pz = x * Math.sin(turn) + h * Math.cos(turn);
      return [px * ca + r * sa, r * ca - px * sa, pz];
    }, steps(0, 1, 10), [...steps(0, 0.9, 9), 0.94, 0.97, 0.99, 1], { spot: () => [tip, 0, 0] }), 'blade');
  }
  if (long > 0.3) for (const g of lathe([[-long, 0], [-long * 0.93, cone * 0.2], [-long * 0.7, cone * 0.5], [-long * 0.35, cone * 0.8], [0.02, cone * 0.97], [0.12, cone]], 28)) kit.add(g, 'accent');
  else {
    for (const g of lathe([[-long, 0], [-long, cone * 0.36], [-long * 0.75, cone * 0.62], [-long * 0.45, cone * 0.8], [0, cone]], 24)) kit.add(g, 'accent');
  }
  for (const g of lathe([[0.12, cone], [0.14, cone * 0.6], [0.3, cone * 0.6]], 24, true)) kit.add(g, STEEL);
  return kit.build();
}

/** A rounded frame round the opening between two z and two angles of a hull. */
export function paneFrame(kit: Kit, h: Hull, z0: number, z1: number, a0: number, a1: number, r: number, paint: Slot | `#${string}`): void {
  const points: Point[] = [], R = 0.09, reach = Math.max(h.top((z0 + z1) / 2), h.w(z0)), ra = Math.min(R / reach, Math.abs(a1 - a0) * 0.3), rz = Math.min(R, (z1 - z0) * 0.3), push = r * 0.15;
  const corner = (z: number, a: number, sz: number, sa: number, flip: boolean): void => { for (let i = 0; i <= 3; i++) { const q = ((flip ? 3 - i : i) / 3) * (Math.PI / 2); points.push(hullPoint(h, z + sz * rz * (1 - Math.sin(q)), a + sa * ra * (1 - Math.cos(q)), push)); } };
  const run = (za: number, aa: number, zb: number, ab: number): void => { for (const t of [0.25, 0.5, 0.75]) points.push(hullPoint(h, za + (zb - za) * t, aa + (ab - aa) * t, push)); };
  corner(z0, a0, 1, 1, true); run(z0 + rz, a0, z1 - rz, a0); corner(z1, a0, -1, 1, false); run(z1, a0 + ra, z1, a1 - ra);
  corner(z1, a1, -1, -1, true); run(z1 - rz, a1, z0 + rz, a1); corner(z0, a1, 1, -1, false); run(z0, a1 - ra, z0, a0 + ra);
  kit.pipe(paint, points, r, 5, true, 1);
}

/** Lamps that shine at night, let into the leading edges: port red, starboard green. */
export function lamps(kit: Kit, port: Foil, starboard: Foil, top: Point): void {
  const t = 0.955, at = (f: Foil): Point => f.place(t * f.span, f.rise(t) + 0.01, f.lead(t) + 0.05);
  kit.lit(1, () => {
    kit.ball('#ff3b2a', 0.095, ...at(port), [0.8, 0.75, 1.6]).ball('#35e08a', 0.095, ...at(starboard), [0.8, 0.75, 1.6]).ball('#fff2c4', 0.05, ...top, [1, 1.2, 1]);
  });
}

/** An open cockpit cut in the deck: the skin round an oval, its padded rim, and the angles it opens at a z. */
export function cutDeck(kit: Kit, h: Hull, slot: Slot, z0: number, z1: number, wide: number): void {
  const mid = (z0 + z1) / 2, long = (z1 - z0) / 2, open = (z: number): number => wide * Math.max(1 - Math.abs((z - mid) / long) ** 2.6, 0) ** (1 / 2.6), zs = steps(-1, 1, 22).map(t => mid + long * Math.sin((t * Math.PI) / 2));
  for (const s of [1, -1]) kit.add(sheet((z, t) => hullPoint(h, z, Math.PI / 2 - s * (open(z) + (Math.PI / 2 - open(z)) * t)), zs, steps(0, 1, 9), { face: [s, 0.6, 0], spot: (z, _t, p) => [z, (p[1] - h.y(z)) / h.top(z), p[0]] }), slot);
  kit.pipe('#a5573a', [...zs.map(z => hullPoint(h, z, Math.PI / 2 - open(z), 0.01)), ...zs.slice(1, -1).reverse().map(z => hullPoint(h, z, Math.PI / 2 + open(z), 0.01))], 0.05, 7, true, 1);
}

/** A little curved screen with a rim, standing on the deck ahead of a cockpit. */
export function windscreen(kit: Kit, glass: Kit, y: number, z: number, wide: number, high: number, depth: number): void {
  const at = (u: number, t: number): Point => { const a = u * 1.25, k = 1 - 0.32 * u * u; return [Math.sin(a) * wide * (1 - 0.12 * t), y + high * t * k - 0.16 * wide * u * u, z - Math.cos(a) * depth + depth + t * high * 0.2]; };
  glass.add(sheet(at, steps(-1, 1, 20), [0, 1], { face: [0, 0, -1] }), CREAM);
  kit.pipe('accent', [...steps(-1, 1, 20).map(u => at(u, 1)), ...steps(1, -1, 20).map(u => at(u, 0))], 0.018, 5, true, 1);
}
