import { BoxGeometry, CylinderGeometry, type BufferGeometry } from 'three';
import { Kit, sheet, steps, type Point, type Slot } from '../plane/parts.ts';
import { grid } from '../plane/parts-details.ts';
import { BACK, BACK_PANE, BACK_PANES, BAY, bayAt, BAYS, BLIND, DOOR, EAVE, FAN, FLOOR, FOOT, FRONT, HALF, HEAD, LAMPS, LIGHT_FROM, LIGHT_LONG, LIGHT_TO, LINTEL, PANE, QUAY, RIBS, RISE, roofAt, SILL, SLOPE } from './plan.ts';
import { printSpot, type Print } from './prints.ts';

export type Paint = Slot | `#${string}`;
const CREAM = '#f7dfae', WALL = '#f0c98d', DADO = '#2f8c88', TIMBER = '#d9965c', STEEL = '#3a4f7d', TILE = '#dd5a3c', STONE = '#e8cfa6', FRAME = '#fdeecb';
const FOLD = 0.62;
/** Around the building, the roof runs out this far. */
const EAVES = 0.75;

/** A box between two corners. */
export const block = (kit: Kit, paint: Paint, a: Point, b: Point, tint?: string): void => {
  kit.add(new BoxGeometry(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]), Math.abs(b[2] - a[2])), paint, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, {}, tint);
};
/** A square bar from one place to another, in a plane across the building. */
export function bar(kit: Kit, paint: Paint, a: Point, b: Point, wide: number, deep: number): void {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
  kit.add(new BoxGeometry(l, wide, deep), paint, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, a[2], { z: Math.atan2(dy, dx) });
}
/** A print on a wall: its lower left corner, and the ways across and up. */
export function hang(kit: Kit, print: Print, at: Point, across: Point, up: Point, face: Point): void {
  kit.add(sheet((u, v) => [at[0] + across[0] * u + up[0] * v, at[1] + across[1] * u + up[1] * v, at[2] + across[2] * u + up[2] * v], [0, 1], [0, 1], { face, spot: (u, v) => printSpot(print, u, v) }), 'dial');
}

/** Corrugated iron: `at` places a point by its run along the folds' row, its height and how far it stands out. */
function iron(kit: Kit, paint: Paint, at: (run: number, up: number, out: number) => Point, from: number, to: number, ups: number[], face: Point, must: number[] = [], hole?: (run: number, up: number) => boolean): void {
  kit.add(sheet((r, u) => at(r, u, Math.sin((r / FOLD) * Math.PI * 2) * 0.075), grid(from, to, FOLD / 4, ...must), ups, { face, hole }), paint);
}

const bays = Array.from({ length: BAYS }, (_, i) => bayAt(i));
const paneLines = bays.flatMap(z => [z - PANE, z + PANE]), lightLines = bays.flatMap(z => [z - LIGHT_LONG, z + LIGHT_LONG]);
const inPane = (z: number, y: number): boolean => y > SILL && y < HEAD && bays.some((b, i) => i !== BLIND && Math.abs(z - b) < PANE);
const inBack = (x: number, y: number): boolean => y > SILL && y < HEAD && BACK_PANES.some(p => Math.abs(x - p) < BACK_PANE);
const inLight = (z: number, x: number): boolean => Math.abs(x) > LIGHT_FROM && Math.abs(x) < LIGHT_TO && bays.some(b => Math.abs(z - b) < LIGHT_LONG);

/** A frame and its bars round an opening in the plane of x or z. */
function sash(kit: Kit, along: 'x' | 'z', at: number, middle: number, half: number, thick: number): void {
  const put = (a0: number, y0: number, a1: number, y1: number, t: number): void => { if (along === 'z') block(kit, FRAME, [at - t, y0, a0], [at + t, y1, a1]); else block(kit, FRAME, [a0, y0, at - t], [a1, y1, at + t]); };
  const a = middle - half, b = middle + half, m = (SILL + HEAD) / 2;
  put(a - 0.14, SILL - 0.2, b + 0.14, SILL, thick + 0.1); put(a - 0.1, HEAD, b + 0.1, HEAD + 0.14, thick); put(a - 0.12, SILL, a, HEAD, thick); put(b, SILL, b + 0.12, HEAD, thick);
  put(middle - 0.04, SILL, middle + 0.04, HEAD, 0.05); put(a, m - 0.04, b, m + 0.04, 0.05);
}

/** The building: iron outside, painted boards inside, arched trusses, roof lights and the great doors. */
export function hall(): BufferGeometry {
  const kit = new Kit(), low = -2.4, sides = grid(low, EAVE, 9, FLOOR, SILL, HEAD), xs = steps(-HALF, HALF, 24);
  for (const s of [-1, 1]) {
    const face: Point = [s, 0, 0], inner = s * (HALF - 0.13);
    iron(kit, CREAM, (z, y, out) => [s * (HALF + 0.12 + out), y, z], FRONT, BACK, sides, face, paneLines, inPane);
    const ups = [FLOOR, SILL - 0.35, SILL, HEAD, EAVE];
    kit.add(sheet((z, y) => [inner, y, z], grid(FRONT, BACK, 3, ...paneLines), ups.slice(1), { face: [-s, 0, 0], hole: inPane }), WALL);
    kit.add(sheet((z, y) => [inner, y, z], [FRONT, BACK], ups.slice(0, 2), { face: [-s, 0, 0] }), DADO);
    block(kit, FRAME, [inner, SILL - 0.42, FRONT], [inner - s * 0.09, SILL - 0.3, BACK]);
    bays.forEach((z, i) => { if (i !== BLIND) sash(kit, 'z', s * HALF, z, PANE, 0.24); });
    block(kit, TILE, [s * (HALF + 0.02), low, FRONT - 0.12], [s * (HALF + 0.3), EAVE - 0.1, FRONT + 0.2]); block(kit, TILE, [s * (HALF + 0.02), low, BACK - 0.2], [s * (HALF + 0.3), EAVE - 0.1, BACK + 0.12]);
  }
  // Roof: the iron, the boards under it, the lights let into both.
  const across = grid(-HALF - EAVES, HALF + EAVES, 1.3, -LIGHT_TO, -LIGHT_FROM, LIGHT_FROM, LIGHT_TO);
  iron(kit, TILE, (z, x, out) => [x, roofAt(x) + 0.2 + out, z], FRONT - EAVES, BACK + EAVES, across, [0, 1, 0], lightLines, inLight);
  kit.add(sheet((z, x) => [x, roofAt(x) - 0.02, z], grid(FRONT, BACK, 6, ...lightLines), across, { face: [0, -1, 0], hole: inLight }), 'wood', 0, 0, 0, {}, TIMBER);
  for (const s of [-1, 1]) for (const z of bays) {
    const run = (x0: number, x1: number, dz: number, w: number): void => { for (const [a, b] of [[x0, (x0 + x1) / 2], [(x0 + x1) / 2, x1]] as const) bar(kit, FRAME, [s * a, roofAt(a) + 0.12, z + dz], [s * b, roofAt(b) + 0.12, z + dz], 0.34, w); };
    for (const dz of [-LIGHT_LONG, LIGHT_LONG]) run(LIGHT_FROM, LIGHT_TO, dz, 0.16);
    for (const dz of [-0.68, 0.68]) run(LIGHT_FROM, LIGHT_TO, dz, 0.08);
    for (const x of [LIGHT_FROM, (LIGHT_FROM + LIGHT_TO) / 2, LIGHT_TO]) block(kit, FRAME, [s * x - 0.07, roofAt(x) - 0.06, z - LIGHT_LONG], [s * x + 0.07, roofAt(x) + 0.3, z + LIGHT_LONG]);
  }
  // Gables: the back wall with its windows, the front one over the doors.
  const arch = (at: number, face: number, x0: number, x1: number, from: number, paint: Paint, folds: boolean): void => {
    if (folds) iron(kit, paint, (x, t, out) => [x, from + (roofAt(x) + 0.1 - from) * t, at + face * out], x0, x1, [0, 1], [0, 0, face]);
    else kit.add(sheet((x, t) => [x, from + (roofAt(x) - from) * t, at], x0 === -HALF ? xs : steps(x0, x1, 10), [0, 1], { face: [0, 0, face] }), paint);
  };
  const panes = BACK_PANES.flatMap(p => [p - BACK_PANE, p + BACK_PANE]);
  iron(kit, CREAM, (x, y, out) => [x, y, BACK + 0.12 + out], -HALF, HALF, sides, [0, 0, 1], panes, inBack); arch(BACK + 0.12, 1, -HALF, HALF, EAVE, CREAM, true);
  kit.add(sheet((x, y) => [x, y, BACK - 0.13], grid(-HALF, HALF, 6, ...panes), [SILL - 0.35, SILL, HEAD, EAVE], { face: [0, 0, -1], hole: inBack }), WALL).add(sheet((x, y) => [x, y, BACK - 0.13], [-HALF, HALF], [FLOOR, SILL - 0.35], { face: [0, 0, -1] }), DADO);
  arch(BACK - 0.13, -1, -HALF, HALF, EAVE, WALL, false);
  for (const x of BACK_PANES) sash(kit, 'x', BACK, x, BACK_PANE, 0.24);
  for (const s of [-1, 1]) {
    const [x0, x1] = s > 0 ? [DOOR, HALF] : [-HALF, -DOOR];
    arch(FRONT - 0.12, -1, x0, x1, low, CREAM, true);
    kit.add(sheet((x, t) => [x, SILL - 0.35 + (roofAt(x) - SILL + 0.35) * t, FRONT + 0.13], steps(x0, x1, 6), [0, 1], { face: [0, 0, 1] }), WALL).add(sheet((x, y) => [x, y, FRONT + 0.13], [x0, x1], [FLOOR, SILL - 0.35], { face: [0, 0, 1] }), DADO);
    block(kit, FRAME, [x0, SILL - 0.42, FRONT + 0.12], [x1, SILL - 0.3, FRONT + 0.22]);
    block(kit, STEEL, [s * DOOR, FLOOR - 0.4, FRONT - 0.3], [s * (DOOR + 0.36), roofAt(DOOR) - 0.1, FRONT + 0.3]);
    block(kit, STEEL, [s * DOOR, LINTEL + 0.1, FRONT - 1], [s * (HALF + 2.6), LINTEL + 0.42, FRONT - 0.12]);
  }
  fan(kit);
  // Barge boards, a ridge board and the name.
  for (const z of [FRONT - EAVES, BACK + EAVES]) for (let i = 0; i < 20; i++) { const a = -HALF - EAVES + (i / 20) * (HALF + EAVES) * 2, b = a + (HALF + EAVES) / 10; bar(kit, FRAME, [a, roofAt(a) + 0.12, z], [b, roofAt(b) + 0.12, z], 0.5, 0.14); }
  kit.lit(0.7, () => hang(kit, 'name', [5.4, EAVE + RISE + 0.7, FRONT - 0.5], [-10.8, 0, 0], [0, 2, 0], [0, 0, -1]));
  for (const x of [-4.6, 0, 4.6]) block(kit, STEEL, [x - 0.08, roofAt(x), FRONT - 0.46], [x + 0.08, EAVE + RISE + 2.6, FRONT - 0.3]);
  kit.lit(0.7, () => hang(kit, 'name', [-5.4, EAVE - 0.35, BACK + 0.36], [10.8, 0, 0], [0, 2, 0], [0, 0, 1]));
  doors(kit);

  // Trusses: two arches laced together, on posts.
  for (let i = 1; i <= BAYS; i++) {
    const z = FRONT + i * BAY + (i === BAYS ? -0.45 : 0), over = (x: number): number => roofAt(x) - 0.2, under = (x: number): number => roofAt(x) - 0.55 - 0.95 * (1 - (x / HALF) ** 2) ** 0.5, n = 16, w = HALF - 0.2;
    for (let k = 0; k < n; k++) {
      const a = -w + (k / n) * w * 2, b = -w + ((k + 1) / n) * w * 2;
      bar(kit, STEEL, [a, over(a), z], [b, over(b), z], 0.16, 0.24); bar(kit, STEEL, [a, under(a), z], [b, under(b), z], 0.16, 0.24);
      bar(kit, STEEL, k % 2 ? [a, over(a), z] : [a, under(a), z], k % 2 ? [b, under(b), z] : [b, over(b), z], 0.08, 0.1);
    }
    for (const s of [-1, 1]) { block(kit, STEEL, [s * (HALF - 0.5), FLOOR, z - 0.14], [s * (HALF - 0.2), EAVE, z + 0.14]); bar(kit, STEEL, [s * (HALF - 0.35), EAVE - 2.2, z], [s * (HALF - 3), under(HALF - 3) + 0.05, z], 0.13, 0.16); }
  }
  for (const x of [-6, 0, 6]) block(kit, STEEL, [x - 0.07, roofAt(x) - 0.4, FRONT + 0.4], [x + 0.07, roofAt(x) - 0.24, BACK - 0.4]);

  // Lamps on their cords.
  for (const [x, y, z] of LAMPS) {
    kit.rod('#2b3152', [x, y, z], [x, roofAt(x) - 0.2, z], 0.025, 5);
    kit.add(new CylinderGeometry(0.12, 0.62, 0.34, 18), TILE, x, y + 0.17, z); kit.lit(1, () => { kit.ball('#ffe3a0', 0.24, x, y - 0.02, z, [1, 0.8, 1], undefined, 12); });
  }
  ground(kit);
  return kit.build();
}

/** The rising sun over the open front: an inner arch, and rays of glazing between it and the roof. */
function fan(kit: Kit): void {
  const n = 28, over = (x: number): number => roofAt(x) - 0.16, under = (x: number): number => roofAt(x) - FAN;
  for (let k = 0; k < n; k++) {
    const a = -DOOR + (k / n) * DOOR * 2, b = -DOOR + ((k + 1) / n) * DOOR * 2;
    bar(kit, STEEL, [a, over(a), FRONT], [b, over(b), FRONT], 0.3, 0.4); bar(kit, STEEL, [a, under(a), FRONT], [b, under(b), FRONT], 0.16, 0.3);
  }
  for (let i = 1; i < RIBS; i++) { const x = -DOOR + (i / RIBS) * DOOR * 2; bar(kit, STEEL, [x * 0.965, under(x * 0.965), FRONT], [x * 1.035, over(x * 1.035), FRONT], 0.08, 0.16); }
}

/** Six leaves of the doors, run back in front of the walls on three tracks. */
function doors(kit: Kit): void {
  const wide = 4.4, tall = LINTEL - FLOOR - 0.1;
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) {
    const z = FRONT - 0.55 - i * 0.28, x0 = s * (DOOR + 0.1 + i * 1.5), x1 = x0 + s * wide, y0 = FLOOR + 0.05, y1 = y0 + tall, paint = i ? '#2a7f8c' : '#35a09a';
    block(kit, paint, [x0, y0, z - 0.08], [x1, y1, z + 0.08]);
    const rim = (a: Point, b: Point): void => block(kit, FRAME, a, b), cut = y0 + tall * 0.6;
    rim([x0, y0, z - 0.13], [x0 + s * 0.24, y1, z + 0.12]); rim([x1 - s * 0.24, y0, z - 0.13], [x1, y1, z + 0.12]);
    for (const y of [y0, cut, y1 - 0.24]) rim([x0, y, z - 0.13], [x1, y + 0.24, z + 0.12]);
    bar(kit, FRAME, [Math.min(x0, x1) + 0.2, y0 + 0.2, z - 0.09], [Math.max(x0, x1) - 0.2, cut, z - 0.09], 0.2, 0.05); bar(kit, FRAME, [Math.min(x0, x1) + 0.2, cut, z - 0.09], [Math.max(x0, x1) - 0.2, y0 + 0.2, z - 0.09], 0.2, 0.05);
    for (let k = 0; k < 3; k++) { const a = x0 + s * (0.45 + k * 1.22); kit.lit(0.7, () => block(kit, '#ffd98a', [a, cut + 0.5, z - 0.11], [a + s * 1.0, y1 - 0.5, z - 0.085])); }
  }
}

/** The floor, the rails and their table, the quay the building stands on and the slip down to the sea. */
function ground(kit: Kit): void {
  kit.add(sheet((x, z) => [x, FLOOR, z], [-HALF, HALF], [FRONT - 0.3, BACK], { face: [0, 1, 0] }), 'turned', 0, 0, 0, {}, '#e2a86a');
  const quay = 19.5, slip = 3.4;
  block(kit, STONE, [-quay, -3, -QUAY], [-slip, FLOOR - 0.03, BACK + 3]); block(kit, STONE, [slip, -3, -QUAY], [quay, FLOOR - 0.03, BACK + 3]); block(kit, STONE, [-slip, -3, -QUAY], [slip, FLOOR - 0.03, BACK + 3]);
  for (const s of [-1, 1]) block(kit, '#fbe9c6', [s * slip, FLOOR - 0.03, -QUAY - 0.12], [s * (quay + 0.12), FLOOR + 0.12, -QUAY + 0.55]);
  for (const s of [-1, 1]) block(kit, '#fbe9c6', [s * (quay - 0.5), FLOOR - 0.03, -QUAY + 0.55], [s * (quay + 0.12), FLOOR + 0.12, FRONT + 2]);
  // The slope, its kerbs and its sleepers.
  const long = FOOT - QUAY + 1, y = (ahead: number): number => FLOOR - (ahead - QUAY) * SLOPE, tilt = Math.atan(SLOPE), across = (paint: Paint, x0: number, x1: number, top: number, thick: number): void => {
    kit.add(new BoxGeometry(x1 - x0, thick, long / Math.cos(tilt)), paint, (x0 + x1) / 2, y(QUAY + long / 2) + top - thick / 2, -(QUAY + long / 2), { x: -tilt });
  };
  across('#d9b888', -slip, slip, 0, 2.4); across('#fbe9c6', -slip - 0.45, -slip, 0.16, 2.6); across('#fbe9c6', slip, slip + 0.45, 0.16, 2.6);
  for (let i = 0; i < 14; i++) { const a = QUAY + 0.6 + i * 1.1; kit.add(new BoxGeometry(4.6, 0.08, 0.34), '#8c5a40', 0, y(a) + 0.02, -a, { x: -tilt }); }
  for (const s of [-1, 1]) {
    across(STEEL, s * 1.5 - 0.06, s * 1.5 + 0.06, 0.09, 0.12);
    block(kit, STEEL, [s * 1.5 - 0.06, FLOOR - 0.02, -4.75], [s * 1.5 + 0.06, FLOOR + 0.07, -QUAY]);
  }
  kit.add(sheet((a, r) => [Math.cos(a) * r, FLOOR + 0.02, Math.sin(a) * r], steps(0, Math.PI * 2, 56), [4.62, 4.9], { face: [0, 1, 0] }), '#fdeecb');
  hang(kit, 'stripes', [-slip, FLOOR + 0.012, FRONT + 1.5], [slip * 2, 0, 0], [0, 0, -0.55], [0, 1, 0]);
}
