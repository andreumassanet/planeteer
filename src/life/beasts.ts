/** Animals, drawn once and seen in herds; a little larger than life. */
import { cut, loft, slab } from '../landmarks/parts.ts';
import { A, A_DARK, B, B_DARK, CREAM, DARK, TAN, type Yard } from './shapes.ts';

const PI = Math.PI;
const legs = (m: Yard, colour: string, w: number, d: number, h: number, thick: number): void => { for (const s of [-1, 1]) for (const e of [-1, 1]) m.taper(colour, thick * 0.7, thick * 0.7, thick, thick, h, s * w, 0, e * d); };
function elephant(m: Yard): void {
  legs(m, A_DARK, 0.62, 1.05, 1.5, 0.62);
  m.add(loft([[-1.9, 0.5, 0.7], [-1.2, 1, 1.2], [0.3, 1.15, 1.35], [1.5, 0.95, 1.15], [2, 0.4, 0.6]], 10, { crisp: true }).rotateX(PI / 2), A, 0, 2.5, 0);
  m.ball(A, 0.85, 0, 3.1, -2.4, [0.85, 1.05, 1]).add(loft([[-2.6, 0.12, 0.12, 0, -0.36], [-2, 0.17, 0.17, 0, -0.24], [-1, 0.26, 0.26, 0, -0.12], [0, 0.34]], 7, { crisp: true }), A_DARK, 0, 2.9, -3.1);
  for (const s of [-1, 1]) m.add(slab([[0, 0], [s * 1.1, -0.5], [s * 1.35, 0.5], [s * 0.7, 1.4], [0, 1]], 0.12).rotateX(-PI / 2 - 0.2), A_DARK, s * 0.62, 3.1, -1.9).beam(CREAM, [s * 0.4, 2.5, -3], [s * 0.46, 1.9, -4], 0.14);
}
function antelope(m: Yard): void {
  legs(m, A_DARK, 0.2, 0.55, 0.95, 0.16);
  m.add(loft([[-0.8, 0.22, 0.3], [-0.3, 0.36, 0.42], [0.5, 0.34, 0.4], [0.9, 0.16, 0.2]], 8, { crisp: true }).rotateX(PI / 2), A, 0, 1.25, 0).box(CREAM, 0.5, 0.2, 1.1, 0, 0.85, 0);
  m.beam(A, [0, 1.3, -0.7], [0, 2, -1.1], 0.24).box(A_DARK, 0.22, 0.26, 0.5, 0, 1.9, -1.3); for (const s of [-1, 1]) m.beam(DARK, [s * 0.08, 2.1, -1.15], [s * 0.3, 2.75, -0.85], 0.06);
}
function giraffe(m: Yard): void {
  legs(m, B_DARK, 0.3, 0.8, 2.4, 0.22);
  m.add(loft([[-1.1, 0.35, 0.5], [-0.4, 0.52, 0.66], [0.7, 0.46, 0.5], [1.2, 0.2, 0.28]], 8, { crisp: true }).rotateX(PI / 2), B, 0, 2.9, 0).beam(B, [0, 3, -0.8], [0, 6, -1.8], 0.42).box(B, 0.36, 0.42, 0.9, 0, 5.9, -2.1);
  for (const [x, y, z] of [[0.5, 3.1, -0.4], [0.5, 2.8, 0.4], [-0.5, 3.1, 0.2], [-0.5, 2.8, -0.5], [0.22, 4.2, -1.2], [-0.22, 4.9, -1.44], [0.22, 5.2, -1.54]] as const) m.box(TAN, 0.1, 0.4, 0.42, x, y, z);
}
function camel(m: Yard): void {
  legs(m, A_DARK, 0.3, 0.75, 1.7, 0.2);
  m.add(loft([[-1.1, 0.3, 0.42], [-0.4, 0.52, 0.66], [0.6, 0.5, 0.62], [1.2, 0.22, 0.3]], 8, { crisp: true }).rotateX(PI / 2), A, 0, 2.1, 0).spire(A, 0.5, 0.9, 0, 2.55, 0.1, 7);
  m.beam(A, [0, 2.1, -0.9], [0, 2, -1.6], 0.3).beam(A, [0, 2, -1.6], [0, 3.2, -1.9], 0.24).box(A, 0.28, 0.34, 0.72, 0, 3.1, -2.1);
  m.box(B, 1.3, 0.5, 0.9, 0, 1.9, -0.5).box(CREAM, 1.36, 0.16, 0.92, 0, 2.1, -0.5).hand(0, 2.9, 0.3, B_DARK, CREAM, true);
}
function sheep(m: Yard): void {
  legs(m, DARK, 0.2, 0.36, 0.45, 0.12);
  m.add(loft([[-0.62, 0.24, 0.24], [-0.3, 0.42, 0.42], [0.3, 0.44, 0.44], [0.62, 0.22, 0.24]], 7, { crisp: true }).rotateX(PI / 2), A, 0, 0.78, 0).box(DARK, 0.26, 0.3, 0.4, 0, 0.8, -0.78);
}
function cow(m: Yard): void {
  legs(m, A_DARK, 0.3, 0.72, 0.85, 0.22);
  m.add(loft([[-1, 0.36, 0.44], [-0.3, 0.5, 0.58], [0.6, 0.52, 0.56], [1.05, 0.3, 0.4]], 8, { crisp: true }).rotateX(PI / 2), A, 0, 1.36, 0).box(B, 0.86, 0.6, 0.6, 0, 1.3, 0.2).box(A, 0.4, 0.46, 0.75, 0, 1.4, -1.4);
}
/** One that stands in the shallows on one leg. */
function flamingo(m: Yard): void {
  m.beam(TAN, [0.08, -0.4, 0], [0.08, 1.5, 0], 0.07).beam(TAN, [-0.08, 1.4, 0], [-0.08, 0.7, 0.3], 0.07).ball(A, 0.42, 0, 1.8, 0, [0.7, 0.7, 1.2]);
  m.beam(A, [0, 1.9, -0.35], [0, 2.3, -0.8], 0.11).beam(A, [0, 2.3, -0.8], [0, 2.9, -0.5], 0.1).beam(A, [0, 2.9, -0.5], [0, 2.75, -0.85], 0.12).box(DARK, 0.08, 0.1, 0.18, 0, 2.62, -0.92);
}
function whale(m: Yard): void {
  m.add(loft([[-7.6, 0.5, 0.5, 0, 0.2], [-6.4, 1.6, 1.3, 0, 0.1], [-3.6, 2.2, 1.9], [0, 2, 1.8], [4, 1.1, 1.1, 0, -0.2], [7.4, 0.36, 0.36, 0, -0.5]], 12).rotateX(PI / 2), A).add(loft([[-7.2, 0.9, 0.5, 0, 0.9], [-4, 1.7, 0.9, 0, 1.2], [-0.4, 1.4, 0.8, 0, 1.2]], 10).rotateX(PI / 2), CREAM);
  for (const s of [-1, 1]) m.add(slab([[0, 0], [s * 2.6, 0.9], [s * 2.8, 1.8], [s * 0.4, 1]], 0.26), A, 0, 0.4, 7).add(slab([[s * 1.6, 0], [s * 5, 2.6], [s * 4.6, 3.4], [s * 1.5, 1.4]], 0.24), A_DARK, 0, -0.9, -4);
  m.add(cut([[0, 0], [1.3, 0], [1.7, 0.8]], 0.2).rotateY(-PI / 2), A_DARK, 0, 1.45, 2);
}
function dolphin(m: Yard): void {
  m.add(loft([[-1.9, 0.08, 0.08, 0, 0.1], [-1.4, 0.24, 0.22], [-0.4, 0.42, 0.46], [0.7, 0.3, 0.32], [1.7, 0.08, 0.1, 0, 0.1]], 9).rotateX(PI / 2), A).add(loft([[-1.3, 0.16, 0.12, 0, 0.12], [-0.3, 0.32, 0.2, 0, 0.3], [0.7, 0.2, 0.14, 0, 0.2]], 8).rotateX(PI / 2), CREAM).add(cut([[0, 0], [0.55, 0], [0.8, 0.62]], 0.08).rotateY(-PI / 2), A_DARK, 0, 0.36, -0.15);
  for (const s of [-1, 1]) m.add(slab([[0, 0], [s * 0.62, 0.26], [s * 0.6, 0.5], [0, 0.24]], 0.07), A_DARK, 0, -0.05, 1.6);
}
export const BEASTS = { elephant, antelope, giraffe, camel, sheep, cow, flamingo, whale, dolphin } satisfies Record<string, (m: Yard) => void>;
