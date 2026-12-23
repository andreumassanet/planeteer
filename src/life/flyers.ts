/** What flies or turns: balloons, airships, airliners, a biplane and a mill. */
import { LatheGeometry, Vector2 } from 'three';
import { cut, loft, type P2, slab } from '../landmarks/parts.ts';
import { A, B, BRASS, CREAM, DARK, GLASS, INK, RED, ROPE, TAN, WHITE, WOOD, Yard } from './shapes.ts';

const PI = Math.PI;
/** Glows below zero are marks for the shader: pieces that turn about the hub, and cloth painted by its place round and up the envelope. */
const SPIN = -2, PATTERN = -3;

export function balloon(m: Yard): void {
  const line: P2[] = [[0.95, 4.2], [2.4, 6.4], [4.6, 9.2], [6.6, 12.4], [7.9, 15.8], [8.3, 18.6], [7.9, 21.6], [6.6, 24.2], [4.4, 26.2], [2, 27.2], [0, 27.5]];
  const g = new LatheGeometry(line.map(([x, y]) => new Vector2(x, y)), 24);
  m.glow = PATTERN; m.add(g, CREAM); m.glow = 0;
  m.lathe(DARK, [[0.95, 4.2], [0.8, 3.6]], 0, 0, 0, 12);
  for (const s of [-1, 1]) for (const e of [-1, 1]) m.beam(ROPE, [s * 0.75, 1.4, e * 0.75], [s * 0.66, 4.3, e * 0.66], 0.06);
  m.taper(WOOD, 1.5, 1.5, 1.8, 1.8, 1.3, 0, 0, 0).box(TAN, 2, 0.24, 2, 0, 1.24, 0).box('#c98a52', 1.75, 0.12, 1.75, 0, 0.6, 0);
  m.hand(-0.4, 0.72, 0.3, RED, INK).hand(0.42, 0.72, 0.25, B, CREAM).hand(0, 0.72, -0.45, CREAM, A).post(BRASS, 0.2, 0.14, 0.5, 0, 2.9, 0, 6);
  m.lit(() => m.spire('#ffd98a', 0.3, 1.7, 0, 3.3, 0, 6), 1);
}
/** A silver ship of the air, sixty units from nose to fins. */
export function airship(m: Yard): void {
  const line: P2[] = [[0, -30], [1.6, -29.4], [3.6, -26.8], [5.4, -22], [6.6, -15], [7, -6], [6.9, 4], [6.1, 13], [4.4, 21], [2.2, 27], [0, 30]], sides = 14;
  for (let k = 0; k < line.length - 1; k++) {
    // Panels in two tones, a band of colour at the nose and before the tail.
    const g = loft([line[k]!, line[k + 1]!].map(([r, z]) => [z, Math.max(r, 0.03)] as const), sides, { open: true, crisp: true, phase: PI / sides });
    m.add(g.rotateX(PI / 2), k === 7 ? A : k === 8 || k === 1 ? B : k % 2 ? CREAM : '#efe2c4');
  }
  for (const a of [0, PI / 2, PI, -PI / 2]) m.at(0, 0, 0, { z: a }, () => m.add(cut([[17, 4.6], [27, 1.6], [30.5, 2], [30.5, 9.4], [25.6, 9.4]], 0.34).rotateY(-PI / 2), A).add(cut([[28.6, 2], [30.6, 2], [30.6, 9.4], [28.6, 9.4]], 0.4).rotateY(-PI / 2), CREAM));
  m.at(0, -7.6, -14, 0, () => m.add(loft([[-0.9, 0.5, 3.6], [-0.4, 1.1, 5], [0.9, 1.3, 5.6]], 12, { power: 3 }), CREAM).lit(() => { for (const s of [-1, 1]) for (let i = 0; i < 6; i++) m.box(GLASS, 0.1, 0.6, 1, s * 1.22, 0, -3.4 + i * 1.35); }));
  for (const s of [-1, 1]) for (const [z, y] of [[-6, -5.4], [8, -4.6]] as const) m.at(s * 6.2, y, z, 0, () => m.add(loft([[-1.6, 0.35], [-0.8, 0.85], [0.8, 0.8], [2, 0.2]], 9).rotateX(PI / 2), INK).post('#cfd6e2', 1.5, 1.5, 0.06, 0, 0, 2, 12, { x: PI / 2 }).beam(ROPE, [0, 0.6, 0], [-s * 1, 2, 0], 0.2));
  m.lamp(RED, 0, -8.8, -14, 0.24).lamp(BRASS, 0, 0, -30.2, 0.3).lamp(WHITE, 0, 0.4, 30.8, 0.3);
}
/** A four-engined airliner with three fins, a dolphin of silver and one colour. */
export function propliner(m: Yard): void {
  const body = [[-15.4, 0.1, 0.1, -0.5], [-14.6, 0.85, 0.85, -0.45], [-12.8, 1.5, 1.6, -0.25], [-9.6, 1.9, 2.05, 0], [0, 2, 2.1, 0.15], [6, 1.8, 1.9, 0.3], [11, 1.2, 1.3, 0.6], [15.6, 0.34, 0.4, 1.05]] as const;
  m.add(loft(body.map(([z, rx, ry, up]) => [z, rx, ry, 0, -up] as const), 12).rotateX(PI / 2), WHITE);
  for (const s of [-1, 1]) {
    m.add(slab([[0, -4.6], [s * 19, 0.2], [s * 19.6, 1.3], [s * 18.4, 1.9], [0, 2.4]], 0.44), '#e3e8ec', 0, -1.1, 0).add(slab([[s * 13, -1.4], [s * 19, 0.2], [s * 19.6, 1.3], [s * 18.4, 1.9], [s * 13, 2]], 0.5), A, 0, -1.13, 0);
    m.add(slab([[0, 11.6], [s * 6.6, 12.8], [s * 6.6, 14.6], [0, 15]], 0.3), WHITE, 0, 0.9, 0);
    m.add(cut([[11.2, 0.2], [14.2, 0.1], [15.4, 1.6], [15, 4.6], [13.2, 4.8], [11.6, 2.4]], 0.3).rotateY(-PI / 2), A, s * 6.5, 0.4, 0);
    for (const [x, z] of [[5.6, -4], [11.2, -2.8]] as const) m.at(s * x, -0.7, z, 0, () => m.add(loft([[-2.7, 0.46], [-1.9, 0.78], [0.4, 0.74], [3.4, 0.2]], 9).rotateX(PI / 2), B).post('#c9d3df', 2, 2, 0.05, 0, 0, -2.8, 14, { x: -PI / 2 }).ball(BRASS, 0.34, 0, 0, -2.9));
    m.box(A, 0.08, 0.5, 23, s * 1.97, 0.02, -1).lit(() => { for (let i = 0; i < 15; i++) m.box(GLASS, 0.1, 0.42, 0.5, s * 1.94, 0.5, -9.2 + i * 1.1); });
  }
  m.add(cut([[11.4, 0.6], [14.4, 0.8], [15.6, 2.2], [15.2, 5.2], [13.4, 5.4], [11.8, 3]], 0.3).rotateY(-PI / 2), A, 0, 0.4, 0).lit(() => m.box(GLASS, 2.3, 0.6, 1, 0, 0.75, -13));
  m.lamp(RED, -19.4, -0.9, 1, 0.26).lamp('#8fe0b0', 19.4, -0.9, 1, 0.26).lamp(WHITE, 0, 1.6, 15.8, 0.24);
}
/** Someone's little biplane, out for the afternoon. */
export function biplane(m: Yard): void {
  m.add(loft([[-3.3, 0.5], [-2.9, 0.62], [-1.4, 0.68], [0.6, 0.6], [3.6, 0.16]], 9).rotateX(PI / 2), A).post(BRASS, 0.5, 0.4, 0.4, 0, 0, -3.2, 9, { x: -PI / 2 }).post('#d8cbb0', 1.35, 1.35, 0.04, 0, 0, -3.65, 14, { x: -PI / 2 });
  for (const y of [-0.55, 1.25]) m.box(B, 10, 0.16, 1.5, 0, y, -1.4).box(A, 1.6, 0.18, 1.52, -4.2, y, -1.4).box(A, 1.6, 0.18, 1.52, 4.2, y, -1.4);
  for (const s of [-1, 1]) { for (const x of [1, 3.6]) for (const z of [-1.9, -0.9]) m.beam(CREAM, [s * x, -0.5, z], [s * x, 1.3, z], 0.09); m.post(DARK, 0.42, 0.42, 0.2, s * 0.9, -1.5, -1.8, 9, { z: PI / 2 }).beam(CREAM, [s * 0.4, -0.5, -1.8], [s * 0.85, -1.5, -1.8], 0.1); }
  m.box(B, 3.4, 0.12, 0.9, 0, 0.1, 3.2).add(cut([[2.6, 0], [3.8, 0], [3.9, 1.3], [3.3, 1.4]], 0.12).rotateY(-PI / 2), B).hand(0, 0.25, 0, WOOD, BRASS, true).lamp(RED, 0, 1.6, 3.6, 0.1);
}
/** Hub of the mill's sails: its height, and how far before the axis. */
export const HUB = [8.2, -4.3] as const;
/** A round white mill; the shader turns its sails and lifts them to the hub. */
export function mill(m: Yard): void {
  m.post(A, 3.1, 2.5, 7.4, 0, 0, 0, 14).post(WHITE, 3.25, 3.1, 0.5, 0, 0, 0, 14).spire(B, 3.1, 3.4, 0, 7.4, 0, 14).box(WOOD, 1.2, 2.2, 0.2, 0, 0, -3);
  m.window(GLASS, 0.7, 0.9, 0, 4.2, -2.8, PI, 'flat').window(GLASS, 0.7, 0.9, 2.65, 2.6, 0, PI / 2, 'flat').window(GLASS, 0.7, 0.9, -2.65, 5, 0, -PI / 2, 'flat');
  m.post(WOOD, 0.3, 0.3, 2, 0, HUB[0], -2.4, 7, { x: -PI / 2 });
  m.glow = SPIN;
  for (let k = 0; k < 6; k++) m.at(0, 0, 0, { z: (k * PI) / 3 }, () => m.beam(WOOD, [0, 0, 0], [0, 7.4, 0], 0.18).face(CREAM, [0.12, 1.6, 0], [2.3, 1.6, 0], [1.5, 7.1, 0], [0.12, 7.1, 0]));
  m.glow = 0;
}
export const FLYERS = { balloon, airship, propliner, biplane, mill } satisfies Record<string, (m: Yard) => void>;
