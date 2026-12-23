import type { BufferGeometry } from 'three';
import type { Landmark } from './landmark.ts';
import { spread, Stage, type P2, type P3 } from './parts.ts';

const IRON = '#d08f58', DEEP = '#a8684a', PALE = '#f0b878', STONE = '#f3dcb0', SAND = '#ecd2a0', LAWN = '#8fb35c', WATER = '#3f8fb0';

/** Half the tower's width at each height, and the width of one leg while there are four. */
const RISE: readonly (readonly [number, number, number])[] = [
  [2, 30.6, 12], [8, 27, 10.8], [15, 23.3, 9.6], [22, 20.2, 8.6], [28.5, 17.6, 7.8], [36, 15.2, 6.9], [43, 13.3, 6.2], [50, 11.6, 5.7], [57.5, 10.2, 5.3],
  [66, 8.5, 5.2], [75, 7.1, 5], [84, 6, 0], [94, 5, 0], [104, 4.2, 0], [115, 3.5, 0], [126, 2.9, 0], [138, 2.4, 0],
];
const halfAt = (y: number): number => {
  for (let i = 1; i < RISE.length; i++) if (y <= RISE[i]![0]) { const a = RISE[i - 1]!, b = RISE[i]!; return a[1] + ((y - a[0]) / (b[0] - a[0])) * (b[1] - a[1]); }
  return 2.4;
};

/** Floodlight falls on the outer iron more than the inner. */
const FLOOD: Record<string, number> = { [PALE]: 0.85, [IRON]: 0.6, [DEEP]: 0.28 };
class Iron extends Stage {
  override beam(colour: string, a: P3, b: P3, thick: number): this { this.glow = FLOOD[colour] ?? 0; return super.beam(colour, a, b, thick); }
}

/** The iron: legs of four chords, cross-braced on every face. */
function iron(m: Iron): void {
  for (let i = 0; i < RISE.length - 1; i++) {
    const [y, o, w] = RISE[i]!, [y2, o2, w2] = RISE[i + 1]!, thick = 1.5 - (i / RISE.length) * 0.75;
    if (w && w2) {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        const at = (k: number, up: boolean): P3 => { const a = up ? o2 : o, b = up ? w2 : w; const c: P2 = [[0, 0], [1, 0], [1, 1], [0, 1]][k % 4] as unknown as P2; return [sx * (a - c[0] * b), up ? y2 : y, sz * (a - c[1] * b)]; };
        for (let k = 0; k < 4; k++) {
          m.beam(k === 0 ? PALE : IRON, at(k, false), at(k, true), thick);
          m.beam(DEEP, at(k, false), at(k + 1, true), thick * 0.55).beam(DEEP, at(k + 1, false), at(k, true), thick * 0.55).beam(IRON, at(k, true), at(k + 1, true), thick * 0.6);
        }
      }
    } else for (let k = 0; k < 4; k++) m.at(0, 0, 0, (k * Math.PI) / 2, () => {
      m.beam(PALE, [o, y, o], [o2, y2, o2], thick * 1.15).beam(IRON, [-o2, y2, o2], [o2, y2, o2], thick * 0.7);
      m.beam(IRON, [0, y, o], [0, y2, o2], thick * 0.6);
      for (const s of [-1, 1]) m.beam(DEEP, [s * o, y, o], [0, y2, o2], thick * 0.6).beam(DEEP, [0, y, o], [s * o2, y2, o2], thick * 0.6);
    });
  }
  for (let k = 0; k < 4; k++) m.at(0, 0, 0, (k * Math.PI) / 2, () => {
    const arc = (t: number, grow: number): P3 => { const y = 6 + Math.sin(t) * (17 + grow); return [Math.cos(t) * (17.4 + grow), y, halfAt(y) - 0.4]; };
    const n = 16;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI, b = ((i + 1) / n) * Math.PI;
      m.beam(PALE, arc(a, 0), arc(b, 0), 1.2).beam(IRON, arc(a, 2.4), arc(b, 2.4), 0.8).beam(DEEP, arc(a, 0), arc(b, 2.4), 0.5).beam(DEEP, arc(b, 0), arc(b, 2.4), 0.5);
    }
  });
}

function build(): BufferGeometry {
  const m = new Iron();
  m.box(SAND, 84, 13, 84, 0, -12.4, 0);
  for (const s of [-1, 1]) {
    m.box(LAWN, 15, 0.5, 20, s * 25, 0.6, 0).box(LAWN, 20, 0.5, 13, s * 11.5, 0.6, 33.5).box(LAWN, 20, 0.5, 13, s * 11.5, 0.6, -33.5);
    m.post(WATER, 4, 4, 0.5, s * 25, 0.95, 0, 16);
    for (const z of spread(5, 15)) m.tree(s * 38.5, 0.6, z, 2.6, z % 2 ? '#4f8a50' : '#5f9a55');
    for (const x of [13, 17.5, 22]) for (const t of [-1, 1]) m.tree(s * x, 1, t * 38, 2.4);
    for (const t of [-1, 1]) m.at(s * 24.6, 0.4, t * 24.6, 0, () => { m.taper(STONE, 17, 17, 14.2, 14.2, 2.8); for (const a of [-1, 1]) for (const b of [-1, 1]) m.taper(STONE, 5, 5, 3, 3, 2.6, a * 5.2, 1.6, b * 5.2); });
  }
  iron(m); m.glow = 0.55;
  const floor = (y: number, half: number, h: number): void => {
    m.box(PALE, half * 2 + 3, 0.9, half * 2 + 3, 0, y - 1.4, 0).box(DEEP, half * 2 + 1.2, h, half * 2 + 1.2, 0, y - 0.6, 0).box(PALE, half * 2 + 2.6, 0.6, half * 2 + 2.6, 0, y + h - 0.6, 0);
    const n = Math.round(half);
    for (let k = 0; k < 4; k++) for (const x of spread(n, half * 2)) m.at(0, 0, 0, (k * Math.PI) / 2, () => m.box(PALE, 0.45, h, 0.5, x, y - 0.6, half + 0.75));
  };
  floor(28.5, 17.6, 2.6); floor(57.5, 10.2, 2.2);
  m.box(IRON, 13, 2.4, 13, 0, 31, 0).box(IRON, 8, 2, 8, 0, 60, 0);
  m.box(PALE, 7.2, 0.8, 7.2, 0, 137.6, 0).box(DEEP, 6, 2.6, 6, 0, 138.4, 0).box(PALE, 6.8, 0.6, 6.8, 0, 141, 0).box(IRON, 4, 2.4, 4, 0, 141.6, 0);
  m.dome(PALE, 2.3, 2.6, 0, 144, 0, 12, 4).post(IRON, 0.75, 0.55, 9, 0, 146, 0, 6).post(IRON, 0.4, 0.2, 10, 0, 155, 0, 6);
  m.lit(() => m.ball('#fff0c4', 1.1, 0, 146.8, 0), 1);
  return m.build();
}

export default { name: 'Eiffel Tower', place: 'Paris', lat: 48.85826, lon: 2.2945, turn: 315, keep: 62, lift: 3, build } satisfies Landmark;
