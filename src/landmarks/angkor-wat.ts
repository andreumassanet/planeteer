import type { BufferGeometry } from 'three';
import type { Landmark } from './landmark.ts';
import { cut, loft, palm, random, spread, stairs, Stage, type Ring } from './parts.ts';

const STONE = '#d9b08c', PALE = '#f2d0a2', SHADE = '#a98579', DARK = '#4c405f', LAWN = '#93bb5d', WATER = '#5aa9b4', PATH = '#eccf9f', LEAF = '#4f9150';

/** A tower like a lotus bud: nine crowded tiers, each notched and pointed. */
function bud(m: Stage, x: number, y: number, z: number, r: number, h: number): void {
  const rings: Ring[] = [[0, r]], n = 9;
  for (let i = 0; i < n; i++) { const t = i / n, k = r * (1.02 - 0.16 * t - 0.84 * t ** 2.6), a = h * (t * 0.92), b = h * ((i + 1) / n) * 0.92; rings.push([a, k], [a + (b - a) * 0.72, k * 0.97], [b, k * 0.84]); }
  rings.push([h * 0.95, r * 0.12], [h * 1.04, 0.05]);
  m.add(loft(rings, 16, { crisp: true, ripple: a => 0.94 + 0.09 * Math.cos(4 * a)  }), STONE, x, y, z);
  // Rows of upright leaves on the lower tiers, and a porch on each side.
  for (let k = 0; k < 4; k++) m.at(x, y, z, (k * Math.PI) / 2, () => {
    m.box(SHADE, r * 1.1, h * 0.17, r * 0.7, 0, -h * 0.05, r * 0.8).gable(PALE, r * 0.9, h * 0.13, r * 1.25, 0, h * 0.12, r * 0.8, { y: 0 }).pane(DARK, r * 0.5, h * 0.12, 0, -h * 0.05, r * 1.16, 0);
    for (let i = 1; i < 6; i++) { const t = i / 9, q = r * (1.0 - 0.16 * t - 0.84 * t ** 2.6); m.spire(PALE, r * 0.14, h * 0.09, 0, h * t * 0.92, q * 1.03, 4); }
  });
}
/** A gallery along x: a wall, a colonnade to the front, a vaulted roof with a crest. */
function gallery(m: Stage, l: number, h: number, w = 4): void {
  const vault = Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * Math.PI; return [Math.cos(a) * w * 0.52, Math.sin(a) ** 0.8 * w * 0.5] as const; });
  m.box(SHADE, l, h, w * 0.5, 0, 0, w * 0.18).box(PALE, l, 0.5, w, 0, -0.1, 0).add(cut(vault, l).rotateY(Math.PI / 2), STONE, 0, h, 0).box(PALE, l, 0.35, w * 1.12, 0, h - 0.15, 0);
  m.add(cut([[-w * 0.34, 0], [w * 0.34, 0], [0, w * 0.36]], l).rotateY(Math.PI / 2), SHADE, 0, h * 0.72, -w * 0.66);
  const n = Math.round(l / 3); for (const x of spread(n, l - 1)) m.box(PALE, 0.5, h * 0.78, 0.5, x, 0, -w * 0.86);
}
/** Four galleries round a court. Long side along z. */
function court(m: Stage, w: number, d: number, y: number, h: number, thick = 4): void {
  for (const [l, out, yaw] of [[w, d, 0], [w, d, Math.PI], [d, w, Math.PI / 2], [d, w, -Math.PI / 2]] as const) m.at(0, y, 0, yaw, () => m.at(0, 0, -out / 2 + thick * 0.6, 0, () => gallery(m, l, h, thick)));
}
/** A cross-shaped gatehouse. */
function gate(m: Stage, x: number, y: number, z: number, s: number, yaw = 0): void {
  m.at(x, y, z, yaw, () => {
    m.box(STONE, s * 0.7, s * 0.8, s * 2.2, 0, 0, 0).box(STONE, s * 2.4, s * 0.62, s * 0.7, 0, 0, 0);
    m.add(cut([[-s * 0.45, 0], [s * 0.45, 0], [0, s * 0.62]], s * 2.4), PALE, 0, s * 0.8, 0).add(cut([[-s * 0.45, 0], [s * 0.45, 0], [0, s * 0.5]], s * 2.6).rotateY(Math.PI / 2), PALE, 0, s * 0.62, 0);
    for (const e of [-1, 1]) m.pane(DARK, s * 0.42, s * 0.62, 0, 0.1, e * s * 1.1, e > 0 ? 0 : Math.PI);
  });
}

function build(): BufferGeometry {
  const m = new Stage(), roll = random(13), W = 236, N = -136, S = 96, mid = (N + S) / 2, L = S - N;
  // The moat, banked in stone, crossed by one causeway from the west.
  m.box(SHADE, W + 8, 7, L + 8, 0, -6.6, mid).box(LAWN, W + 7, 0.3, L + 7, 0, 0.3, mid).box(PALE, W - 8, 0.4, L - 8, 0, 0.45, mid).box(WATER, W - 11, 0.4, L - 11, 0, 0.7, mid).box(PALE, W - 49, 0.8, L - 49, 0, 0.6, mid).box(LAWN, W - 51, 0.4, L - 51, 0, 1.2, mid);
  m.box(PATH, 8, 2, 118, 0, 0.6, -86); for (const s of [-1, 1]) { m.box(STONE, 0.6, 0.6, 116, s * 3.9, 3, -86); for (const z of spread(15, 114)) m.box(PALE, 0.7, 1, 0.7, s * 3.9, 2.4, -86 + z); for (const z of [-143, -108, -84, -62, -40]) m.add(loft([[0, 0.5], [1.6, 0.5], [3, 1.3, 0.4], [4, 0.9, 0.3], [4.6, 0.1]], 8), PALE, s * 3.9, 2.4, z); }
  // The outer wall and its long western gate with three broken towers.
  for (const s of [-1, 1]) { m.box(SHADE, 1.6, 4, L - 56, s * 89, 1, mid).box(SHADE, 60, 4, 1.6, s * 59, 1, N + 28); m.at(s * 19, 1.4, N + 28, 0, () => gallery(m, 24, 3.6, 4)); gate(m, s * 31, 1.2, N + 28, 5); bud(m, s * 8.6, 6, N + 28, 2.4, 5.5); }
  m.box(SHADE, 178, 4, 1.6, 0, 1, S - 28); gate(m, 0, 1.2, N + 28, 8); bud(m, 0, 7.5, N + 28, 3, 7.5);
  for (const s of [-1, 1]) {
    m.box(PALE, 15, 1.5, 9, s * 26, 1.2, -76); gate(m, s * 26, 2.6, -76, 5, Math.PI / 2);
    m.box(PALE, 27, 0.5, 16, s * 24, 1.3, -52).box(WATER, 25.4, 0.3, 14.4, s * 24, 1.7, -52);
  }
  // The temple mountain: three galleries, each higher, and the five towers.
  m.box(SHADE, 104, 2.6, 116, 0, 1, 10).box(PALE, 105, 0.5, 117, 0, 3.4, 10).box(PATH, 26, 2.6, 16, 0, 1, -53).box(PALE, 27, 0.5, 9, 0, 3.4, -54); stairs(m, PALE, 8, 2.4, 4, 6, 0, 1.4, -65);
  m.at(0, 3.8, 10, 0, () => {
    m.box(SHADE, 94, 2, 104, 0, -0.2, 0); court(m, 90, 100, 1.8, 4, 5);
    for (const x of [-1, 1]) for (const z of [-1, 1]) gate(m, x * 43, 1.8, z * 48, 5);
    for (let k = 0; k < 4; k++) m.at(0, 1.8, 0, (k * Math.PI) / 2, () => gate(m, 0, 0, k % 2 ? -43 : -48, 6));
    // The cross-shaped cloister between the first gallery and the second.
    for (const x of [-13, 0, 13]) m.at(x, 2.4, -33, Math.PI / 2, () => gallery(m, 22, 3.6, 3.4)); m.at(0, 2.4, -33, 0, () => gallery(m, 30, 3.6, 3.4));
    m.taper(SHADE, 62, 60, 58, 56, 6.4, 0, 1.4, 6).at(0, 0, 6, 0, () => {
      court(m, 55, 53, 7.6, 3.6, 4.4);
      for (const x of [-1, 1]) for (const z of [-1, 1]) bud(m, x * 25, 11, z * 24, 3.8, 8);
      for (const x of [-1, 1]) gate(m, x * 11, 7.6, -19, 3.4, Math.PI / 2);
      m.taper(SHADE, 37, 37, 32, 32, 9.4, 0, 7.4, 1); for (const y of [10, 13, 15.8]) m.box(PALE, 36.4 - (y - 7.4) * 0.52, 0.5, 36.4 - (y - 7.4) * 0.52, 0, y, 1);
      m.at(0, 0, 1, 0, () => {
        for (let k = 0; k < 4; k++) m.at(0, 0, 0, (k * Math.PI) / 2, () => { for (const x of [-12.6, 0, 12.6]) stairs(m, PALE, 3.4, 9.6, 6.4, 14, x, 7.4, -21.6); });
        court(m, 30, 30, 17, 3.2, 3.6);
        for (let k = 0; k < 4; k++) m.at(0, 17, 0, (k * Math.PI) / 2, () => m.at(0, 0, -7.4, Math.PI / 2, () => gallery(m, 9, 3.6, 3)));
        m.lit(() => { for (const x of [-1, 1]) for (const z of [-1, 1]) bud(m, x * 13, 20.4, z * 13, 4.4, 15.5); m.box(STONE, 9.4, 6, 9.4, 0, 17, 0); bud(m, 0, 22.4, 0, 6, 25); }, 0.25);
      });
    });
  });
  for (let i = 0; i < 64; i++) { const s = roll() > 0.5 ? 1 : -1, x = s * (58 + roll() * 27), z = -98 + roll() * 160; if (i % 4) m.tree(x, 1.4, z, 2.6 + roll() * 2, i % 3 ? LEAF : '#76ab53'); else palm(m, x, 1.4, z, 1.5); }
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) palm(m, s * (14 + roll() * 6), 1.4, -100 + i * 6, 1.5 + roll() * 0.4);
  return m.build();
}

export default { name: 'Angkor Wat', place: 'Siem Reap', lat: 13.4125, lon: 103.867, turn: 270, keep: 140, lift: 0.5, build } satisfies Landmark;
