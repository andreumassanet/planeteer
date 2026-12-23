import type { BufferGeometry } from 'three';
import type { Landmark } from './landmark.ts';
import { cut, loft, oval, random, spread, Stage } from './parts.ts';

const STONE = '#eeb46f', PALE = '#ffd595', SHADE = '#cf8d58', ROCK = '#dc9f62', DARK = '#5a3a50';

/** Ramesses enthroned, 21 high, his back to z = 0. `broken` has lost all above the lap. */
function king(m: Stage, x: number, broken = false): void {
  m.at(x, 0, 0, 0, () => {
    m.box(SHADE, 8.4, 2, 8.6, 0, 0, -4.2).box(STONE, 7.6, 7, 5, 0, 2, -2.4);
    for (const s of [-1, 1]) {
      m.taper(PALE, 2.5, 2.4, 2.1, 2, 7, s * 1.45, 2, -6.4).box(PALE, 2.2, 0.9, 3, s * 1.45, 2, -7.6).taper(PALE, 2.5, 5.4, 2.4, 5, 2.1, s * 1.45, 8.2, -4.9);
      m.box(STONE, 0.9, 4.4, 1, s * 3.4, 2, -6.6);
    }
    m.box(SHADE, 1, 5, 1.2, 0, 2, -6.4);
    if (broken) { m.crag(STONE, oval(8, 3, 1.6, 0.2, 3), [[9, 1], [11.6, 0.9], [13, 0.4]], 0.4, 2, 0, 0, -1.8); return; }
    m.add(loft([[9.6, 2.4, 1.6], [11.6, 2.2, 1.45], [13.6, 2.9, 1.6], [15.2, 3.3, 1.5], [15.9, 1.4, 1.1]], 14, { power: 3 }), PALE, 0, 0, -2.6);
    for (const s of [-1, 1]) m.taper(PALE, 1.3, 1.6, 1.2, 1.5, 5.6, s * 3.2, 9.8, -2.7).box(PALE, 1.2, 1, 4.6, s * 2.6, 9.9, -5);
    // The striped cloth, the face, the beard and the double crown.
    m.taper(STONE, 4.2, 1.6, 5.2, 2, 2.6, 0, 14.4, -2.4).taper(STONE, 5.2, 2.2, 3.6, 2, 2, 0, 17, -2.4);
    m.add(loft([[15.6, 0.9, 0.8], [16.4, 1.35, 1.2], [18, 1.45, 1.3], [18.9, 1.2, 1.1]], 12), PALE, 0, 0, -3.2).box(SHADE, 0.6, 1.8, 0.6, 0, 14.2, -4.1);
    m.box(PALE, 0.3, 0.7, 0.4, 0, 16.9, -4.5).lathe(STONE, [[1.5, 0], [1.7, 1.2], [1.2, 1.5], [1.1, 2.8], [0.5, 3.6], [0, 3.7]], 0, 18.8, -2.6, 12);
    // Queens and princes, no higher than the knee.
    for (const s of [-1, 1]) m.add(loft([[2, 0.6], [4.2, 0.5], [5, 0.62], [5.7, 0.3], [6.2, 0.45], [6.9, 0.3]], 7), PALE, s * 3.5, 0, -8);
  });
}

/** A standing figure of the queen's temple. */
function standing(m: Stage, x: number, queen: boolean): void {
  m.at(x, 0, 0, 0, () => {
    m.box(DARK, 3.3, 11.6, 0.8, 0, 0.6, -0.3).add(loft([[0.6, 0.95, 0.8], [5, 0.8, 0.7], [6.8, 0.65, 0.6], [8.4, 1.2, 0.7], [8.8, 0.5, 0.5]], 9), PALE, 0, 0, -1.2);
    m.add(loft([[8.6, 0.45], [9.3, 0.65], [10.2, 0.6], [10.6, 0.4]], 8), PALE, 0, 0, -1.4).box(STONE, 1.8, 2, 0.6, 0, 8.6, -0.9);
    if (queen) m.box(STONE, 1.3, 1.6, 0.4, 0, 10.5, -1.2).ball(PALE, 0.55, 0, 11.4, -1.4); else m.post(STONE, 0.6, 0.35, 2, 0, 10.4, -1.2, 8);
  });
}

function build(): BufferGeometry {
  const m = new Stage(), roll = random(6);
  m.crag(ROCK, oval(19, 44, 26, 0.08, 6), [[-8, 1.12], [10, 1.02], [24, 0.93], [36, 0.8], [43, 0.52], [46, 0.2]], 2.4, 4, 0, 0, 27);
  m.crag(ROCK, oval(17, 34, 20, 0.08, 9), [[-8, 1.12], [8, 1.02], [16, 0.9], [24, 0.66], [28, 0.3]], 2, 8, -66, 0, 21);
  // The great front: a leaning pylon cut from the hill, a row of baboons along its cornice.
  m.at(0, 0.8, -1, 0, () => {
    m.taper(STONE, 47, 10, 41, 7, 32, 0, 0, 4.4).box(PALE, 42.6, 1.5, 7.6, 0, 31.6, 4).box(SHADE, 41.6, 2, 7, 0, 29, 3.8).box(SHADE, 50, 4, 12, 0, -3, -4).box(PALE, 50.6, 0.6, 12.6, 0, 0.6, -4);
    for (const s of [-1, 1]) m.beam(PALE, [s * 23.6, 0.6, -0.8], [s * 20.7, 31, 0.5], 1.2);
    for (const x of spread(20, 38)) m.add(loft([[0, 0.7], [1.2, 0.75], [1.8, 0.45], [2.5, 0.5], [2.9, 0.2]], 6), PALE, x, 33, 1.4);
    m.at(0, 1.2, -1.2, 0, () => { king(m, -17.4); king(m, -8.2); king(m, 8.2, true); king(m, 17.4); });
    m.box(PALE, 5.6, 10.6, 1, 0, 1.2, -0.6).pane(DARK, 3.4, 8.8, 0, 1.2, -1.1, Math.PI);
    m.pane(DARK, 3.2, 6, 0, 14, 0.2, Math.PI, 'flat', 0.5).add(loft([[14.2, 0.9], [17, 0.75], [18, 0.5], [18.8, 0.6], [19.6, 0.7], [20.2, 0.2]], 8), PALE, 0, 0, -0.9);
    for (const x of spread(12, 34)) if (Math.abs(x) > 3) m.box(DARK, 1, 1.1, 0.4, x, 29.5, 0.2);
    for (let i = 0; i < 6; i++) m.crag(PALE, oval(7, 1.8, 1.4, 0.2, i), [[-0.4, 1.1], [1, 1], [1.9, 0.5]], 0.3, i, 6 + i * 1.6 - (i % 2) * 3, 0, -12.6 - (i % 3) * 2);
  });
  // The queen's temple, to the north.
  m.at(-64, 0.8, -1, 0, () => {
    m.taper(STONE, 32, 8, 28.6, 5.6, 14.6, 0, 0, 3.4).box(PALE, 29.6, 1.1, 6, 0, 14.3, 3).box(SHADE, 34, 1.4, 5, 0, -0.8, -2);
    [-12.4, -8.2, -4, 4, 8.2, 12.4].forEach((x, i) => standing(m, x, i === 1 || i === 4));
    for (const x of [-10.3, -6.1, 6.1, 10.3, -14.4, 14.4]) m.taper(PALE, 1.2, 2.6, 0.9, 1.4, 14, x, 0.3, 0.3);
    m.box(PALE, 4, 7.6, 1.4, 0, 0.3, -0.7).pane(DARK, 2.2, 6, 0, 0.6, -1.4, Math.PI);
  });
  m.add(cut([[-40, 0], [40, 0], [40, 1.3], [-40, 1.3]], 0.9), PALE, -18, 0.6, -46);
  for (let i = 0; i < 9; i++) m.tree(-84 + i * 13 + roll() * 4, 0.8, -52 + roll() * 3, 1.8, '#86a452');
  return m.build();
}

export default { name: 'Abu Simbel', place: 'Nubia', lat: 22.3372, lon: 31.6258, turn: 100, keep: 80, ground: { base: 49, beds: [{ line: [[-150, 9, 74], [-66, 13, 44], [0, 16, 48], [120, 8, 84]], flat: 22, skirt: 50, dry: 'bare' }, { line: [[-66, 0.4, -18], [36, 0.4, -18]], flat: 32, skirt: 22, dry: 'bare' }] }, build } satisfies Landmark;
