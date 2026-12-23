import { CylinderGeometry, type BufferGeometry } from 'three';
import type { Landmark } from './landmark.ts';
import { around, oval, random, spread, Stage } from './parts.ts';

const WHITE = '#fffaea', CREAM = '#fdeccb', BLUE = '#2f7fcb', DEEP = '#2b5ea8', PINK = '#f3b8a0', OCHRE = '#f5cd84', GLASS = '#46507a', POOL = '#4fc3cf', FLOWER = '#d8437c', LEAF = '#5f9a55', LAVA = '#d2956f', ASH = '#b27f6c', PUMICE = '#e6c197';
const PI = Math.PI;

/** Terraces from the lip of the cliff down: height, how far out they reach, half their width. */
const TIERS = [[13, -19, 56], [18, -13, 60], [22.6, -7.4, 62], [27, -2, 62], [31.2, 3.4, 60], [35, 9, 56]] as const;
const front = (tier: number, x: number): number => { const [, z, half] = TIERS[tier]!; return z - 15 * Math.sqrt(Math.max(0, 1 - (x / half) ** 2)); };

/** A cave house: a cube with a parapet, or one under a barrel vault, its face to -z. */
function house(m: Stage, w: number, h: number, d: number, colour: string, vault: boolean, roll: number): void {
  m.box(colour, w, h + 4, d, 0, -4, 0);
  if (vault) {
    m.add(new CylinderGeometry(w / 2, w / 2, d, 14, 1, false, -PI / 2, PI).rotateX(PI / 2).scale(1, 0.8, 1), WHITE, 0, h, 0);
    m.pane(colour, w * 0.98, w * 0.4, 0, h, -d / 2, PI, 'round', 0.25, 10).window(GLASS, w * 0.34, w * 0.2, 0, h + 0.3, -d / 2 - 0.1, PI, 'round');
  } else { m.box(WHITE, w + 0.3, 0.7, 0.45, 0, h, -d / 2 + 0.2).box(WHITE, 0.45, 0.7, d, w / 2 - 0.2, h, 0).box(WHITE, 0.45, 0.7, d, -w / 2 + 0.2, h, 0); if (roll > 0.6) m.box(CREAM, 1.2, 1.7, 1.2, w * 0.25, h, d * 0.2); }
  m.pane(roll < 0.7 ? BLUE : '#4f9a8a', 1.2, 2.3, roll < 0.5 ? -w * 0.22 : w * 0.22, 0, -d / 2, PI, 'round', 0.25, 5);
  for (const u of roll < 0.5 ? [w * 0.1, w * 0.33] : [-w * 0.33, -w * 0.1]) m.window(GLASS, 0.85, 1.4, u, 1, -d / 2, PI, roll < 0.3 ? 'round' : 'flat');
}
/** A blue-domed church with its pierced belfry. */
function church(m: Stage, r: number, belfry: number): void {
  m.box(WHITE, r * 2.3, r * 1.1 + 4, r * 3, 0, -4, 0).box(CREAM, r * 2.45, 0.4, r * 3.15, 0, r * 1.02, 0).post(WHITE, r * 1.02, r, r * 0.55, 0, r * 1.1, 0, 16).post(WHITE, r * 1.08, r * 1.08, 0.35, 0, r * 1.6, 0, 20);
  for (const a of around(8, PI / 8)) m.window(GLASS, r * 0.16, r * 0.34, Math.cos(a) * r * 0.97, r * 1.18, Math.sin(a) * r * 0.97, PI / 2 - a, 'round');
  m.dome(BLUE, r * 1.02, r * 0.98, 0, r * 1.68, 0, 24, 8).post(WHITE, r * 0.14, r * 0.12, r * 0.26, 0, r * 2.6, 0, 8).box(WHITE, 0.24, 1.5, 0.24, 0, r * 2.84, 0).box(WHITE, 0.95, 0.24, 0.24, 0, r * 2.84 + 0.8, 0);
  m.pane(BLUE, r * 0.5, r * 0.8, 0, 0, -r * 1.5, PI, 'round', 0.3).post(BLUE, r * 0.16, r * 0.16, 0.4, 0, r * 0.92, -r * 1.55, 10, { x: PI / 2 });
  m.at(belfry * r * 0.85, r * 1.1, -r * 1.35, PI, () => { m.arcade(WHITE, 2, 1.7, 2.6, 0.95, 2, 0.8, 0, 0, 0.4).arcade(WHITE, 1, 2.1, 2.2, 1, 1.7, 0.8, 0, 2.6, 0.4).gable(WHITE, 0.8, 0.8, 2.2, 0, 4.8, 0, { y: PI / 2 }).box(WHITE, 0.18, 1, 0.18, 0, 5.5, 0).box(WHITE, 0.6, 0.18, 0.18, 0, 6, 0); for (const [x, y] of [[-0.85, 1], [0.85, 1], [0, 3.4]] as const) m.spire('#f3b53c', 0.34, 0.7, x, y, 0, 8); });
}
function windmill(m: Stage): void {
  m.post(WHITE, 3.5, 2.9, 12, 0, -5, 0, 18).post(CREAM, 3.1, 3.1, 0.5, 0, 6.8, 0, 18).spire('#b98a62', 3.5, 3.4, 0, 7.3, 0, 16);
  m.pane(BLUE, 1.2, 2.2, 0.4, 0, -3.3, PI, 'round', 0.4); for (const x of [-1, 1]) m.window(GLASS, 0.7, 0.9, x, 4.4, -2.95, PI, 'flat');
  m.post('#8a5a44', 0.25, 0.25, 3.6, 0, 6.2, -2.4, 6, { x: -PI / 2 });
  for (const a of around(10)) m.beam('#8a5a44', [0, 6.2, -5.2], [Math.cos(a) * 6, 6.2 + Math.sin(a) * 6, -4.9], 0.2).beam(CREAM, [Math.cos(a) * 6, 6.2 + Math.sin(a) * 6, -4.9], [Math.cos(a + PI / 5) * 6, 6.2 + Math.sin(a + PI / 5) * 6, -4.9], 0.12);
}

/** The village pours over the lip of the caldera, seen from the water at -z. */
function build(): BufferGeometry { const m = new Stage(); m.at(0, 0, 0, 0, () => village(m), 0.8); return m.build(); }
function village(m: Stage): void {
  const next = random(29);
  m.crag(ASH, oval(30, 66, 32, 0.06, 3), [[-22, 1.14], [0, 1.02], [5, 0.95], [7, 0.8]], 2.6, 7, 0, 0, -10).crag(LAVA, oval(30, 62, 27, 0.05, 8), [[-6, 1.1], [6, 1.04], [9.5, 0.98], [11, 0.9]], 2, 9, 0, 0, -9);
  TIERS.forEach(([y, z, half], i) => { m.crag(i % 2 ? PUMICE : LAVA, around(32).map(a => [Math.cos(a) * half, Math.sin(a) * 15] as const), [[y - 14, 1.12], [y - 4, 1.05], [y - 1, 1.02]], 1.3, 30 + i, 0, 0, z).crag(CREAM, around(32).map(a => [Math.cos(a) * half, Math.sin(a) * 15] as const), [[y - 1.6, 1.005], [y, 1]], 0, 1, 0, 0, z); });
  for (const s of [-1, 1]) m.crag(LAVA, oval(14, 17, 22, 0.14, 40 + s), [[-10, 1.35], [6, 1.15], [17, 0.9], [26, 0.62], [29, 0.4]], 3, 50 + s, s * 61, 0, 8);
  // Places kept for the churches, by tier.
  const kept: readonly (readonly [number, number, number, number])[] = [[0, 24, 3, 1], [1, -26, 3.7, -1], [2, 6, 4.6, 1], [3, -44, 3.2, 1], [4, 34, 4.4, -1], [5, -18, 4.8, 1]];
  for (const [t, x, r, b] of kept) m.at(x, TIERS[t]![0], front(t, x) + r * 1.5 + 0.8, 0, () => church(m, r, b));
  for (let t = 0; t < TIERS.length; t++) {
    const [y, , half] = TIERS[t]!;
    for (let x = -half * 0.93; x < half * 0.93;) {
      const w = 4 + next() * 3.4, at = x + w / 2, roll = next();
      x += w + (next() < 0.18 ? 2.6 : 0.25);
      if (kept.some(k => k[0] === t && Math.abs(k[1] - at) < k[2] * 1.2 + w / 2)) continue;
      const slope = ((at / half) * 15) / Math.sqrt(Math.max(0.1, 1 - (at / half) ** 2)) / half, z = front(t, at) + (next() < 0.3 ? 1.6 : 3.6) + 2.6;
      if (roll < 0.09) { m.box(WHITE, w, 0.9, 5, at, y, z).box(POOL, w - 1.2, 0.3, 3.6, at, y + 0.75, z); continue; }
      const colour = next() < 0.72 ? WHITE : next() < 0.5 ? CREAM : next() < 0.5 ? PINK : OCHRE;
      m.at(at, y, z, -Math.atan(slope) * 0.8, () => house(m, w, 3.4 + next() * 1.7, 5.2, colour, next() < 0.36, next()));
      if (next() < 0.4) m.ball(next() < 0.65 ? FLOWER : LEAF, 0.95, at + w / 2, y + 0.9 + next() * 2, z - 3, [1.2, 0.85, 0.8]);
      if (next() < 0.16) m.at(at, y, z - 3.9, 0, () => { m.spire(next() < 0.5 ? CREAM : BLUE, 1.2, 0.7, 0, 1.9, 0, 8).post('#8a5a44', 0.1, 0.1, 2, 0, 0, 0, 4); });
    }
  }
  // White stairs climb between the terraces and zigzag down to the landing.
  for (let t = 0; t < 5; t++) for (const x of [[-8, 44], [36, -36], [-14, 16], [22, -50], [-4, 50]][t]!) { const y = TIERS[t]![0], z = front(t, x); for (let k = 0; k < 9; k++) m.box(k % 2 ? CREAM : WHITE, 2.2, 5, 0.9, x, y - 4.4 + k * 0.52, z + 1.2 + k * 0.62); }
  for (let k = 0; k < 4; k++) { const s = k % 2 ? 1 : -1, y = 12.4 - k * 3.4, z = -35.5 - k * 0.9; for (let i = 0; i < 8; i++) m.box(i % 2 ? CREAM : WHITE, 2.5, 2.2, 3.6, 10 + s * (i - 3.5) * 2, y - i * 0.45 - 1.6, z); }
  for (const x of spread(5, 34)) m.at(x - 26, 1.2, -39.5 + Math.abs(x) * 0.09, 0, () => house(m, 6, 3.4, 5, x % 2 ? WHITE : PINK, x > 0, next()));
  m.box(PUMICE, 44, 6, 7, -26, -4.8, -43).box(PUMICE, 3, 5.4, 13, -4, -4.6, -46);
  // The street along the lip, the windmill and the ruined lookout at its ends.
  m.at(45, 35, 2.4, 0, () => windmill(m)); m.at(-46, 34.6, 4, 0, () => { m.box(PUMICE, 9, 7, 7, 0, -4, 0).merlons(PUMICE, [-4.5, -3.2], [4.5, -3.2], 3, 1, 1, 0.8).box(PUMICE, 3, 3, 3, 2, 3, 1.6); });
  for (const [x, z, w] of [[-34, 13, 8], [-4, 14, 9], [10, 13, 7], [24, 15, 8]] as const) m.at(x, 35, z, 0, () => house(m, w, 4.4, 6, next() < 0.5 ? OCHRE : WHITE, false, next()));
  m.box(DEEP, 0.2, 1.4, 2, -46, 41.8, 2.6);
}

export default { name: 'Oia', place: 'Santorini', lat: 36.4615, lon: 25.3756, turn: 200, keep: 58, lift: -28, build } satisfies Landmark;
