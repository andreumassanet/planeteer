import { hingeOf, foil, hullEnd, hullPoint, hullSheet, Kit, roundTip, steps, toTip, track, type Hull, type Point } from './parts.ts';
import { CREAM, cutDeck, DARK, finFoil, grid, hinged, lamps, pilot, RUST, STEEL, twinFloat, WIRE, windscreen, wingFoil, type Airframe } from './parts-details.ts';

const EYE: Point = [0, 1.02, 1.02], OPEN: [number, number] = [0.42, 1.36], BREAK = -1.55;
const HULL: Hull = {
  w: track([[-3.55, 0.31], [-3.1, 0.42], [-1.6, 0.52], [0.6, 0.58], [2.4, 0.42], [4.4, 0.15], [5.15, 0.05]]),
  y: track([[-3.55, 0], [-1, 0], [1.4, 0.02], [5.15, 0.34]]),
  top: track([[-3.55, 0.31], [-3.0, 0.42], [-1.4, 0.5], [0.4, 0.56], [1.6, 0.54], [3.2, 0.34], [5.15, 0.1]]),
  bottom: track([[-3.55, 0.31], [-3.1, 0.48], [-1.5, 0.62], [0.8, 0.62], [3, 0.4], [5.15, 0.12]]),
  over: track([[-3.55, 2], [-2.4, 2.7], [0, 2.3], [5.15, 2]]), under: track([[-3.55, 2], [-2.4, 3.6], [2, 3.8], [5.15, 2.4]]),
};

/** A moth: long inline nose, staggered wings, wires, and a head in the wind. */
export function swallow(): Airframe {
  const outer = new Kit(), near = new Kit(), screen = new Kit(), left = new Kit(), right = new Kit(), elevator = new Kit(), rudder = new Kit();
  const angles = steps(-Math.PI / 2, Math.PI * 1.5, 36), lower = steps(-Math.PI, 0, 18);

  outer.add(hullSheet(HULL, grid(-3.55, BREAK, 0.17), angles), 'cowl').add(hullSheet(HULL, grid(BREAK, -0.06, 0.2), angles), 'hull').add(hullSheet(HULL, grid(1.7, 5.15, 0.24), angles), 'hull').add(hullEnd(HULL, 5.15, 1), 'body').add(hullEnd(HULL, -3.55, -1), DARK);
  // The deck is cut round the seat; the belly runs on under it.
  const deck = steps(0, Math.PI, 18);
  near.add(hullSheet(HULL, grid(-0.06, 1.7, 0.16), lower), 'hull').add(hullSheet(HULL, [-0.06, 0.18, OPEN[0]], deck), 'hull').add(hullSheet(HULL, [OPEN[1], 1.5, 1.7], deck), 'hull');
  cutDeck(near, HULL, 'hull', ...OPEN, 0.95);
  near.add(hullEnd(HULL, 0.2, 1), '#4a3a4c').add(hullEnd(HULL, 1.62, -1), '#4a3a4c').ball('#a5573a', 0.34, 0, 0.32, 1.42, [1, 1.1, 0.3]);
  pilot(near, EYE, 1.25);
  windscreen(outer, screen, 0.54, -0.36, 0.4, 0.6, 0.22);
  outer.ball('body', 0.24, 0, 0.55, 1.78, [0.8, 0.85, 2.2]);

  // Cowl: its seam, louvres, the breather and the long exhaust.
  outer.pipe(STEEL, steps(0, Math.PI * 2, 28).slice(1).map(a => hullPoint(HULL, BREAK, a, 0.004)), 0.02, 5, true, 1);
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const z = -2.75 + i * 0.15, p = hullPoint(HULL, z, s > 0 ? 0.24 : Math.PI - 0.24); outer.ball(DARK, 0.1, ...p, [0.16, 1, 0.32], { z: s * 0.2 }, 8); }
  for (const s of [-1, 1]) outer.ball(DARK, 0.09, s * 0.14, 0.12, -3.545, [1, 1.25, 0.3], undefined, 12);
  for (let i = 0; i < 4; i++) { const z = -2.85 + i * 0.32; outer.pipe(RUST, [[-0.4, -0.2, z], [-0.58, -0.24, z + 0.02], [-0.62, -0.32, z + 0.14]], 0.05, 8, false, 3); }
  outer.pipe(RUST, [[-0.6, -0.32, -2.95], [-0.62, -0.33, -2.2], [-0.66, -0.38, -1.3], [-0.7, -0.44, 0.2], [-0.72, -0.5, 1.5], [-0.72, -0.56, 1.95]], 0.075, 10).pipe(DARK, [[-0.72, -0.559, 1.94], [-0.72, -0.561, 1.965]], 0.06, 10);
  for (const z of [-0.9, 0.9]) outer.hoop(STEEL, 0.08, 0.016, -0.7, z < 0 ? -0.4 : -0.475, z, undefined, 14);

  // Wings: the upper one ahead of the lower, ailerons below.
  const round = roundTip(0.78), chord = (t: number): number => 1.56 * round(t), top = { chord, hinge: -0.42, at: 0.72, rise: 0.035, thick: () => 0.105, camber: 0.03 }, low = { ...top, hinge: 0.16 }, ts = [...steps(0, 0.78, 7).slice(0, -1), ...toTip(0.78, 8)];
  const TOP = 1.86, LOW = -0.5, BAY = 4.05, up = (x: number): number => TOP + x * 0.035, down = (x: number): number => LOW + (x - 0.35) * 0.035;
  for (const [s, moving] of [[-1, left], [1, right]] as const) {
    for (const g of foil(wingFoil(s, 0, TOP, 5.8, top), ts, 0, 1)) outer.add(g, 'wing');
    hinged(outer, moving, 'wing', wingFoil(s, 0.35, LOW, 5.2, low), ts, 0.42, 0.86, 0.72);
    // Bay struts, cabane, wires.
    for (const [a, b] of [[-0.62, -1.2], [0.2, -0.38]] as const) outer.strut(CREAM, [s * BAY, down(BAY) + 0.06, a], [s * BAY, up(BAY) - 0.03, b], 0.2, 0.075);
    for (const [a, b] of [[-0.85, -1.2], [-0.1, -0.4]] as const) outer.strut(CREAM, [s * 0.46, 0.34, a], [s * 0.6, TOP, b], 0.16, 0.05);
    const wire = (a: Point, b: Point): void => { outer.rod(WIRE, a, b, 0.009, 4); };
    for (const dz of [0, 0.78]) {
      wire([s * 0.5, -0.45, -0.58 + dz], [s * (BAY - 0.05), up(BAY), -1.16 + dz]); wire([s * 0.62, TOP - 0.02, -1.16 + dz], [s * (BAY - 0.05), down(BAY), -0.58 + dz]);
    }
    wire([s * BAY, down(BAY), -0.58], [s * BAY, up(BAY), -0.4]); wire([s * BAY, up(BAY), -1.16], [s * BAY, down(BAY), 0.18]);
  }
  // The tank in the middle of the upper wing.
  outer.ball('body', 0.5, 0, TOP + 0.03, -0.84, [1.15, 0.3, 1.42], undefined, 24).ball(STEEL, 0.07, 0, TOP + 0.18, -0.98, [1, 0.5, 1], undefined, 10);

  for (const s of [-1, 1]) {
    twinFloat(outer, { x: s * 1.18, y: -1.98, z0: -4.1, step: 0.3, z1: 2.55, w: 0.43, h: 0.44 });
    outer.strut(CREAM, [s * 0.4, -0.52, -1.75], [s * 1.12, -1.66, -2.05], 0.19, 0.07).strut(CREAM, [s * 0.46, -0.56, 0.3], [s * 1.12, -1.66, 0.25], 0.19, 0.07).strut(CREAM, [s * 0.42, -0.54, -1.65], [s * 1.12, -1.66, 0.12], 0.13, 0.055);
    for (const z of [-2.0, 0.25]) outer.rod(WIRE, [s * 1.1, -1.68, z], [-s * 0.4, -0.55, z + 0.15], 0.012, 4);
  }
  outer.strut(CREAM, [-1.16, -1.76, -2.05], [1.16, -1.76, -2.05], 0.15, 0.065).strut(CREAM, [-1.16, -1.76, 0.25], [1.16, -1.76, 0.25], 0.15, 0.065);

  // Tail: a small fin and a big round rudder.
  const tip = roundTip(0.45, 2), tail = { chord: (t: number) => 1.28 * tip(t), hinge: 4.42, at: 0.55, rise: 0, thick: () => 0.075, camber: 0 }, tt = [...steps(0, 0.45, 3).slice(0, -1), ...toTip(0.45, 8)];
  for (const s of [-1, 1]) {
    hinged(outer, elevator, 'tail', wingFoil(s, 0, 0.36, 2.05, tail), tt, 0.1, 1, 0.55);
    outer.strut('body', [s * 0.14, 0.08, 4.1], [s * 1.1, 0.31, 4.15], 0.1, 0.04);
  }
  const fin = finFoil(0.42, 1.52, { chord: t => (1.42 + 0.35 * Math.sin(t * Math.PI)) * tip(t), hinge: () => 4.66, at: 0.42, thick: 0.065 });
  hinged(outer, rudder, 'fin', fin, tt, 0.05, 1, 0.42);
  for (const s of [-1, 1]) outer.rod(WIRE, [s * 1.1, 0.4, 4.3], [0, 1.62, 4.5], 0.01, 4);

  const l = wingFoil(-1, 0.35, LOW, 5.2, low), r = wingFoil(1, 0.35, LOW, 5.2, low);
  lamps(outer, wingFoil(-1, 0, TOP, 5.8, top), wingFoil(1, 0, TOP, 5.8, top), [0, 1.97, 4.62]);
  return {
    outer: outer.build(), near: near.build(), screen: screen.build(),
    ailerons: [{ geometry: left.build(), hinge: hingeOf(l, 0.42, 0.75, 0.72) }, { geometry: right.build(), hinge: hingeOf(r, 0.42, 0.75, 0.72) }],
    elevator: { geometry: elevator.build(), hinge: hingeOf(wingFoil(1, 0, 0.36, 2.05, tail), 0.1, 0.4, 0.55) }, rudder: { geometry: rudder.build(), hinge: hingeOf(fin, 0.05, 0.45, 0.42) },
    prop: { at: [0, 0, -3.68], radius: 1.42, spinner: [0.3, 0.62] },
    plan: { hull: [-3.55, 5.15], span: 5.8, tailSpan: 2.05, wing: [-1.54, 1.56], markHull: [1.78, 0.09, 0.38], markWing: [2.3, -0.84, 0.78], eaves: [[TOP, -1.54, 0.02, 5.6], [LOW, -0.96, 0.6, 5.4]], dihedral: 0.035 },
    tips: [[-5.78, 2.06, -0.5], [5.78, 2.06, -0.5]], eye: EYE, seat: { half: 0.585, edge: -0.36, deck: { z: -0.2, w: 0.565, y: 0, top: 0.545 }, panel: 'wood', wheel: false }, keel: -2.45, beam: 1.18, waterline: -2.05,
  };
}
