/** The boats of the world, each a small model; 1 unit is 2 m, the smallest a little larger so that they read. */
import { cord, cut, eaves, loft } from '../landmarks/parts.ts';
import { A, A_DARK, B, B_DARK, BRASS, CLOTH, CREAM, DARK, DECK, GLASS, INK, RED, ROPE, TAN, WHITE, WOOD, Yard } from './shapes.ts';

const PI = Math.PI;
const rows = (n: number, from: number, to: number): number[] => Array.from({ length: n }, (_, i) => from + ((to - from) * i) / Math.max(n - 1, 1));

/** A fishing boat: wheelhouse forward, a mast with its derrick, nets and floats on the deck. */
export function fisher(m: Yard): void {
  m.hull({ long: 9, wide: 3.1, high: 1.25, stern: 0.72, sheer: 0.55, rake: 0.1 });
  m.house(CREAM, 1.7, 1.7, 1.9, 0, 1.1, -0.9, 2, A_DARK).lit(() => m.box(GLASS, 1.3, 0.65, 0.08, 0, 1.75, -1.88));
  m.post(ROPE, 0.12, 0.08, 5.2, 0, 1, 0.5, 6).beam(ROPE, [0, 2.2, 0.55], [0, 4.6, 3.6], 0.12).beam(ROPE, [0, 6, 0.5], [0, 4.6, 3.6], 0.04).beam(ROPE, [0, 6, 0.5], [0, 2, -4.6], 0.04);
  m.box(TAN, 1.7, 0.42, 1.4, 0, 1, 2.6).ball('#e9a03a', 0.24, 0.6, 1.5, 2.2).ball(RED, 0.24, 0.2, 1.55, 2.9).ball(CREAM, 0.22, -0.4, 1.5, 2.4).ball(RED, 0.22, -0.7, 1.45, 3);
  m.hand(-0.6, 1.05, 1.3, INK, B).hand(0.7, 1.05, 3.4, B).lamp(BRASS, 0, 6.2, 0.5, 0.18).flag(B, 0, 2.9, 4.3, 0.9, 0.5).post(ROPE, 0.05, 0.05, 1.8, 0, 1.2, 4.2, 4);
  for (const s of [-1, 1]) for (const z of [-1.8, 0.6, 2.6]) m.ball('#2f3350', 0.22, s * 1.62, 0.95, z, [0.5, 1, 1]);
}
/** A yacht under a mainsail and a jib. */
export function sloop(m: Yard): void {
  m.hull({ long: 9, wide: 2.5, high: 0.9, stern: 0.55, sheer: 0.3, rake: 0.16, full: 1.7, rim: WOOD });
  m.taper(CREAM, 1.3, 2.8, 1, 2.2, 0.55, 0, 0.8, -0.6).lit(() => { for (const s of [-1, 1]) m.box(GLASS, 0.08, 0.2, 1.4, s * 0.6, 1, -0.6); });
  m.post(WOOD, 0.1, 0.06, 12, 0, 0.8, -1.1, 6).boom(WOOD, [0, 2, -1], [1.1, 2, 3.7], 0.13);
  m.sail(B, [[0, 2.15, -0.95], [1.1, 2.15, 3.6], [0.1, 12.4, -0.9]], 0.55).sail(CLOTH, [[0.1, 1.6, -4.6], [0.75, 1.9, -0.6], [0.05, 10.6, -1.2]], 0.5);
  m.beam(ROPE, [0, 12.6, -1.1], [0, 1.1, -5], 0.03).beam(ROPE, [0, 12.6, -1.1], [0, 1, 4.4], 0.03);
  m.hand(-0.4, 0.75, 2.6, WHITE, A, true).hand(0.5, 0.75, 1.8, RED, CREAM, true).lamp(BRASS, 0, 12.8, -1.1, 0.13).flag(A, 0, 13.2, -1.1, 0.8, 0.35);
}
/** A two-master of the working coasts, tan gaff sails and a bowsprit. */
export function ketch(m: Yard): void {
  m.hull({ long: 15, wide: 4, high: 1.6, stern: 0.6, sheer: 0.45, rake: 0.12, full: 2.2 });
  m.beam(WOOD, [0, 2.6, -8], [0, 3.6, -12], 0.24).house(CREAM, 2.2, 1.1, 3, 0, 1.5, 3.6, 3, WOOD).box(WOOD, 1.6, 0.4, 2.2, 0, 1.6, -3);
  const mast = (z: number, h: number, long: number): void => {
    m.post(WOOD, 0.17, 0.1, h, 0, 1.4, z, 7).boom(WOOD, [0, 3.1, z], [1.4, 3.1, z + long], 0.17).boom(WOOD, [0, h * 0.72, z], [0.9, h * 0.98, z + long * 0.72], 0.14);
    m.sail(B, [[0, 3.3, z + 0.15], [1.4, 3.3, z + long], [0.9, h * 0.96, z + long * 0.72], [0, h * 0.72, z + 0.15]], 0.8).lamp(BRASS, 0, h + 1.5, z, 0.16);
  };
  mast(-2.2, 13, 5.6); mast(4.6, 9.4, 4);
  m.sail(B, [[0, 3.8, -11.6], [1, 3, -3.2], [0, 11.4, -2.4]], 0.8).sail(CLOTH, [[0, 3.2, -8.4], [0.8, 2.8, -2.7], [0, 8.6, -2.3]], 0.6);
  m.beam(ROPE, [0, 14.2, -2.2], [0, 3.6, -12], 0.04).flag(RED, 0, 15, -2.2, 1.2, 0.5).hand(0.6, 1.4, 6.3, INK).hand(-0.8, 1.4, -0.4, RED);
}
/** A windjammer: three masts of square sails. */
export function clipper(m: Yard): void {
  m.hull({ long: 44, wide: 7.4, high: 3.4, stern: 0.55, sheer: 0.4, rake: 0.13, full: 2.6, rim: CREAM, well: 0.6 });
  m.beam(WOOD, [0, 5.6, -24], [0, 9.4, -34], 0.5).house(CREAM, 4, 1.6, 8, 0, 2.9, 12, 5, WOOD).house(CREAM, 3.4, 1.4, 5, 0, 2.9, -8, 3, WOOD);
  m.box(BRASS, 7.5, 0.24, 34, 0, 2.55, 3);
  for (const [z, k] of [[-13, 0.95], [1, 1], [14, 0.84]] as const) {
    m.post(WOOD, 0.36, 0.14, 31 * k, 0, 2.6, z, 7);
    for (const [y, w, h, bulge] of [[5, 13, 7.2, 2.2], [13, 11.4, 6, 1.9], [19.6, 9.2, 4.6, 1.5], [24.9, 6.8, 3.4, 1.1]] as const) {
      const at = y * k, a = w * k / 2, b = (w * 0.86 * k) / 2, top = at + h * k;
      m.beam(WOOD, [-b - 0.5, top + 0.15, z - 0.4], [b + 0.5, top + 0.15, z - 0.4], 0.26);
      m.at(0, 0, z - 0.5, PI / 2, () => m.sail(CLOTH, [[0, at, -a], [0, at, a], [0, top, b], [0, top, -b]], bulge * k));
    }
    m.lamp(BRASS, 0, 33.6 * k, z, 0.3).flag(z === 1 ? B : RED, 0, 34 * k + 1, z, 3, 1.2);
  }
  m.sail(CLOTH, [[0, 9.4, -33], [0.6, 6, -15], [0, 25, -13.6]], 0.9).sail(CLOTH, [[0, 7.8, -28], [0.6, 5.4, -14.6], [0, 18, -13.6]], 0.8);
  m.sail(CLOTH, [[0, 7.4, 14.6], [2, 7.4, 22.6], [1.4, 18, 20], [0, 14, 14.6]], 1);
  for (const s of [-1, 1]) for (const [z, h] of [[-13, 27], [1, 28], [14, 23]] as const) m.beam(ROPE, [s * 3.5, 3.4, z + 1.4], [0, h, z], 0.07).beam(ROPE, [s * 3.5, 3.4, z + 2.8], [0, h * 0.7, z], 0.07);
}
/** An excursion steamer or a ferry: two white decks and a tall funnel. */
export function ferry(m: Yard): void {
  m.hull({ long: 32, wide: 8, high: 2.6, stern: 0.8, sheer: 0.16, rake: 0.06, full: 2.8, well: 0.2 });
  m.house(WHITE, 6.6, 2.2, 23, 0, 2.6, 0.6, 14).house(WHITE, 5.6, 2, 15, 0, 5, -0.6, 9).house(CREAM, 3.6, 1.8, 3, 0, 7.2, -6.4, 2, WOOD);
  m.lit(() => m.box(GLASS, 3, 0.8, 0.1, 0, 7.9, -7.95).box(GLASS, 4.4, 0.9, 0.1, 0, 5.8, -8.15));
  m.funnel(B, WHITE, 0.95, 5.4, 0, 7, 0.6).post(ROPE, 0.12, 0.07, 8, 0, 7, -9, 6).post(ROPE, 0.12, 0.07, 6, 0, 5, 10, 6).lamp(BRASS, 0, 15.2, -9, 0.24).flag(RED, 0, 10.8, 10, 1.8, 1);
  for (const s of [-1, 1]) { for (const z of [3.4, 6.2]) m.at(s * 2.5, 7.3, z, 0, () => m.box(WHITE, 0.8, 0.6, 2.1)); for (const z of rows(9, -10, 12)) m.beam(CREAM, [s * 3.7, 4.95, z], [s * 3.7, 2.8, z], 0.1); }
  m.box(RED, 5.8, 0.1, 6, 0, 6.7, 9.2);
  for (const z of rows(6, 7, 11)) { m.hand(-1.6 + (z % 2), 5, z, z > 9 ? RED : INK); m.hand(1.6 - (z % 1.7), 5, z + 0.4, CREAM, TAN); }
}
/** A Mississippi packet: galleries, twin stacks and a wheel at the stern. */
export function packet(m: Yard): void {
  m.hull({ long: 30, wide: 9, high: 1.5, stern: 0.94, sheer: 0.12, rake: 0.05, full: 3.4, side: WHITE, boot: RED });
  for (const [y, w, d, z, n] of [[1.5, 7.6, 23, 0.4, 13], [4.2, 7, 20, 0.6, 11], [6.9, 4.6, 9, -1, 5]] as const) {
    m.house(WHITE, w - 1.4, 2.2, d - 2, 0, y, z, n).box(A, w + 0.8, 0.22, d + 0.6, 0, y + 2.3, z).box(CREAM, w + 0.6, 0.12, d + 0.4, 0, y + 0.75, z);
    for (const s of [-1, 1]) for (const p of rows(Math.round(d / 2.2), z - d / 2, z + d / 2)) m.beam(WHITE, [s * (w / 2 + 0.2), y, p], [s * (w / 2 + 0.2), y + 2.3, p], 0.14);
  }
  m.house(WHITE, 2.2, 1.9, 2.2, 0, 9.3, -4, 2, A);
  for (const s of [-1, 1]) m.post('#3b3a55', 0.5, 0.5, 10, s * 2, 6.8, -7.4, 10).post(BRASS, 0.55, 0.9, 0.8, s * 2, 16.8, -7.4, 10).beam('#3b3a55', [0, 13.6, -7.4], [s * 2, 13.6, -7.4], 0.18);
  // The wheel, half in the water.
  m.post(DARK, 0.3, 0.3, 7.4, 3.7, 2.1, 16.8, 6, { z: PI / 2 });
  for (let k = 0; k < 10; k++) m.at(0, 2.1, 16.8, { x: (k / 10) * PI * 2 }, () => { m.box(RED, 7.2, 0.9, 0.16, 0, 2.2, 0); for (const s of [-3.4, 0, 3.4]) m.beam(RED, [s, 0, 0], [s, 3, 0], 0.16); });
  m.lamp(BRASS, 0, 11.6, -4, 0.2).flag(B, 0, 7.4, 11, 2, 1.1).hand(1.6, 1.7, -12, INK).hand(-2, 6.6, 8, RED).hand(1, 6.6, 9, CREAM, TAN);
}
/** The great liner: a black hull, white decks and three raked funnels. */
export function liner(m: Yard): void {
  m.hull({ long: 104, wide: 13, high: 7.2, stern: 0.5, sheer: 0.22, rake: 0.05, waist: 0.4, full: 3.2, rim: WHITE, deck: DECK, well: 0.3 });
  m.box(BRASS, 13.1, 0.28, 74, 0, 5.4, 3);
  for (const [y, w, d, z, n] of [[7, 11.6, 66, 2, 34], [9.6, 10.6, 58, 1, 30], [12.2, 9.4, 48, 0, 24]] as const) {
    m.house(WHITE, w, 2.3, d, 0, y, z, n);
    for (const s of [-1, 1]) for (const p of rows(Math.round(d / 4), z - d / 2, z + d / 2)) m.beam(WHITE, [s * (w / 2 + 0.55), y, p], [s * (w / 2 + 0.55), y + 2.4, p], 0.16);
  }
  m.lit(() => { for (const s of [-1, 1]) for (const z of rows(38, -30, 40)) m.box(GLASS, 0.1, 0.42, 0.5, s * 6.42, 4.3, z).box(GLASS, 0.1, 0.42, 0.5, s * 6.2, 2.9, z); });
  m.house(WHITE, 11.8, 2.4, 4.4, 0, 14.6, -21.6, 2).lit(() => m.box(GLASS, 10.6, 0.9, 0.16, 0, 15.5, -23.85).box(GLASS, 8, 0.8, 0.16, 0, 13, -24.1));
  for (const z of [-11, 3, 17]) m.funnel(B, WHITE, 2.3, 12.4, 0, 14.4, z, 0.14);
  for (const s of [-1, 1]) for (const z of rows(8, -13, 21)) m.at(s * 4.9, 15, z, 0, () => { m.add(cut([[-0.7, 0], [0.7, 0], [0.8, 0.8], [-0.8, 0.8]], 3.2), WHITE).box(TAN, 1.4, 0.16, 3, 0, 0.8, 0); });
  for (const [z, h] of [[-37, 24], [38, 20]] as const) m.at(0, 6.6, z, { x: 0.08 }, () => m.post(BRASS, 0.42, 0.18, h, 0, 0, 0, 7)).beam(ROPE, [0, h + 4.6, z + 2], [0, 25.6, z > 0 ? 19 : -9], 0.08).lamp(BRASS, 0, h + 6.8, z + 2, 0.4);
  for (const z of [-33, -41, 34, 41]) m.box(CREAM, 4.6, 0.9, 3.4, 0, 6.6, z);
  m.flag(RED, 0, 13, 49, 4, 2.2).post(ROPE, 0.12, 0.12, 5, 0, 8.4, 49, 5).box(WHITE, 5.6, 0.2, 3.4, 0, 12.3, 27).box('#5fc0c4', 4, 0.24, 6, 0, 9.55, 33);
}
/** A tramp steamer with its holds before and behind the bridge. */
export function tramp(m: Yard): void {
  m.hull({ long: 54, wide: 9.4, high: 4.4, stern: 0.6, sheer: 0.3, rake: 0.04, full: 3, rim: A_DARK, deck: '#b9705a', well: 0.7 });
  m.box(A, 9.3, 1.5, 8, 0, 4, 22).box(A, 7, 1.7, 7, 0, 5, -23);
  m.house(CREAM, 7.6, 2.3, 10, 0, 4.2, 1, 6).house(CREAM, 6.4, 2.1, 7, 0, 6.7, 0.4, 4).house(WOOD, 7.6, 1.9, 2.8, 0, 9, -2, 2, CREAM).lit(() => m.box(GLASS, 6.4, 0.8, 0.12, 0, 9.7, -3.45));
  m.funnel(B, A_DARK, 1.35, 7, 0, 8.6, 2.4, 0.06).house(CREAM, 5, 1.9, 5, 0, 5.5, 22, 3);
  for (const z of [-15, 13]) {
    m.post(BRASS, 0.32, 0.2, 15, 0, 3.8, z, 7).box(BRASS, 3.4, 0.24, 0.24, 0, 14, z);
    for (const s of [-1, 1]) for (const e of [-1, 1]) m.beam(BRASS, [s * 1, 5, z], [s * 2.2, 12, z + e * 7], 0.2).beam(ROPE, [s * 1.6, 14.2, z], [s * 2.2, 12, z + e * 7], 0.05);
    for (const e of [-5, 5]) m.box(TAN, 5, 0.9, 6, 0, 3.9, z + e).box(CREAM, 5.2, 0.24, 6.2, 0, 4.8, z + e);
    m.lamp(BRASS, 0, 19, z, 0.3);
  }
  for (const s of [-1, 1]) m.box(WHITE, 1, 0.7, 2.8, s * 3.3, 8.9, 3.6); m.flag(RED, 0, 9.4, 27, 2.6, 1.4).post(ROPE, 0.1, 0.1, 4, 0, 5.6, 27, 5);
}
/** A harbour tug, all funnel and fenders. */
export function tug(m: Yard): void {
  m.hull({ long: 13, wide: 4.8, high: 1.9, stern: 0.78, sheer: 0.5, rake: 0.04, full: 3, rim: B });
  m.house(CREAM, 2.9, 1.8, 4.6, 0, 1.7, -0.4, 3, B).house(WOOD, 2.4, 1.7, 2, 0, 3.7, -1.5, 1, CREAM).lit(() => m.box(GLASS, 1.9, 0.75, 0.08, 0, 4.25, -2.55));
  m.funnel(B, WHITE, 0.72, 3.8, 0, 3.6, 0.9, 0.06).post(ROPE, 0.1, 0.06, 4, 0, 5.4, -1.2, 5).lamp(BRASS, 0, 9.5, -1.2, 0.2).lamp(RED, 0, 8.7, -1.2, 0.14).post('#2f3350', 0.4, 0.4, 0.9, 0, 1.6, 4.2, 7);
  m.ball('#2f3350', 0.8, 0, 1.9, -6.7, [1.4, 0.9, 0.6]); for (const s of [-1, 1]) for (const z of rows(5, -3, 4.6)) m.ball('#2f3350', 0.36, s * 2.45, 1.4, z, [0.5, 1, 1]);
  m.hand(1.2, 1.6, 3.4, INK, B).hand(-1.6, 1.7, -3.6, RED);
}
/** A long low barge of the rivers, washing on its line and geraniums on its cabin. */
export function barge(m: Yard): void {
  m.hull({ long: 27, wide: 4.8, high: 1.35, stern: 0.7, sheer: 0.22, rake: 0.02, full: 4.4, waist: 0.6, rim: CREAM });
  m.box(B_DARK, 3.4, 0.9, 13, 0, 1.2, -2.6); for (const z of rows(5, -8, 2.8)) m.box(B, 3.6, 0.22, 2.2, 0, 2.1, z);
  m.house(CREAM, 3.4, 1.7, 5, 0, 1.2, 8.6, 3, A).house(WOOD, 2.5, 1.9, 1.8, 0, 1.4, 5.2, 1, CREAM).lit(() => m.box(GLASS, 2, 0.8, 0.08, 0, 2.2, 4.25));
  for (const x of rows(4, -1.1, 1.1)) m.ball(RED, 0.24, x, 3.2, 10.6); m.beam(ROPE, [0, 4, 6.4], [0, 3.6, 12.6], 0.04).post(ROPE, 0.06, 0.06, 2.4, 0, 1.3, 12.6, 4);
  for (const [i, z] of rows(5, 7.2, 11.6).entries()) m.face([WHITE, RED, CREAM, BRASS, INK][i]!, [0, 2.9, z], [0.1, 2.9, z + 0.6], [0, 3.8, z + 0.6], [0, 3.85, z]);
  m.hand(1.4, 1.2, 12, INK, TAN).lamp(BRASS, 0, 3.7, 4.2, 0.16).box(DARK, 1.2, 0.2, 2.4, -0.6, 2.3, -7).ball(CREAM, 0.3, 0.6, 1.8, -10.8);
}
/** A dhow of the Indian Ocean: a high stern and one great lateen. */
export function dhow(m: Yard): void {
  m.hull({ long: 16, wide: 4.6, high: 1.9, stern: 0.7, sheer: 0.7, rake: 0.2, full: 1.8, side: A, boot: CREAM, rim: BRASS });
  m.box(WOOD, 3, 1.4, 3, 0, 2, 6.2).box(CREAM, 3.2, 0.16, 3.2, 0, 3.4, 6.2).at(0, 1.4, -1, { x: -0.14 }, () => m.post(WOOD, 0.24, 0.15, 11, 0, 0, 0, 7));
  m.boom(WOOD, [0.2, 3.2, -9.6], [0.9, 17, 4.8], 0.22).sail(B, [[0.2, 3.4, -9.4], [2.2, 3, 4.4], [0.9, 16.6, 4.6]], 1.2);
  m.beam(ROPE, [0, 12, -2.4], [2, 2.4, 4], 0.05).hand(0.8, 1.6, 3.4, WHITE).hand(-1, 1.6, 0.4, CREAM, RED).hand(0.4, 1.8, -3.6, WHITE).box(TAN, 1.6, 0.6, 2, -0.4, 1.6, -1.4).post(ROPE, 0.06, 0.05, 1.1, 0, 3.1, 7.4, 5).lamp(BRASS, 0, 4.3, 7.4, 0.18);
}
/** A felucca of the Nile, low, with a sail like a wing. */
export function felucca(m: Yard): void {
  m.hull({ long: 10.5, wide: 3.3, high: 0.9, stern: 0.72, sheer: 0.5, rake: 0.14, side: A, boot: B, rim: WHITE });
  m.post(WOOD, 0.15, 0.1, 6, 0, 0.7, -1.8, 6).boom(WOOD, [0.1, 1.6, -4.4], [0.6, 16, 1.6], 0.15).sail(CLOTH, [[0.1, 1.9, -4.3], [1.7, 2, 3.8], [0.6, 15.6, 1.5]], 0.9);
  m.box(TAN, 2.4, 0.12, 3.4, 0, 1.1, 1.2).hand(0.5, 0.8, 4.1, WHITE).hand(-0.7, 0.9, 1.6, RED, CREAM, true).hand(0.6, 0.9, 0.8, INK, CREAM, true).post(ROPE, 0.05, 0.04, 1.5, 0, 0.8, 4.8, 5).lamp(BRASS, 0, 2.3, 4.8, 0.13);
}
/** A junk with ribbed sails, high at both ends. */
export function junk(m: Yard): void {
  m.hull({ long: 18, wide: 5.6, high: 2, stern: 0.86, sheer: 0.95, rake: 0.1, full: 2.8, side: A, boot: '#8f3f3a', rim: BRASS, deck: WOOD });
  m.box(WOOD, 4.4, 1.9, 4.6, 0, 2.2, 5.8); eaves(m, B_DARK, DARK, 5.4, 5.8, 1.1, 0, 4.1, 5.8, { ridge: [0.4, 3.4], flare: 0.5, thick: 0.2 });
  const mast = (z: number, h: number, w: number, lean: number): void => {
    m.at(0, 1.6, z, { x: lean }, () => m.post(WOOD, 0.22, 0.13, h, 0, 0, 0, 6));
    m.sail(B, [[-0.1, 3, z - w * 0.3], [1.2, 3.4, z + w * 0.78], [0.9, h + 0.6, z + w * 0.5], [0.1, h * 0.86, z - w * 0.24]], 0.7, WOOD);
  };
  mast(-6, 10, 5.4, 0.12); mast(-0.4, 15.4, 8.4, 0); mast(7.4, 9.6, 4.2, -0.06);
  m.lit(() => { for (const s of [-1, 1]) m.ball(RED, 0.42, s * 2.6, 3.6, 8.4, [1, 1.2, 1]).box(GLASS, 0.08, 0.7, 2.4, s * 2.22, 3, 5.6); });
  m.flag(RED, 0, 18.4, -0.4, 1.6, 0.6).hand(1, 1.7, 1.4, INK, BRASS).hand(-1.2, 1.7, -3, WHITE, BRASS).hand(0, 4.9, 8, TAN, BRASS);
}
/** A gondola: black, brass combs at the bow, a gondolier with his oar. */
export function gondola(m: Yard): void {
  m.hull({ long: 9.4, wide: 1.7, high: 0.62, stern: 0.2, sheer: 1.7, rake: 0.16, waist: 0.5, full: 1.6, side: '#2f3150', boot: '#2f3150', rim: '#454a72', deck: '#6b2f3d', well: 0.16 });
  m.add(cut([[-0.05, 1.3], [0.45, 1.1], [0.55, 2.7], [0.2, 3], [-0.15, 2.7]], 0.1).rotateY(PI / 2), '#dfe3e6', 0, 0, -5).box(RED, 1.1, 0.5, 1.1, 0, 0.5, 0.8).box(BRASS, 1.2, 0.16, 0.2, 0, 1, 1.4);
  m.hand(-0.15, 1.05, 3.5, WHITE, BRASS).beam(DARK, [0.1, 1.8, 3.3], [1.5, -0.2, 4.6], 0.07).hand(-0.25, 0.4, 0.7, '#8f5aa0', CREAM, true).hand(0.28, 0.4, 0.7, B, BRASS, true).post(ROPE, 0.03, 0.03, 0.9, 0, 0.7, -3.6, 4).lamp(BRASS, 0, 1.66, -3.6, 0.1);
}
/** A little water bus. */
export function vaporetto(m: Yard): void {
  m.hull({ long: 15, wide: 4.2, high: 1.1, stern: 0.7, sheer: 0.24, rake: 0.05, side: CREAM, boot: INK, rim: INK });
  m.house(CREAM, 3.2, 1.8, 8, 0, 1, 1.8, 6, WHITE).box(B, 3.9, 0.2, 11.6, 0, 3, 0.6).house(WOOD, 2, 1.5, 1.6, 0, 1.4, -3.3, 1).lit(() => m.box(GLASS, 1.6, 0.7, 0.08, 0, 2, -4.15));
  for (const s of [-1, 1]) for (const z of [-2.4, -4.8]) m.beam(CREAM, [s * 1.7, 1.2, z], [s * 1.7, 3, z], 0.12); m.lamp(BRASS, 0, 3.6, -4.6, 0.16).flag(RED, 0, 3, 7.2, 0.9, 0.5);
  for (const [i, z] of [-2.2, -4, -5.2, 6.4].entries()) m.hand(i % 2 ? 0.9 : -0.9, 1, z, [RED, INK, WHITE, TAN][i]!);
}
/** A longtail of the warm rivers and islands, ribbons at its bow and an awning. */
export function longtail(m: Yard): void {
  m.hull({ long: 12, wide: 2, high: 0.75, stern: 0.6, sheer: 1.2, rake: 0.2, full: 1.6, boot: WOOD, rim: B });
  for (const s of [-1, 1]) for (const z of [-1.6, 0.6, 2.8]) m.beam(CREAM, [s * 0.8, 0.8, z], [s * 0.8, 2.2, z], 0.08); m.add(loft([[0, 1.05, 2.8], [0.25, 0.9, 2.7], [0.42, 0.4, 2.5]], 12, { power: 5 }), B, 0, 2.2, 0.6);
  for (const [i, c] of [RED, BRASS, '#3fae9a'].entries()) m.post(c, 0.24, 0.2, 0.24, 0, 1.6 + i * 0.22, -5.5 - i * 0.12, 7);
  m.box('#4a4c68', 0.6, 0.6, 1, 0, 1, 5).beam(ROPE, [0, 1.4, 5], [0.3, -0.2, 8.6], 0.1).hand(0.3, 0.7, 4.2, TAN, BRASS).hand(-0.3, 0.6, 1.4, WHITE, BRASS, true).hand(0.3, 0.6, -0.4, RED, BRASS, true);
}
/** A dugout and two paddlers. */
export function canoe(m: Yard): void {
  m.hull({ long: 7.6, wide: 1.25, high: 0.5, stern: 0.1, sheer: 0.9, rake: 0.06, waist: 0.5, full: 1.9, boot: A_DARK, rim: B, deck: DARK, well: 0.2 });
  for (const [z, s, c] of [[-1.8, 1, B], [1.9, -1, RED]] as const) m.hand(0, 0.36, z, c, BRASS, true).beam(WOOD, [s * 0.1, 1.3, z - 0.2], [s * 0.85, 0, z - 0.6], 0.07).box(WOOD, 0.1, 0.5, 0.3, s * 0.85, -0.2, z - 0.6);
  m.ball(TAN, 0.32, 0, 0.6, 0, [1.1, 0.8, 1.6]);
}
/** A canoe with a float on a frame and a sail like a crab's claw. */
export function proa(m: Yard): void {
  m.hull({ long: 9.6, wide: 1.3, high: 0.75, stern: 0.15, sheer: 1, rake: 0.08, waist: 0.5, full: 1.7, boot: DARK, rim: CREAM });
  m.add(cord([[-3.2, 0.3, -3.2], [-3.2, 0.1, 0], [-3.2, 0.3, 2.8]], 0.2, 6), WOOD); for (const z of [-1.4, 1.2]) m.beam(WOOD, [0.5, 0.9, z], [-3.2, 0.35, z], 0.13);
  m.post(WOOD, 0.1, 0.07, 5.4, 0, 0.6, -0.8, 5).boom(WOOD, [0, 1.1, -2.6], [0.5, 9.6, 1.2], 0.12).boom(WOOD, [0, 1.1, -2.6], [1.3, 3.2, 4.2], 0.12);
  m.sail(B, [[0, 1.2, -2.6], [1.3, 3.3, 4.1], [1.1, 6.4, 1.9], [0.5, 9.5, 1.2]], 0.7).hand(0, 0.6, 2.9, TAN, BRASS, true).hand(-0.6, 0.8, 0, RED, BRASS, true);
}
/** A rowing boat, its oars shipped: what lies at quays and beaches. */
export function skiff(m: Yard): void {
  m.hull({ long: 5, wide: 1.9, high: 0.62, stern: 0.7, sheer: 0.4, rake: 0.08, boot: CREAM, rim: B, deck: WOOD, well: 0.3 });
  for (const z of [-0.9, 0.5, 1.7]) m.box(DECK, 1.5, 0.1, 0.4, 0, 0.45, z); for (const s of [-1, 1]) m.beam(CREAM, [s * 0.4, 0.62, -1.5], [s * 0.55, 0.66, 2.1], 0.08);
}
/** Mahogany and speed. */
export function runabout(m: Yard): void {
  m.hull({ long: 8.4, wide: 2.5, high: 0.95, stern: 0.8, sheer: 0.24, rake: 0.14, side: '#a4512f', boot: CREAM, rim: BRASS, deck: '#b8653a', well: 0.05 });
  m.box(CREAM, 1.7, 0.3, 1.1, 0, 0.85, 0.6).box(CREAM, 1.7, 0.3, 1, 0, 0.85, 2.2).lit(() => m.at(0, 0.95, -0.6, { x: -0.5 }, () => m.box(GLASS, 1.9, 0.6, 0.06)), 0.3);
  m.hand(-0.4, 0.75, 0.5, WHITE, CREAM, true).hand(0.45, 0.75, 0.5, RED, BRASS, true).flag(B, 0, 1.9, 4, 0.8, 0.45).post(BRASS, 0.05, 0.05, 1, 0, 0.9, 4, 4).lamp(BRASS, 0, 1.1, -3.4, 0.1);
}
/** A reed boat of the high lakes, a cat's head at its bow. */
export function reed(m: Yard): void {
  for (const s of [-1, 1]) m.add(cord([[s * 0.3, 2, -4.4], [s * 0.6, 0.6, -2.8], [s * 0.75, 0.2, 0], [s * 0.6, 0.5, 2.8], [s * 0.3, 1.5, 4.2]], 0.55, 8, 14), '#e0b45c');
  for (const z of [-2.6, -1.2, 0.2, 1.6, 2.8]) m.box('#a9793f', 2.5, 0.16, 0.16, 0, 0.75 + (z / 3.4) ** 2 * 0.55, z);
  m.post(WOOD, 0.09, 0.07, 5, 0, 0.8, -0.8, 5).sail('#ecc979', [[0, 1.8, -1.2], [0.9, 1.8, 1.9], [0.7, 5.6, 1.7], [0, 5.6, -1.2]], 0.6, '#b98a4a').hand(0.2, 0.7, 2.6, RED, B).hand(-0.3, 0.6, 0.6, B, BRASS, true);
}
/** An island of ice, blue where it has broken. */
export function berg(m: Yard): void {
  const plan = [[9, 1], [6, 6.6], [-1, 8], [-8, 5], [-10, -2], [-5, -7], [2, -8.4], [7.4, -5]] as const;
  m.crag('#eef8fb', plan, [[-1.4, 1.12], [1.6, 1.02], [6, 0.82], [10, 0.5], [13.5, 0.24]], 1.5, 5).crag('#8fd0e2', plan, [[-1.4, 1.2], [0.5, 1.14], [0.9, 1]], 0.4, 6);
  m.crag('#d8eef6', plan, [[-1, 0.5], [2, 0.46], [5, 0.3], [6.4, 0.14]], 0.8, 9, 12, 0, 5);
}
/** Planks on piles from the beach into the water, which lies at -z; crates, a lantern, a rope or two. */
export function jetty(m: Yard): void {
  m.box(DECK, 2.5, 0.24, 20, 0, 1.15, -6); for (const z of rows(14, 3.4, -15.4)) m.box(A, 2.56, 0.05, 0.12, 0, 1.38, z);
  for (const s of [-1, 1]) for (const z of rows(6, 2.6, -15)) m.post(DARK, 0.17, 0.15, 3.6, s * 1.2, -1.6, z, 6).post(CREAM, 0.19, 0.17, 0.2, s * 1.2, 1.9, z, 6);
  m.box(TAN, 0.9, 0.8, 0.9, -0.6, 1.4, -11.6).box(B, 0.7, 0.6, 0.7, -0.5, 1.4, -10.5).ball(CREAM, 0.42, 0.6, 1.6, -12.4, [1, 0.6, 1]).post(ROPE, 0.08, 0.06, 2.6, 0.9, 1.4, -15.2, 5).lamp(BRASS, 0.9, 4.1, -15.2, 0.24).hand(0.2, 1.4, -13.8, INK, BRASS);
}
export const BOATS = { fisher, sloop, ketch, clipper, ferry, packet, liner, tramp, tug, barge, dhow, felucca, junk, gondola, vaporetto, longtail, canoe, proa, skiff, runabout, reed, berg, jetty } satisfies Record<string, (m: Yard) => void>;
export type Boat = keyof typeof BOATS;
