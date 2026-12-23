import { BoxGeometry, type BufferGeometry } from 'three';
import type { Landmark } from './landmark.ts';
import { around, facet, random, Stage } from './parts.ts';

const STONE = '#d9c6a4', PALE = '#efdfba', WARM = '#c9ab8c', BLUE = '#9faeb0', GRASS = '#8da96a', DARK = '#7b985c', CHALK = '#f1e4c0', PATH = '#dcc893';

/** The circle, larger than life; the avenue leaves to -z, where the sun comes up at midsummer. */
function build(): BufferGeometry {
  const m = new Stage(), next = random(41);
  /** A worked but weathered slab, standing on `y`. */
  const slab = (colour: string, w: number, h: number, d: number, x: number, y: number, z: number, yaw: number, lean = 0, roll = 0): void => {
    const g = new BoxGeometry(w, h, d, 2, 3, 1).translate(0, h / 2, 0), p = g.getAttribute('position'), key = new Map<string, number[]>();
    for (let i = 0; i < p.count; i++) {
      const at = `${p.getX(i).toFixed(2)},${p.getY(i).toFixed(2)},${p.getZ(i).toFixed(2)}`, t = p.getY(i) / h;
      if (!key.has(at)) key.set(at, [next() - 0.5, next() - 0.5, next() - 0.5]);
      const j = key.get(at)!, slim = 1.06 - t * 0.16;
      p.setXYZ(i, p.getX(i) * slim + j[0]! * w * 0.13, p.getY(i) + j[1]! * 0.35, p.getZ(i) * slim + j[2]! * d * 0.24);
    }
    m.add(facet(g), colour, x, y, z, { x: lean, z: roll, y: yaw });
  };
  const tone = (): string => { const r = next(); return r < 0.5 ? STONE : r < 0.8 ? PALE : WARM; };

  m.post(GRASS, 68, 66, 7, 0, -6.6, 0, 48).post(DARK, 57, 57, 0.35, 0, 0.4, 0, 48).post(CHALK, 50.5, 50.5, 0.3, 0, 0.62, 0, 48).post(GRASS, 49, 49, 0.35, 0, 0.75, 0, 48);
  m.lathe(GRASS, [[56.5, 0.4], [55, 1.7], [53, 2], [51.4, 0.9]], 0, 0, 0, 60);
  m.box(GRASS, 11, 2, 9, 0, 0.1, -53.6).box(PATH, 5, 1.9, 38, 0, 0.35, -46);
  m.post(PATH, 27, 27, 0.3, 0, 0.95, 0, 40).post(DARK, 25.6, 25.6, 0.3, 0, 1.1, 0, 40);
  const y = 0.8, R = 22.5, n = 30, high = 8.2, angle = (i: number): number => (i / n) * Math.PI * 2 - Math.PI / 2 + Math.PI / n;
  // The sarsen circle: whole on the north-east, gapped and fallen on the south-west.
  const gone = new Set([11, 13, 14, 16, 18, 19]), short = new Set([10, 20]), capped = new Set([26, 27, 28, 29, 0, 1, 2, 3, 6, 23]);
  for (let i = 0; i < n; i++) {
    if (gone.has(i)) continue;
    const a = angle(i); slab(tone(), 3.2, short.has(i) ? 5 : high + (next() - 0.5) * 0.3, 1.8, Math.cos(a) * R, y, Math.sin(a) * R, Math.PI / 2 - a, (next() - 0.5) * 0.05, (next() - 0.5) * 0.05);
  }
  for (const i of capped) { const a = (angle(i) + angle(i + 1)) / 2; slab(next() < 0.6 ? PALE : STONE, 4.8, 1.5, 2.1, Math.cos(a) * R, y + high - 0.1, Math.sin(a) * R, Math.PI / 2 - a); }
  for (const [x, z, yaw] of [[-10, 24, 0.5], [6, 26, 1.9], [-17, 19, 1], [13, 23, 2.6]] as const) slab(WARM, 3, 10, 1.8, x, y + 1, z, yaw, Math.PI / 2 - 0.06);
  // The bluestones between, and the five great trilithons open to the avenue.
  for (const a of around(26, 0.1)) if (next() > 0.25) slab(BLUE, 1.5, 2.6 + next() * 1.4, 1.1, Math.cos(a) * 16.4, y, Math.sin(a) * 16.4, Math.PI / 2 - a, (next() - 0.5) * 0.2, (next() - 0.5) * 0.16);
  [[-10.6, -4, Math.PI / 2 - 0.12, 10], [-9.4, 5, 0.95, 10.8], [0, 10.4, 0, 12], [9.4, 5, -0.95, 10.8], [10.6, -4, -Math.PI / 2 + 0.12, 10]].forEach(([x, z, yaw, h], i) => m.at(x!, y, z!, yaw!, () => {
    const fallen = i === 2;
    slab(tone(), 3.5, h!, 2.1, -2.5, 0, 0, 0, 0.02);
    if (fallen) { slab(WARM, 3.4, 13, 2, 2.4, 1.1, -1, 0.1, -Math.PI / 2 + 0.08); slab(PALE, 1.1, 1, 1.1, -2.5, h! - 0.3, 0, 0); } else { slab(tone(), 3.5, h!, 2.1, 2.5, 0, 0, 0, -0.02); slab(PALE, 9.2, 1.8, 2.5, 0, h! - 0.1, 0, 0); }
  }));
  for (let i = 0; i < 9; i++) { const a = Math.PI * 0.12 + (i / 8) * Math.PI * 0.76; slab(BLUE, 1.2, 3 + (i % 3) * 0.5, 1, Math.cos(a) * 6.6, y, Math.sin(a) * 6.6 - 0.6, Math.PI / 2 - a); }
  slab(WARM, 8, 1, 2.4, 0, y + 0.2, 3.6, 0.1);
  // The heel stone out on the avenue, the slaughter stone, two station stones.
  slab(STONE, 4.2, 8, 3.4, 5.4, 0.4, -60, 0.4, -0.2); slab(WARM, 3, 9, 1.6, 4, 1.6, -44, 1.3, Math.PI / 2 - 0.04); slab(STONE, 2.6, 3.6, 1.8, -40, 0.8, -10, 1); slab(STONE, 2.4, 2.6, 1.7, 40, 0.8, 12, 0.7);
  return m.build();
}

export default { name: 'Stonehenge', place: 'Wiltshire', lat: 51.17886, lon: -1.82617, turn: 50, keep: 66, lift: 1, build } satisfies Landmark;
