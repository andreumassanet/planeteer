import type { BufferGeometry } from 'three';
import type { Landmark } from './landmark.ts';
import { panes, spread, Stage } from './parts.ts';

const STONE = '#f3d9ac', PALE = '#fff0cf', SHADE = '#c79a72', GLASS = '#4a5583', STEEL = '#b9c6d2', RED = '#ff8f5c';

/** One block of the tower: stone piers with a strip of windows between each pair, and a cap. */
function block(m: Stage, w: number, d: number, y: number, h: number, pitch = 3.1): void {
  m.box(STONE, w, h, d, 0, y, 0).box(PALE, w + 0.5, 0.8, d + 0.5, 0, y + h - 0.5, 0);
  for (const [wide, out, yaw] of [[w, d, 0], [w, d, Math.PI], [d, w, Math.PI / 2], [d, w, -Math.PI / 2]] as const) m.at(0, 0, 0, yaw, () => {
    const n = Math.max(1, Math.floor((wide - 2.4) / pitch)), rows = Math.max(1, Math.floor((h - 1.6) / 2.6));
    for (const x of spread(n, (n - 1) * pitch)) m.box(SHADE, 1.7, h - 2, 0.3, x, y + 0.6, out / 2 + 0.05);
    panes(m, GLASS, [n, rows, pitch, 2.6, 1.3, 1.7], 0, y + 1, out / 2 + 0.36, 0, 0.5);
  });
}

function build(): BufferGeometry {
  const m = new Stage();
  m.box('#d8c39a', 74, 4.6, 38, 0, -4, 0);
  block(m, 64, 28, 0, 13);
  block(m, 53, 24, 13, 25);
  block(m, 45, 21.5, 38, 12);
  block(m, 38, 21, 50, 13);
  block(m, 30, 20.4, 63, 77);
  // The shaft's ends step back, its long faces carry a shallow bay.
  block(m, 36, 13, 63, 84);
  block(m, 28, 16.5, 140, 9);
  block(m, 24, 14, 149, 8);
  for (const z of [-1, 1]) m.box(PALE, 7, 9, 1.4, 0, 0, z * 14.3).pane(GLASS, 4.4, 7.4, 0, 0.6, z * 15, z > 0 ? 0 : Math.PI);
  m.box(PALE, 1.4, 12, 9, 32.4, 0, 0);
  m.lit(() => { m.pane('#ffd98a', 5, 8.6, 33.1, 0.6, 0, Math.PI / 2); for (const z of spread(8, 22)) m.pane('#ffd98a', 1.6, 2.2, 32, 0.8, z, Math.PI / 2); });
  m.lit(() => {
    m.box(PALE, 17, 4, 12, 0, 157, 0).box(PALE, 13, 3, 10, 0, 161, 0);
    m.box(STEEL, 7, 17, 7, 0, 164, 0, { y: 0.78 }).post(PALE, 3.6, 3.2, 19, 0, 164, 0, 16);
  }, 0.45);
  for (let k = 0; k < 4; k++) m.at(0, 0, 0, (k * Math.PI) / 2, () => {
    m.taper(PALE, 1.6, 3.4, 1, 0.8, 17, 0, 164, 4.4).pane(GLASS, 1.3, 14, 2.2, 165.5, 3.1, 0.3);
  });
  m.lit(() => { m.post(PALE, 4.4, 4.4, 1.4, 0, 183, 0, 16).post(RED, 3.4, 3.2, 1.8, 0, 184.4, 0, 16); }, 0.8);
  m.lathe(STEEL, [[3.7, 0], [3.4, 1], [2.2, 2.4], [1.3, 3.4], [1.1, 6]], 0, 186, 0, 14);
  m.post(STEEL, 0.9, 0.6, 14, 0, 191, 0, 8).post(STEEL, 0.45, 0.12, 16, 0, 205, 0, 6);
  for (const y of [195, 199, 203]) m.post(PALE, 1.4, 1.4, 0.5, 0, y, 0, 8);
  for (const x of spread(5, 60)) for (const z of [-17.5, 17.5]) m.tree(x, 0.6, z, 1.5);
  return m.build();
}

export default { name: 'Empire State Building', place: 'New York', lat: 40.7484, lon: -73.9857, turn: 29, keep: 42, lift: 0.5, build } satisfies Landmark;
