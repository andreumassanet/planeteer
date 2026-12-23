import type { BufferGeometry } from 'three';
import type { Landmark } from './landmark.ts';
import { around, slab, spread, Stage, type P2 } from './parts.ts';

const MARBLE = '#fff4e2', VEIN = '#f0d5cf', SHADE = '#c9b4cc', RED = '#d9694a', BRICK = '#b84f42', GOLD = '#f6bd45', LAWN = '#8fbf5c', POOL = '#4fb0c4', PATH = '#f0c295', DARK = '#6d6492';

const onion = (r: number, h: number): P2[] => [[r * 0.9, 0], [r * 1.04, h * 0.14], [r * 1.1, h * 0.28], [r * 1.05, h * 0.43], [r * 0.88, h * 0.58], [r * 0.6, h * 0.72], [r * 0.3, h * 0.83], [r * 0.1, h * 0.92], [0, h]];
function finial(m: Stage, x: number, y: number, z: number, s: number): void { m.lathe(GOLD, [[0.5 * s, 0], [0.16 * s, 0.4 * s], [0.42 * s, 0.9 * s], [0.12 * s, 1.4 * s], [0.3 * s, 1.8 * s], [0, 3.4 * s]], x, y, z, 6); }
/** An open kiosk: eight posts under a dome. */
function kiosk(m: Stage, x: number, y: number, z: number, r: number, colour = MARBLE, roof = MARBLE): void {
  m.post(colour, r * 1.1, r * 1.1, r * 0.3, x, y, z, 8).post(DARK, r * 0.55, r * 0.55, r * 1.5, x, y + r * 0.2, z, 8);
  for (const a of around(8, 0.39)) m.box(colour, r * 0.2, r * 1.5, r * 0.2, x + Math.cos(a) * r * 0.86, y + r * 0.2, z + Math.sin(a) * r * 0.86);
  m.post(colour, r * 1.35, r * 1.15, r * 0.25, x, y + r * 1.65, z, 16).lathe(roof, onion(r * 0.92, r * 1.7), x, y + r * 1.85, z, 11); finial(m, x, y + r * 3.45, z, r * 0.32);
}

/** The tomb on its plinth, floor on y = 0. */
function tomb(m: Stage): void {
  m.box(VEIN, 48, 8, 48, 0, -4.4, 0).box(MARBLE, 48.8, 0.5, 48.8, 0, 3.4, 0);
  for (let k = 0; k < 4; k++) m.at(0, 0, 0, (k * Math.PI) / 2, () => { for (const x of spread(15, 44)) if (k !== 2 || Math.abs(x) > 4) m.pane(SHADE, 2, 2.4, x, 0.6, 24, 0, 'pointed', 0.2, 4); });
  m.box(MARBLE, 9, 3.4, 3, 0, 0, -25);
  const c = 14.4, b = 9.6, plan: P2[] = [[-b, -c], [b, -c], [c, -b], [c, b], [b, c], [-b, c], [-c, b], [-c, -b]];
  m.at(0, 3.8, 0, 0, () => {
    m.add(slab(plan, 11.6), MARBLE).add(slab(plan.map(([x, z]) => [x * 1.025, z * 1.025] as const), 0.7), VEIN, 0, 11, 0);
    for (let k = 0; k < 4; k++) m.at(0, 0, 0, (k * Math.PI) / 2, () => {
      m.box(MARBLE, 11, 15, 3, 0, 0, 13.6).box(VEIN, 11.6, 0.7, 3.4, 0, 14.6, 13.6).pane(VEIN, 9, 13.2, 0, 0.5, 15.1, 0, 'flat', 0.16).pane(SHADE, 7.2, 11.6, 0, 0.3, 15.2, 0, 'pointed', 0.2, 10);
      m.pane(DARK, 2.8, 4, 0, 0.3, 15.4, 0, 'pointed', 0.2).pane(DARK, 2.4, 2.8, 0, 5.4, 15.4, 0, 'pointed', 0.2);
      for (const s of [-1, 1]) { m.box(MARBLE, 0.8, 16.4, 0.8, s * 5.7, 0, 15).spire(GOLD, 0.35, 1.3, s * 5.7, 16.3, 15, 6); for (const y of [0.5, 6]) m.pane(VEIN, 3.5, 4.9, s * 7.75, y - 0.2, 14.4, 0, 'flat', 0.15).pane(SHADE, 2.6, 4.2, s * 7.75, y, 14.5, 0, 'pointed', 0.2, 6); }
      m.at(12, 0, 12, Math.PI / 4, () => { for (const y of [0.5, 6]) m.pane(VEIN, 4.4, 4.9, 0, y - 0.2, 0, 0, 'flat', 0.15).pane(SHADE, 3.2, 4.2, 0, y, 0.1, 0, 'pointed', 0.2, 6); });
      for (const x of [b, -b]) m.box(MARBLE, 0.6, 13.2, 0.6, x, 0, 14.4).spire(GOLD, 0.3, 1, x, 13.1, 14.4, 5);
      kiosk(m, 8.6, 11.6, 8.6, 2.5);
    });
    m.post(MARBLE, 7.6, 7.2, 5, 0, 11.6, 0, 28).post(VEIN, 7.7, 7.7, 0.8, 0, 16, 0, 28).lathe(MARBLE, onion(7.7, 13.8), 0, 16.8, 0, 32);
    m.lathe(VEIN, [[2, 0], [1.2, 0.9], [0.4, 1.8]], 0, 28.6, 0, 12); finial(m, 0, 30, 0, 1.1);
  });
  for (const x of [-22, 22]) for (const z of [-22, 22]) {
    m.post(MARBLE, 1.9, 1.35, 17, x, 3.6, z, 14); for (const [y, r] of [[8.6, 2.3], [13.8, 2.1], [19.6, 2.1]] as const) m.post(VEIN, r - 0.5, r, 0.7, x, y, z, 14);
    kiosk(m, x, 20.3, z, 1.35);
  }
}

/** The red mosque and its twin, facing the tomb. */
function flank(m: Stage): void {
  m.box(BRICK, 40, 9, 16, 0, -4.6, 0).box(RED, 36, 10, 12, 0, 1, 0).box(MARBLE, 36.6, 0.6, 12.6, 0, 10.8, 0).box(RED, 11, 14, 3, 0, 1, 5.4).box(MARBLE, 11.6, 0.6, 3.4, 0, 14.8, 5.4);
  m.pane(MARBLE, 8, 11.6, 0, 1, 6.9, 0, 'pointed', 0.2, 8).pane(BRICK, 6.8, 10.4, 0, 1, 7.1, 0, 'pointed', 0.2, 8);
  for (const s of [-1, 1]) m.pane(MARBLE, 6.2, 8, s * 11.6, 1, 6, 0, 'pointed', 0.2, 6).pane(BRICK, 5, 7, s * 11.6, 1, 6.2, 0, 'pointed', 0.2, 6);
  for (const [x, r] of [[-11.6, 3.9], [0, 4.8], [11.6, 3.9]] as const) { m.post(MARBLE, r, r, 1.8, x, 11.2, 0, 16).lathe(MARBLE, onion(r, r * 1.6), x, 12.8, 0, 20); finial(m, x, 12.6 + r * 1.55, 0, 0.6); }
  for (const x of [-18, 18]) for (const z of [-6, 6]) { m.post(RED, 1.5, 1.3, 13, x, 0, z, 8); kiosk(m, x, 12.6, z, 1.4, RED); }
}

function build(): BufferGeometry {
  const m = new Stage();
  m.box(BRICK, 152, 9, 64, 0, -8, 34).box(PATH, 151, 0.4, 63, 0, 0.8, 34);
  m.at(0, 1.2, 34, 0, () => { m.lit(() => tomb(m), 0.22); });
  m.at(-62, 1, 34, Math.PI / 2, () => flank(m)); m.at(62, 1, 34, -Math.PI / 2, () => flank(m));
  // The garden in four quarters, water down the middle and across.
  m.box(BRICK, 120, 7, 106, 0, -6.4, -50).box(PATH, 119, 0.3, 105, 0, 0.5, -50);
  for (const x of [-1, 1]) for (const z of [-1, 1]) for (const u of [-1, 1]) for (const v of [-1, 1]) m.box(LAWN, 23.4, 0.4, 21, x * (31.6 + u * 12.6), 0.6, -50 + z * (26 + v * 11.6));
  m.box(MARBLE, 7.4, 0.6, 98, 0, 0.6, -50).box(POOL, 4.8, 0.3, 96, 0, 1.05, -50).box(MARBLE, 110, 0.6, 6, 0, 0.55, -50).box(POOL, 107, 0.3, 3.6, 0, 1, -50);
  m.box(MARBLE, 15, 1.3, 15, 0, 0.6, -50, { y: Math.PI / 4 }).box(POOL, 10, 0.3, 10, 0, 1.75, -50, { y: Math.PI / 4 });
  for (const s of [-1, 1]) for (const z of spread(22, 88)) { if (Math.abs(z) > 10) m.cypress(s * 6, 0.8, -50 + z, 5.4, '#3f8a58'); }
  for (const s of [-1, 1]) for (const z of spread(8, 80)) for (const x of [24, 42]) if (Math.abs(z) > 8) m.tree(s * x, 0.9, -50 + z, 2.5, x > 30 ? '#4f9350' : '#6bab54');
  // Walls and the great gate.
  for (const s of [-1, 1]) { m.box(RED, 1.6, 6, 106, s * 59.6, 0, -50).merlons(RED, [s * 59.6, -102], [s * 59.6, 2], 6, 1, 1, 0.8).box(RED, 45, 6, 1.6, s * 37, 0, -103); for (const z of [-103, -50]) { m.post(RED, 3, 2.8, 8, s * 59.6, 0, z, 8); kiosk(m, s * 59.6, 7.8, z, 2.1, RED); } }
  m.at(0, 0, -103, 0, () => {
    m.box(RED, 26, 13, 12, 0, 0, 0).box(MARBLE, 26.6, 0.6, 12.6, 0, 12.6, 0).box(RED, 11, 17, 14, 0, 0, 0).box(MARBLE, 11.6, 0.6, 14.6, 0, 16.6, 0);
    for (const y of [0, Math.PI]) m.at(0, 0, 0, y, () => { m.pane(MARBLE, 8.6, 14.4, 0, 0, 7, 0, 'flat', 0.15).pane(BRICK, 7, 12.8, 0, 0, 7.1, 0, 'pointed', 0.2, 8).pane(DARK, 3, 5, 0, 0, 7.3, 0, 'pointed', 0.2); for (const s of [-1, 1]) for (const u of [0.6, 6.6]) m.pane(MARBLE, 3.6, 5, s * 9, u, 6, 0, 'pointed', 0.2, 6); for (const x of spread(9, 9)) m.lathe(MARBLE, [[0.5, 0], [0.4, 0.9], [0.58, 1], [0.55, 1.4], [0, 2]], x, 17, 6, 7); });
    for (const x of [-12.4, 12.4]) for (const z of [-5.4, 5.4]) { m.post(RED, 1.6, 1.5, 14, x, 0, z, 8); kiosk(m, x, 13.8, z, 1.6, RED); }
  });
  return m.build();
}

export default { name: 'Taj Mahal', place: 'Agra', lat: 27.1751, lon: 78.0421, turn: 180, keep: 122, lift: 0.5, build } satisfies Landmark;
