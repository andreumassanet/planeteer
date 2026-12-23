import type { BufferGeometry } from 'three';
import type { Landmark } from './landmark.ts';
import { around, mesh, spread, Stage, type P2 } from './parts.ts';

const BRICK = '#d8613f', RED = '#c04a3a', WHITE = '#fff0d2', PALE = '#fbd9a4', GREEN = '#4f9a72', BLUE = '#3f7fc0', GOLD = '#f5bb3f', GLASS = '#46507a', PAVE = '#d9b896', LAWN = '#86b056', WALL = '#cf5b40';
const PI = Math.PI;

/** An onion's outline for a radius of 1, from its neck to its point. */
const ONION: readonly P2[] = [[0.72, 0], [0.93, 0.2], [1.02, 0.46], [1, 0.72], [0.86, 1.02], [0.62, 1.32], [0.38, 1.6], [0.19, 1.88], [0.07, 2.2], [0, 2.5]];
/** An onion of `n` gores in turn of colour, each swelling by `swell` and winding by `twist` turns. */
function onion(m: Stage, colours: readonly string[], r: number, x: number, y: number, z: number, n: number, swell = 0.08, twist = 0): void {
  const parts = colours.map(() => [] as number[]);
  const at = (g: number, u: number, l: number): [number, number, number] => { const [q, h] = ONION[l]!, a = ((g + u) / n + (twist * h) / 2.5) * PI * 2, k = q * r * (1 + swell * Math.sin(u * PI)); return [Math.cos(a) * k, h * r, Math.sin(a) * k]; };
  for (let g = 0; g < n; g++) for (let l = 0; l < ONION.length - 1; l++) for (const u of [0, 0.5]) {
    const a = at(g, u, l), b = at(g, u + 0.5, l), c = at(g, u + 0.5, l + 1), d = at(g, u, l + 1);
    parts[g % colours.length]!.push(...a, ...c, ...b, ...a, ...d, ...c);
  }
  parts.forEach((p, i) => m.add(mesh(p), colours[i]!, x, y, z));
  m.post(GOLD, 0.16 * r, 0.05 * r, r * 0.6, x, y + 2.3 * r, z, 6).box(GOLD, 0.12 * r, r * 0.95, 0.12 * r, x, y + 2.8 * r, z).box(GOLD, r * 0.6, 0.12 * r, 0.12 * r, x, y + 3.3 * r, z).ball(GOLD, 0.16 * r, x, y + 2.75 * r, z);
}
/** Round-headed gables in a ring, the tiers a Russian drum steps up in. */
function gables(m: Stage, r: number, y: number, n: number, w: number, h: number, x: number, z: number, from = 0): void {
  for (const a of around(n, from)) m.pane(WHITE, w, h, x + Math.cos(a) * r, y, z + Math.sin(a) * r, PI / 2 - a, 'pointed', 0.5, 4).pane(BRICK, w * 0.72, h * 0.74, x + Math.cos(a) * r, y, z + Math.sin(a) * r, PI / 2 - a, 'pointed', 0.75, 4);
}
/** One chapel: an octagon that steps up through gables to a drum and an onion. */
function chapel(m: Stage, x: number, z: number, r: number, h: number, dome: number, colours: readonly string[], n: number, swell: number, twist: number): void {
  m.post(BRICK, r, r, h * 0.62, x, 0, z, 8).post(WHITE, r * 1.07, r * 1.07, 0.5, x, h * 0.3, z, 8).post(WHITE, r * 1.1, r * 1.1, 0.6, x, h * 0.6, z, 8);
  for (const a of around(8, PI / 8)) {
    const c = Math.cos(a), s = Math.sin(a), q = r * 0.93, yaw = PI / 2 - a;
    m.window(GLASS, r * 0.24, h * 0.16, x + c * q, h * 0.38, z + s * q, yaw, 'round', WHITE);
    m.column(WHITE, 0.32, h * 0.6, x + Math.cos(a + PI / 8) * r, 0, z + Math.sin(a + PI / 8) * r, 4, 0.32);
  }
  gables(m, r * 0.86, h * 0.62, 8, r * 0.74, r * 0.62, x, z, PI / 8); m.post(GREEN, r * 0.92, r * 0.6, r * 0.5, x, h * 0.62, z, 8);
  gables(m, r * 0.64, h * 0.62 + r * 0.5, 6, r * 0.62, r * 0.48, x, z, 0); m.post(BRICK, r * 0.62, r * 0.58, h * 0.38, x, h * 0.62, z, 12);
  for (const a of around(4)) m.window(GLASS, r * 0.14, h * 0.13, x + Math.cos(a) * r * 0.58, h * 0.8, z + Math.sin(a) * r * 0.58, PI / 2 - a, 'round', WHITE);
  m.post(WHITE, r * 0.68, r * 0.68, 0.5, x, h - 0.4, z, 12);
  onion(m, colours, dome, x, h, z, n, swell, twist);
}
/** The tent over the middle. */
function middle(m: Stage): void {
  m.box(BRICK, 9, 17, 9).box(WHITE, 9.6, 0.6, 9.6, 0, 16.6, 0).post(BRICK, 4.7, 4.5, 8, 0, 17, 0, 8).post(WHITE, 5, 5, 0.6, 0, 24.6, 0, 8);
  for (let k = 0; k < 4; k++) m.at(0, 0, 0, (k * PI) / 2, () => { for (const x of [-2.6, 2.6]) m.pane(WHITE, 4, 3.6, x, 14.6, 4.6, 0, 'pointed', 0.4).pane(RED, 2.8, 2.6, x, 14.6, 4.8, 0, 'pointed', 0.4); m.window(GLASS, 1.2, 3, 0, 10.6, 4.5, 0, 'round', WHITE); });
  gables(m, 4.2, 17, 8, 3.6, 3, 0, 0, PI / 8); gables(m, 4.1, 24.8, 8, 3.2, 2.6, 0, 0, PI / 8);
  for (const a of around(8, PI / 8)) m.window(GLASS, 1.1, 3, Math.cos(a) * 4.3, 20.8, Math.sin(a) * 4.3, PI / 2 - a, 'round', WHITE);
  m.post(BRICK, 4.3, 1.25, 11.6, 0, 25, 0, 8);
  for (const a of around(8)) m.beam(WHITE, [Math.cos(a) * 4.35, 25.4, Math.sin(a) * 4.35], [Math.cos(a) * 1.3, 36.6, Math.sin(a) * 1.3], 0.42);
  for (const a of around(8, PI / 8)) m.box(GREEN, 0.7, 1.6, 0.5, Math.cos(a) * 2.95, 29, Math.sin(a) * 2.95, { y: PI / 2 - a });
  m.post(WHITE, 1.6, 1.6, 0.6, 0, 36.4, 0, 8).post(BRICK, 1.15, 1.1, 2, 0, 37, 0, 8); onion(m, [GOLD, '#e6a030'], 1.7, 0, 38.8, 0, 8, 0.05);
}
function cathedral(m: Stage): void {
  // The gallery that ties the chapels together, its stairs and tented porches.
  m.box(PAVE, 40, 2.4, 40, 0, -1.6, 0).post(BRICK, 15.2, 15, 5, 0, 0.6, 0, 8, { y: PI / 8 }).post(WHITE, 15.6, 15.6, 0.7, 0, 5.4, 0, 8, { y: PI / 8 });
  for (const a of around(8)) m.at(Math.cos(a) * 14.3, 5.9, Math.sin(a) * 14.3, PI / 2 - a, () => { m.lit(() => m.box(GLASS, 10.6, 2.8, 0.4, 0, 0, -1), 0.7).arcade(BRICK, 5, 2.24, 3.4, 1.4, 2.7, 0.7, 0, 0, 0).box(WHITE, 11.6, 0.4, 1.2, 0, 3.2, -0.2).hip(GREEN, 11.8, 1.6, 3.4, 9, 0, 3.6, -1.2); for (const x of spread(4, 8.2)) m.pane(PALE, 1.7, 3.2, x, -4.6, 0.15, 0, 'round', 0.4, 4); });
  for (const x of [-9, 9]) m.at(x, 0.4, -16.5, 0, () => { m.box(BRICK, 5.4, 5.4, 5.4).box(WHITE, 6, 0.5, 6, 0, 5.2, 0).taper(GREEN, 6, 6, 0.4, 0.4, 6, 0, 5.6, 0).ball(GOLD, 0.5, 0, 12, 0); for (let k = 0; k < 4; k++) m.at(0, 0, 0, (k * PI) / 2, () => m.window(GLASS, 2.6, 4, 0, 0.2, 2.7, 0, 'round', WHITE)); });
  middle(m);
  const big = [[[RED, WHITE], 10, 0.05, 0.35], [[GREEN, GOLD], 14, 0.12, 0.3], [[BLUE, WHITE], 16, 0.12, 0], [[RED, GREEN], 12, 0.2, 0]] as const;
  around(4).forEach((a, i) => { const [c, n, s, t] = big[i]!; chapel(m, Math.cos(a) * 10.4, Math.sin(a) * 10.4, 4, 19.5 + (i % 2), 3.15, c, n, s, t); });
  const small = [[[GOLD, GREEN], 14, 0.18, 0.2], [[WHITE, BLUE], 12, 0.1, 0.4], [[GREEN, '#77b98a'], 10, 0.2, 0], [[PALE, RED], 14, 0.14, -0.3]] as const;
  around(4, PI / 4).forEach((a, i) => { const [c, n, s, t] = small[i]!; chapel(m, Math.cos(a) * 9.8, Math.sin(a) * 9.8, 2.8, 14.4 + (i % 2) * 1.4, 2.25, c, n - 2, s, t); });
  // St Basil's own low chapel to the north-east, and the bell tower beside it.
  chapel(m, 17, -10, 2.7, 10.5, 2.1, [GOLD, GREEN], 12, 0.22, 0);
  m.at(17.5, 0, 11, 0, () => { m.box(BRICK, 6, 9, 6).box(WHITE, 6.6, 0.5, 6.6, 0, 8.8, 0).post(BRICK, 2, 2, 5, 0, 9, 0, 8); for (const a of around(8)) m.column(WHITE, 0.4, 4.4, Math.cos(a) * 2.7, 9.2, Math.sin(a) * 2.7, 6); m.post(WHITE, 3.2, 3.2, 0.6, 0, 13.6, 0, 8).post(BRICK, 3, 0.6, 7.4, 0, 14.2, 0, 8).post(WHITE, 0.6, 0.6, 1, 0, 21.4, 0, 8); onion(m, [GREEN, GOLD], 0.9, 0, 22.3, 0, 8); });
}
/** The Saviour's Tower: gate, clock and star, facing +x. */
function spasskaya(m: Stage): void {
  m.box(WALL, 12, 17, 12).box(WHITE, 12.8, 0.7, 12.8, 0, 16.4, 0).box(WALL, 9.6, 8, 9.6, 0, 17, 0).box(WHITE, 10.4, 0.7, 10.4, 0, 24.6, 0);
  m.box(WALL, 7, 6, 14, 8, 0, 0).box(WHITE, 7.4, 0.6, 14.4, 8, 6, 0).window(GLASS, 3.4, 5, 11.5, 0, 0, PI / 2, 'round', WHITE);
  for (let k = 0; k < 4; k++) m.at(0, 0, 0, (k * PI) / 2, () => {
    for (const x of spread(7, 11)) m.pane(WHITE, 1.2, 2, x, 17, 6, 0, 'pointed', 0.4); for (const x of [-5.7, 5.7]) m.taper(WHITE, 1, 1, 0.1, 0.1, 5, x, 17, 5.7);
    for (const x of [-3, 0, 3]) m.pane(PALE, 1.4, 7, x, 7, 6, 0, 'round', 0.3);
    m.post(GOLD, 3.2, 3.2, 0.4, 0, 21, 4.9, 24, { x: PI / 2 }).post(GLASS, 2.8, 2.8, 0.4, 0, 21, 5.1, 24, { x: PI / 2 }); m.lit(() => m.box(GOLD, 0.35, 2.4, 0.25, 0, 21, 5.6).box(GOLD, 0.35, 1.7, 0.25, 0, 21, 5.6, { z: -1.9 }), 0.9);
    m.lit(() => m.arcade(WALL, 3, 2.4, 5, 1.5, 4, 0.7, 0, 25.2, 3.6), 0.3);
  });
  m.box(GLASS, 5, 5, 5, 0, 25.2, 0).post(WHITE, 5, 5, 0.6, 0, 30.2, 0, 8).post(GREEN, 4.4, 1.3, 9, 0, 30.8, 0, 8).post(WHITE, 1.5, 1.5, 0.5, 0, 39.6, 0, 8).post(GREEN, 1.2, 0.2, 4, 0, 40, 0, 8);
  m.lit(() => { for (const a of around(5, PI / 2)) m.at(0, 45.4, 0, { z: a - PI / 2 }, () => m.hip('#e8402f', 0.95, 1.9, 0.7, 0.05, 0, 0.4, 0)); m.ball('#e8402f', 0.75, 0, 45.4, 0); }, 0.6);
}

function build(): BufferGeometry {
  const m = new Stage();
  m.box(PAVE, 84, 13, 104, 6, -12.6, 0).box(LAWN, 6, 0.6, 100, -24, 0.2, 0);
  m.at(20, 1.2, 16, 0, () => cathedral(m), 1.36);
  // A stretch of the Kremlin wall on the south-west side of the square.
  m.wall(WALL, [-32, -52], [-32, 52], -10, 19, 3).box(PALE, 3.4, 0.5, 104, -32, 9, 0);
  for (const z of spread(29, 100)) if (Math.abs(z + 32) > 8) m.box(WALL, 1.2, 2.4, 1.9, -30.9, 9.4, z).hip(WHITE, 1.9, 0.8, 1.2, 0, -30.9, 11.8, z, { y: PI / 2 });
  m.at(-31, 0, -32, 0, () => spasskaya(m), 1.12);
  m.at(-32, 0, 40, 0, () => { m.box(WALL, 8.5, 15, 8.5).box(WHITE, 9.1, 0.6, 9.1, 0, 14.6, 0).box(WALL, 6, 4, 6, 0, 15, 0).taper(GREEN, 7, 7, 0.5, 0.5, 11, 0, 19, 0).ball(GOLD, 0.6, 0, 30.4, 0); for (let k = 0; k < 4; k++) m.at(0, 0, 0, (k * PI) / 2, () => { for (const x of [-1.6, 1.6]) m.window(GLASS, 1.1, 2.2, x, 15.6, 3, 0, 'round', WHITE); }); });
  for (const z of [-10, -2, 6, 14, 22, 30]) m.fir(-24, 0.6, z, 9 + (z % 3), '#35706a');
  for (const [x, z] of [[42, -44], [32, -46], [44, -34]] as const) m.tree(x, 0.4, z, 3);
  return m.build();
}

export default { name: "St Basil's Cathedral", place: 'Moscow', lat: 55.7525, lon: 37.6227, turn: 313, keep: 70, lift: 1, build } satisfies Landmark;
