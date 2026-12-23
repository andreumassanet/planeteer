import { type BufferGeometry, BoxGeometry, CylinderGeometry } from 'three';
import { Kit, lathe, sheet, steps, type Point } from '../plane/parts.ts';
import { bar, block, hang } from './hall.ts';
import { BAY, bayAt, BED, BLIND, DOOR, FLOOR, FRONT, HALF, QUAY, SILL } from './plan.ts';

const RED = '#e4472f', TEAL = '#2f8f93', INK = '#2a3a66', CREAM = '#fff0cf', GOLD = '#f8b03a', WOOD = '#b8703f', DARK = '#7d472e', STEEL = '#a9b2c6', ROPE = '#e0bd84';

function drum(kit: Kit, colour: `#${string}`, x: number, y: number, z: number): void {
  kit.add(new CylinderGeometry(0.62, 0.62, 1.75, 18), colour, x, y + 0.875, z);
  for (const h of [0.06, 0.6, 1.15, 1.7]) kit.hoop(h === 0.6 || h === 1.15 ? CREAM : INK, 0.625, 0.035, x, y + h, z, { x: Math.PI / 2 }, 18);
  kit.add(new CylinderGeometry(0.1, 0.1, 0.06, 8), STEEL, x + 0.3, y + 1.78, z);
}
function coil(kit: Kit, x: number, y: number, z: number, r: number, turns: number, colour: `#${string}` = ROPE): void {
  for (let i = 0; i < turns; i++) kit.hoop(colour, r - (i % 2) * 0.05, 0.065, x, y + 0.07 + i * 0.115, z, { x: Math.PI / 2 }, 20);
}
/** A lathe-turned buoy, standing or hung. */
function buoy(kit: Kit, colour: `#${string}`, x: number, y: number, z: number, r: number): void {
  kit.ball(colour, r, x, y, z, undefined, undefined, 16); kit.hoop(CREAM, r * 0.98, r * 0.13, x, y, z, { x: Math.PI / 2 }, 20); kit.rod(INK, [x, y + r * 0.9, z], [x, y + r * 1.35, z], r * 0.12, 6);
}
function stool(kit: Kit, x: number, z: number): void {
  kit.add(new CylinderGeometry(0.38, 0.34, 0.1, 16), WOOD, x, FLOOR + 1.02, z);
  for (let i = 0; i < 3; i++) { const a = i * 2.1; kit.rod(INK, [x + Math.cos(a) * 0.36, FLOOR, z + Math.sin(a) * 0.36], [x + Math.cos(a) * 0.18, FLOOR + 1, z + Math.sin(a) * 0.18], 0.035, 6); }
}

/** What a mechanic leaves about, kept to the walls so that the aircraft has the floor. */
export function furniture(): BufferGeometry {
  const kit = new Kit(), wall = HALF - 0.15, blind = bayAt(BLIND);

  // Starboard wall: the chart of the world over the bench, vice and tins.
  hang(kit, 'chart', [wall - 0.1, SILL + 0.35, blind - 2.35], [0, 0, 4.7], [0, 2.75, 0], [-1, 0, 0]);
  block(kit, DARK, [wall - 0.09, SILL + 0.23, blind - 2.47], [wall, SILL + 3.22, blind + 2.47]);
  const bz = blind, bx = wall - 0.95;
  block(kit, 'wood', [bx - 0.85, FLOOR + 1.42, bz - 2.6], [bx + 0.9, FLOOR + 1.6, bz + 2.6], '#d58d52');
  for (const z of [-2.35, 0, 2.35]) for (const x of [-0.65, 0.7]) block(kit, DARK, [bx + x - 0.1, FLOOR, bz + z - 0.1], [bx + x + 0.1, FLOOR + 1.42, bz + z + 0.1]);
  block(kit, WOOD, [bx - 0.7, FLOOR + 0.42, bz - 2.4], [bx + 0.75, FLOOR + 0.52, bz + 2.4]);
  block(kit, RED, [bx - 0.5, FLOOR + 0.52, bz - 2.1], [bx + 0.4, FLOOR + 1.05, bz - 1.0]); block(kit, TEAL, [bx - 0.4, FLOOR + 0.52, bz + 0.5], [bx + 0.5, FLOOR + 1.15, bz + 1.7]);
  block(kit, INK, [bx - 0.8, FLOOR + 1.6, bz + 1.5], [bx - 0.3, FLOOR + 1.95, bz + 1.85]); block(kit, STEEL, [bx - 0.95, FLOOR + 1.85, bz + 1.45], [bx - 0.2, FLOOR + 2.05, bz + 1.58]); kit.rod(STEEL, [bx - 1.05, FLOOR + 1.75, bz + 1.3], [bx - 1.05, FLOOR + 1.75, bz + 2.05], 0.035, 6);
  ([[RED, 0.2, -1.9], [CREAM, 0.17, -1.45], [TEAL, 0.2, -0.95], [GOLD, 0.15, -0.55]] as const).forEach(([c, r, z]) => { kit.add(new CylinderGeometry(r, r, r * 2.1, 14), c, bx + 0.45, FLOOR + 1.6 + r * 1.05, bz + z); kit.add(new CylinderGeometry(r * 0.96, r * 0.96, 0.03, 14), INK, bx + 0.45, FLOOR + 1.61 + r * 2.1, bz + z); });
  block(kit, CREAM, [bx - 0.5, FLOOR + 1.6, bz - 0.35], [bx + 0.25, FLOOR + 1.625, bz + 0.75]); kit.rod(RED, [bx - 0.3, FLOOR + 1.65, bz], [bx, FLOOR + 1.65, bz + 0.35], 0.025, 5);
  stool(kit, bx - 1.6, bz + 0.6);

  // Two spare propellers on the wall piers beside the doors, posters inland of them.
  for (const [s, print] of [[1, 'sun'], [-1, 'light']] as const) {
    const x = s * (DOOR + 2.05); hang(kit, print, [x - 1.25, FLOOR + 2.15, FRONT + 0.2], [2.5, 0, 0], [0, 3.62, 0], [0, 0, 1]); block(kit, INK, [x - 1.33, FLOOR + 2.07, FRONT + 0.13], [x + 1.33, FLOOR + 5.85, FRONT + 0.185]);
  }
  ([['coast', -1.3], ['night', 1.3]] as const).forEach(([print, dz]) => { hang(kit, print, [-wall + 0.12, SILL + 0.1, blind + dz + 1.08], [0, 0, -2.16], [0, 3.12, 0], [1, 0, 0]); block(kit, INK, [-wall, SILL + 0.02, blind + dz - 1.16], [-wall + 0.1, SILL + 3.3, blind + dz + 1.16]); });
  const blade = (x: number, y: number, z: number, lean: number): void => {
    kit.add(sheet((u, t) => { const k = 0.09 + 0.24 * Math.sin(Math.min(Math.abs(t) * 1.15, 1) * Math.PI) ** 0.8, a = u * Math.PI * 2; return [x + Math.sin(a) * 0.08 + lean * t, y + t * 1.75, z + Math.cos(a) * k * Math.sqrt(Math.max(1 - t ** 8, 0.02))]; }, steps(0, 1, 10), steps(-1, 1, 22)), 'wood', 0, 0, 0, {}, '#a8512f');
    kit.ball(GOLD, 0.2, x, y, z, [0.7, 1, 1], undefined, 12);
  };
  blade(wall - 0.35, FLOOR + 2.0, bayAt(2) + BAY / 2 - 0.55, 0.12); blade(-wall + 0.35, FLOOR + 2.0, bayAt(2) + BAY / 2 - 0.55, -0.12);

  // Fuel by the doors, a pump trolley, crates.
  drum(kit, TEAL, 12.9, FLOOR, -12.2); drum(kit, RED, 11.6, FLOOR, -12.6); drum(kit, GOLD, 12.3, FLOOR, -10.8); drum(kit, TEAL, -12.7, FLOOR, -12.4); drum(kit, CREAM, -11.5, FLOOR, -12.0);
  block(kit, 'wood', [-14, FLOOR, -10.9], [-12, FLOOR + 1.3, -9.2], '#dba063'); block(kit, 'wood', [-13.8, FLOOR + 1.3, -10.7], [-12.5, FLOOR + 2.2, -9.5], '#c98749');
  for (const y of [0.12, 1.02]) block(kit, DARK, [-14.05, FLOOR + y, -10.95], [-11.95, FLOOR + y + 0.16, -9.15]);
  // The tool chest: red drawers on wheels.
  const cx = 12.9, cz = 1.4; block(kit, RED, [cx - 0.7, FLOOR + 0.28, cz - 1.2], [cx + 0.8, FLOOR + 2.0, cz + 1.2]); block(kit, INK, [cx - 0.75, FLOOR + 2.0, cz - 1.25], [cx + 0.85, FLOOR + 2.1, cz + 1.25]);
  for (let i = 0; i < 4; i++) { const y = FLOOR + 0.4 + i * 0.4; block(kit, '#c23a28', [cx - 0.74, y, cz - 1.1], [cx - 0.68, y + 0.33, cz + 1.1]); kit.rod(CREAM, [cx - 0.79, y + 0.2, cz - 0.5], [cx - 0.79, y + 0.2, cz + 0.5], 0.03, 6); }
  for (const z of [-0.9, 0.9]) for (const x of [-0.5, 0.6]) kit.add(new CylinderGeometry(0.16, 0.16, 0.12, 12), INK, cx + x, FLOOR + 0.16, cz + z, { z: Math.PI / 2 });
  kit.add(new CylinderGeometry(0.22, 0.2, 0.45, 14), TEAL, cx, FLOOR + 2.32, cz + 0.6); for (let i = 0; i < 4; i++) kit.rod(WOOD, [cx, FLOOR + 2.4, cz + 0.6], [cx - 0.18 + i * 0.12, FLOOR + 3.0, cz + 0.5 + (i % 2) * 0.22], 0.022, 5);

  // A step ladder, ropes, buoys and a ring on the posts.
  const lx = 9.6, lz = -7.2, high = 3.3;
  for (const s of [-0.42, 0.42]) { bar(kit, GOLD, [lx - 0.95, FLOOR, lz + s], [lx, FLOOR + high, lz + s], 0.11, 0.07); bar(kit, WOOD, [lx + 0.95, FLOOR, lz + s], [lx, FLOOR + high, lz + s], 0.09, 0.06); }
  for (let i = 1; i <= 6; i++) { const t = i / 7; block(kit, GOLD, [lx - 0.95 * (1 - t) - 0.14, FLOOR + high * t - 0.03, lz - 0.4], [lx - 0.95 * (1 - t) + 0.14, FLOOR + high * t + 0.03, lz + 0.4]); }
  block(kit, WOOD, [lx - 0.24, FLOOR + high - 0.02, lz - 0.5], [lx + 0.24, FLOOR + high + 0.07, lz + 0.5]); kit.add(new CylinderGeometry(0.17, 0.14, 0.3, 12), RED, lx, FLOOR + high + 0.22, lz + 0.2);
  coil(kit, -11.9, FLOOR, -6.8, 0.62, 5); coil(kit, 13.2, FLOOR, 4.6, 0.6, 4); buoy(kit, RED, -13.4, FLOOR + 0.62, -7.6, 0.6); buoy(kit, GOLD, -12.8, FLOOR + 0.44, -5.4, 0.42); buoy(kit, RED, 13.3, FLOOR + 0.52, 6.2, 0.52);
  for (const [s, z] of [[1, bayAt(0) + BAY / 2], [-1, bayAt(0) + BAY / 2]] as const) {
    const x = s * (HALF - 0.62), y = FLOOR + 3.6; kit.hoop(RED, 0.5, 0.13, x, y, z, { y: Math.PI / 2 }, 28); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.785; kit.ball(CREAM, 0.17, x, y + Math.sin(a) * 0.5, z + Math.cos(a) * 0.5, [0.95, 1, 1], undefined, 10); }
  }
  // Tyres, a trolley jack and cans along the back, seen as the camera turns.
  for (let i = 0; i < 3; i++) kit.hoop(INK, 0.5, 0.2, -12.9, FLOOR + 0.22 + i * 0.4, 4.4, { x: Math.PI / 2 }, 22);
  for (const [x, z, c] of [[-13.3, 1.2, TEAL], [-12.6, 0.6, RED], [-13.2, -0.4, CREAM]] as const) { kit.add(new CylinderGeometry(0.3, 0.33, 0.7, 14), c, x, FLOOR + 0.35, z).add(new CylinderGeometry(0.1, 0.28, 0.22, 14), c, x, FLOOR + 0.8, z); kit.hoop(INK, 0.2, 0.025, x, FLOOR + 0.98, z, undefined, 14); }
  return kit.build();
}

/** The trolley that takes the aircraft down to the water: its rails' level is y 0. */
export function trolley(): BufferGeometry {
  const kit = new Kit();
  for (const s of [-1, 1]) {
    block(kit, TEAL, [s * 1.5 - 0.13, 0.2, -2.7], [s * 1.5 + 0.13, 0.42, 1.3]);
    for (const z of [-2.2, 0.8]) { kit.add(new CylinderGeometry(0.24, 0.24, 0.14, 16), INK, s * 1.5, 0.24, z, { z: Math.PI / 2 }); kit.add(new CylinderGeometry(0.1, 0.1, 0.2, 10), GOLD, s * 1.5 + s * 0.04, 0.24, z, { z: Math.PI / 2 }); }
  }
  for (const z of [-1.9, 0.2]) { block(kit, 'wood', [-2.5, 0.36, z - 0.17], [2.5, BED - 0.07, z + 0.17], '#c27a45'); block(kit, RED, [-2.42, BED - 0.07, z - 0.13], [2.42, BED, z + 0.13]); }
  bar(kit, TEAL, [-1.5, 0.31, -0.85], [1.5, 0.31, -0.85], 0.12, 0.16);
  return kit.build();
}
/** Wedges either side of a keel. */
export function chocks(kit: Kit, x: number, wide: number): void {
  for (const z of [-1.9, 0.2]) for (const s of [-1, 1]) kit.add(new BoxGeometry(0.34, 0.12, 0.3), GOLD, x + s * wide, BED + 0.1, z, { z: s * 0.75 });
}
/** The turning floor under the trolley, flush with the boards. */
export function table(): BufferGeometry {
  const kit = new Kit(), top = 0.03;
  kit.add(sheet((a, r) => [Math.cos(a) * r, top, Math.sin(a) * r], steps(0, Math.PI * 2, 56), [0, 4.62], { face: [0, 1, 0] }), '#d08a55');
  for (let i = -4; i <= 4; i++) { const x = i * 0.98, l = Math.sqrt(4.5 ** 2 - x * x); block(kit, '#b06f43', [x - 0.02, top, -l], [x + 0.02, top + 0.008, l]); }
  for (const s of [-1, 1]) block(kit, '#3a4f7d', [s * 1.5 - 0.06, 0, -4.36], [s * 1.5 + 0.06, 0.07, 4.36]);
  for (const g of lathe([[0, 0.45], [0.05, 0.4], [0.05, 0]], 20, true)) kit.add(g, STEEL, 0, top, 0, { x: -Math.PI / 2 });
  return kit.build();
}

/** Outside: the jetty with its boat, bollards, the lamp and the mast of the windsock. */
export function shore(): BufferGeometry {
  const kit = new Kit(), x0 = -13.2, x1 = -10.8, deck = FLOOR - 0.15, end = -39;
  for (let z = -QUAY - 0.2; z > end; z -= 0.62) block(kit, 'wood', [x0, deck - 0.14, z - 0.56], [x1, deck, z], (Math.round(z / 0.62) & 1) ? '#c98d58' : '#d79c66');
  for (let z = -QUAY - 2; z > end; z -= 4.6) for (const x of [x0 + 0.1, x1 - 0.1]) { kit.rod(DARK, [x, -3, z], [x, deck + 0.75, z], 0.17, 8); kit.add(new CylinderGeometry(0.19, 0.19, 0.1, 8), CREAM, x, deck + 0.78, z); }
  for (const x of [x0 + 0.1, x1 - 0.1]) block(kit, DARK, [x - 0.09, deck - 0.36, end], [x + 0.09, deck - 0.14, -QUAY]);
  const post = (x: number, y: number, z: number): void => {
    kit.rod(INK, [x, y, z], [x, y + 3.6, z], 0.075, 8).pipe(INK, [[x, y + 3.5, z], [x, y + 4.0, z], [x + 0.4, y + 4.15, z], [x + 0.75, y + 3.95, z]], 0.05, 6); kit.add(new CylinderGeometry(0.08, 0.34, 0.24, 12), RED, x + 0.75, y + 3.85, z);
    kit.lit(1, () => { kit.ball('#ffe3a0', 0.17, x + 0.75, y + 3.7, z, undefined, undefined, 10); });
  };
  post(x0 + 0.15, deck, end + 0.8); post(-8.4, FLOOR, -QUAY + 1.2);
  for (const x of [-6.4, 6.4, 11.2]) { kit.add(new CylinderGeometry(0.2, 0.26, 0.55, 12), INK, x, FLOOR + 0.25, -QUAY + 1.1).ball(INK, 0.3, x, FLOOR + 0.55, -QUAY + 1.1, [1, 0.5, 1], undefined, 12); }
  coil(kit, 6.9, FLOOR, -QUAY + 2.1, 0.45, 3); drum(kit, RED, 17.2, FLOOR, -15.4); drum(kit, TEAL, 17.4, FLOOR, -13.9);
  // The mast, and a bench against the sunny wall.
  kit.rod(CREAM, [15.6, FLOOR, -QUAY + 1.4], [15.6, FLOOR + 8.3, -QUAY + 1.4], 0.11, 10).ball(RED, 0.17, 15.6, FLOOR + 8.4, -QUAY + 1.4, undefined, undefined, 12); kit.add(new CylinderGeometry(0.34, 0.5, 0.5, 14), CREAM, 15.6, FLOOR + 0.25, -QUAY + 1.4);
  block(kit, TEAL, [HALF + 1.0, FLOOR + 0.75, 1], [HALF + 1.7, FLOOR + 0.85, 4.2]); for (const z of [1.3, 3.9]) block(kit, INK, [HALF + 1.1, FLOOR, z - 0.08], [HALF + 1.6, FLOOR + 0.75, z + 0.08]);
  return kit.build();
}
/** A rowing boat at its rope, the water at y 0. */
export function skiff(): BufferGeometry {
  const kit = new Kit(), side = (t: number): number => 0.82 * Math.sin(Math.min(t * 1.35 + 0.28, 1.57)) * (1 - Math.max(t - 0.55, 0) ** 2 * 4.6), rise = (t: number): number => 0.52 + 0.3 * (t * 2 - 0.9) ** 2;
  const skin = (u: number, t: number, k: number): Point => { const a = u * Math.PI; return [-Math.cos(a) * side(t) * k, -0.24 + (1 - Math.sin(a) ** 0.7) * (rise(t) + 0.24), 2 - t * 4.2]; };
  kit.add(sheet((u, t) => skin(u, t, 1), steps(0, 1, 14), steps(0, 1, 14)), RED).add(sheet((u, t) => { const p = skin(u, t, 0.92); return [p[0], p[1] + 0.05, p[2]]; }, steps(0, 1, 14), steps(0.02, 0.98, 14), { face: [0, 1, 0] }), '#d99a62');
  for (const s of [0, 1]) kit.pipe(CREAM, steps(0, 1, 10).map(t => skin(s, t, 1)), 0.055, 6, false, 1);
  for (const t of [0.25, 0.55]) block(kit, WOOD, [-side(t) * 0.9, 0.24, 2 - t * 4.2 - 0.18], [side(t) * 0.9, 0.31, 2 - t * 4.2 + 0.18]);
  for (const s of [-1, 1]) kit.rod(GOLD, [s * 0.2, 0.36, 1.7], [s * 0.42, 0.42, -1.5], 0.035, 6);
  return kit.build();
}
export function marker(): BufferGeometry {
  const kit = new Kit(); buoy(kit, RED, 0, 0.25, 0, 0.62); kit.rod(INK, [0, 0.8, 0], [0, 1.9, 0], 0.05, 6).add(sheet((u, v) => [u * 0.8, 1.45 + v * 0.45 * (1 - u * 0.75) + u * 0.17, 0], [0, 1], [0, 1], { face: [0, 0, 1] }), GOLD);
  return kit.build();
}
/** The sock, blown along +x from its ring. */
export function sock(): BufferGeometry {
  const kit = new Kit();
  for (let i = 0; i < 5; i++) kit.add(sheet((u, t) => { const k = (i + t) / 5, r = 0.52 - 0.3 * k, a = u * Math.PI * 2; return [k * 3.3, Math.cos(a) * r - 0.75 * k * k, Math.sin(a) * r]; }, steps(0, 1, 14), steps(0, 1, 3)), i % 2 ? CREAM : RED);
  kit.hoop(INK, 0.53, 0.035, 0, 0, 0, { y: Math.PI / 2 }, 20);
  return kit.build();
}
