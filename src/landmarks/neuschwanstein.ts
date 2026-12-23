import type { BufferGeometry } from 'three';
import type { Landmark } from './landmark.ts';
import { around, oval, spread, Stage } from './parts.ts';

const LIME = '#fdf0d2', SHADE = '#ecd3a4', TRIM = '#d9b98e', ROOF = '#7f98a6', GLASS = '#46507a', BRICK = '#dd7350', GOLD = '#f3b53c', ROCK = '#c9b098';
const PI = Math.PI;

/** A round tower: shaft, corbelled gallery, windows, a tall cap. */
function round(m: Stage, x: number, z: number, r: number, y: number, h: number, cap: number, colour = LIME): void {
  m.at(x, y, z, 0, () => {
    m.post(colour, r, r, h, 0, 0, 0, 16).post(colour, r, r * 1.25, r * 0.5, 0, h, 0, 16).post(TRIM, r * 1.28, r * 1.28, 0.4, 0, h + r * 0.5, 0, 16);
    m.post(colour, r * 1.2, r * 1.2, r * 0.9, 0, h + r * 0.5 + 0.3, 0, 16).spire(ROOF, r * 1.42, cap, 0, h + r * 1.4 + 0.3, 0, 16).post(GOLD, 0.12, 0.06, 1.6, 0, h + r * 1.4 + cap, 0, 4);
    for (const a of around(8)) m.window(GLASS, r * 0.34, r * 0.55, Math.cos(a) * r * 1.19, h + r * 0.6 + 0.4, Math.sin(a) * r * 1.19, PI / 2 - a, 'round');
    for (let k = 0; k * 4.4 + 3 < h; k++) for (const o of [0, PI]) { const a = k * 0.9 + o; m.window(GLASS, 0.6, 1.5, Math.cos(a) * r, h - 3 - k * 4.4, Math.sin(a) * r, PI / 2 - a, 'round'); }
  });
}
/** A gabled block along x with rows of paired round windows. */
function block(m: Stage, x0: number, x1: number, z: number, d: number, y: number, h: number, roof: number, rows: number, colour = LIME): void {
  const w = x1 - x0, x = (x0 + x1) / 2, n = Math.max(2, Math.round(w / 3.4));
  m.box(colour, w, h, d, x, y, z).hip(ROOF, w - 1.2, roof, d + 0.9, w - 1.2, x, y + h, z).box(TRIM, w + 0.3, 0.5, d + 0.4, x, y + h - 0.6, z);
  for (const s of [-1, 1]) for (let r = 0; r < rows; r++) for (const u of spread(n, w - 3.4)) for (const e of [-0.55, 0.55]) m.window(GLASS, 0.8, (h / rows) * 0.48, x + u + e, y + (h * (r + 0.28)) / rows, z + (s * d) / 2, s > 0 ? 0 : PI, 'round');
  for (const s of [-1, 1]) m.gable(colour, 0.9, roof + 0.7, d + 0.2, x + s * (w / 2 - 0.35), y + h, z);
}

function build(): BufferGeometry {
  const m = new Stage();
  const plan = oval(24, 48, 17, 0.1, 7);
  m.crag(ROCK, plan, [[-46, 2], [-34, 1.75], [-22, 1.4], [-10, 1.34], [0, 1.12], [5, 1.02], [9, 1.02], [12, 0.94]], 4.4, 12);
  m.at(0, 11.5, 0, 0, () => {
    m.box(SHADE, 80, 8, 20, 0, -7, 0);
    // The Palas: five storeys, its gable and balconies to the west.
    block(m, -39, -9, 0.5, 14, 0, 24, 9.5, 5);
    m.at(-39, 0, 0.5, -PI / 2, () => {
      for (let r = 0; r < 5; r++) for (const x of [-4.2, 0, 4.2]) for (const e of [-0.6, 0.6]) m.window(GLASS, 0.85, 2.3, x + e, 1.4 + r * 4.8, 0, 0, 'round');
      for (const y of [10, 14.8]) { m.box(TRIM, 7, 0.6, 2.4, 0, y, 1.1).box(LIME, 7, 1, 0.3, 0, y + 0.6, 2.2); m.arcade(LIME, 4, 1.7, 3.6, 1.15, 3.1, 0.35, 0, y + 0.8, 2.3); }
      m.hip(ROOF, 7.4, 1.3, 2.6, 6, 0, 19.2, 1.1).window(GLASS, 1.6, 2.6, 0, 26, 0.2, 0, 'round', TRIM); m.post(GOLD, 0.3, 0.2, 2.8, 0, 34, -0.3, 5);
    });
    for (const z of [-6.6, 7.6]) round(m, -38.6, z, 1.7, 0, 25, 8);
    for (const s of [-1, 1]) for (const x of [-32, -24, -16]) m.box(LIME, 2.6, 3.4, 2.6, x, 23, 0.5 + s * 5.4).hip(ROOF, 3, 3.2, 3, 0, x, 26.4, 0.5 + s * 5.4).window(GLASS, 1, 1.8, x, 24.2, 0.5 + s * 6.7, s > 0 ? 0 : PI, 'round');
    for (const x of [-28, -20]) m.box(TRIM, 1.2, 4, 1.2, x, 31, 1);
    // The tall stair tower on the north, its lesser twin on the court.
    m.post(LIME, 4, 4, 4, -9.5, 0, -8, 8); round(m, -9.5, -8, 2.9, 0, 39, 11); round(m, -7.8, -9.9, 1.15, 30, 13, 6); round(m, -8, 8, 1.9, 0, 27, 8);
    // Knights' house and square tower to the north, the bower to the south.
    block(m, -8, 15, -5.4, 7.4, 0, 14.5, 5, 3); block(m, -7, 11, 6.4, 7.6, 0, 13, 5, 3, SHADE);
    round(m, 11.4, 9.4, 1.8, 0, 13, 6); m.box(TRIM, 24, 1, 6, 3, 0.6, 0.5);
    m.box(LIME, 7.4, 25, 7.4, 18, 0, -5.4).box(TRIM, 8.4, 0.6, 8.4, 18, 24.6, -5.4).box(LIME, 8.4, 2.4, 8.4, 18, 25, -5.4); round(m, 18, -5.4, 2.1, 26, 5, 6);
    for (const [ax, az, bx, bz] of [[14, -9.4, 22, -9.4], [14, -1.4, 22, -1.4], [14, -9.4, 14, -1.4], [22, -9.4, 22, -1.4]] as const) m.merlons(LIME, [ax, az], [bx, bz], 27.4, 1, 1.1, 0.7);
    for (const k of [0, 1, 2, 3]) m.at(18, 0, -5.4, (k * PI) / 2, () => { for (const y of [5, 11, 17]) for (const e of [-0.7, 0.7]) m.window(GLASS, 0.9, 2.2, e, y, 3.7, 0, 'round'); for (const x of spread(3, 5)) m.window(GLASS, 0.9, 1.3, x, 25.4, 4.2, 0, 'round'); });
    m.box(SHADE, 14, 9, 1.4, 25, 0, -6.4).merlons(SHADE, [18, -6.4], [32, -6.4], 9, 0.9, 1, 1).box(SHADE, 21, 7, 1.4, 21.5, 0, 8).merlons(SHADE, [11, 8], [32, 8], 7, 0.9, 1, 1);
    // The red gatehouse at the east end.
    m.box(BRICK, 7.4, 13, 13, 35, 0, 0.6).hip(ROOF, 12.4, 5, 7.6, 12.4, 35, 13, 0.6, { y: PI / 2 });
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) m.box(SHADE, 6.8 - i * 1.8, 1.6, 0.9, 35, 13 + i * 1.45, 0.6 + s * 6.3);
    m.at(38.7, 0, 0.6, PI / 2, () => { m.pane(LIME, 5, 6.6, 0, 0, 0, 0, 'round', 0.7).window(GLASS, 3.4, 5.4, 0, 0, 0.45, 0, 'round'); for (const x of [-4, -1.4, 1.4, 4]) m.window(GLASS, 0.9, 2, x, 8.6, 0, 0, 'round', LIME); m.box(LIME, 12.6, 0.5, 0.5, 0, 7.4, 0.1); });
    for (const z of [-6.2, 7.4]) { m.post(BRICK, 2.2, 2.2, 15.6, 38, 0, z, 14).post(LIME, 2.2, 2.7, 0.9, 38, 15.6, z, 14).post(LIME, 2.7, 2.7, 1.2, 38, 16.5, z, 14); for (const a of around(8)) m.box(LIME, 1, 1.1, 0.6, 38 + Math.cos(a) * 2.4, 17.7, z + Math.sin(a) * 2.4, { y: PI / 2 - a }); m.spire(ROOF, 2, 4, 38, 17.6, z, 14); }
  });
  // Firs on the ledges of the north face.
  for (let i = 0; i < 34; i++) { const x = -46 + i * 2.7 + (i % 3), low = i % 2; m.fir(x, low ? -33 : -21, -(low ? 29 : 23.5) * Math.sqrt(Math.max(0.1, 1 - (x / 84) ** 2)), 8 + (i % 4) * 1.6, i % 3 ? '#2f6658' : '#3f7a58'); }
  return m.build();
}

export default { name: 'Neuschwanstein', place: 'Bavaria', lat: 47.55755, lon: 10.74953, turn: 339, keep: 46, lift: 3, build } satisfies Landmark;
