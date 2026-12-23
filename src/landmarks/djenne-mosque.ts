import type { BufferGeometry } from 'three';
import type { Landmark } from './landmark.ts';
import { loft, oval, random, slab, spread, stairs, Stage } from './parts.ts';

const MUD = '#e2a266', PALE = '#f4c184', SHADE = '#c9854f', WOOD = '#6b4450', EGG = '#fff3da', DARK = '#53374f', GROUND = '#e9b577';

/** A tapering pilaster with a rounded cone over the parapet. */
const horn = (m: Stage, x: number, z: number, h: number, r = 1.1, over = 3): void => {
  m.add(loft([[0, r * 1.5], [h * 0.5, r * 1.15], [h, r], [h + over * 0.55, r * 0.8], [h + over, r * 0.18]], 8, { power: 3 }), PALE, x, 0, z);
};
/** Bundles of palm stick left in the wall for the plasterers. */
function sticks(m: Stage, n: number, span: number, rows: number, y: number, dy: number, z: number): void {
  for (let j = 0; j < rows; j++) for (const x of spread(n, span)) m.box(WOOD, 0.32, 0.32, 2.4, x, y + j * dy, z);
}

function tower(m: Stage, x: number, w: number, h: number): void {
  m.at(x, 0, -18, 0, () => {
    m.taper(MUD, w, 8, w - 1.4, 6, h, 0, 0, 0).taper(MUD, w - 1.4, 6, w - 3, 4.4, 2.6, 0, h - 0.1, 0);
    for (const s of [-1, 1]) horn(m, s * (w / 2 - 0.8), -3.4, h, 0.9, 2.4);
    horn(m, 0, -3.8, h + 0.5, 0.95, 1.6);
    m.add(loft([[0, w * 0.24, 2], [2.4, w * 0.2, 1.7], [5, w * 0.1, 0.9], [6.6, 0.25]], 10), PALE, 0, h + 2.2, 0).ball(EGG, 0.62, 0, h + 9.2, 0, [1, 1.25, 1]);
    for (const s of [-1, 1]) { m.at(s * w * 0.22, 0, 0, 0, () => sticks(m, 3, w * 0.24, 5, 4.4, 2.3, -3.6)); m.pane(DARK, 1.2, 3.4, s * w * 0.24, 0.6, -4, Math.PI, 'pointed'); }
    m.at(0, 0, 0, Math.PI / 2, () => sticks(m, 2, 3, 4, 6, 2.6, 0));
  });
}

function build(): BufferGeometry {
  const m = new Stage(), roll = random(14);
  m.add(slab(oval(24, 62, 66, 0.05, 3), 6.6), GROUND, 0, -6, 0);
  m.taper(SHADE, 80, 88, 77, 85, 9, 0, -5.6, 8).box(PALE, 76, 0.5, 84, 0, 3.2, 8);
  for (const x of [-25, 0, 25]) stairs(m, PALE, 9, 3, 6, 6, x, 0.4, -40.5);
  m.at(0, 3.6, 0, 0, () => {
    // The prayer hall, its qibla wall to the front between three towers.
    m.taper(MUD, 66, 34, 64, 32, 11.6, 0, 0, 0).box(PALE, 62, 0.6, 30, 0, 11.4, 0).box(MUD, 64.6, 1.4, 1, 0, 11.4, -15.8).box(MUD, 64.6, 1.4, 1, 0, 11.4, 15.8);
    tower(m, 0, 11, 17); tower(m, -21, 9.4, 14.6); tower(m, 21, 9.4, 14.6);
    for (const c of [-29.4, -11.4, 11.4, 29.4]) for (const x of spread(Math.abs(c) > 20 ? 2 : 4, Math.abs(c) > 20 ? 4.6 : 7.4)) horn(m, c + x + (Math.abs(c) < 20 ? Math.sign(c) * -0.6 : 0), -16.6, 11.6);
    for (const c of [-11.6, 11.6]) m.at(c, 0, 0, 0, () => sticks(m, 3, 5, 3, 4.6, 2.6, -16.8));
    for (const s of [-1, 1]) m.at(0, 0, 0, (s * Math.PI) / 2, () => {
      for (const x of spread(8, 30)) horn(m, x, 32.6, 11.6);
      m.at(0, 0, 65.4, 0, () => sticks(m, 7, 25.6, 3, 4.6, 2.6, -32.4));
      for (const x of spread(4, 17.1)) m.pane(DARK, 1.2, 2.4, x, 1.2, 32.8, 0, 'pointed', 0.4);
    });
    // Roof vents under little clay hats, then the walled court behind.
    for (const x of spread(9, 52)) for (const z of spread(4, 20)) m.post(SHADE, 0.7, 0.55, 0.9, x, 11.9, z, 7);
    m.box(PALE, 58, 0.3, 28, 0, -0.1, 31);
    for (const s of [-1, 1]) { m.taper(MUD, 6, 32, 5.4, 31.4, 8.4, s * 30, 0, 31); for (const z of spread(8, 28)) horn(m, s * 32.6, 31 + z, 8.4, 0.9, 2.2); m.at(s * 27, 0, 31, (-s * Math.PI) / 2, () => { for (const x of spread(7, 25)) m.pane(DARK, 2, 5.4, x, 0.2, -0.1, 0, 'pointed', 0.4); }); }
    m.taper(MUD, 66, 6, 65.4, 5.4, 8.4, 0, 0, 47); for (const x of spread(16, 62)) horn(m, x, 49.8, 8.4, 0.9, 2.2);
    for (const x of spread(12, 50)) m.pane(DARK, 2, 5.4, x, 0.2, 44.1, Math.PI, 'pointed', 0.3);
    for (const x of [-26, 26]) m.taper(MUD, 7, 7, 5, 5, 13, x, 0, 47).add(loft([[0, 1.6], [2.6, 1.1], [4.6, 0.2]], 8), PALE, x, 13, 47);
  });
  // Market day on the square.
  for (let i = 0; i < 34; i++) { const x = (roll() - 0.5) * 92, z = -45 - roll() * 15; if (Math.abs(x) > 48 && z < -52) continue; const c = ['#e8603c', '#3f7fb0', '#fff0cf', '#e9b13c'][i % 4]!; for (const a of [-1.3, 1.3]) m.box(WOOD, 0.2, 2.4, 0.2, x + a, 0.4, z); m.box(c, 3.6, 0.25, 3, x, 2.7, z, { x: 0.12 }).box('#b9744a', 2.6, 0.9, 1.2, x, 0.4, z); }
  for (const [x, z] of [[-50, 12], [-49, 30], [49, 20], [48, -20], [-48, -22], [40, 56], [-38, 57]] as const) m.tree(x, 0.4, z, 3, '#7fa04f');
  return m.build();
}

export default { name: 'Great Mosque', place: 'Djenné', lat: 13.9053, lon: -4.5553, turn: 80, keep: 66, lift: 0.5, build } satisfies Landmark;
