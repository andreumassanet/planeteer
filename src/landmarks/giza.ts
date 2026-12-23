import type { BufferGeometry } from 'three';
import type { Landmark } from './landmark.ts';
import { loft, random, spread, Stage } from './parts.ts';

const SAND = '#f2cb83', PALE = '#ffe6ab', SHADE = '#d9a864', CASING = '#fff3d2', DARK = '#6a4c5c', GROUND = '#ecc27c';

/** Courses of stone from the bedrock to a worn tip; `cased` is where the smooth shell still holds. */
function pyramid(m: Stage, x: number, z: number, wide: number, high: number, courses: number, tip = 0.97, cased = 2, seed = 1): void {
  const roll = random(seed), step = high / courses;
  m.box(SHADE, wide + 7, 9.4, wide + 7, x, -9, z);
  for (let i = 0; i / courses < Math.min(tip, cased); i++) {
    const w = wide * (1 - i / courses), up = wide * (1 - (i + 0.5) / courses);
    m.taper(i % 7 === 3 ? '#f7d794' : SAND, w, w, up, up, step + 0.02, x, i * step, z);
    // Blocks fallen and lost along the ledges keep the edge from being ruled.
    for (let k = 0; k < Math.ceil(w / 22); k++) { const s = Math.floor(roll() * 4), t = (roll() - 0.5) * w * 0.9, r = w / 2 - 0.5, l = 1.2 + roll() * 2.4; m.box(k % 2 ? SHADE : PALE, l, step * 0.55, l, x + (s % 2 ? (s - 2) * r : t), i * step + 0.05, z + (s % 2 ? t : (s - 1) * r)); }
  }
  if (cased < 1) { const w = wide * (1 - cased) + 1.5; m.taper(CASING, w, w, w * 0.94, w * 0.94, step * 0.9, x, high * cased - step * 0.4, z).taper(CASING, w * 0.95, w * 0.95, 0, 0, high * (1 - cased) * 0.96 + step * 0.4, x, high * cased + step * 0.3, z); }
}

/** The Sphinx, half as large again as life, facing the model's front. */
function sphinx(m: Stage): void {
  m.box(SHADE, 32, 5, 66, 0, -5.6, 4).box(GROUND, 30, 0.4, 64, 0, -0.7, 4);
  m.add(loft([[0, 7, 19, 0, 8], [2.6, 7.2, 19, 0, 8], [5, 6.6, 18, 0, 8.4], [7.6, 5.6, 16.5, 0, 9], [9.4, 3.6, 13, 0, 8]], 24, { power: 3 }), SAND);
  m.add(loft([[0, 4.2, 6.4, -4.6, 20], [4, 4.4, 6.2, -4.4, 20], [8.6, 2.6, 3.8, -3.4, 20]], 12), SHADE).add(loft([[0, 4.2, 6.4, 4.6, 20], [4, 4.4, 6.2, 4.4, 20], [8.6, 2.6, 3.8, 3.4, 20]], 12), SHADE);
  for (const s of [-1, 1]) { m.taper(PALE, 3.8, 23, 3, 22, 3, s * 4.8, -0.4, -19); for (const x of spread(3, 2.4)) m.box(SHADE, 0.9, 1.7, 1.4, s * 4.8 + x, -0.3, -30.8); }
  m.taper(SAND, 11, 9, 8, 6.5, 9.5, 0, 0, -7.6).box(PALE, 1.6, 3.6, 0.6, 0, -0.3, -13.4);
  m.taper(SHADE, 8.6, 5.4, 10.4, 5, 5, 0, 8.4, -7).taper(SHADE, 10.4, 5, 7.6, 5, 3.6, 0, 13.4, -7).taper(SHADE, 7.6, 5, 5.6, 4, 0.8, 0, 17, -7);
  for (const y of [9.2, 10.6, 12, 13.6, 15]) m.box(PALE, 9 + (y < 13.4 ? (y - 8.4) * 0.35 : (13.4 - y) * 0.8 + 1.4), 0.5, 5.4, 0, y, -7);
  m.add(loft([[9.8, 1.7, 1.6], [10.8, 2.7, 2.2], [13.4, 2.95, 2.6], [15.6, 2.7, 2.5], [16.6, 2, 2]], 14, { power: 2.6 }), PALE, 0, 0, -9);
  for (const s of [-1, 1]) m.box(DARK, 1, 0.45, 0.4, s * 1.2, 13.9, -11.5).box(SAND, 0.6, 1.6, 1, s * 3, 13, -9.4);
  m.box(DARK, 1.6, 0.3, 0.4, 0, 11.6, -11.4).box(SAND, 0.7, 0.8, 0.5, 0, 12.6, -11.6);
}

function build(): BufferGeometry {
  const m = new Stage(), roll = random(21);
  pyramid(m, 61, -108, 115, 73, 34, 0.95, 2, 2);
  pyramid(m, -61, 21, 108, 72, 32, 1, 0.75, 3);
  pyramid(m, -156, 158, 52, 33, 17, 0.98, 2, 4);
  m.pane(DARK, 3.4, 4, 61, 7, -108 - 53, Math.PI, 'pointed', 1);
  for (const i of [0, 1, 2]) { pyramid(m, 136, -132 + i * 27, 22, 14, 8, 0.9, 2, 5 + i); pyramid(m, -176 + i * 25, 204, 20, 13 - i, 7, 0.86, 2, 9 + i); }
  // Mortuary temples and the causeway down to the valley.
  for (const [x, z, w, d] of [[7, 24, 16, 26], [120, 82, 24, 22]] as const) {
    m.box(SHADE, w, 7, d, x, -6, z).box(GROUND, w - 2, 0.3, d - 2, x, 0.9, z);
    for (const s of [-1, 1]) m.box(SAND, w, 3.6, 1.6, x, 0.8, z + s * (d / 2 - 0.8)).box(SAND, 1.6, 3.6, d, x + s * (w / 2 - 0.8), 0.8, z);
    for (const a of spread(4, w - 7)) for (const b of spread(4, d - 7)) m.box(PALE, 1.3, 3.8, 1.3, x + a, 0.8, z + b);
  }
  m.at(61, 0, 53, -0.52, () => { m.box(SHADE, 112, 9, 7.4, 0, -8, 0); for (const s of [-1, 1]) m.box(PALE, 112, 1.5, 0.9, 0, 0.8, s * 3.2); });
  m.at(128, 0, 46, -Math.PI / 2, () => sphinx(m));
  // The mastabas of the nobles, in streets west of the Great Pyramid.
  for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) if (roll() > 0.12) m.taper(j % 3 ? SAND : SHADE, 9.4, 5.2, 8.6, 4.4, 5.6 + roll(), -73 + i * 12, -4, -160 + j * 9);
  return m.build();
}

export default { name: 'Pyramids of Giza', place: 'Cairo', lat: 29.9765, lon: 31.1325, turn: 0, keep: 205, lift: 1, build } satisfies Landmark;
