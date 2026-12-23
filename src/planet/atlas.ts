/** What a place is called, whose it is, and which poster it belongs to. */
import { latOf, lonOf } from './chart.ts';

export interface Country { name: string; iso: string; style: number; lat: number; lon: number; rank: number }
export interface Town { name: string; lat: number; lon: number; thousands: number; iso: string; capital: boolean }
const W = 3600, H = 1800;

async function pixels(url: string): Promise<Uint8ClampedArray> {
  const image = await createImageBitmap(await (await fetch(url)).blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
  const context = new OffscreenCanvas(W, H).getContext('2d', { willReadFrequently: true })!;
  context.drawImage(image, 0, 0);
  return context.getImageData(0, 0, W, H).data;
}

export class Atlas {
  countries: Country[] = [];
  towns: Town[] = [];
  styles: string[] = [];
  private regions: string[] = [];
  private grid = new Uint8Array(W * H * 3);
  private named = new Uint16Array(W * H);
  /** Towns by one-degree square. */
  private readonly near = new Map<number, Town[]>();

  static async load(base: string): Promise<Atlas> {
    const atlas = new Atlas();
    const [info, grid, regions, places] = await Promise.all([
      fetch(`${base}data/atlas.json`).then(r => r.json() as Promise<{ styles: string[]; countries: [string, string, number, number, number, number][]; regions: string[] }>),
      pixels(`${base}data/atlas.png`), pixels(`${base}data/regions.png`), fetch(`${base}data/places.tsv`).then(r => r.text()),
    ]);
    atlas.styles = info.styles; atlas.regions = info.regions;
    atlas.countries = info.countries.map(([name, iso, style, lat, lon, rank]) => ({ name, iso, style, lat, lon, rank }));
    for (let i = 0; i < W * H; i++) {
      atlas.grid[i * 3] = grid[i * 4]!; atlas.grid[i * 3 + 1] = grid[i * 4 + 1]!; atlas.grid[i * 3 + 2] = grid[i * 4 + 2]!;
      atlas.named[i] = regions[i * 4]! * 256 + regions[i * 4 + 1]!;
    }
    for (const line of places.split('\n')) {
      const [name, lat, lon, thousands, iso] = line.split('\t') as [string, string, string, string, string];
      const town = { name, lat: Number(lat), lon: Number(lon), thousands: Number(thousands), iso: iso.slice(0, 2), capital: iso.endsWith('*') };
      atlas.towns.push(town);
      const key = Math.floor(town.lat) * 1000 + Math.floor(town.lon), list = atlas.near.get(key);
      if (list) list.push(town); else atlas.near.set(key, [town]);
    }
    return atlas;
  }

  private index(lat: number, lon: number): number {
    const u = Math.min(Math.floor(((((lon + 180) % 360) + 360) % 360) * 10), W - 1), v = Math.min(Math.max(Math.floor((90 - lat) * 10), 0), H - 1);
    return v * W + u;
  }
  country(lat: number, lon: number): Country | null { return this.countries[this.grid[this.index(lat, lon) * 3]! - 1] ?? null; }
  region(lat: number, lon: number): string | null { return this.regions[this.named[this.index(lat, lon)]! - 1] ?? null; }
  mood(lat: number, lon: number): number { return this.grid[this.index(lat, lon) * 3 + 1]!; }

  /** Shares of the moods round a place: a soft border some 40 km wide. */
  moods(x: number, z: number, out: Float32Array): void {
    const lat = latOf(z), lon = lonOf(x), wide = 0.22 / Math.max(Math.cos((lat * Math.PI) / 180), 0.2);
    out.fill(0);
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const m = this.mood(lat + j * 0.09, lon + (i * wide) / 2); if (m < out.length) out[m]! += 1 / 25; }
  }

  /** Towns within a degree or so. */
  around(lat: number, lon: number): Town[] {
    const out: Town[] = [];
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) out.push(...(this.near.get((Math.floor(lat) + j) * 1000 + ((((Math.floor(lon) + i + 180) % 360) + 360) % 360) - 180) ?? []));
    return out;
  }
}
