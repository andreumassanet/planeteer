/** Where every tree of the world stands: the same for everyone, from the ground and a hash of the place. */
import { snowlineAt, type Mix, type Mood } from '../moods/mood.ts';
import type { Atlas } from './atlas.ts';
import { latOf, lift, scaleAt, TILE } from './chart.ts';
import type { Layers } from './layers.ts';
import { HABITS, KINDS } from './trees.ts';

/** Map units a bed is wide: trees are sown a bed at a time, so a bed's trees never depend on what goes round it. */
export const BED = 256;
const SPACING = 11;
/** The most trees a square may hold. */
export const MOST = 4096;
/** Moves `at` to where a tree would stand in a town: 0 nowhere, 1 along a street, 2 in a park. */
export type Verge = (at: { x: number; z: number }) => 0 | 1 | 2;
export const WOODED = 1, FRESH = 2, LEAVING = 4;

/** What was sown last, one row a tree. */
export const sown = {
  count: 0,
  dx: new Float32Array(MOST), dz: new Float32Array(MOST), kind: new Uint8Array(MOST), size: new Float32Array(MOST),
  yaw: new Uint8Array(MOST), tone: new Uint8Array(MOST), rank: new Uint8Array(MOST), snow: new Uint8Array(MOST), flags: new Uint8Array(MOST),
};

const spin = (h: number): number => { h = Math.imul(h ^ (h >>> 16), 0x45d9f3b); h = Math.imul(h ^ (h >>> 13), 0x5bd1e995); return (h ^ (h >>> 15)) >>> 0; };
const grain = (a: number, b: number, c: number): number => spin(Math.imul(a, 73856093) ^ Math.imul(b, 19349663) ^ Math.imul(c, 83492791));
const ONE = 1 / 4294967296;
const smooth = (a: number, b: number, v: number): number => { const t = Math.min(Math.max((v - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
/** Soft lumps, a cell wide. */
function lumps(x: number, z: number, salt: number): number {
  const i = Math.floor(x), j = Math.floor(z), f = smooth(0, 1, x - i), g = smooth(0, 1, z - j);
  return ((grain(i, j, salt) * (1 - f) + grain(i + 1, j, salt) * f) * (1 - g) + (grain(i, j + 1, salt) * (1 - f) + grain(i + 1, j + 1, salt) * f) * g) * ONE;
}

/** Running shares of the kinds; the last is their sum. */
type Table = Float32Array;
const fill = (moods: Mood[], shares: Float32Array, of: 'woods' | 'farms' | 'towns', out: Table): void => {
  out.fill(0);
  for (let m = 0; m < moods.length; m++) if (shares[m]! > 0.01) {
    const mix: Mix = moods[m]![of];
    for (let k = 0; k < KINDS.length; k++) out[k]! += (mix[KINDS[k]!] ?? 0) * shares[m]!;
  }
  for (let k = 1; k < KINDS.length; k++) out[k]! += out[k - 1]!;
};
const choose = (table: Table, u: number): number => {
  const at = u * table[KINDS.length - 1]!;
  for (let k = 0; k < KINDS.length; k++) if (at < table[k]!) return k;
  return -1;
};
const PALM = KINDS.indexOf('palm'), JUNGLE = KINDS.indexOf('jungle'), ACACIA = KINDS.indexOf('acacia'), CACTUS = KINDS.indexOf('cactus'), PINE = KINDS.indexOf('pine'), BENT = KINDS.indexOf('bent'), SNAG = KINDS.indexOf('snag'), CEIBA = KINDS.indexOf('ceiba');

export class Planter {
  private readonly shares: Float32Array;
  private readonly woods = new Float32Array(KINDS.length);
  private readonly farms = new Float32Array(KINDS.length);
  private readonly towns = new Float32Array(KINDS.length);
  private readonly a = new Float32Array(4);
  private readonly b = new Float32Array(4);
  private readonly spot = { x: 0, z: 0 };

  constructor(private readonly layers: Layers, private readonly atlas: Atlas, private readonly moods: Mood[], private readonly taken: (x: number, z: number) => boolean, private readonly verge: Verge) {
    this.shares = new Float32Array(moods.length);
  }

  /** Room enough for the places a square has for a tree. */
  sites(z: number, size: number): number { const n = Math.max(this.across(z), this.across(z + size)) + 1; return (size / BED) ** 2 * n * n; }
  private across(z: number): number { return Math.max(Math.round((BED * scaleAt(z)) / SPACING), 2); }

  /**
   * Fills `sown` for a square from one layer. `before` holds what stood at each site, kind + 1, and is brought up
   * to date: what is new is marked fresh, what is gone stays marked as leaving.
   */
  sow(x: number, z: number, size: number, layer: number, before: Uint8Array): void {
    sown.count = 0;
    const tile = this.layers.tile(layer, x, z), beds = size / BED;
    if (!tile) return;
    const texel = (TILE * 2 ** layer) / 256, left = Math.floor(x / (texel * 256)) * texel * 256, top = Math.floor(z / (texel * 256)) * texel * 256;
    const { heights, a: A, b: B } = tile, { a, b } = this, away = Math.abs(latOf(z + size / 2)), tropical = away < 27, tundra = away > 67, { spot } = this;
    let site = 0;
    for (let bj = 0; bj < beds; bj++) for (let bi = 0; bi < beds; bi++) {
      const cx = x + bi * BED, cz = z + bj * BED, scale = scaleAt(cz + BED / 2), n = this.across(cz + BED / 2), step = BED / n;
      const I = cx / BED, J = cz / BED, seed = grain(I, J, 7), broad = 2 ** Math.round(Math.log2(scale)) / 64;
      this.atlas.moods(cx + BED / 2, cz + BED / 2, this.shares);
      fill(this.moods, this.shares, 'woods', this.woods); fill(this.moods, this.shares, 'farms', this.farms); fill(this.moods, this.shares, 'towns', this.towns);
      let line = 0;
      for (let m = 0; m < this.moods.length; m++) line += this.shares[m]! * this.moods[m]!.ground.snowline;
      line = lift(snowlineAt(line, away));
      const desert = this.farms[CACTUS]! - this.farms[CACTUS - 1]! + this.woods[CACTUS]! - this.woods[CACTUS - 1]! > 0.1;
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++, site++) {
        const h = spin(seed + j * 64 + i), h2 = spin(h ^ 0x5bf03635), h3 = spin(h2 ^ 0x1f123bb5), dice = (h2 & 0xffff) / 65536, pick = (h2 >>> 16) / 65536;
        const old = before[site]!;
        let px = cx + (i + (h & 0xfff) / 4096) * step, pz = cz + (j + ((h >>> 12) & 0xfff) / 4096) * step;
        let kind = -1, grown = 1, wooded = 0;

        const u = Math.min(Math.max((px - left) / texel - 0.5, 0), 254.99), v = Math.min(Math.max((pz - top) / texel - 0.5, 0), 254.99), ui = u | 0, vi = v | 0, f = u - ui, g = v - vi, o = vi * 256 + ui;
        const w0 = (1 - f) * (1 - g) / 255, w1 = f * (1 - g) / 255, w2 = (1 - f) * g / 255, w3 = f * g / 255, q = o * 4;
        for (let c = 0; c < 4; c++) {
          a[c] = A[q + c]! * w0 + A[q + 4 + c]! * w1 + A[q + 1024 + c]! * w2 + A[q + 1028 + c]! * w3;
          b[c] = B[q + c]! * w0 + B[q + 4 + c]! * w1 + B[q + 1024 + c]! * w2 + B[q + 1028 + c]! * w3;
        }
        const s = (b[3]! * 255 - 128) / 127, coast = Math.sign(s) * s * s * 512 * 2 ** layer * scale;
        const ground = (heights[o]! * w0 + heights[o + 1]! * w1 + heights[o + 256]! * w2 + heights[o + 257]! * w3) * 255;
        // Most places are bare: only those that may bear a tree pay for what follows.
        const most = a[1]! > 0.4 ? 0.3 : Math.max(a[0]! > 0.36 ? 0.95 : 0, a[2]! > 0.45 ? 0.88 : 0, b[2]! > 0.4 ? 0.29 : 0.262);
        if (dice < most && away < 72 && coast > 3 && ground > (a[0]! > 0.5 ? 0.3 : 1) && a[3]! < 0.3 && b[1]! < 0.42 && ground < line + 30) {
          const l = ui ? o - 1 : o, t = vi ? o - 256 : o, slope = Math.hypot(heights[o + 1]! - heights[l]!, heights[o + 256]! - heights[t]!) / (2 * texel * scale);
          const patch = lumps(px * broad, pz * broad, 3);
          // Neighbours are mostly of a kind.
          const like = (h3 & 7) < 4 ? grain(Math.floor(px * broad * 1.3 + patch * 2), Math.floor(pz * broad * 1.3 - patch * 2), 5) * ONE : pick;
          if (slope < (a[0]! > 0.5 ? 1.55 : 1.15)) {
            const woods = a[0]!, shore = tropical && coast < 46 && ground < 14;
            if (a[1]! > 0.4) {
              spot.x = px; spot.z = pz;
              const where = this.verge(spot);
              if (where === 2 ? dice < 0.3 : where && dice < 0.13) { kind = shore && pick < 0.7 ? PALM : choose(this.towns, pick); grown = where === 2 ? 0.85 : 0.6; px = spot.x; pz = spot.z; }
            } else if (dice < smooth(0.36, 0.52, woods) * (b[2]! > 0.5 && woods < 0.55 ? 0.28 : 0.95)) {
              kind = shore && pick < 0.55 ? PALM : choose(this.woods, like); wooded = WOODED;
              // Where the wood closes, umbrellas give way to full crowns.
              if (kind === ACACIA && woods > 0.8 && pick < 0.75) kind = JUNGLE;
              grown = kind === PALM ? 1.3 : coast < 50 ? 0.82 : woods < 0.6 ? 0.88 : 1;
            } else if (a[2]! > 0.45 && slope < 0.5) {
              // Orchards by the plot, a line of trees along others, and lone ones.
              const plot = grain(I * 8 + Math.floor(i / 7), J * 8 + Math.floor(j / 7), 11) * ONE, whose = (plot * 57) % 1;
              if (plot < 0.2) {
                if (dice < 0.88 && i % 7 && j % 7) { kind = choose(this.farms, whose); px = cx + (i + 0.5) * step; pz = cz + (j + 0.5) * step; grown = 0.85; }
              } else if (plot < 0.42) {
                const down = plot < 0.31;
                if (dice < 0.85 && (down ? i : j) % 7 === 0) { kind = choose(this.farms, whose); if (down) px = cx + (i + 0.5) * step; else pz = cz + (j + 0.5) * step; grown = 0.9; }
              } else if (dice < 0.016) kind = choose(pick < 0.5 ? this.farms : this.woods, (pick * 2) % 1);
            } else if (tundra) { if (dice < 0.02 && ground < 40) { kind = choose(this.woods, like); grown = 0.4; } }
            else if (shore && dice < (b[0]! > 0.6 ? 0.05 : 0.26)) kind = PALM;
            else if (b[2]! > 0.4) { if (dice < 0.05 + 0.24 * smooth(0.4, 0.75, patch)) { kind = desert && ground < 330 && pick < 0.75 ? CACTUS : choose(this.woods, like); grown = kind === CACTUS ? 1 : 0.72; } }
            else if (b[0]! > 0.5) { if (dice < 0.008) { kind = choose(this.woods, like); grown = 0.7; } }
            else if (dice < 0.012 + 0.15 * smooth(0.5, 0.85, patch)) { kind = choose(this.woods, like); grown = 0.85; }
            if (kind >= 0 && a[1]! > 0.08 && a[1]! <= 0.4) { spot.x = px; spot.z = pz; if (this.verge(spot)) { px = spot.x; pz = spot.z; } else kind = -1; }
            // The wind off the sea bends pines, giants stand out of the jungle, and some have been dead a while.
            const odd = (h3 >>> 16) & 255;
            if (kind === PINE && coast < 70 && a[1]! < 0.1) kind = BENT;
            else if (kind === JUNGLE && wooded && odd < 9) { kind = CEIBA; grown = 1; }
            else if (kind >= 0 && kind !== PALM && kind !== CACTUS && a[1]! < 0.1 && a[2]! < 0.3 && odd < (ground > line - 140 ? 22 : wooded ? 2 : 9)) kind = SNAG;
            if (kind >= 0 && this.taken(px, pz)) kind = -1;
          }
        }
        before[site] = kind + 1;
        if (old && old !== kind + 1) this.put(old - 1, px - x, pz - z, 0.85, h >>> 24, h3, 0.5, LEAVING, 0);
        if (kind >= 0) {
          const tone = 0.62 * lumps(px * broad * 0.8 + 40, pz * broad * 0.8, 9) + 0.38 * ((h3 >>> 8) & 255) / 255;
          this.put(kind, px - x, pz - z, grown, h >>> 24, h3, tone, wooded | (old === kind + 1 ? 0 : FRESH), Math.min(Math.max(b[1]! * 2.6, (ground - line + 45) / 80), 1));
        }
      }
    }
  }

  private put(kind: number, dx: number, dz: number, grown: number, rank: number, h: number, tone: number, flags: number, snow: number): void {
    const k = sown.count;
    if (k === MOST) return;
    sown.count++;
    const vary = (h >>> 24) / 255, tall = kind === JUNGLE && (h & 0x78) === 0x18 ? 1.45 : 1;
    sown.dx[k] = dx; sown.dz[k] = dz; sown.kind[k] = kind; sown.yaw[k] = (h >>> 16) & 255; sown.tone[k] = tone * 255; sown.rank[k] = rank;
    sown.size[k] = HABITS[KINDS[kind]!].size * grown * tall * (0.74 + vary * 0.56); sown.snow[k] = snow * 255; sown.flags[k] = flags;
  }
}
