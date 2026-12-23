import type { BufferGeometry } from 'three';
import type { Landmark } from './landmark.ts';
import { loft, oval, random, slab, spread, stairs, Stage } from './parts.ts';

const SOAP = '#f6ead0', FOLD = '#d9c9b8', STONE = '#c9ad86', PALE = '#efdcb2', ROCK = '#9c8a7d', DARK = '#554c70';

/** The figure, twice life size: 30 units from the hem to the crown. */
function figure(m: Stage): void {
  m.add(loft([[0, 3, 2.5], [0.5, 2.9, 2.4], [8, 2.75, 2.2], [15, 2.8, 2.1], [19, 3.3, 2.1], [22, 3.9, 2.1], [24.2, 3.3, 1.9], [25.4, 1.5, 1.3], [26, 1.1, 1.1]], 40, { power: 2.4, ripple: (a, t) => 1 + 0.06 * (1 - t) * Math.cos(10 * a) }), SOAP);
  // The fold of the mantle that falls from the left arm across to the right hip.
  for (const [x, y, w, h, lean] of [[-1.2, 6, 0.9, 14, 0.12], [0.3, 4, 0.8, 13, 0.18], [1.6, 2, 0.8, 12, 0.2]] as const) m.box(FOLD, w, h, 0.9, x, y, -2.15, { z: lean });
  m.box(FOLD, 5.6, 0.9, 0.7, 0, 15, -2.05, { z: -0.35 });
  for (const s of [-1, 1]) {
    // Sleeve: deep at the shoulder, hanging wide at the wrist.
    m.at(0, 23, 0, 0, () => {
      m.add(loft([[2, 2.1, 1.7], [6, 1.75, 1.55, 0, 0], [10, 1.9, 1.5, 0.25, 0], [12, 2.1, 1.5, 0.5, 0]], 16, { ripple: a => 1 + 0.04 * Math.cos(6 * a) }).rotateZ(-Math.PI / 2 * s).scale(1, 1, 1), SOAP);
      m.add(loft([[11, 0.95, 0.75], [13, 0.8, 0.6], [14.6, 0.95, 0.45], [16, 0.45, 0.3]], 9).rotateZ(-Math.PI / 2 * s), FOLD);
      for (const x of [4.5, 7, 9.5]) m.box(FOLD, 0.45, 3.2, 3.5, s * x, -1.9, 0, { z: s * 0.18 });
    });
  }
  m.add(loft([[25.4, 0.9], [26.4, 1.25, 1.3, 0, -0.2], [27.8, 1.45, 1.55, 0, -0.2], [29.2, 1.2, 1.3], [30, 0.4, 0.5]], 14), SOAP);
  m.add(loft([[24.6, 1.7, 1, 0, 0.7], [26.5, 1.75, 1.3, 0, 0.6], [28.6, 1.6, 1.4, 0, 0.4], [30.2, 0.5, 0.5, 0, 0.3]], 12), FOLD);
  m.box(FOLD, 0.35, 1, 0.5, 0, 27.2, -1.75).box(FOLD, 1.3, 1.1, 0.7, 0, 25.6, -1.4);
}

function build(): BufferGeometry {
  const m = new Stage(), roll = random(9), plan = oval(18, 21, 27, 0.1, 6);
  m.crag(ROCK, plan, [[-46, 2.3], [-26, 1.65], [-10, 1.2], [-1.2, 1.02], [0, 0.98]], 2.4, 5);
  m.add(slab(plan.map(([x, z]) => [x * 0.96, z * 0.96] as const), 1.3), PALE, 0, -0.4, 0).add(slab(plan.map(([x, z]) => [x * 0.7, z * 0.7] as const), 1.2), STONE, 0, 0.7, 0);
  const rim = plan.map(([x, z]) => [x * 0.94, z * 0.94] as const);
  rim.forEach((a, i) => { m.wall(PALE, a, rim[(i + 1) % rim.length]!, 0.8, 1.2, 0.6); m.box(SOAP, 1, 1.8, 1, a[0], 0.7, a[1]); });
  stairs(m, PALE, 8, 6, 16, 14, 0, -5.4, -42);
  m.box(STONE, 10, 1.2, 9, 0, 0.2, -23).box(STONE, 9, 14, 12, 0, -19, -36);
  m.box(DARK, 9.4, 7.4, 8.4, 0, 1.6, 0).box(STONE, 10.4, 1.6, 9.4, 0, 1.8, 0).box(PALE, 10.8, 0.9, 9.8, 0, 9, 0).box(STONE, 8.4, 1.2, 7.4, 0, 9.9, 0);
  m.lit(() => { for (const y of [0, Math.PI]) m.pane('#ffd890', 2.4, 4, 0, 3.4, y ? -4.2 : 4.2, y, 'round'); });
  for (const x of spread(4, 8)) for (const z of [-4.35, 4.35]) m.box(PALE, 0.9, 6.4, 0.5, x, 3, z);
  m.lit(() => m.at(0, 11, 0, 0, () => figure(m)), 0.4);
  for (let i = 0; i < 60; i++) { const a = roll() * 6.28, k = roll(), r = 24 + k * 24; if (Math.abs(Math.sin(a) + 1) > 0.05) m.tree(Math.cos(a) * r * 0.85, -4 - k * 27, Math.sin(a) * r, 2.2 + roll() * 2, i % 3 ? '#4f8f55' : '#6fa552'); }
  return m.build();
}

export default { name: 'Christ the Redeemer', place: 'Rio de Janeiro', lat: -22.9519, lon: -43.2122, turn: 85, keep: 40, lift: 1, build } satisfies Landmark;
