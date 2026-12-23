import type { BufferGeometry } from 'three';
import type { Landmark } from './landmark.ts';
import { around, oval, palm, random, slab, stairs, Stage, type P2 } from './parts.ts';

const STONE = '#d3b896', PALE = '#f1d9ae', SHADE = '#a58c88', DARK = '#4a4263', LAWN = '#8fbb5a', PATH = '#eccb97', LEAF = '#4c8f4e';

/** A square whose sides step out twice toward the middle. */
const plan = (r: number): P2[] => {
  const a = r * 0.86, b = r * 0.93, p = r * 0.42, q = r * 0.66, out: P2[] = [];
  const side: P2[] = [[-a, -a], [-q, -a], [-q, -b], [-p, -b], [-p, -r], [p, -r], [p, -b], [q, -b], [q, -a]];
  for (let k = 0; k < 4; k++) for (const [x, z] of side) out.push(k === 0 ? [x, z] : k === 1 ? [-z, x] : k === 2 ? [-x, -z] : [z, -x]);
  return out;
};
/** A bell of stone on its lotus, pierced so the figure within is felt. */
function bell(m: Stage, x: number, y: number, z: number, r: number): void {
  m.lathe(STONE, [[r * 1.12, 0], [r * 1.12, r * 0.25], [r, r * 0.3], [r * 0.94, r * 1.15], [r * 0.6, r * 1.65], [r * 0.3, r * 1.75], [r * 0.24, r * 2.1], [0, r * 2.9]], x, y, z, 8);
}

function build(): BufferGeometry {
  const m = new Stage(), roll = random(19), hill = oval(30, 72, 72, 0.05, 6);
  m.crag(LAWN, hill, [[-14, 1.2], [-3, 1.04], [1, 0.97]], 0.8, 3).add(slab(plan(46), 1.4), PATH, 0, 0.2, 0);
  let y = 1.4;
  const tiers = [[42, 3.4], [36.5, 3.6], [32, 3.2], [27.8, 3], [23.8, 2.8]] as const;
  tiers.forEach(([r, h], i) => {
    m.add(slab(plan(r), h), i % 2 ? STONE : '#c4a78d', 0, y, 0).add(slab(plan(r + 0.5), 0.5), PALE, 0, y, 0).add(slab(plan(r + 0.4), 0.45), PALE, 0, y + h - 0.3, 0).add(slab(plan(r + 0.22), h * 0.36), SHADE, 0, y + h * 0.32, 0);
    const line = plan(r);
    line.forEach((a, k) => {
      const b = line[(k + 1) % line.length]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]), yaw = Math.atan2(b[0] - a[0], b[1] - a[1]) - Math.PI / 2, n = Math.max(1, Math.round(l / 5.4));
      if (l < 1) return;
      for (let j = 0; j < n; j++) {
        const t = (j + 0.5) / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, mid = Math.min(Math.abs(x), Math.abs(z)) < 3.4;
        if (mid) continue;
        // A parapet of niches, each with a figure's shadow and a small bell on top.
        m.box(STONE, Math.min(3, (l / n) * 0.66), 1.4, 0.9, x * 0.985, y + h, z * 0.985, { y: yaw }).pane(DARK, 0.9, 1, x * 0.985, y + h + 0.1, z * 0.985, yaw + Math.PI, 'flat', 0.55).spire(PALE, 0.9, 1.6, x * 0.985, y + h + 1.3, z * 0.985, 5);
      }
    });
    y += h;
  });
  // Three round terraces of bells, thirty-two, twenty-four and sixteen, and the great one.
  for (const [r, n, h] of [[19.6, 32, 1.5], [15, 24, 1.6], [10.4, 16, 1.6]] as const) {
    m.post(STONE, r + 0.3, r, h, 0, y, 0, 36).post(PALE, r + 0.35, r + 0.35, 0.35, 0, y + h - 0.25, 0, 36); y += h;
    for (const a of around(n, 0.1)) bell(m, Math.cos(a) * (r - 1.9), y, Math.sin(a) * (r - 1.9), 1.32);
  }
  m.lit(() => m.lathe(PALE, [[7.2, 0], [7.2, 0.9], [6.2, 1.1], [6.5, 1.8], [5.6, 2.3], [5.9, 4], [5.4, 7], [3.6, 9.2], [1.8, 9.9]], 0, y, 0, 28).box(PALE, 2.8, 1.5, 2.8, 0, y + 9.6, 0).lathe(PALE, [[1.2, 0], [0.9, 2.4], [0.4, 5.4], [0, 6]], 0, y + 11, 0, 8), 0.25);
  for (const a of around(20)) m.box(SHADE, 0.5, 0.7, 0.3, Math.sin(a) * 6.45, y + 1.3, Math.cos(a) * 6.45, { y: a });
  for (let k = 0; k < 4; k++) m.at(0, 0, 0, (k * Math.PI) / 2, () => {
    let from = 1.4, edge = 42;
    tiers.forEach(([r, h], i) => {
      const next = tiers[i + 1]?.[0] ?? 20; stairs(m, PALE, 4, h, 4.4, 9, 0, from, -r - 1.6);
      for (const s of [-1, 1]) m.box(STONE, 0.9, h * 0.8, 3, s * 2.5, from, -r - 0.9).box(PALE, 1, 0.8, 1.6, s * 2.5, from, -r - 2.6);
      if (i) { m.box(STONE, 6.6, 4.6, 1.6, 0, from + h, -r + 1.2).pane(DARK, 2.6, 3.4, 0, from + h, -r + 0.4, Math.PI, 'round', 0.3).taper(PALE, 5, 1.8, 1.2, 0.8, 2, 0, from + h + 4.6, -r + 1.2); }
      from += h; edge = next;
    });
    stairs(m, PALE, 3.4, 1.5, 2.4, 4, 0, from, -edge - 0.8);
    m.box(PATH, 9, 1, 30, 0, 0.3, -58); for (const s of [-1, 1]) m.box(PALE, 1.8, 2.4, 2.8, s * 5.4, 0.6, -47).box(PALE, 1.5, 1.2, 1.4, s * 5.4, 2.6, -48);
  });
  for (let i = 0; i < 52; i++) { const a = roll() * 6.28, r = 54 + roll() * 14, x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.min(Math.abs(x), Math.abs(z)) < 7) continue; if (i % 3) m.tree(x, 0.8, z, 2.4 + roll() * 1.6, i % 2 ? LEAF : '#6da850'); else palm(m, x, 0.8, z, 1.4 + roll() * 0.3); }
  return m.build();
}

export default { name: 'Borobudur', place: 'Java', lat: -7.6079, lon: 110.2038, turn: 0, keep: 76, lift: 1, build } satisfies Landmark;
