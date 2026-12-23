/** What boats and flying things are put together from. They face -z and float with the water at y = 0. */
import { BufferAttribute, BufferGeometry } from 'three';
import { mesh, type P2, type P3, Stage } from '../landmarks/parts.ts';

/** Two colours each boat brings of its own, and the same a tone down. */
export const A = '#ff00ff', A_DARK = '#c800c8', B = '#00ff00', B_DARK = '#00c800';
export const WOOD = '#a8683f', DARK = '#6e4438', DECK = '#dcae74', CREAM = '#fff1d4', WHITE = '#fffaf0', INK = '#33406b', RED = '#d8452e', BRASS = '#f2b84a', GLASS = '#4a5a86', ROPE = '#8a6a52', CLOTH = '#fff3d8', TAN = '#d9713f', SKIN = '#d9966a';
/** Vertices of this glow belong to a sail: they swing across the boat with the wind. */
const SAIL = -1;

export interface Hull {
  long: number; wide: number; high: number;
  /** Share of the beam left at the stern; how far bow and stern climb over the waist; how far the bow leans out. */
  stern?: number; sheer?: number; rake?: number;
  /** Where the widest part ends towards the bow, 0 to 1, and how full the bow is. */
  waist?: number; full?: number;
  side?: string; boot?: string; rim?: string; deck?: string;
  /** Units the deck lies under the rim. */
  well?: number;
}

export class Yard extends Stage {
  /** Height of the rim of the last hull at a share of its length, 0 the stern. */
  rim: (t: number) => number = () => 0;

  hull(o: Hull): this {
    const { long, wide, high, stern = 0.6, sheer = 0.35, rake = 0.1, waist = 0.45, full = 2, side = A, boot = '#b8433a', rim = CREAM, deck = DECK, well = 0.25 } = o, n = 11;
    const half = (t: number): number => (wide / 2) * (t < waist ? stern + (1 - stern) * Math.sin(((t / waist) * Math.PI) / 2) : Math.max(1 - ((t - waist) / (1 - waist)) ** full, 0.015));
    this.rim = t => high * (1 + sheer * ((t - 0.4) / 0.6) ** 2 * (t > 0.4 ? 1.5 : 0.7));
    const z = (t: number, up: number): number => (0.5 - t) * long - rake * long * Math.max(t - 0.5, 0) ** 2 * 4 * up + (t < 0.01 ? 0 : 0);
    const low: number[] = [], body: number[] = [], edge: number[] = [], floor: number[] = [], line = high * 0.24;
    const face = (out: number[], a: P3, b: P3, c: P3, d: P3): void => { out.push(...a, ...b, ...c, ...a, ...c, ...d); };
    for (let i = 0; i < n - 1; i++) for (const s of [1, -1]) {
      const t = i / (n - 1), u = (i + 1) / (n - 1), at = (v: number, k: number, y: number, up: number): P3 => [s * half(v) * k, y, z(v, up)];
      const quad = (out: number[], a: P3, b: P3, c: P3, d: P3): void => { if (s > 0) face(out, a, b, c, d); else face(out, b, a, d, c); };
      const top = this.rim(t), next = this.rim(u);
      quad(low, at(t, 0.62, -high * 0.5, -0.5), at(u, 0.62, -high * 0.5, -0.5), at(u, 0.84, line, 0), at(t, 0.84, line, 0));
      quad(body, at(t, 0.84, line, 0), at(u, 0.84, line, 0), at(u, 1, next - high * 0.14, 0.9), at(t, 1, top - high * 0.14, 0.9));
      quad(edge, at(t, 1.03, top - high * 0.14, 0.9), at(u, 1.03, next - high * 0.14, 0.9), at(u, 1.03, next, 1), at(t, 1.03, top, 1));
      quad(edge, at(t, 1.03, top, 1), at(u, 1.03, next, 1), at(u, 0.88, next, 1), at(t, 0.88, top, 1));
      quad(floor, at(t, 0.9, top - well, 0.9), at(u, 0.9, next - well, 0.9), at(u, 0, next - well, 0.9), at(t, 0, top - well, 0.9));
    }
    const h = half(0), t = this.rim(0);
    face(low, [-h * 0.62, -high * 0.5, long / 2], [h * 0.62, -high * 0.5, long / 2], [h * 0.84, line, long / 2], [-h * 0.84, line, long / 2]);
    face(body, [-h * 0.84, line, long / 2], [h * 0.84, line, long / 2], [h, t, long / 2], [-h, t, long / 2]);
    return this.add(mesh(low), boot).add(mesh(body), side).add(mesh(edge), rim).add(mesh(floor), deck);
  }

  /** A cloth between three or four corners, blown out towards +x by `belly`. */
  sail(colour: string, corners: readonly P3[], belly = 0.6, battens?: string): this {
    const [a, b, c, d = c] = corners as [P3, P3, P3, P3?], n = 5, out: number[] = [], ribs: number[] = [], kept = this.glow;
    const at = (u: number, v: number): P3 => {
      const p = [0, 1, 2].map(k => (a[k]! * (1 - u) + b[k]! * u) * (1 - v) + (d[k]! * (1 - u) + c[k]! * u) * v) as unknown as [number, number, number];
      p[0] += belly * Math.sin(Math.PI * Math.min(u * 0.9 + 0.05, 1)) * (0.35 + Math.sin(Math.PI * v) * 0.75);
      return p;
    };
    const index: number[] = [], strips: number[] = [];
    for (let j = 0; j <= n; j++) for (let i = 0; i <= 4; i++) out.push(...at(i / 4, j / n));
    for (let j = 0; j < n; j++) for (let i = 0; i < 4; i++) { const q = j * 5 + i; index.push(q, q + 1, q + 6, q, q + 6, q + 5); }
    if (battens) for (let j = 1; j < n; j++) for (let i = 0; i <= 4; i++) { const p = at(i / 4, j / n), k = ribs.length / 3; ribs.push(...p, p[0], p[1] + 0.16, p[2]); if (i < 4) strips.push(k, k + 2, k + 3, k, k + 3, k + 1); }
    const smooth = (points: number[], faces: number[]): BufferGeometry => { const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(points), 3)); g.setIndex(faces); g.computeVertexNormals(); return g; };
    this.glow = SAIL; this.add(smooth(out, index), colour);
    if (battens) this.at(0.05, 0, 0, 0, () => this.add(smooth(ribs, strips), battens));
    this.glow = kept;
    return this;
  }
  /** A spar that swings with its sail. */
  boom(colour: string, a: P3, b: P3, thick: number): this { const kept = this.glow; this.glow = SAIL; this.beam(colour, a, b, thick); this.glow = kept; return this; }
  /** Someone aboard, standing or sitting. */
  hand(x: number, y: number, z: number, shirt: string, hat = CREAM, sitting = false): this {
    const h = sitting ? 0.62 : 1;
    if (!sitting) this.box(INK, 0.3, 0.42, 0.22, x, y, z);
    this.taper(shirt, 0.42, 0.28, 0.34, 0.24, 0.46, x, y + h - 0.6, z).ball(SKIN, 0.15, x, y + h, z);
    return this.post(hat, 0.26, 0.2, 0.07, x, y + h + 0.07, z, 7).post(hat, 0.15, 0.12, 0.12, x, y + h + 0.1, z, 6);
  }
  /** A funnel that leans back, banded near its top. */
  funnel(colour: string, band: string, r: number, h: number, x: number, y: number, z: number, lean = 0.12): this {
    return this.at(x, y, z, { x: lean }, () => { this.post(colour, r, r, h, 0, 0, 0, 14).post(band, r * 1.03, r * 1.03, h * 0.2, 0, h * 0.62, 0, 14).post('#2f3350', r * 1.02, r * 1.02, h * 0.12, 0, h * 0.88, 0, 14); }, [1, 1, 1.25]);
  }
  /** A deckhouse with a row of windows down both sides. */
  house(colour: string, w: number, h: number, d: number, x: number, y: number, z: number, n = 0, roof = CREAM): this {
    this.box(colour, w, h, d, x, y, z).box(roof, w + 0.3, 0.14, d + 0.3, x, y + h, z);
    const pitch = d / Math.max(n, 1);
    return this.lit(() => { for (let i = 0; i < n; i++) for (const s of [-1, 1]) this.box(GLASS, 0.06, h * 0.4, pitch * 0.55, x + s * (w / 2 + 0.01), y + h * 0.36, z - d / 2 + (i + 0.5) * pitch); });
  }
  lamp(colour: string, x: number, y: number, z: number, r = 0.14): this { return this.lit(() => this.ball(colour, r, x, y, z), 1); }
  /** A strip of flag blowing aft. */
  flag(colour: string, x: number, y: number, z: number, long = 1, high = 0.6): this { const f = [[0, 0], [0.4, 0.12], [0.7, -0.1], [1, 0.06]] as const; for (let i = 0; i < 3; i++) { const [a, p] = f[i]!, [b, q] = f[i + 1]!; this.face(colour, [x + p * long, y - high, z + a * long], [x + q * long, y - high, z + b * long], [x + q * long, y, z + b * long], [x + p * long, y, z + a * long]); } return this; }
}
export type { P2, P3 };
