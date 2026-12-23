import type { BufferGeometry } from 'three';
import { CatmullRomCurve3, Vector3 } from 'three';
import type { Landmark } from './landmark.ts';
import { along, mesh, spread, Stage } from './parts.ts';

const BRICK = '#dcb98a', PALE = '#f6deae', SHADE = '#b58f77', DARK = '#574866', TILE = '#8d8a9c';
const WIDE = 3.8, HIGH = 14, DEEP = 34;

/** The crest of the ridge, from the south-west to the north-east: x, height over the pass, z. */
const RIDGE = [
  [-220, 2, 140], [-203, 1, 131], [-185, 9, 126], [-167, 9.5, 120], [-156, 2, 107], [-144, -7, 90], [-135, 4, 76], [-116, 14, 73], [-97, 12, 69], [-80, -2, 60],
  [-62, -12, 52], [-45, -14, 41], [-34, 0, 24], [-26, 11, 7], [-15, 17, -11], [-10, 26, -30], [1, 32, -45], [14, 34, -59], [28, 41, -71], [34, 46, -88],
  [32, 60, -107], [35, 67, -127], [46, 79, -142], [62, 74, -148], [80, 82, -143], [102, 62, -142], [121, 54, -140], [141, 42, -141], [161, 34, -141], [176, 29, -153],
] as const;

/** A watchtower, its doors along the wall: arched windows, a parapet, a lookout on the taller ones. */
function tower(m: Stage, p: Vector3, yaw: number, tall: boolean): void {
  m.at(p.x, p.y, p.z, yaw, () => {
    m.taper(BRICK, 12, 12, 11, 11, DEEP + HIGH + 8.5, 0, -DEEP, 0).box(PALE, 11.8, 0.7, 11.8, 0, HIGH + 7.8, 0).box(SHADE, 12, 0.6, 12, 0, HIGH - 0.6, 0);
    for (let k = 0; k < 4; k++) m.at(0, 0, 0, (k * Math.PI) / 2, () => {
      for (const x of k % 2 ? [-3.4, 0, 3.4] : [-3.4, 3.4]) m.window(DARK, 1.6, 2.8, x, HIGH + 3, 5.6, 0, 'round');
      if (k % 2 === 0) m.pane(DARK, 2.4, 4.4, 0, HIGH + 0.3, 5.6, 0, 'round');
      for (const x of spread(5, 10)) m.box(BRICK, 1.4, 1.7, 0.9, x, HIGH + 8.4, 5.4);
    });
    if (tall) m.box(BRICK, 6.4, 3.6, 5, 0, HIGH + 8.4, 0).hip(TILE, 8.4, 2.6, 7, 6, 0, HIGH + 11.9, 0).pane(DARK, 1.6, 2.4, 0, HIGH + 8.6, 2.5);
  });
}

function build(): BufferGeometry {
  const m = new Stage(), curve = new CatmullRomCurve3(RIDGE.map(([x, y, z]) => new Vector3(x, y, z))), n = 110;
  const nodes = curve.getSpacedPoints(n), side = nodes.map((_, i) => { const t = nodes[Math.min(i + 1, n)]!.clone().sub(nodes[Math.max(i - 1, 0)]!); return new Vector3(-t.z, 0, t.x).normalize(); });
  /** A band along the wall from one offset to another, between two heights over the ridge. */
  const band = (colour: string, a: number, b: number, low: number, high: number): void => {
    const out: number[] = [], at = (i: number, o: number, y: number): number[] => { const p = nodes[i]!, s = side[i]!; return [p.x + s.x * o, p.y + y, p.z + s.z * o]; };
    const face = (p: number[], q: number[], r: number[], s: number[]): void => { out.push(...p, ...q, ...r, ...p, ...r, ...s); };
    for (let i = 0; i < n; i++) {
      const j = i + 1, lean = low < 0 ? 1.18 : 1;
      face(at(i, b * lean, low), at(i, b, high), at(j, b, high), at(j, b * lean, low)); face(at(j, a * lean, low), at(j, a, high), at(i, a, high), at(i, a * lean, low)); face(at(i, a, high), at(j, a, high), at(j, b, high), at(i, b, high));
    }
    m.add(mesh(out), colour);
  };
  band(BRICK, -WIDE, WIDE, -DEEP, HIGH);
  band(PALE, -WIDE + 0.7, WIDE - 0.7, HIGH - 0.2, HIGH + 0.25);
  band(SHADE, -WIDE - 0.25, WIDE + 0.25, HIGH - 1.2, HIGH - 0.6);
  band(BRICK, -WIDE, -WIDE + 0.7, HIGH - 0.3, HIGH + 1.2); band(BRICK, WIDE - 0.7, WIDE, HIGH - 0.3, HIGH + 1.2);
  // Teeth on the northern side, two to a stretch, and broad steps where it climbs.
  for (let i = 0; i < n; i++) for (const t of [0.17, 0.5, 0.83]) {
    const p = nodes[i]!.clone().lerp(nodes[i + 1]!, t), s = side[i]!, way = nodes[i + 1]!.clone().sub(nodes[i]!), yaw = Math.atan2(way.x, way.z);
    m.box(BRICK, 0.75, 1.5, 1.05, p.x - s.x * (WIDE - 0.35), p.y + HIGH + 1, p.z - s.z * (WIDE - 0.35), { y: yaw });
    if (Math.abs(way.y) > 1.5) m.box(SHADE, WIDE * 2 - 1.6, 0.35, 0.5, p.x, p.y + HIGH + 0.15, p.z, { y: yaw });
  }
  for (let i = 3; i < n; i += 9) { const way = nodes[Math.min(i + 1, n)]!.clone().sub(nodes[i - 1]!); tower(m, nodes[i]!, Math.atan2(way.x, way.z), (i / 9) % 3 < 1); }
  return m.build();
}

export default { name: 'Great Wall', place: 'Badaling', lat: 40.357, lon: 116.015, turn: 0, keep: 16, clear: RIDGE.slice(1).flatMap(([x, , z], i) => along([RIDGE[i]![0], RIDGE[i]![2]], [x, z], 16)), ground: { base: 169, beds: [{ line: RIDGE.map(([x, y, z]) => [x, y + 3, z] as const), flat: 9, skirt: 70 }] }, build } satisfies Landmark;
