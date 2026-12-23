import { hingeOf, foil, hullSheet, Kit, lathe, roundTip, sheet, steps, toTip, track, type Hull, type Point } from './parts.ts';
import { cutDeck, DARK, finFoil, grid, hinged, IRON, lamps, pilot, planing, radial, RUST, STEEL, WIRE, windscreen, wingFoil, type Airframe } from './parts-details.ts';

const EYE: Point = [0, 1.2, -2.42], OPEN: [number, number] = [-3.1, -1.98], CUT: [number, number] = [-3.5, -1.7];
const HULL: Hull = {
  w: track([[-5.1, 0.07], [-4.75, 0.34], [-3.9, 0.7], [-2.4, 0.92], [0.3, 0.94], [2.2, 0.58], [4.4, 0.22], [5.6, 0.09]]),
  y: track([[-5.1, 0.3], [-4.4, 0.0], [-3.2, -0.25], [-1.6, -0.34], [0.4, -0.34], [2.6, 0.04], [5.6, 0.85]]),
  top: track([[-5.1, 0.12], [-4.6, 0.42], [-3.4, 0.86], [-2.4, 0.99], [0.2, 1.02], [2.2, 0.8], [4.4, 0.46], [5.6, 0.3]]),
  bottom: track([[-5.1, 0.12], [-4.5, 0.4], [-3.2, 0.62], [0.35, 0.6], [2.6, 0.44], [5.6, 0.16]]),
  over: track([[-5.1, 2], [-3.4, 2.5], [0, 2.9], [5.6, 2.2]]), under: track([[-5.1, 1.4], [-3, 1.24], [5.6, 1.3]]),
};

/** A little flying boat: the hull is the float, and the engine rides over the wing, out of the spray. */
export function pelican(): Airframe {
  const outer = new Kit(), near = new Kit(), screen = new Kit(), left = new Kit(), right = new Kit(), elevator = new Kit(), rudder = new Kit();
  const deck = steps(0, Math.PI, 26);
  planing(outer, HULL, -5.1, 0.35, 5.6, 0.2, 0, 'float', 0.045, false);
  outer.add(hullSheet(HULL, [-5.1, -5.05, -4.98, -4.88, ...grid(-4.75, CUT[0], 0.16)], deck), 'hull').add(hullSheet(HULL, grid(CUT[1], 5.6, 0.24), deck), 'hull');
  near.add(hullSheet(HULL, [CUT[0], -3.3, OPEN[0]], deck), 'hull').add(hullSheet(HULL, [OPEN[1], -1.84, CUT[1]], deck), 'hull');
  cutDeck(near, HULL, 'hull', ...OPEN, 0.86);
  near.ball('#a5573a', 0.42, 0, 0.42, -1.98, [1, 1.05, 0.26]).ball('#4a3a4c', 0.8, 0, -0.1, -2.45, [1, 0.3, 0.9]);
  pilot(near, EYE, 0.95);
  windscreen(outer, screen, 0.56, -3.86, 0.55, 0.74, 0.3);

  // Bow: a hatch, a cleat, a rope along the gunwale and a lamp.
  outer.hoop(STEEL, 0.2, 0.022, 0, 0.33, -4.36, { x: Math.PI / 2 - 0.5 }, 22).ball('accent', 0.19, 0, 0.315, -4.36, [1, 0.3, 1], { x: -0.5 });
  outer.rod(IRON, [0, 0.22, -4.75], [0, 0.4, -4.8], 0.024, 6).rod(IRON, [-0.11, 0.4, -4.8], [0.11, 0.4, -4.8], 0.024, 6);
  // Portholes behind the cockpit.
  for (const s of [-1, 1]) for (const z of [-0.32, 0.1]) { const at: Point = [s * 0.925, 0.16, z]; outer.ball('#3c7685', 0.14, ...at, [0.18, 1, 1], undefined, 14).hoop('accent', 0.145, 0.03, s * 0.94, 0.16, z, { y: Math.PI / 2 }, 18); }

  // Wing over the hull on a pylon, tip floats under it.
  const round = roundTip(0.76), spec = { chord: (t: number) => 2.05 * (1 - 0.22 * t) * round(t), hinge: 0.62, at: 0.76, rise: 0.03, thick: () => 0.14 }, ts = [...steps(0, 0.76, 8).slice(0, -1), ...toTip(0.76, 9)], WING = 1.5;
  outer.add(sheet((u, t) => { const a = u * Math.PI * 2, w = 0.34 - 0.12 * Math.sin(t * Math.PI), c = Math.cos(a); return [Math.sin(a) * w * (1 - 0.35 * c), 0.5 + t * 0.98, -0.04 + c * (1.05 - 0.27 * t)]; }, steps(0, 1, 28), steps(0, 1, 6)), 'body');
  for (const [s, moving] of [[-1, left], [1, right]] as const) {
    hinged(outer, moving, 'wing', wingFoil(s, 0, WING, 7.1, spec), ts, 0.5, 0.88, 0.76);
    for (const z of [-0.85, 0.35]) outer.strut('wingPlain', [s * 0.9, -0.16, z + 0.15], [s * 2.9, WING + 0.05, z], 0.24, 0.09);
    const X = s * 5.15, pod: Hull = {
      w: track([[-1.45, 0.03], [-1.2, 0.17], [-0.4, 0.27], [0.4, 0.2], [1.05, 0.03]]), y: () => -0.42,
      top: track([[-1.45, 0.05], [-1.1, 0.19], [-0.3, 0.25], [1.05, 0.05]]), bottom: track([[-1.45, 0.02], [-1.0, 0.2], [-0.1, 0.25], [1.05, 0.03]]), over: () => 2.3, under: () => 1.4,
    };
    planing(outer, pod, -1.45, 0, 1.05, 0.05, X, 'float', 0.022);
    for (const z of [-0.8, 0.2]) outer.strut('wingPlain', [X, -0.2, z * 0.75], [X, WING + 0.13, z], 0.16, 0.06);
    outer.rod(WIRE, [X, -0.18, -0.2], [s * 4.1, WING + 0.1, -0.2], 0.012, 4).rod(WIRE, [X, -0.18, -0.2], [s * 6.1, WING + 0.18, -0.2], 0.012, 4);
  }

  // Engine: a nacelle, its ring, and the N of struts that carries it.
  const Y = 3.02, FRONT = -1.45;
  for (const g of lathe([[-0.98, 0.42], [-0.5, 0.47], [0.2, 0.44], [0.9, 0.26], [1.35, 0.08], [1.45, 0]], 28, false, 4)) outer.add(g, 'body', 0, Y);
  for (const g of lathe([[-1.0, 0.64], [-1.4, 0.625]], 32, true)) outer.add(g, DARK, 0, Y);
  for (const g of lathe([[-1.4, 0.625], [-1.5, 0.66], [-1.46, 0.75], [-1.25, 0.815], [-0.95, 0.8], [-0.78, 0.735]], 40, false, 3)) outer.add(g, 'accent', 0, Y);
  for (const g of lathe([[-0.78, 0.735], [-1.0, 0.64]], 32, true)) outer.add(g, DARK, 0, Y);
  radial(outer, 0, Y, -1.08, 0.64, 7);
  for (const s of [-1, 1]) {
    outer.strut('wingPlain', [s * 0.62, WING + 0.16, -0.6], [s * 0.3, Y - 0.32, -0.55], 0.2, 0.08).strut('wingPlain', [s * 0.62, WING + 0.14, 0.35], [s * 0.26, Y - 0.3, 0.3], 0.18, 0.07).strut('wingPlain', [s * 0.62, WING + 0.16, -0.5], [s * 0.26, Y - 0.32, 0.22], 0.13, 0.055);
    outer.pipe(RUST, [[s * 0.4, Y + 0.32, -0.82], [s * 0.5, Y + 0.4, -0.6], [s * 0.52, Y + 0.41, -0.2], [s * 0.5, Y + 0.4, 0.3]], 0.06, 9).pipe(DARK, [[s * 0.5, Y + 0.4, 0.29], [s * 0.5, Y + 0.4, 0.31]], 0.047, 9);
  }
  outer.ball(STEEL, 0.08, 0, Y + 0.45, 0.1, [1, 0.5, 1], undefined, 10);

  // Tail: the fin grows out of the hull and carries the tailplane clear of the water.
  const tip = roundTip(0.6), tail = { chord: (t: number) => 1.34 * (1 - 0.12 * t) * tip(t), hinge: 5.12, at: 0.58, rise: 0.02, thick: () => 0.1, camber: 0 }, tt = [...steps(0, 0.6, 4).slice(0, -1), ...toTip(0.6, 8)], TAIL = 1.86;
  for (const s of [-1, 1]) {
    hinged(outer, elevator, 'tail', wingFoil(s, 0, TAIL, 2.5, tail), tt, 0.17, 1, 0.58);
    outer.strut('body', [s * 0.2, 0.86, 4.7], [s * 1.25, TAIL - 0.02, 4.78], 0.13, 0.05);
  }
  const fin = finFoil(0.92, 2.25, { chord: t => (1.95 - 0.7 * t) * roundTip(0.68)(t), hinge: t => 5.3 + 0.12 * t, at: 0.62, thick: 0.1 });
  hinged(outer, rudder, 'fin', fin, tt, 0.13, 1, 0.62);
  for (const g of foil(finFoil(0.72, 0.75, { chord: t => 1.9 * (1 - t) ** 1.5 + 0.08, hinge: t => 4.55 + 0.16 * t, at: 1, thick: 0.07 }), steps(0, 1, 8), 0, 1)) outer.add(g, 'body');
  outer.rod(WIRE, [0, Y + 0.46, 0.5], [0, 3.1, 5.0], 0.011, 4);
  outer.strut('accent', [0, 0.88, 5.66], [0, 0.36, 5.72], 0.26, 0.05);

  const l = wingFoil(-1, 0, WING, 7.1, spec), r = wingFoil(1, 0, WING, 7.1, spec);
  lamps(outer, l, r, [0, 3.2, 5.1]);
  return {
    outer: outer.build(), near: near.build(), screen: screen.build(),
    ailerons: [{ geometry: left.build(), hinge: hingeOf(l, 0.5, 0.76, 0.76) }, { geometry: right.build(), hinge: hingeOf(r, 0.5, 0.76, 0.76) }],
    elevator: { geometry: elevator.build(), hinge: hingeOf(wingFoil(1, 0, TAIL, 2.5, { ...tail, rise: 0 }), 0.1, 0.5, 0.58) }, rudder: { geometry: rudder.build(), hinge: hingeOf(fin, 0.13, 0.6, 0.62) },
    prop: { at: [0, Y, FRONT - 0.2], radius: 1.32, spinner: [0.23, 0.24] },
    plan: { hull: [-5.1, 5.6], span: 7.1, tailSpan: 2.5, wing: [-0.94, 2.05], markHull: [1.6, 0.26, 0.5], markWing: [2.95, -0.1, 0.95], eaves: [[WING, -0.94, 1.1, 7], [0, 0, 0, 0]], dihedral: 0.03 },
    tips: [[-7.08, 1.73, 0.15], [7.08, 1.73, 0.15]], eye: EYE, seat: { half: 0.8, edge: -0.4, deck: { z: -3.72, w: 0.77, y: -0.17, top: 0.76 }, panel: 'turned', wheel: true }, keel: -0.97, beam: 0, waterline: -0.62,
  };
}
