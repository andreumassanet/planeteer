import type { BufferGeometry } from 'three';
import type { Landmark } from './landmark.ts';
import { loft, oval, random, slab, Stage } from './parts.ts';

const STONE = '#c2a58c', PALE = '#dcc09c', SHADE = '#94798a', TUFF = '#c25a45', GRASS = '#a9bd62', DEEP = '#86a552', PATH = '#e6cb94', DARK = '#574760', CORAL = '#fff3dc';

/** One of the fifteen, ten units high before its scale: a long head, folded hands. */
function moai(m: Stage, hat: boolean, tone: string): void {
  m.add(loft([[-0.6, 1.75, 1.15], [0.4, 1.8, 1.25], [2.2, 1.7, 1.15], [3.8, 1.95, 1.1], [4.5, 1.75, 0.95], [4.9, 0.95, 0.8]], 12, { power: 2.8 }), tone);
  for (const s of [-1, 1]) {
    m.taper(SHADE, 0.62, 0.95, 0.72, 1.05, 3.9, s * 1.8, 0.4, -0.12, { z: s * -0.03 }).box(PALE, 1.15, 0.36, 0.5, s * 0.72, 0.9, -1.2, { z: s * 0.14 });
    m.box(tone, 0.32, 2.5, 0.85, s * 1.2, 6, 0.1).box(DARK, 0.72, 0.36, 0.3, s * 0.55, 7.32, -1.02);
  }
  // The head leans back a little, brow over deep sockets, the nose long, the lips shut.
  m.at(0, 4.6, 0, { x: 0.06 }, () => {
    m.add(loft([[0, 0.98, 0.95, 0, -0.1], [0.7, 1.12, 1.15, 0, -0.18], [1.6, 1.1, 0.98, 0, -0.05], [3, 1.16, 1, 0, 0], [3.4, 1.28, 1.16, 0, -0.08], [4.3, 1.18, 1.08, 0, 0], [4.9, 0.95, 0.9, 0, 0.1]], 12, { power: 3.4 }), tone);
    m.box(PALE, 2.3, 0.5, 0.6, 0, 3.1, -1).taper(PALE, 0.95, 0.75, 0.42, 0.5, 2, 0, 1.25, -1.05).box(SHADE, 1.2, 0.2, 0.4, 0, 0.88, -1.06).box(PALE, 1.15, 0.22, 0.44, 0, 0.62, -1.08).box(tone, 1.3, 0.5, 0.5, 0, 0, -1);
  });
  if (hat) m.post(TUFF, 1.5, 1.42, 1.5, 0, 9.4, 0, 14).post(TUFF, 0.75, 0.6, 0.6, 0, 10.8, 0, 10);
}

function build(): BufferGeometry {
  const m = new Stage(), roll = random(27), field = oval(30, 86, 48, 0.06, 5);
  m.add(slab(field, 7), GRASS, 0, -6.4, -10).add(slab(oval(22, 52, 17, 0.08, 8), 0.3), DEEP, 14, 0.6, -28).add(slab(oval(20, 34, 5, 0.12, 4), 0.35), PATH, -10, 0.7, -41);
  // The ahu: a long platform of fitted stone, a cobbled ramp to its front, low wings.
  m.taper(SHADE, 118, 13, 114, 10.5, 9.4, 0, -4.4, 4).box(PALE, 114.6, 0.8, 11, 0, 4.4, 4).taper(STONE, 148, 9, 142, 6, 6.6, 0, -4.4, 5);
  for (let i = 0; i < 40; i++) m.box(i % 3 ? STONE : PALE, 2.2 + roll() * 0.7, 1.8 + roll() * 1.4, 0.8, -56.6 + i * 2.9, 1.2 + roll() * 0.7, -1.9 + roll() * 0.3);
  m.at(0, 0, -8.8, { x: -0.27 }, () => m.box(STONE, 112, 1, 14, 0, 1.2, 0));
  for (let i = 0; i < 190; i++) { const t = roll(), r = 0.55 + roll() * 0.65; m.taper(i % 3 ? SHADE : PALE, r * 2, r * 1.6, r * 1.3, r, 0.9, (roll() - 0.5) * 110, 0.5 + t * 3.5, -15.2 + t * 12.6, { y: roll() * 3 }); }
  const tall = [0.98, 0.92, 1.12, 1.02, 0.9, 1.16, 1.06, 0.96, 1.22, 1.1, 1.3, 1.04, 0.94, 1.14, 0.86];
  tall.forEach((k, i) => { const x = (i - 7) * 7.3; m.box(PALE, 5.2, 0.9, 4.6, x, 5, 4); m.lit(() => m.at(x, 5.8, 4, (roll() - 0.5) * 0.09, () => moai(m, i === 1, i % 3 === 1 ? '#b89a86' : i % 3 ? STONE : '#cbae90'), k * 1.24), 0.15); });
  // One lies where the wave left it; another stands alone at the entrance, eyes set for a feast.
  m.at(-52, 1.2, -30, { y: 0.7, x: -Math.PI / 2 }, () => moai(m, false, STONE), 1.1);
  m.at(62, 0.6, -36, -0.5, () => { m.box(SHADE, 5, 1, 4, 0, -0.4, 0); moai(m, false, PALE); for (const s of [-1, 1]) m.box(CORAL, 0.5, 0.26, 0.2, s * 0.55, 7.34, -1.2); }, 1.15);
  for (const [x, z] of [[-30, -34], [-38, -26], [30, -46]] as const) m.post(TUFF, 1.9, 1.8, 2, x, 0.4, z, 12);
  for (let i = 0; i < 46; i++) { const a = roll() * 6.28, r = 0.55 + roll() * 0.36, s = 0.6 + roll() * 1.6; const x = Math.cos(a) * 86 * r, z = -10 + Math.sin(a) * 48 * r; if (z > -20 && Math.abs(x) < 72) continue; m.crag(i % 2 ? SHADE : STONE, oval(6, s, s, 0.2, i), [[-0.6, 1.2], [s * 0.6, 1], [s, 0.4]], 0.25, i, x, 0.6, z); }
  return m.build();
}

export default { name: 'Ahu Tongariki', place: 'Rapa Nui', lat: -27.1258, lon: -109.2769, turn: 303, keep: 78, lift: 0.5, build } satisfies Landmark;
