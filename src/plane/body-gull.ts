import { angleAt, foil, hingeOf, hullEnd, hullPoint, hullSheet, Kit, lathe, roundTip, steps, toTip, track, type Hull, type Point } from './parts.ts';
import { CREAM, DARK, finFoil, grid, hinged, IRON, lamps, paneFrame, pilot, radial, RUST, STEEL, twinFloat, WIRE, wingFoil, type Airframe } from './parts-details.ts';

const RAD = Math.PI / 180, EYE: Point = [0, 1.3, -0.78];
const HOOD = track([[-2.62, 0.98], [-1.98, 1.02], [-1.34, 1.72], [1, 1.72]], 0.1), SPINE = track([[0, 1.72], [0.9, 1.7], [2.1, 1.16], [3.3, 0.7], [4.5, 0.42], [5.75, 0.16]]);
const HULL: Hull = {
  w: track([[-2.62, 0.96], [-1.6, 1], [0.9, 1], [2.4, 0.76], [4.4, 0.36], [5.75, 0.07]]),
  y: track([[-2.62, 0], [0.8, 0], [3, 0.2], [5.75, 0.6]]),
  top: z => (z < 0 ? HOOD : SPINE)(z),
  bottom: track([[-2.62, 0.97], [-0.4, 1.08], [1, 1.04], [2.4, 0.84], [4.4, 0.44], [5.75, 0.14]]),
  over: track([[-2.62, 2.1], [-1.7, 3.2], [1, 3.6], [3, 2.6], [5.75, 2.2]]), under: track([[-2.62, 2.1], [-1.4, 3], [2, 3], [5.75, 2.2]]),
};

/** High wing, radial engine, a cabin of windows and two floats. */
export function gull(): Airframe {
  const outer = new Kit(), near = new Kit(), glass = new Kit(), screen = new Kit(), left = new Kit(), right = new Kit(), elevator = new Kit(), rudder = new Kit();

  // Hull: the windows are left out of the skin and glazed.
  const sill = angleAt(0.42, 3.5), head = angleAt(0.8, 3.5), panes: [number, number][] = [[-1.2, -0.42], [-0.3, 0.42], [0.54, 1.1]], shield = [38, 66.5, 66.5, 113.5, 113.5, 142].map(a => a * RAD), S0 = -1.9, S1 = -1.4;
  const angles = grid(-Math.PI / 2, Math.PI * 1.5, 0.23, sill, head, Math.PI - sill, Math.PI - head, ...shield), openings: [number, number, number, number][] = [
    ...panes.flatMap(([a, b]): [number, number, number, number][] => [[a, b, sill, head], [a, b, Math.PI - head, Math.PI - sill]]),
    ...[0, 2, 4].map((i): [number, number, number, number] => [S0, S1, shield[i]!, shield[i + 1]!]),
  ];
  const hole = (z: number, a: number): boolean => openings.some(([z0, z1, a0, a1]) => z > z0 && z < z1 && a > a0 && a < a1);
  outer.add(hullSheet(HULL, grid(-2.62, -1.98, 0.16), angles), 'hull').add(hullSheet(HULL, grid(1.3, 5.75, 0.3), angles), 'hull').add(hullEnd(HULL, 5.75, 1), 'body').add(hullEnd(HULL, -2.62, -1), DARK);
  near.add(hullSheet(HULL, grid(-1.98, 1.3, 0.22, S0, S1, ...panes.flat()), angles, hole), 'hull');
  openings.forEach(([z0, z1, a0, a1], i) => {
    const pane = hullSheet(HULL, grid(z0, z1, 0.13), grid(a0, a1, 0.12));
    if (i < 6) { glass.add(pane, CREAM); paneFrame(near, HULL, z0, z1, a0, a1, 0.034, 'accent'); } else { screen.add(pane, CREAM); paneFrame(outer, HULL, z0, z1, a0, a1, 0.021, 'accent'); }
  });

  // Cabin: floor, panel, two seats and whoever flies.
  near.add(hullEnd({ ...HULL, w: () => 0.93 }, -1.88, 1, 0, Math.PI), '#4a3a4c');
  for (const [x, z] of [[0, -0.6], [-0.42, 0.62], [0.42, 0.62]] as const) near.ball('#a5573a', 0.4, x, 0.35, z + 0.24, [0.8, 1.35, 0.3], undefined, 9).ball('#a5573a', 0.4, x, -0.12, z, [0.85, 0.3, 0.9], undefined, 9);
  pilot(near, EYE, 0);
  // Door, its handle, and the step under it.
  paneFrame(near, HULL, -0.36, 0.48, -58 * RAD, sill - 0.07, 0.013, 'accent'); near.rod(STEEL, [1.03, 0.36, 0.28], [1.03, 0.36, 0.42], 0.024);

  // Cowl and engine.
  for (const g of lathe([[-3.95, 0.8], [-4.04, 0.85], [-4.0, 0.97], [-3.75, 1.09], [-3.3, 1.145], [-2.95, 1.13], [-2.6, 1.06]], 36, false, 3)) outer.add(g, 'cowl');
  for (const g of lathe([[-2.72, 0.86], [-3.6, 0.83], [-3.95, 0.8]], 32, true)) outer.add(g, DARK);
  for (const g of lathe([[-2.6, 1.06], [-2.6, 0.99]], 48, true)) outer.add(g, DARK);
  for (const g of lathe([[-2.74, 0.86], [-2.74, 0.02]], 32, true)) outer.add(g, DARK);
  radial(outer, 0, 0, -3.42, 0.84);
  for (const s of [-1, 1]) {
    outer.pipe(RUST, [[s * 0.52, -0.84, -2.85], [s * 0.6, -1.08, -2.55], [s * 0.64, -1.17, -2.1], [s * 0.66, -1.2, -1.45]], 0.088, 12).pipe(DARK, [[s * 0.66, -1.2, -1.46], [s * 0.66, -1.2, -1.435]], 0.07, 12);
    for (let i = 0; i < 4; i++) { const p = hullPoint(HULL, -2.44 + i * 0.11, (s > 0 ? 12 : 168) * RAD); outer.add(slat(), DARK, p[0], p[1], p[2], { z: s * 0.1 }); }
  }
  outer.ball('cowl', 0.24, 0, -1.06, -3.1, [1, 0.62, 1.9]);

  // Wing.
  const round = roundTip(0.8), spec = { chord: (t: number) => 2.18 * (1 - 0.16 * t) * round(t), hinge: 0.24, at: 0.76, rise: 0.045 }, ts = [...steps(0, 0.8, 8).slice(0, -1), ...toTip(0.8, 9)];
  for (const [side, moving] of [[-1, left], [1, right]] as const) {
    const f = wingFoil(side, 0, 1.84, 7, spec);
    hinged(outer, moving, 'wing', f, ts, 0.5, 0.88, 0.76);
    for (const z of [-0.95, 0.12]) outer.strut('wingPlain', [side * 0.96, -0.62, -0.42], [side * 3.75, 1.93, z], 0.28, 0.1);
    outer.ball('wingPlain', 0.13, side * 0.98, -0.62, -0.42, [0.6, 0.8, 1.6]);
    outer.ball(STEEL, 0.09, side * 0.9, 2.08, -0.5, [1, 0.24, 1]);
  }
  outer.rod(STEEL, [-4.6, 1.93, -1.2], [-4.6, 1.93, -1.72], 0.02, 6).pipe('wingPlain', [[0, 1.9, -1.35], [0, 1.99, -1.0], [0, 1.99, 0], [0, 1.88, 0.75]], 0.05, 8);

  // Floats and what carries them.
  for (const s of [-1, 1]) {
    twinFloat(outer, { x: s * 1.62, y: -2.42, z0: -4.75, step: 0.55, z1: 3.35, w: 0.54, h: 0.55 });
    outer.strut(CREAM, [s * 0.72, -0.86, -2.0], [s * 1.55, -2.03, -2.35], 0.24, 0.09).strut(CREAM, [s * 0.72, -0.9, 0.55], [s * 1.55, -2.03, 0.5], 0.24, 0.09).strut(CREAM, [s * 0.74, -0.86, -1.9], [s * 1.55, -2.03, 0.38], 0.16, 0.07);
    outer.rod(WIRE, [s * 1.5, -2.05, -2.3], [-s * 0.72, -0.88, -2.02], 0.014, 5).rod(WIRE, [s * 1.5, -2.05, 0.5], [-s * 0.72, -0.92, 0.55], 0.014, 5);
  }
  outer.strut(CREAM, [-1.6, -2.14, -2.35], [1.6, -2.14, -2.35], 0.18, 0.08).strut(CREAM, [-1.6, -2.14, 0.5], [1.6, -2.14, 0.5], 0.18, 0.08);

  // Tail.
  const tip = roundTip(0.62), tail = { chord: (t: number) => 1.42 * (1 - 0.18 * t) * tip(t), hinge: 5.0, at: 0.58, rise: 0, thick: () => 0.1, camber: 0 }, tt = [...steps(0, 0.62, 4).slice(0, -1), ...toTip(0.62, 8)];
  for (const s of [-1, 1]) {
    hinged(outer, elevator, 'tail', wingFoil(s, 0, 0.58, 2.6, tail), tt, 0.13, 1, 0.58);
    outer.strut('body', [s * 0.24, 0.12, 4.55], [s * 1.35, 0.52, 4.6], 0.14, 0.05);
  }
  const fin = finFoil(0.72, 2.15, { chord: t => 1.72 * (1 - 0.3 * t) * roundTip(0.66)(t), hinge: t => 5.05 + 0.1 * t, at: 0.6 });
  hinged(outer, rudder, 'fin', fin, tt, 0.05, 1, 0.6);
  for (const g of foil(finFoil(0.7, 0.62, { chord: t => 1.9 * (1 - t) ** 1.5 + 0.1, hinge: t => 4.6 + 0.12 * t, at: 1, thick: 0.05 }), steps(0, 1, 8), 0, 1)) outer.add(g, 'body');
  outer.rod(IRON, [0, 2.0, -0.2], [0, 2.42, -0.12], 0.022, 6).rod(WIRE, [0, 2.4, -0.12], [0, 2.82, 4.75], 0.011, 4);

  const tips: [Point, Point] = [[-6.98, 2.15, -0.15], [6.98, 2.15, -0.15]];
  const l = wingFoil(-1, 0, 1.84, 7, spec), r = wingFoil(1, 0, 1.84, 7, spec);
  lamps(outer, l, r, [0, 2.92, 4.9]);
  return {
    outer: outer.build(), near: near.build(), glass: glass.build(), screen: screen.build(),
    ailerons: [{ geometry: left.build(), hinge: hingeOf(l, 0.5, 0.8, 0.76) }, { geometry: right.build(), hinge: hingeOf(r, 0.5, 0.8, 0.76) }],
    elevator: { geometry: elevator.build(), hinge: hingeOf(wingFoil(1, 0, 0.58, 2.6, tail), 0.1, 0.5, 0.58) }, rudder: { geometry: rudder.build(), hinge: hingeOf(fin, 0.05, 0.6, 0.6) },
    prop: { at: [0, 0, -4.12], radius: 1.8, spinner: [0.27, 0.28] },
    plan: { hull: [-4.05, 5.75], span: 7, tailSpan: 2.6, wing: [-1.42, 2.18], markHull: [2.1, 0.5, 0.6], markWing: [2.95, -0.5, 1.0], eaves: [[1.84, -1.42, 0.72, 6.9], [0, 0, 0, 0]], dihedral: 0.045 },
    tips, eye: EYE, seat: { half: 0.92, edge: -0.4, deck: { z: -2.0, w: 0.98, y: 0, top: 1.0 }, panel: 'metal', wheel: false }, keel: -3.0, beam: 1.62, waterline: -2.5,
  };
}

const slat = () => lathe([[-0.03, 0], [-0.03, 0.16], [0.03, 0.16], [0.03, 0]], 4, true)[1]!.clone().scale(0.12, 1, 1);
