/** ESA WorldCover read straight out of its cloud-optimised GeoTIFFs, a block at a time. */
import { FINEST_ZOOM } from './chart.ts';

export const NONE = 0, WOODS = 1, SCRUB = 2, GRASS = 3, FIELDS = 4, BUILT = 5, BARE = 6, SNOW = 7, WATER = 8, MARSH = 9;

const CODE = new Uint8Array(256);
for (const [value, kind] of [[10, WOODS], [20, SCRUB], [30, GRASS], [40, FIELDS], [50, BUILT], [60, BARE], [70, SNOW], [80, WATER], [90, MARSH], [95, WOODS], [100, GRASS]] as const) CODE[value] = kind;

const BLOCK = 1024;
/** A block is a megabyte, a sheet a quarter of one, and a phone has few to spare. */
const KEPT_BLOCKS = 14, KEPT_SHEETS = 24;
interface Level { width: number; height: number; across: number; offsets: number[]; sizes: number[] }

let sources = new Set<string>(), sheets = new Set<string>(), base = '/';
const directories = new Map<string, Promise<Level[]>>();
const blocks = new Map<string, Promise<Uint8Array>>();
const world = new Map<string, Promise<Uint8Array | null>>();

/** A map that forgets its oldest entries and never remembers a failure. */
function remember<T>(map: Map<string, Promise<T>>, key: string, limit: number, make: () => Promise<T>): Promise<T> {
  const known = map.get(key);
  if (known) { map.delete(key); map.set(key, known); return known; }
  const made = make();
  map.set(key, made);
  made.catch(() => map.delete(key));
  if (map.size > limit) map.delete(map.keys().next().value!);
  return made;
}

export async function openCover(at: string): Promise<void> {
  base = at;
  const index = await (await fetch(`${base}data/cover/index.json`)).json() as { tiles: string[]; sources: string };
  sheets = new Set(index.tiles);
  sources = new Set(index.sources.split(' '));
}

async function range(url: string, from: number, to: number): Promise<ArrayBuffer> {
  const answer = await fetch(url, { headers: { Range: `bytes=${from}-${to}` }, signal: AbortSignal.timeout(12000) });
  // Anything else may be the whole file, a hundred megabytes of it.
  if (answer.status !== 206) { void answer.body?.cancel(); throw new Error(`cover ${answer.status}`); }
  return answer.arrayBuffer();
}

/** The overviews of a file, coarsest last; its whole directory sits in the first 28 KB. */
function directory(name: string): Promise<Level[]> {
  return remember(directories, name, 60, async () => {
    const view = new DataView(await range(urlOf(name), 0, 28671)), levels: Level[] = [];
    for (let at = view.getUint32(4, true); at;) {
      const count = view.getUint16(at, true), tags = new Map<number, number[]>();
      for (let i = 0; i < count; i++) {
        const o = at + 2 + i * 12, tag = view.getUint16(o, true), kind = view.getUint16(o + 2, true), n = view.getUint32(o + 4, true);
        if (![256, 257, 324, 325].includes(tag)) continue;
        const wide = kind === 4 ? 4 : 2, from = n * wide <= 4 ? o + 8 : view.getUint32(o + 8, true);
        tags.set(tag, Array.from({ length: n }, (_, k) => (wide === 4 ? view.getUint32(from + k * 4, true) : view.getUint16(from + k * 2, true))));
      }
      const width = tags.get(256)![0]!;
      levels.push({ width, height: tags.get(257)![0]!, across: Math.ceil(width / BLOCK), offsets: tags.get(324)!, sizes: tags.get(325)! });
      at = view.getUint32(at + 2 + count * 12, true);
    }
    return levels;
  });
}
const urlOf = (name: string): string => `${base}worldcover/ESA_WorldCover_10m_2021_v200_${name}_Map.tif`;

function block(name: string, level: Level, index: number): Promise<Uint8Array> {
  return remember(blocks, `${name}/${level.width}/${index}`, KEPT_BLOCKS, async () => {
    const from = level.offsets[index]!, size = level.sizes[index]!;
    if (!size) return new Uint8Array(BLOCK * BLOCK);
    const packed = await range(urlOf(name), from, from + size - 1);
    const stream = new Blob([packed]).stream().pipeThrough(new DecompressionStream('deflate'));
    const data = new Uint8Array(await new Response(stream).arrayBuffer());
    for (let i = 0; i < data.length; i++) data[i] = CODE[data[i]!]!;
    return data;
  });
}

const nameOf = (lat: number, lon: number): string => {
  const a = Math.floor(lat / 3) * 3, b = Math.floor(lon / 3) * 3;
  return `${a < 0 ? 'S' : 'N'}${String(Math.abs(a)).padStart(2, '0')}${b < 0 ? 'W' : 'E'}${String(Math.abs(b)).padStart(3, '0')}`;
};

/** The classes of a 256 pixel web tile, from the survey itself from zoom 8 in. */
export async function coverTile(z: number, x: number, y: number): Promise<Uint8Array> {
  if (z < 8) return sheetTile(z, x, y);
  const out = new Uint8Array(65536), n = 2 ** z, pick = 3 + Math.min(FINEST_ZOOM - z, 3);
  const lons = Float64Array.from({ length: 256 }, (_, i) => ((x + (i + 0.5) / 256) / n) * 360 - 180);
  const lats = Float64Array.from({ length: 256 }, (_, j) => (Math.atan(Math.sinh(Math.PI * (1 - (2 * (y + (j + 0.5) / 256)) / n))) * 180) / Math.PI);
  const jobs: Promise<void>[] = [];
  for (let la = Math.floor(lats[255]! / 3) * 3; la <= lats[0]!; la += 3) for (let lo = Math.floor(lons[0]! / 3) * 3; lo <= lons[255]!; lo += 3) {
    const name = nameOf(la, lo);
    if (!sources.has(name)) continue;
    jobs.push(directory(name).then(async levels => {
      const level = levels[Math.min(pick, levels.length - 1)]!;
      const us = new Int32Array(256), vs = new Int32Array(256);
      for (let i = 0; i < 256; i++) {
        const u = Math.floor(((lons[i]! - lo) / 3) * level.width), v = Math.floor(((la + 3 - lats[i]!) / 3) * level.height);
        us[i] = lons[i]! >= lo && u < level.width ? u : -1; vs[i] = lats[i]! >= la && v >= 0 && v < level.height ? v : -1;
      }
      const columns = [...new Set([...us].filter(u => u >= 0).map(u => u >> 10))], rows = [...new Set([...vs].filter(v => v >= 0).map(v => v >> 10))];
      await Promise.all(rows.flatMap(r => columns.map(async c => {
        const data = await block(name, level, r * level.across + c);
        for (let j = 0; j < 256; j++) if (vs[j]! >= 0 && vs[j]! >> 10 === r) for (let i = 0; i < 256; i++) if (us[i]! >= 0 && us[i]! >> 10 === c) out[j * 256 + i] = data[(vs[j]! & 1023) * BLOCK + (us[i]! & 1023)]!;
      })));
    }));
  }
  await Promise.all(jobs);
  return out;
}

/** The baked world at zoom 6, enlarged or thinned to any other; the widest views have sheets of their own, or they would ask for all of it. */
export async function sheetTile(z: number, x: number, y: number): Promise<Uint8Array> {
  const out = new Uint8Array(65536), far = z < 4, step = 2 ** ((far ? 3 : 6) - z), left = x * 256 * step, top = y * 256 * step;
  const jobs: Promise<void>[] = [];
  for (let sy = Math.floor(top / 512); sy * 512 < top + 256 * step; sy++) for (let sx = Math.floor(left / 512); sx * 512 < left + 256 * step; sx++) {
    const name = `${far ? 'far/' : ''}${sx}-${sy}`;
    if (!far && !sheets.has(name)) continue;
    jobs.push(remember(world, name, KEPT_SHEETS, async () => {
      const image = await createImageBitmap(await (await fetch(`${base}data/cover/${name}.png`)).blob(), { colorSpaceConversion: 'none' });
      const context = new OffscreenCanvas(512, 512).getContext('2d', { willReadFrequently: true })!;
      context.drawImage(image, 0, 0); image.close();
      const pixels = context.getImageData(0, 0, 512, 512).data, data = new Uint8Array(262144);
      for (let i = 0; i < data.length; i++) data[i] = Math.round(pixels[i * 4]! / 25);
      return data;
    }).then(data => {
      if (!data) return;
      for (let j = 0; j < 256; j++) {
        const v = Math.floor(top + (j + 0.5) * step) - sy * 512;
        if (v < 0 || v > 511) continue;
        for (let i = 0; i < 256; i++) { const u = Math.floor(left + (i + 0.5) * step) - sx * 512; if (u >= 0 && u < 512) out[j * 256 + i] = data[v * 512 + u]!; }
      }
    }));
  }
  await Promise.all(jobs);
  return out;
}
