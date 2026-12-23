import type { BufferGeometry } from 'three';
import type { Landmark } from './landmark.ts';
import { cut, eaves, loft, oval, random, slab, spread, Stage } from './parts.ts';

const PLASTER = '#fff6e6', TILE = '#a9b2c4', ROWS = '#dfe3e6', UNDER = '#f0dfd4', STONE = '#c7ab8a', PALE = '#e2cba4', DARK = '#514e74', LEAF = '#7dab58', PINK = '#ffb7bd', BLOOM = '#ff9fae';

/** A gable set on a roof, looking along -z: white face, tiled slopes, a dark crest. */
function dormer(m: Stage, x: number, y: number, z: number, w: number, h: number, deep: number, yaw = 0, bowed = false): void {
  m.at(x, y, z, yaw, () => {
    const line = (k: number, up: number): (readonly [number, number])[] => bowed
      ? Array.from({ length: 11 }, (_, i) => { const t = i / 5 - 1; return [t * w * 0.5 * k, h * (0.5 + 0.5 * Math.cos(t * Math.PI)) ** 0.8 + up] as const; })
      : Array.from({ length: 9 }, (_, i) => { const t = i / 4 - 1; return [t * w * 0.5 * k, h * (1 - Math.abs(t)) ** 1.25 + up] as const; });
    m.add(cut([[-w / 2, -1], ...line(0.9, 0), [w / 2, -1]], deep), PLASTER, 0, 0, deep / 2);
    m.add(cut([...line(1.12, 0.75), ...line(1.12, 0.05).reverse()], deep + 1.6), TILE, 0, 0, deep / 2 - 0.4);
    m.box(ROWS, 0.8, 1, deep + 1.4, 0, h + 0.5, deep / 2 - 0.5).box(DARK, w * 0.16, h * 0.3, 0.3, 0, h * 0.24, -0.1);
  });
}
/** A storey of white plaster with barred windows, and the roof over it. */
function storey(m: Stage, w: number, d: number, h: number, y: number, over: number, rise: number, inset: number, ribs: number): void {
  m.box(PLASTER, w, h + 0.6, d, 0, y, 0).box(UNDER, w + 0.3, 0.5, d + 0.3, 0, y + h * 0.22, 0);
  for (const [long, out, yaw] of [[w, d, 0], [w, d, Math.PI], [d, w, Math.PI / 2], [d, w, -Math.PI / 2]] as const) m.at(0, y, 0, yaw, () => { const n = Math.max(2, Math.floor(long / 5)); for (const x of spread(n, long - 5)) { m.window(DARK, 1.9, h * 0.38, x, h * 0.42, out / 2, 0, 'flat'); m.box(PLASTER, 0.3, h * 0.38, 0.4, x, h * 0.42, out / 2 + 0.4); } });
  eaves(m, TILE, UNDER, w + over, d + over, rise, 0, y + h, 0, { ridge: [w - inset, d - inset], flare: 0.8, ribs, thick: 0.5 }, ROWS);
}
function crown(m: Stage, w: number, d: number, h: number, y: number): void {
  eaves(m, TILE, UNDER, w, d, h * 0.45, 0, y, 0, { ridge: [w * 0.74, d * 0.42], flare: 0.9, ribs: 14, thick: 0.5 }, ROWS);
  m.gable(TILE, w * 0.8, h * 0.62, d * 0.5, 0, y + h * 0.42, 0).gable(PLASTER, w * 0.81, h * 0.44, d * 0.36, 0, y + h * 0.43, 0).box(ROWS, w * 0.84, 0.8, 0.8, 0, y + h * 1.02, 0);
  for (const s of [-1, 1]) m.taper(DARK, 0.8, 0.9, 0.3, 0.4, 1.8, s * w * 0.4, y + h * 1.05, 0);
}
/** A lesser keep of `n` roofs on its own stone foot. */
function lesser(m: Stage, x: number, z: number, w: number, n: number, yaw = 0): void {
  m.at(x, 0, z, yaw, () => {
    m.add(loft([[-2, w * 0.74], [4, w * 0.62], [8, w * 0.56]], 4, { crisp: true, phase: Math.PI / 4 }), STONE); let y = 7.9;
    for (let i = 0; i < n; i++) { const k = w * 0.8 - i * 2.6; storey(m, k, k * 0.88, 4, y, 3, 1.5, 1.8, 11); y += 5; }
    crown(m, w * 0.8 - n * 2.6 + 4.4, w * 0.7 - n * 2.3 + 4, 3.6, y - 0.9);
  });
}

function build(): BufferGeometry {
  const m = new Stage(), roll = random(17), hill = oval(24, 76, 66, 0.07, 3);
  m.crag(LEAF, hill, [[-14, 1.12], [2, 1], [6, 0.93]], 1, 6).add(slab(hill.map(([x, z]) => [x * 0.9, z * 0.9] as const), 0.5), '#8fb865', 0, 5.8, 0);
  // Baileys: battered stone with white walls along the top.
  const ring: (readonly [number, number])[] = [[-44, -40], [6, -46], [42, -34], [46, 12], [28, 38], [-24, 40], [-48, 14]];
  m.add(slab(ring.map(([x, z]) => [x * 1.05, z * 1.05] as const), 10), STONE, 0, 2, 0).add(slab(ring, 0.5), '#e8d5a8', 0, 11.8, 0);
  ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length]!, k = 0.985, p = [a[0] * k, a[1] * k] as const, q = [b[0] * k, b[1] * k] as const, l = Math.hypot(b[0] - a[0], b[1] - a[1]), yaw = -Math.atan2(b[1] - a[1], b[0] - a[0]); m.wall(PLASTER, p, q, 11.6, 3.4, 0.9); m.at((p[0] + q[0]) / 2, 14.8, (p[1] + q[1]) / 2, yaw, () => { m.gable(TILE, l, 1.2, 2.6, 0, 0, 0); for (const x of spread(Math.round(l / 4), l - 5)) for (const s of [-1, 1]) m.pane(DARK, 0.6, 0.8, x, -1.9, s * 0.45, s > 0 ? 0 : Math.PI, 'flat', 0.15); }); });
  // The great keep on its curved base.
  m.at(8, 12, 4, 0, () => {
    m.add(loft([[-2, 23.5, 19], [2, 21.4, 17], [6, 19.8, 15.6], [10, 19, 14.8]], 32, { power: 9 }), STONE);
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) m.box(PALE, 3 - (i % 2), 1.6, 3 - ((i + 1) % 2), s * (20.6 - i * 0.46), i * 1.6, -16.4 + i * 0.44);
    m.at(0, 10, 0, 0, () => {
      storey(m, 36, 27, 5.6, 0, 5, 2.4, 3, 24); storey(m, 32.6, 23.6, 5, 6.9, 4.6, 2.4, 3.6, 22); storey(m, 28, 19, 4.6, 13.8, 4.6, 2.4, 4.4, 20); storey(m, 22, 14.4, 4.4, 20.4, 4.4, 2.2, 5, 16);
      m.box(PLASTER, 16.4, 6.4, 9.4, 0, 26.6, 0).box(UNDER, 17, 0.5, 10, 0, 28, 0); for (const s of [-1, 1]) { for (const x of spread(5, 12)) m.window(DARK, 1.8, 2.4, x, 29, s * 4.7, s > 0 ? 0 : Math.PI, 'flat'); for (const z of spread(3, 5)) m.window(DARK, 1.5, 2.4, s * 8.2, 29, z, (s * Math.PI) / 2, 'flat'); }
      crown(m, 21.4, 14.6, 6.2, 32.8);
      for (const s of [0, Math.PI]) m.at(0, 0, 0, s, () => { dormer(m, 0, 12.6, -14, 17, 6.4, 7); dormer(m, 0, 25.2, -8.8, 7.6, 2, 4, 0, true); dormer(m, -6.4, 19.2, -11, 7.6, 3.4, 4); dormer(m, 6.4, 19.2, -11, 7.6, 3.4, 4); });
      for (const s of [-1, 1]) { dormer(m, s * 18.4, 12.6, 0, 13, 5, 7, (-s * Math.PI) / 2); dormer(m, s * 13, 25.2, 0, 6, 2.6, 4, (-s * Math.PI) / 2); }
    });
  });
  m.at(0, 11, 0, 0, () => {
    lesser(m, -27, 14, 16, 2); lesser(m, -26, -10, 13, 1, Math.PI / 2); lesser(m, 2, 30, 13, 1);
    m.box(STONE, 7, 8, 14, -27, 0, 2).box(PLASTER, 6, 5, 14, -27, 7.6, 2).box(STONE, 18, 8, 7, -12, 0, 30).box(PLASTER, 18, 5, 6, -12, 7.6, 30);
    eaves(m, TILE, UNDER, 9, 15, 2.4, -27, 12.5, 2, { ridge: [0.3, 14], flare: 0.2, ribs: 9 }, ROWS); eaves(m, TILE, UNDER, 19, 9, 2.4, -12, 12.5, 30, { ridge: [18, 0.3], flare: 0.2, ribs: 11 }, ROWS);
  });
  for (const [x, z, y] of [[-36, -46, 0.1], [30, -44, -0.25], [48, -8, 1.4]] as const) m.at(x, 3, z, y, () => { m.box(STONE, 15, 6, 10, 0, 0, 0).box(PLASTER, 14, 5, 8, 0, 5.8, 0); for (const u of spread(3, 9)) m.pane(DARK, 1.8, 1.8, u, 7.6, -4, Math.PI); eaves(m, TILE, UNDER, 17, 11, 3.6, 0, 10.6, 0, { ridge: [11, 0.3], flare: 0.6, ribs: 12 }, ROWS); });
  for (let i = 0; i < 50; i++) { const a = roll() * 6.28, r = 0.76 + roll() * 0.14, x = Math.cos(a) * 76 * r, z = Math.sin(a) * 66 * r; m.tree(x, 5.6, z, 2.2 + roll() * 1.3, i % 5 < 3 ? (i % 2 ? PINK : BLOOM) : '#5c9654'); }
  return m.build();
}

export default { name: 'Himeji Castle', place: 'Himeji', lat: 34.8394, lon: 134.6939, turn: 180, keep: 82, lift: -9, build } satisfies Landmark;
