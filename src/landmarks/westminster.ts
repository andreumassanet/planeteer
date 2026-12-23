import type { BufferGeometry } from 'three';
import type { Landmark } from './landmark.ts';
import { around, spread, Stage } from './parts.ts';

const STONE = '#ecc182', PALE = '#fbe0ab', DARK = '#c48f5e', GLASS = '#3b4a70', SLATE = '#a3a39c', GOLD = '#f2b63f', LAWN = '#8fb35c', QUAY = '#d9b98a';
const PI = Math.PI;

/** A range of Perpendicular front facing +x: ribs with pinnacles, tall windows in rows between. */
function front(m: Stage, x: number, from: number, to: number, h: number, yaw = PI / 2): void {
  const long = to - from, n = Math.round(long / 4), pitch = long / n;
  m.at(x, 0, (from + to) / 2, yaw - PI / 2, () => {
    for (let i = 0; i <= n; i++) { const z = -long / 2 + i * pitch; m.box(PALE, 0.9, h + 1.2, 0.8, 0.35, 0, z).spire(PALE, 0.62, 2.6, 0.35, h + 1.2, z, 4); }
    for (let i = 0; i < n; i++) for (let row = 0; row < 2; row++) m.window(GLASS, pitch * 0.52, h * 0.32, 0, h * (0.1 + row * 0.43), -long / 2 + (i + 0.5) * pitch, PI / 2, row ? 'pointed' : 'flat');
    m.box(DARK, 0.6, 0.6, long, 0.12, h * 0.46, 0).box(PALE, 0.7, 0.8, long, 0.15, h - 0.6, 0);
  });
}
/** An octagonal corner turret with its cap. */
const turret = (m: Stage, x: number, z: number, y: number, h: number, r: number): void => {
  m.post(PALE, r, r, h, x, y, z, 8).post(STONE, r * 1.25, r * 1.25, r * 0.6, x, y + h, z, 8).spire(SLATE, r * 1.1, r * 3, x, y + h + r * 0.6, z, 8);
};

function clock(m: Stage): void {
  m.box(STONE, 7, 33, 7, 0, 0, 0).box(DARK, 7.8, 1, 7.8, 0, 9, 0).box(PALE, 7.7, 0.8, 7.7, 0, 20, 0);
  for (let k = 0; k < 4; k++) m.at(0, 0, 0, (k * PI) / 2, () => {
    for (const x of [-3.3, -1.1, 1.1, 3.3]) m.box(PALE, 0.7, 33, 0.7, x, 0, 3.6);
    for (const x of [-2.2, 0, 2.2]) for (const y of [2, 11, 15.5, 22, 27]) m.window(GLASS, 0.7, 3, x, y, 3.5, 0, 'pointed');
    m.box(GOLD, 8, 0.6, 0.6, 0, 33.6, 4.15).box(GOLD, 8, 0.6, 0.6, 0, 41, 4.15);
    m.post(GOLD, 3.6, 3.6, 0.5, 0, 37.6, 4.2, 24, { x: PI / 2 });
    m.lit(() => m.post('#fff6dc', 3.1, 3.1, 0.5, 0, 37.6, 4.4, 24, { x: PI / 2 }), 1);
    m.box('#33405f', 0.42, 2.7, 0.25, 0, 37.6, 5, { z: -0.5 }).box('#33405f', 0.5, 1.9, 0.25, 0, 37.6, 5, { z: 1.9 });
    m.lit(() => m.arcade(PALE, 5, 1.6, 4, 0.95, 3.2, 0.6, 0, 42.4, 4, 0, 'pointed', 4), 0.35);
    m.pane(GOLD, 1.6, 2.4, 0, 48.6, 2.8, 0, 'pointed', 1.2);
    m.spire(GOLD, 0.6, 3.4, 3.9, 46.4, 3.9, 4);
  });
  m.box(PALE, 8.6, 8.8, 8.6, 0, 33, 0).box(PALE, 9.2, 0.8, 9.2, 0, 41.7, 0).box(GLASS, 6, 4, 6, 0, 42.4, 0).box(PALE, 8.8, 0.7, 8.8, 0, 46, 0);
  m.taper(SLATE, 8, 8, 4, 4, 6.4, 0, 46.7, 0).box(GOLD, 4.6, 0.5, 4.6, 0, 53, 0).box(GLASS, 2.6, 2.4, 2.6, 0, 53.4, 0);
  for (const a of around(4, PI / 4)) m.box(GOLD, 0.5, 2.4, 0.5, Math.cos(a) * 2.5, 53.4, Math.sin(a) * 2.5);
  m.box(GOLD, 4.4, 0.4, 4.4, 0, 55.8, 0).taper(SLATE, 4, 4, 0.2, 0.2, 7, 0, 56.2, 0).ball(GOLD, 0.6, 0, 63.4, 0).post(GOLD, 0.15, 0.1, 2.4, 0, 63.6, 0, 4);
}
function victoria(m: Stage): void {
  m.box(STONE, 12, 40, 12);
  for (let k = 0; k < 4; k++) m.at(0, 0, 0, (k * PI) / 2, () => {
    m.pane(PALE, 6.6, 10, 0, 0, 6, 0, 'pointed', 0.4).window(GLASS, 5.2, 9, 0, 0, 6.15, 0, 'pointed');
    for (const x of [-3, 0, 3]) m.window(GLASS, 1.7, 8, x, 13.5, 6, 0, 'pointed', PALE).window(GLASS, 1.7, 9, x, 26, 6, 0, 'pointed', PALE);
    for (const y of [11.4, 23.4, 37.4]) m.box(PALE, 12, 0.9, 0.7, 0, y, 6.1);
    for (const x of spread(6, 8)) m.box(PALE, 0.8, 1.6, 0.6, x, 40, 5.8);
    turret(m, 5.9, 5.9, 0, 43, 1.5);
  });
  m.taper(SLATE, 9, 9, 3, 3, 3.4, 0, 40, 0).post(PALE, 0.35, 0.2, 12, 0, 43, 0, 6).box('#d8492f', 4, 2.2, 0.2, 2.1, 52, 0);
}

function build(): BufferGeometry {
  const m = new Stage();
  m.box(QUAY, 62, 11, 146, 1, -10.4, 0).box(LAWN, 14, 0.5, 34, -21, 0.4, -46).box(LAWN, 9, 0.5, 26, -24, 0.4, 20);
  // The river range, its end pavilions and the terrace on the water.
  m.box(STONE, 13, 13, 118, 20, 0, 0).hip(SLATE, 118, 4.5, 11.6, 112, 20, 13, 0, { y: PI / 2 });
  front(m, 26.5, -46, 46, 13);
  for (const s of [-1, 1]) {
    m.box(STONE, 15, 17, 14, 20.4, 0, s * 53).hip(SLATE, 14, 6, 13, 7, 20.4, 17, s * 53, { y: PI / 2 });
    front(m, 27.9, s * 53 - 6, s * 53 + 6, 17);
    for (const x of [13.6, 27.4]) for (const z of [46.6, 59.4]) turret(m, x, s * z, 0, 19.5, 1.2);
    m.box(STONE, 9, 16.6, 9, 21, 0, s * 13).hip(SLATE, 9, 5, 9, 3, 21, 16.6, s * 13); for (const z of [8.6, 17.4]) turret(m, 26.4, s * z, 0, 18.4, 0.9);
  }
  m.box(PALE, 5, 1, 118, 29.4, 0.6, 0).box(PALE, 0.7, 1.4, 118, 31.6, 1, 0);
  for (const z of spread(14, 110)) m.lit(() => m.ball('#ffe9b8', 0.45, 31.6, 3.2, z)).box(DARK, 0.25, 1.2, 0.25, 31.6, 2.2, z);
  // Courts: a spine down the middle, ranges across.
  m.box(STONE, 13, 15, 96, -1, 0, 3).hip(SLATE, 96, 5, 13.6, 90, -1, 15, 3, { y: PI / 2 });
  for (const z of [-52, -31, -14, 14, 31, 50]) m.box(STONE, 34, 12, 7, 4, 0, z).gable(SLATE, 34, 3.8, 7.8, 4, 12, z);
  front(m, -7.5, 4, 48, 15, -PI / 2);
  for (const z of spread(6, 80)) m.post(PALE, 0.9, 0.8, 7, -1, 18, z + 3, 8).spire(SLATE, 1.1, 3, -1, 25, z + 3, 8);
  // Westminster Hall under its great roof.
  m.box(DARK, 15, 12, 38, -15, 0, -21).gable(SLATE, 39, 12, 17, -15, 12, -21, { y: PI / 2 });
  m.box(STONE, 15, 14, 1.4, -15, 0, -40.6).pane(STONE, 14, 25, -15, 0, -40, PI, 'pointed', 1.4).window(GLASS, 5.6, 11, -15, 7, -41.3, PI, 'pointed', PALE);
  for (const s of [-1, 1]) turret(m, -15 + s * 8, -40.6, 0, 19, 1.6);
  for (const z of spread(7, 34)) m.box(PALE, 2.6, 9.5, 1, -23.2, 0, z - 21).window(GLASS, 2, 5, -22.5, 5.4, z - 18.2, -PI / 2, 'pointed');
  // The central lantern.
  m.post(STONE, 6.6, 6.2, 24, -1, 0, 0, 8).post(PALE, 6.6, 6.6, 1, -1, 23.6, 0, 8).post(STONE, 4.6, 4, 8, -1, 24.6, 0, 8).spire(PALE, 4, 17, -1, 32.6, 0, 8);
  for (const a of around(8, PI / 8)) m.window(GLASS, 2, 5.6, -1 + Math.cos(a) * 4.05, 25.6, Math.sin(a) * 4.05, PI / 2 - a, 'pointed').spire(PALE, 0.8, 7, -1 + Math.cos(a + PI / 8) * 5.8, 24.6, Math.sin(a + PI / 8) * 5.8, 4);
  m.at(2, 0, -61, 0, () => clock(m)); m.at(-13, 0, 55, 0, () => victoria(m));
  m.box(STONE, 14, 12, 8, 10, 0, -58).hip(SLATE, 14, 4, 8, 10, 10, 12, -58);
  for (const z of [-60, -53, -34, 12, 20, 28]) m.tree(-25, 0.7, z, 2.7);
  return m.build();
}

export default { name: 'Palace of Westminster', place: 'London', lat: 51.4995, lon: -0.1249, turn: 8, keep: 78, lift: 1.5, build } satisfies Landmark;
