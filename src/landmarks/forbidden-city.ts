import type { BufferGeometry } from 'three';
import type { Landmark } from './landmark.ts';
import { around, eaves, random, spread, stairs, Stage } from './parts.ts';

const TILE = '#f0a93a', ROWS = '#ffc65c', RED = '#cf4433', DEEP = '#a5322f', BLUE = '#3f7f9c', MARBLE = '#fff0d8', SHADE = '#e0c8b4', PAVE = '#e6cfa6', DARK = '#5a2f45', WATER = '#54b0b8', LEAF = '#5c8f58';

/** A palace hall of `bays` between red columns, under one or two yellow roofs. Its floor is on y. */
function hall(m: Stage, x: number, y: number, z: number, w: number, d: number, h: number, bays: number, roofs = 1, ribs = 11): void {
  m.at(x, y, z, 0, () => {
    m.box(DEEP, w - 2.4, h, d - 2.4, 0, 0, 0);
    for (const s of [-1, 1]) {
      for (const c of spread(bays + 1, w - 1)) m.column(RED, 0.5, h, c, 0, s * (d / 2 - 0.5), 6);
      for (const c of spread(bays, ((w - 1) * (bays - 1)) / bays)) m.pane(DARK, ((w - 1) / bays) * 0.62, h * 0.66, c, 0.3, s * (d / 2 - 1.2), s > 0 ? 0 : Math.PI).lit(() => m.pane('#f3b45a', ((w - 1) / bays) * 0.5, h * 0.28, c, h * 0.36, s * (d / 2 - 0.95), s > 0 ? 0 : Math.PI, 'flat', 0.12));
      m.box(BLUE, w, h * 0.16, 0.7, 0, h * 0.84, s * (d / 2 - 0.5)).box(BLUE, 0.7, h * 0.16, d, s * (w / 2 - 0.5), h * 0.84, 0);
    }
    const over = Math.min(5, d * 0.3), rise = d * 0.42;
    if (roofs > 1) {
      eaves(m, TILE, BLUE, w + over, d + over, h * 0.42, 0, h, 0, { ridge: [w - 3, d - 3], flare: 0.7, ribs }, ROWS);
      m.box(BLUE, w - 3.4, h * 0.3, d - 3.4, 0, h * 1.36, 0);
    }
    const top = roofs > 1 ? h * 1.62 : h, k = roofs > 1 ? -1.2 : over;
    eaves(m, TILE, BLUE, w + k, d + k, rise, 0, top, 0, { ridge: [w - d * 0.72, 0.3], flare: 0.9, ribs, sag: 1.3 }, ROWS);
    const r = w - d * 0.72;
    m.box(TILE, r + 0.6, 0.9, 0.9, 0, top + rise - 0.3, 0); for (const s of [-1, 1]) m.box(ROWS, 0.8, 1.9, 1, (s * r) / 2, top + rise - 0.2, 0);
  });
}
/** A terrace of white marble with its rail of posts. */
function terrace(m: Stage, w: number, d: number, h: number, y: number, z: number): void {
  m.box(SHADE, w, h + 1, d, 0, y - 1, z).box(MARBLE, w + 0.7, 0.4, d + 0.7, 0, y + h - 0.35, z);
  for (const s of [-1, 1]) {
    m.box(MARBLE, w, 0.5, 0.25, 0, y + h + 0.45, z + s * (d / 2 - 0.2)).box(MARBLE, 0.25, 0.5, d, s * (w / 2 - 0.2), y + h + 0.45, z);
    for (const x of spread(Math.round(w / 6), w - 0.4)) m.box(MARBLE, 0.35, 1.2, 0.35, x, y + h, z + s * (d / 2 - 0.2));
    for (const u of spread(Math.round(d / 6), d - 0.4)) m.box(MARBLE, 0.35, 1.2, 0.35, s * (w / 2 - 0.2), y + h, z + u);
  }
}
/** A crossed-roof pavilion for the corners of the wall and the wings of the gate. */
function pavilion(m: Stage, x: number, y: number, z: number, s: number): void {
  m.box(DEEP, s * 0.8, 3.4, s * 0.8, x, y, z); for (const a of spread(4, s - 1)) for (const b of [-1, 1]) m.column(RED, 0.35, 3.4, x + a, y, z + b * (s / 2 - 0.5), 4).column(RED, 0.35, 3.4, x + b * (s / 2 - 0.5), y, z + a, 4);
  eaves(m, TILE, BLUE, s + 3, s + 3, 1.6, x, y + 3.4, z, { ridge: [s - 2, s - 2], flare: 0.6 }, ROWS); m.box(BLUE, s - 2.6, 1.2, s - 2.6, x, y + 4.8, z);
  eaves(m, TILE, BLUE, s, s, s * 0.5, x, y + 5.9, z, { flare: 0.6, ribs: 7, sag: 1.25 }, ROWS); m.lathe(ROWS, [[0.5, 0], [0.7, 0.6], [0.3, 1.1], [0, 2]], x, y + 5.6 + s * 0.5, z, 8);
}

function build(): BufferGeometry {
  const m = new Stage(), roll = random(5);
  m.box('#cdb083', 160, 7, 214, 0, -6.4, -10).box(PAVE, 152, 0.4, 206, 0, 0.4, -10).box('#f5e3bd', 7, 0.25, 180, 0, 0.75, -20);
  // The hall of Supreme Harmony on its three terraces.
  terrace(m, 82, 66, 2.3, 0.8, 40); terrace(m, 73, 56, 2.3, 3.1, 41); terrace(m, 64, 46, 2.3, 5.4, 42);
  for (const [z, y] of [[2.6, 0.8], [8.6, 3.1], [14.6, 5.4]] as const) for (const [x, w] of [[0, 9], [-12, 4], [12, 4]] as const) stairs(m, MARBLE, w, 2.3, 4.6, 6, x, y, z);
  m.box(MARBLE, 52, 0.9, 32, 0, 7.6, 42); hall(m, 0, 8.4, 42, 49, 27, 8.6, 11, 2, 24);
  for (const s of [-1, 1]) for (const [x, z] of [[20, 24], [27, 14], [35, 9]] as const) m.lit(() => m.lathe('#d99a3f', [[0.7, 0], [0.4, 0.5], [1, 1], [0.9, 1.8], [0.4, 2.2], [0, 3]], s * x, z > 20 ? 7.8 : z > 10 ? 5.4 : 3.1, z, 8), 0.3);
  // The Gate of Supreme Harmony, its side gates, and the galleries that close the court.
  terrace(m, 40, 21, 2.4, 0.8, -46); for (const s of [-1, 1]) stairs(m, MARBLE, 9, 2.4, 4.4, 6, 0, 0.8, -46 + s * 15, s > 0 ? Math.PI : 0);
  hall(m, 0, 3.4, -46, 34, 14, 5.8, 9, 2);
  for (const s of [-1, 1]) { hall(m, s * 30, 0.8, -46, 13, 8, 4, 3, 1, 12); m.box(RED, 32, 5, 3, s * 53, 0.4, -46); eaves(m, TILE, BLUE, 33, 6, 2, s * 53, 5.2, -46, { ridge: [32, 0.2], flare: 0.2, ribs: 11 }, ROWS); }
  for (const s of [-1, 1]) {
    for (const [z, l] of [[8, 78], [-76, 40]] as const) m.at(s * 68, 0.6, z, Math.PI / 2, () => { m.box(MARBLE, l, 1.2, 10, 0, 0, 0).box(RED, l - 2, 5, 6, 0, 1, 0); for (const x of spread(Math.round(l / 9), l - 3)) for (const u of [-3.6, 3.6]) m.column(DEEP, 0.36, 5, x, 1, u, 6); eaves(m, TILE, BLUE, l, 10.5, 3.6, 0, 6, 0, { ridge: [l - 2, 0.3], flare: 0.25, ribs: 11 }, ROWS); });
    m.box(RED, 24, 5, 3, s * 54, 0.4, 42); eaves(m, TILE, BLUE, 25, 6, 2, s * 54, 5.2, 42, { ridge: [24, 0.2], flare: 0.2, ribs: 12 }, ROWS);
    hall(m, s * 68, 1.2, -8, 14, 14, 5.6, 3, 2, 12);
  }
  // The bow of the Golden Water with five bridges.
  const bow = (x: number): number => -78 + (x / 60) ** 2 * 10;
  for (let i = 0; i < 22; i++) { const x = -60.5 + i * 5.76, a = Math.atan2(bow(x + 1) - bow(x - 1), 2); m.box(MARBLE, 6.6, 0.6, 7.2, x, 0.6, bow(x), { y: -a }).box(WATER, 6.7, 0.3, 5, x, 1.05, bow(x), { y: -a }); }
  for (const x of [-22, -11, 0, 11, 22]) { m.box(MARBLE, x ? 4 : 5.6, 0.8, 9.6, x, 1.1, bow(x)); for (const s of [-1, 1]) m.box(SHADE, 0.35, 1.2, 9.6, x + s * (x ? 1.9 : 2.7), 1.8, bow(x)); }
  // The Meridian Gate: a red bastion with two arms and five pavilions.
  m.taper(RED, 100, 20, 97, 17, 13, 0, -0.4, -106).box(SHADE, 98, 0.8, 18, 0, 12.4, -106);
  for (const x of [-7.5, 0, 7.5]) for (const s of [-1, 1]) m.pane(DARK, x ? 3.6 : 4.6, x ? 5.8 : 7, x, 0.6, -106 + s * 9.4, s > 0 ? 0 : Math.PI, 'flat', 0.7);
  hall(m, 0, 13.2, -106, 40, 13.5, 6, 9, 2);
  for (const s of [-1, 1]) {
    m.taper(RED, 19, 46, 16.4, 44, 13, s * 40.5, -0.4, -136).box(SHADE, 17.4, 0.8, 45, s * 40.5, 12.4, -136).merlons(RED, [s * 48.4, -158], [s * 48.4, -98], 13.2, 1.8, 1, 0.5).merlons(RED, [s * 32.6, -158], [s * 32.6, -116], 13.2, 1.8, 1, 0.5);
    pavilion(m, s * 40.5, 13.2, -106, 11); pavilion(m, s * 40.5, 13.2, -151, 11);
    m.at(s * 40.5, 13.2, -128, Math.PI / 2, () => { m.box(RED, 32, 3, 5, 0, 0, 0); for (const x of spread(9, 30)) for (const u of [-3, 3]) m.column(DEEP, 0.32, 3, x, 0, u, 6); eaves(m, TILE, BLUE, 33, 8.4, 2.6, 0, 3, 0, { ridge: [32, 0.3], flare: 0.2, ribs: 11 }, ROWS); });
    // The outer wall and its corner towers.
    m.taper(DEEP, 5, 190, 4, 190, 9, s * 78, -0.6, -10).merlons(RED, [s * 79.4, -104], [s * 79.4, 84], 8.3, 2.8, 1.3, 0.6).taper(DEEP, 30, 5, 30, 4, 9, s * 63.5, -0.6, -104); pavilion(m, s * 77, 8.2, 85, 9);
  }
  m.taper(DEEP, 158, 5, 158, 4, 9, 0, -0.6, 86).merlons(RED, [-70, 87.4], [70, 87.4], 8.3, 2.8, 1.3, 0.6);
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) m.tree(s * (44 + roll() * 28), 0.6, 58 + roll() * 22, 2 + roll(), LEAF);
  for (const a of around(6)) m.tree(Math.cos(a) * 24 * Math.sign(Math.cos(a) || 1), 0.6, 78 + Math.sin(a) * 3, 2, LEAF);
  return m.build();
}

export default { name: 'Forbidden City', place: 'Beijing', lat: 39.9159, lon: 116.3909, turn: 178, keep: 160, lift: 0.5, build } satisfies Landmark;
