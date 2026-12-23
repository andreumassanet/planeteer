/** The shapes of the trees, one unit of crown to a unit, each at three distances, and the paint they carry. */
import { BufferAttribute, BufferGeometry, ConeGeometry, CylinderGeometry, IcosahedronGeometry, PlaneGeometry, QuadraticBezierCurve3, TubeGeometry, Vector3 } from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Tree } from '../moods/mood.ts';

export const KINDS: readonly Tree[] = ['pine', 'oak', 'olive', 'cypress', 'palm', 'fir', 'birch', 'acacia', 'jungle', 'cactus', 'bamboo', 'maple', 'blossom', 'eucalyptus', 'snag', 'bent', 'ceiba'];

export interface Habit {
  /** Units its shape is enlarged by, and the height of the shape itself. */
  size: number; tall: number;
  /** Its own leaf, from the deep tone to the light one, and its bark. */
  leaf: [string, string, string]; bark: string;
  /** How much of the region's wood is mixed into the leaf. */
  local: number;
}
export const HABITS: Record<Tree, Habit> = {
  pine: { size: 10, tall: 1.25, leaf: ['#336e4a', '#4f8450', '#6b994f'], bark: '#8c5c45', local: 0.3 },
  oak: { size: 10, tall: 1.1, leaf: ['#2b5e4a', '#437048', '#668547'], bark: '#75543f', local: 0.42 },
  olive: { size: 6.5, tall: 0.9, leaf: ['#7f9666', '#96a56c', '#adb373'], bark: '#8a7560', local: 0.12 },
  cypress: { size: 8, tall: 1.75, leaf: ['#1f4d40', '#295741', '#386642'], bark: '#6e5040', local: 0.2 },
  palm: { size: 8.5, tall: 1.6, leaf: ['#478047', '#639049', '#8aa34f'], bark: '#a88763', local: 0.15 },
  fir: { size: 9.5, tall: 1.75, leaf: ['#214f4a', '#2f6250', '#4b7a58'], bark: '#6b4c40', local: 0.4 },
  birch: { size: 9, tall: 1.45, leaf: ['#6d9150', '#8fa655', '#bdb75a'], bark: '#efe6d3', local: 0.22 },
  acacia: { size: 11, tall: 0.95, leaf: ['#64793f', '#83904a', '#a5a55a'], bark: '#7a5b47', local: 0.18 },
  jungle: { size: 13, tall: 1.45, leaf: ['#17544a', '#2f7a45', '#8db04a'], bark: '#c2ab8c', local: 0.22 },
  cactus: { size: 4.6, tall: 1.6, leaf: ['#4d7a56', '#5f8a5b', '#7d9c63'], bark: '#5f8a5b', local: 0 },
  bamboo: { size: 9, tall: 1.4, leaf: ['#5f9450', '#86ab53', '#b1bf62'], bark: '#a9ae5c', local: 0.16 },
  maple: { size: 9.5, tall: 1.05, leaf: ['#a83f35', '#d8703a', '#edb04a'], bark: '#6b4a40', local: 0.06 },
  blossom: { size: 7.5, tall: 1, leaf: ['#e28fa4', '#f3b3bd', '#fbd8d6'], bark: '#6d4a4c', local: 0 },
  eucalyptus: { size: 11, tall: 1.5, leaf: ['#5f8a7c', '#7b9f88', '#a0b392'], bark: '#e6d5c1', local: 0.14 },
  snag: { size: 9, tall: 1.1, leaf: ['#a99a8c', '#a99a8c', '#a99a8c'], bark: '#b3a497', local: 0 },
  bent: { size: 8.5, tall: 0.95, leaf: ['#2c6249', '#437a4c', '#66924c'], bark: '#7d5845', local: 0.25 },
  ceiba: { size: 15, tall: 2.05, leaf: ['#2b7048', '#4f9148', '#a3bf55'], bark: '#d8c8b0', local: 0.12 },
};

/** `leaf` is 0 on wood, and on a crown 1 at its foot to 2 at its top. */
function piece(from: BufferGeometry, crown: boolean, low = 0, high = 1): BufferGeometry {
  let g = from.index ? from : mergeVertices(from.deleteAttribute('normal').deleteAttribute('uv'));
  if (g.hasAttribute('uv')) g.deleteAttribute('uv');
  if (!g.hasAttribute('normal')) g.computeVertexNormals();
  g = g.index ? g : mergeVertices(g);
  const p = g.getAttribute('position'), leaf = new Float32Array(p.count);
  if (crown) for (let i = 0; i < p.count; i++) leaf[i] = 1 + Math.min(Math.max((p.getY(i) - low) / (high - low), 0), 1);
  return g.setAttribute('leaf', new BufferAttribute(leaf, 1));
}
const trunk = (r: number, h: number, sides = 5): BufferGeometry => piece(new CylinderGeometry(r * 0.65, r, h + 0.3, sides, 1, true).translate(0, h / 2 - 0.15, 0), false);
const limb = (r: number, from: [number, number, number], to: [number, number, number], bow = 0): BufferGeometry => {
  const a = new Vector3(...from), b = new Vector3(...to), m = a.clone().lerp(b, 0.5); m.y += bow;
  return piece(new TubeGeometry(new QuadraticBezierCurve3(a, m, b), 2, r, 4), false);
};

/** A lump of crown: radius, place, flatness. */
type Lobe = [r: number, x: number, y: number, z: number, flat: number];

/** Without the faces that look at the ground. */
function topped(g: BufferGeometry): BufferGeometry {
  const p = g.getAttribute('position'), index = g.index!, kept: number[] = [], a = new Vector3(), b = new Vector3(), c = new Vector3();
  for (let i = 0; i < index.count; i += 3) {
    const [u, v, w] = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
    a.fromBufferAttribute(p, u); b.fromBufferAttribute(p, v).sub(a); c.fromBufferAttribute(p, w).sub(a);
    if (b.cross(c).normalize().y > -0.6) kept.push(u, v, w);
  }
  g.setIndex(kept);
  return g;
}

/** Lumps with uneven skins, shaded a little as one crown. */
function crown(lobes: Lobe[], detail: (i: number) => number, one = 0.3): BufferGeometry[] {
  let low = Infinity, high = -Infinity;
  for (const [r, , y, , f] of lobes) { low = Math.min(low, y - r * f); high = Math.max(high, y + r * f); }
  return lobes.map(([r, x, y, z, flat], n) => {
    const d = detail(n), g = mergeVertices(new IcosahedronGeometry(1, d).deleteAttribute('normal').deleteAttribute('uv')), p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const a = p.getX(i), b = p.getY(i), c = p.getZ(i), k = d ? 1 + 0.15 * Math.sin(a * 5 + x * 3 + n) * Math.sin(b * 4 + 1) + 0.12 * Math.sin(c * 6 + z + n * 2) : 1.06;
      p.setXYZ(i, a * k * r, b * k * r * flat, c * k * r);
    }
    g.translate(x, y, z).computeVertexNormals();
    const q = g.getAttribute('normal'), v = new Vector3(), w = new Vector3();
    for (let i = 0; i < p.count; i++) {
      w.set(p.getX(i), (p.getY(i) - (low + high) / 2) * 1.2, p.getZ(i)).normalize();
      v.fromBufferAttribute(q, i).lerp(w, one).normalize(); q.setXYZ(i, v.x, v.y, v.z);
    }
    return piece(d > 1 ? g : topped(g), true, low, high);
  });
}
const spire = (r: number, h: number, y: number, sides: number, low: number, high: number, rings = 1): BufferGeometry => {
  const g = new ConeGeometry(r, h, sides, rings, true), p = g.getAttribute('position');
  // Boughs droop unevenly round the hem.
  for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) { const a = Math.atan2(p.getZ(i), p.getX(i)); p.setY(i, p.getY(i) - 0.08 * h * Math.sin(a * 3 + y * 9)); }
  return piece(g.translate(0, y + h / 2, 0), true, low, high);
};
/** A blade bent from the middle out: palm fronds and bamboo plumes. */
const blade = (long: number, wide: number, parts: number, bend: (t: number) => number, turn: number, y: number, low: number, high: number): BufferGeometry => {
  const g = new PlaneGeometry(long, wide, parts, 1).rotateX(-Math.PI / 2).translate(long / 2, 0, 0), p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const t = p.getX(i) / long, side = Math.sign(p.getZ(i));
    p.setXYZ(i, p.getX(i), bend(t) - Math.abs(side) * wide * 0.22, side * wide * 0.5 * Math.sin(Math.PI * Math.min(0.12 + t * 0.86, 1)) ** 0.7);
  }
  g.computeVertexNormals();
  // Both faces, each with its own light, so no tree needs a material that shows its back.
  const front = piece(g.rotateY(turn).translate(0, y, 0), true, low, high), back = front.clone(), n = back.getAttribute('normal'), index = back.index!;
  for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
  for (let i = 0; i < index.count; i += 3) { const a = index.getX(i); index.setX(i, index.getX(i + 1)); index.setX(i + 1, a); }
  return mergeGeometries([front, back])!;
};

/** Leaves in handfuls over the lumps of a crown, so that its outline is a brush's and not a ball's: how many on the first lump, and how large. */
function dabs(lobes: Lobe[], many: number, size: number, one = 0.3): BufferGeometry {
  const points: number[] = [], normals: number[] = [], leaf: number[] = [], index: number[] = [], n = new Vector3(), a = new Vector3(), b = new Vector3(), at = new Vector3(), w = new Vector3();
  let low = Infinity, high = -Infinity;
  for (const [r, , y, , f] of lobes) { low = Math.min(low, y - r * f); high = Math.max(high, y + r * f); }
  lobes.forEach(([r, x, y, z, flat], l) => {
    const count = Math.round((many * r * r) / (lobes[0]![0] * lobes[0]![0]));
    for (let i = 0; i < count; i++) {
      // Evenly over the lump by the golden angle, but for its underside.
      const up = 1 - ((i + 0.5) / count) * 1.55, turn = i * 2.39996 + l * 1.7, side = Math.sqrt(Math.max(1 - up * up, 0)), wild = Math.sin(i * 12.9898 + l * 4.1) * 43758.5453, u = wild - Math.floor(wild);
      n.set(Math.cos(turn) * side, up, Math.sin(turn) * side);
      at.set(x + n.x * r * 0.97, y + n.y * r * flat * 0.97, z + n.z * r * 0.97);
      if (lobes.some(([R, X, Y, Z, F], m) => m !== l && ((at.x - X) / R) ** 2 + ((at.y - Y) / (R * F)) ** 2 + ((at.z - Z) / R) ** 2 < 0.8)) continue;
      a.set(-n.z, 0, n.x).normalize(); if (a.lengthSq() < 0.1) a.set(1, 0, 0);
      b.crossVectors(n, a); a.applyAxisAngle(n, u * 6.28); b.applyAxisAngle(n, u * 6.28);
      const s = size * (0.7 + 0.6 * u), v = points.length / 3;
      // Each handful looks its own way, so some catch the light and some do not.
      const v2 = (u * 7.13) % 1, v3 = (u * 13.7) % 1;
      w.set(at.x, (at.y - (low + high) / 2) * 1.2, at.z).normalize(); w.lerp(n, 1 - one); w.x += (u - 0.5) * 0.9; w.y += (v2 - 0.5) * 0.9; w.z += (v3 - 0.5) * 0.9; w.normalize();
      for (const [p, q, out] of [[-0.6, 0, 0.06], [0, -0.48, 0.2], [0, 0.48, 0.2], [0.85, 0, 0.42]] as const) {
        points.push(at.x + (a.x * p + b.x * q + n.x * out) * s, at.y + (a.y * p + b.y * q + n.y * out) * s, at.z + (a.z * p + b.z * q + n.z * out) * s);
        normals.push(w.x, w.y, w.z); leaf.push(1 + Math.min(Math.max((at.y - low) / (high - low), 0), 1));
      }
      index.push(v, v + 1, v + 2, v + 1, v + 3, v + 2, v, v + 2, v + 1, v + 1, v + 2, v + 3);
    }
  });
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(points), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(normals), 3)); g.setAttribute('leaf', new BufferAttribute(new Float32Array(leaf), 1)); g.setIndex(index);
  return g;
}
/** Boughs round the hem of a tier. */
function boughs(r: number, h: number, y: number, many: number, low: number, high: number): BufferGeometry {
  const points: number[] = [], normals: number[] = [], leaf: number[] = [], index: number[] = [], fall = -0.08 * h;
  for (let i = 0; i < many; i++) for (const tier of [0, 1]) {
    const a = ((i + tier * 0.5) / many) * Math.PI * 2 + y * 5, c = Math.cos(a), s = Math.sin(a), out = r * (1 - tier * 0.36), at = y + h * tier * 0.36 + fall * Math.sin(a * 3 + y * 9) * (1 - tier), wide = (out * 2.6) / many, v = points.length / 3;
    for (const [d, q, drop] of [[0.72, 0, 0.12 * h], [0.98, 1, 0], [0.98, -1, 0], [1.26 + 0.12 * Math.sin(i * 7), 0, -0.13 * h]] as const) {
      points.push(c * out * d - s * wide * q, at + drop, s * out * d + c * wide * q); normals.push(c * 0.8, 0.55, s * 0.8); leaf.push(1 + Math.min(Math.max((at - low) / (high - low), 0), 1));
    }
    index.push(v, v + 1, v + 2, v + 1, v + 3, v + 2, v, v + 2, v + 1, v + 1, v + 2, v + 3);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(points), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(normals), 3)); g.setAttribute('leaf', new BufferAttribute(new Float32Array(leaf), 1)); g.setIndex(index);
  return g;
}

const LOBES: Partial<Record<Tree, Lobe[]>> = {
  pine: [[0.62, 0, 0.95, 0, 0.42], [0.4, 0.42, 0.84, 0.16, 0.45], [0.38, -0.36, 0.86, -0.25, 0.45]],
  oak: [[0.52, 0, 0.68, 0, 0.72], [0.37, 0.4, 0.52, 0.2, 0.78], [0.35, -0.32, 0.55, -0.3, 0.8], [0.28, -0.12, 0.42, 0.42, 0.8]],
  olive: [[0.4, 0.04, 0.58, 0, 0.72], [0.26, -0.24, 0.48, 0.14, 0.8]],
  birch: [[0.3, 0, 1.02, 0, 1.4], [0.25, 0.18, 0.7, 0.1, 1.1], [0.24, -0.17, 0.8, -0.12, 1.15], [0.19, -0.05, 0.62, 0.22, 1]],
  acacia: [[0.7, 0, 0.82, 0, 0.17], [0.42, 0.42, 0.7, 0.24, 0.2], [0.4, -0.42, 0.74, -0.2, 0.2]],
  jungle: [[0.52, 0, 1.08, 0, 0.66], [0.46, 0.3, 0.68, 0.22, 0.66], [0.42, -0.32, 0.78, -0.22, 0.68], [0.3, 0.3, 1.0, -0.28, 0.6]],
  maple: [[0.5, 0, 0.62, 0, 0.8], [0.34, 0.34, 0.48, 0.14, 0.8], [0.33, -0.25, 0.5, 0.28, 0.8], [0.3, -0.12, 0.52, -0.36, 0.85]],
  blossom: [[0.44, 0, 0.72, 0, 0.6], [0.34, 0.42, 0.58, 0.1, 0.62], [0.33, -0.36, 0.6, 0.22, 0.62], [0.3, -0.05, 0.62, -0.42, 0.62]],
  eucalyptus: [[0.36, 0.06, 1.24, 0, 0.62], [0.3, 0.32, 0.94, 0.14, 0.62], [0.29, -0.3, 1.02, -0.1, 0.62], [0.24, -0.06, 0.74, 0.28, 0.62]],
  bent: [[0.46, 0.5, 0.78, 0, 0.36], [0.36, 0.86, 0.68, 0.12, 0.38], [0.3, 0.2, 0.7, -0.16, 0.4]],
  ceiba: [[0.52, 0, 1.78, 0, 0.36], [0.36, 0.44, 1.64, 0.2, 0.36], [0.36, -0.4, 1.68, -0.14, 0.36], [0.28, 0.04, 1.62, -0.44, 0.4]],
  bamboo: [[0.2, 0, 0.8, 0, 3.4], [0.15, 0.2, 0.68, 0.06, 3.7], [0.15, 0, 0.66, 0.2, 3.5], [0.15, -0.19, 0.7, 0.08, 3.8], [0.14, -0.12, 0.62, -0.17, 3.5], [0.14, 0.13, 0.64, -0.17, 3.6]],
};

/** Handfuls of leaves on the first lump of a crown, and their size. */
const DABS: Partial<Record<Tree, [number, number]>> = { oak: [64, 0.17], olive: [40, 0.13], birch: [52, 0.11], acacia: [60, 0.13], jungle: [54, 0.17], maple: [60, 0.16], blossom: [56, 0.14], eucalyptus: [38, 0.14], pine: [60, 0.15], bent: [54, 0.13], ceiba: [54, 0.14], cypress: [60, 0.085] };

/** `far` is 0 at hand, 1 across a valley, 2 on the horizon. */
function shape(kind: Tree, far: 0 | 1 | 2): BufferGeometry[] {
  const lobes = LOBES[kind], detail = (i: number): number => (far === 0 ? 1 : far === 1 ? (i ? 0 : 1) : 0);
  const round = (count = 2, one?: number): BufferGeometry[] => [...crown(far === 2 ? lobes!.slice(0, count) : lobes!, detail, one), ...(far ? [] : [dabs(lobes!, ...(DABS[kind] ?? [30, 0.26]), one)])];
  const wood = (...parts: BufferGeometry[]): BufferGeometry[] => (far === 0 ? parts : far === 1 ? parts.slice(0, 1) : []);
  switch (kind) {
    case 'pine': return [...wood(trunk(0.08, 0.85)), ...round()];
    case 'oak': return [...wood(trunk(0.1, 0.5), limb(0.045, [0, 0.2, 0], [0.34, 0.45, 0.16])), ...round(3)];
    case 'olive': return [...wood(trunk(0.08, 0.45)), ...round(1)];
    case 'birch': return [...wood(trunk(0.045, 0.9)), ...round(1)];
    case 'acacia': return [...wood(trunk(0.06, 0.5), limb(0.035, [0, 0.42, 0], [0.4, 0.68, 0.22]), limb(0.035, [0, 0.42, 0], [-0.4, 0.7, -0.18])), ...round(2, 0.1)];
    case 'jungle': return far ? crown(lobes!.slice(0, 4 - far), detail) : [trunk(0.06, 1), ...round()];
    case 'maple': return [...wood(trunk(0.07, 0.4)), ...round()];
    case 'blossom': return [...wood(trunk(0.07, 0.45), limb(0.035, [0, 0.3, 0], [0.38, 0.55, 0.1]), limb(0.035, [0, 0.3, 0], [-0.33, 0.55, 0.2])), ...round()];
    case 'eucalyptus': return [...wood(trunk(0.05, 1.15), limb(0.028, [0, 0.5, 0], [0.3, 0.9, 0.13]), limb(0.028, [0, 0.6, 0], [-0.28, 0.98, -0.1])), ...round(2, 0.1)];
    case 'cypress': return [...crown([[0.2, 0, 0.82, 0, 4.1]], () => (far === 2 ? 0 : 1), 0), ...(far ? [] : [dabs([[0.2, 0, 0.82, 0, 4.1]], ...DABS.cypress!, 0)])];
    case 'bent': return [...wood(limb(0.06, [-0.1, -0.15, 0], [0.42, 0.72, 0], 0.12), limb(0.035, [0.2, 0.44, 0], [0.82, 0.62, 0.1])), ...round(2, 0.15)];
    case 'ceiba': return [...(far === 2 ? [trunk(0.05, 1.6, 3)] : [trunk(0.075, 1.65), ...wood(limb(0.035, [0, 1.3, 0], [0.42, 1.58, 0.18]), limb(0.035, [0, 1.3, 0], [-0.38, 1.6, -0.12]))]), ...round(2, 0.12)];
    case 'snag': return far === 2 ? [trunk(0.07, 1, 3)] : [trunk(0.07, 1.05), limb(0.035, [0, 0.45, 0], [0.34, 0.85, 0.1], 0.06), limb(0.03, [0, 0.62, 0], [-0.28, 0.92, -0.12], 0.05), ...wood(limb(0.02, [0, 0.8, 0], [0.12, 1.05, -0.26], 0.03), limb(0.018, [0.2, 0.66, 0.06], [0.42, 0.7, 0.26], 0.03))];
    case 'fir': {
      const sides = [7, 7, 5][far]!, tiers: [number, number, number][] = far === 2 ? [[0.46, 1.0, 0.1], [0.3, 0.85, 0.85]] : [[0.5, 0.75, 0.12], [0.4, 0.7, 0.5], [0.28, 0.62, 0.95], ...(far ? [] : [[0.16, 0.42, 1.34] as [number, number, number]])];
      return [...wood(trunk(0.06, 0.3)), ...tiers.map(([r, h, y]) => spire(r, h, y, sides, 0.1, 1.5)), ...(far ? [] : tiers.map(([r, h, y], i) => boughs(r, h, y, 9 - i, 0.1, 1.5)))];
    }
    case 'palm': {
      const n = [9, 6, 5][far]!, bend = (t: number): number => 0.2 * Math.sin(t * 2.6) - 0.36 * t * t;
      return [...(far === 2 ? [] : [piece(new TubeGeometry(new QuadraticBezierCurve3(new Vector3(-0.16, -0.2, 0), new Vector3(0.05, 0.6, 0), new Vector3(0, 1.36, 0)), far ? 2 : 4, 0.045, far ? 3 : 5), false)]),
        ...Array.from({ length: n }, (_, i) => blade(0.66, far ? 0.26 : 0.2, [5, 3, 2][far]!, bend, (i / n) * Math.PI * 2 + (i % 2) * 0.25, 1.34 - (i % 2) * 0.05, 1, 1.5))];
    }
    case 'bamboo': {
      // Culms in a sheaf, falling open like a fountain.
      const sheaf = crown(far === 2 ? [[0.3, 0, 0.72, 0, 2.3]] : far ? lobes!.slice(0, 4) : lobes!, i => (far === 0 || !i ? 1 : 0), 0.15), plumes = far ? [] : Array.from({ length: 9 }, (_, i) => blade(0.5, 0.17, 4, t => 0.34 * Math.sin(t * 2.2) - 0.62 * t * t, i * 0.7, 0.92 + (i % 3) * 0.12, 0.1, 1.4));
      for (const g of sheaf) {
        const p = g.getAttribute('position');
        for (let i = 0; i < p.count; i++) { const y = p.getY(i), open = 0.55 + 0.75 * Math.max(y, 0) ** 1.6; p.setXYZ(i, p.getX(i) * open, y - 0.22 * Math.hypot(p.getX(i), p.getZ(i)) * y, p.getZ(i) * open); }
        g.computeVertexNormals();
      }
      return [...sheaf, ...plumes];
    }
    case 'cactus': {
      const sides = [8, 5, 3][far]!, arm = (r: number, x: number, from: number, to: number): BufferGeometry[] => [
        piece(new CylinderGeometry(r, r, Math.abs(x), sides, 1, true).rotateZ(Math.PI / 2).translate(x / 2, from, 0), true, 0, 1.6),
        piece(new CylinderGeometry(r * 0.75, r, to - from, sides, 1, false).translate(x, (from + to) / 2 - r * 0.5, 0), true, 0, 1.6)];
      return [piece(new CylinderGeometry(0.1, 0.13, 1.7, sides, 1, false).translate(0, 0.72, 0), true, 0, 1.6), ...arm(0.08, 0.34, 0.62, 1.2), ...arm(0.075, -0.3, 0.45, 0.92)];
    }
  }
}

/** `lanes` copies of a tree in one buffer, so one instance is a handful of them. */
export function grove(kind: Tree, far: 0 | 1 | 2, lanes: number): BufferGeometry {
  const one = mergeGeometries(shape(kind, far))!;
  const copies = Array.from({ length: lanes }, (_, lane) => {
    const g = one.clone();
    return g.setAttribute('lane', new BufferAttribute(new Float32Array(g.getAttribute('position').count).fill(lane), 1));
  });
  return lanes === 1 ? copies[0]! : mergeGeometries(copies)!;
}
