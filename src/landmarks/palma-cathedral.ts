import type { BufferGeometry } from 'three';
import type { Landmark } from './landmark.ts';
import { around, spread, Stage } from './parts.ts';

const GOLD = '#f0c281', PALE = '#fbdca4', DARK = '#c98f5c', GLASS = '#46507a', WALL = '#e6bd86', LAWN = '#86b056';
const PI = Math.PI;

/** La Seu: a high nave on a comb of buttresses, its front to -x and its flank over the sea at +z. */
function build(): BufferGeometry {
  const m = new Stage();
  // The terrace on the old sea wall, the park below and then the sea.
  m.taper(WALL, 116, 66, 113, 62, 21, 2, -16, 0).box('#f6dcae', 114.4, 1.1, 63.4, 2, 5, 0).box(PALE, 114, 1.2, 0.8, 2, 6, 31).box(WALL, 116, 13, 15, 2, -12.4, 38.5).box(LAWN, 112, 0.5, 6, 2, 0.4, 35.5).box(PALE, 116.4, 0.8, 0.9, 2, 0.6, 45.6);
  for (const x of spread(13, 104)) m.taper(PALE, 3, 3, 2, 1.6, 12, x + 2, -7, 31.4); for (let i = 0; i < 12; i++) m.box(i % 2 ? PALE : WALL, 8, 6, 1.5, -44, -0.8 - i * 0.44, 32 + i * 1.3);
  // Aisles, nave, and the stepped choir to the east.
  m.box(GOLD, 68, 22, 34, 0, 6, 0).box(PALE, 69, 1.2, 35.4, 0, 27.4, 0).box(GOLD, 66, 38, 15, 0, 6, 0).box(PALE, 66.6, 0.9, 15.8, 0, 43.4, 0).hip(DARK, 66, 3, 15.4, 64, 0, 44.2, 0);
  m.box(GOLD, 14, 29, 22, 40, 6, 0).box(PALE, 14.6, 0.9, 22.8, 40, 34.4, 0).hip(DARK, 14.4, 3, 22.4, 6, 40, 35.2, 0, { y: 0 }).box(GOLD, 11, 21, 15, 52, 6, 0).box(PALE, 11.6, 0.8, 15.8, 52, 26.6, 0).hip(DARK, 11.4, 2.4, 15.4, 4, 52, 27.3, 0);
  m.post(GLASS, 3.4, 3.4, 0.7, 33, 39, 0, 20, { z: -PI / 2 });
  for (const s of [-1, 1]) {
    const yaw = s > 0 ? 0 : PI;
    for (let i = 0; i < 9; i++) {
      const x = -31 + i * 7.75;
      // A great pier with a lesser one after it, and two flights of flyers to the nave.
      m.box(PALE, 1.9, 27, 6, x, 6, s * 19).box(GOLD, 2.4, 1, 6.6, x, 32.6, s * 19).taper(PALE, 1.9, 1.9, 0, 0, 7, x, 33.4, s * 20.8).taper(PALE, 1.5, 1.5, 0, 0, 4.4, x, 33.4, s * 17.4);
      m.beam(PALE, [x, 30.6, s * 17], [x, 40.6, s * 7.2], 1.3).beam(PALE, [x, 25, s * 17], [x, 32, s * 7.2], 1);
      if (i === 8) continue;
      for (const o of [2.58, 5.17]) m.box(PALE, 1, 20, 4, x + o, 6, s * 18.4).taper(PALE, 1, 1, 0, 0, 3.4, x + o, 26, s * 19.6);
      for (const o of [1.3, 3.9, 6.45]) m.window(GLASS, 1, 13, x + o, 9, s * 17, yaw, 'pointed');
      m.window(GLASS, 2.8, 11, x + 3.9, 30, s * 7.5, yaw, 'pointed', PALE);
    }
    for (const x of [37, 43]) m.window(GLASS, 1.8, 12, x, 14, s * 11, yaw, 'pointed', PALE); m.window(GLASS, 1.6, 9, 52, 13, s * 7.5, yaw, 'pointed', PALE);
    for (const [x, z, h] of [[47, 11, 33], [57.4, 7.6, 25]] as const) m.box(PALE, 2, h, 2, x, 6, s * z).taper(PALE, 2, 2, 0, 0, 6, x, 6 + h, s * z);
  }
  m.window(GLASS, 1.8, 11, 57.5, 12, 0, PI / 2, 'pointed', PALE);
  // The west front: rose, great doorway, gable between turrets.
  m.at(-34, 6, 0, -PI / 2, () => {
    m.box(PALE, 36, 27, 2.4, 0, 0, 0).box(PALE, 18, 40, 4, 0, 0, 0).gable(PALE, 3.4, 7, 18, 0, 39.8, 0, { y: PI / 2 });
    m.post(DARK, 5.2, 5.2, 0.5, 0, 29.4, 2, 28, { x: PI / 2 }).lit(() => m.post(GLASS, 4.4, 4.4, 0.5, 0, 29.4, 2.25, 28, { x: PI / 2 })); for (const a of around(12)) m.at(0, 29.4, 2.8, { z: a }, () => m.box(PALE, 0.34, 4.4, 0.24)); m.post(PALE, 1.1, 1.1, 0.4, 0, 29.4, 2.7, 12, { x: PI / 2 });
    m.pane(GOLD, 11, 20, 0, 0, 2, 0, 'pointed', 0.5).pane(DARK, 8, 16.6, 0, 0, 2.4, 0, 'pointed', 0.4).window(GLASS, 5, 10, 0, 0, 2.7, 0, 'flat', PALE);
    for (const s of [-1, 1]) {
      m.window(GLASS, 1.8, 9, s * 13.6, 10, 1.2, 0, 'pointed', GOLD); for (const y of [9, 19, 31]) m.box(GOLD, 5.8, 0.7, 5.8, s * 11.2, y, 0.3);
      m.box(PALE, 5, 43, 5, s * 11.2, 0, 0.3).post(PALE, 2.6, 2.4, 3, s * 11.2, 43, 0.3, 8).spire(PALE, 2.7, 10, s * 11.2, 46, 0.3, 8).box(PALE, 3.4, 30, 3.4, s * 18, 0, 0.3).taper(PALE, 3.4, 3.4, 0, 0, 8, s * 18, 30, 0.3);
      for (const a of [-2, 2]) for (const b of [-2, 2]) m.taper(PALE, 1, 1, 0, 0, 5, s * 11.2 + a, 43, 0.3 + b);
    }
  });
  // The square belfry on the landward side.
  m.at(-15, 6, -25, 0, () => {
    m.box(GOLD, 11, 45, 11).box(PALE, 12, 1.2, 12, 0, 44.6, 0).box(GOLD, 7.4, 5, 7.4, 0, 45.6, 0).box(PALE, 8, 0.7, 8, 0, 50.4, 0);
    for (const y of [12, 23, 33]) m.box(PALE, 11.6, 0.7, 11.6, 0, y, 0);
    for (let k = 0; k < 4; k++) m.at(0, 0, 0, (k * PI) / 2, () => { for (const x of [-2.5, 2.5]) m.window(GLASS, 2, 8, x, 35, 5.5, 0, 'pointed', PALE); m.window(GLASS, 1.1, 5, 0, 15, 5.5, 0, 'pointed').box(PALE, 1.5, 44, 1.5, 5.2, 0, 5.2); for (const x of spread(5, 10)) m.taper(PALE, 1.1, 1.1, 0, 0, 2.6, x, 45.7, 5.4); });
  });
  m.box(GOLD, 24, 13, 13, 12, 6, -24).box(PALE, 24.6, 0.9, 13.6, 12, 18.6, -24); for (const x of spread(5, 19)) m.window(GLASS, 1.2, 4.4, 12 + x, 11, -30.5, PI, 'pointed');
  for (const x of [-50, 34, 42, 50]) m.cypress(x, 6, x < 0 ? 24 : -24, 11); for (const x of spread(9, 96)) m.tree(x + 5, 0.6, 35.6, 2.2);
  return m.build();
}

export default { name: 'La Seu', place: 'Palma', lat: 39.5676, lon: 2.6483, turn: 33, keep: 74, lift: 2, build } satisfies Landmark;
