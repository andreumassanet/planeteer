/** Paints the tiles of the chart: flat washes from the land cover, relief in three tones, depths, the inked coast and frontiers. */
import { BARE, coverTile, NONE, openCover, sheetTile, SNOW, WATER } from '../planet/cover.ts';

export type PaperAsk = { base: string } | { want: string[] };
export interface PaperTile { key: string; image: ImageBitmap; whole: boolean }

const SIDE = 256, PAD = 8, WIDE = SIDE + PAD * 2;
const HOSTS = ['https://elevation-tiles-prod.s3.amazonaws.com/terrarium', 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium'];
type Ink = readonly [number, number, number];
const ink = (hex: string): Ink => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)) as unknown as Ink;
const mixed = (a: Ink, b: Ink, t: number): Ink => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** By class: none, woods, scrub, grass, fields, built, bare, snow, water, marsh. */
const LAND = ['#efd9a6', '#8fb27c', '#cdc586', '#bfcd8b', '#ecd595', '#e08a6e', '#f0d5a3', '#fbf6e6', '#86c1c4', '#a3c39a'].map(ink);
const LIT = LAND.map(c => mixed(c, ink('#fff6dc'), 0.42)), SHADE = LAND.map(([r, g, b]): Ink => [r * 0.69, g * 0.7, b * 0.93]), HIGH = ink('#d9b48c');
const DEPTHS: readonly [number, Ink][] = [[-70, ink('#b4dac8')], [-600, ink('#95c9c4')], [-2600, ink('#7dbabf')], [-4600, ink('#6babb8')], [-1e5, ink('#5d9db0')]];
const SHORE = ink('#dcecd2'), COAST = ink('#27506f'), LAKE = ink('#5f9fab');

let opened: Promise<void> | undefined, turn = 0, base = '/';
let wanted: string[] = [], lines: { points: Float64Array; box: [number, number, number, number] }[] = [];
const classes = new Map<string, Promise<Uint8Array>>(), reliefs = new Map<string, Promise<Float32Array | null>>(), done = new Map<string, boolean>(), busy = new Set<string>(), failed = new Map<string, number>();
/** Milliseconds before a tile that failed is tried again. */
const PATIENCE = 6000;

function keep<T>(map: Map<string, Promise<T>>, key: string, limit: number, make: () => Promise<T>): Promise<T> {
  const known = map.get(key);
  if (known) { map.delete(key); map.set(key, known); return known; }
  const made = make();
  map.set(key, made); made.catch(() => map.delete(key));
  if (map.size > limit) map.delete(map.keys().next().value!);
  return made;
}
const cover = (z: number, x: number, y: number): Promise<Uint8Array> => {
  const n = 2 ** z, u = ((x % n) + n) % n;
  if (y < 0 || y >= n) return Promise.resolve(new Uint8Array(65536));
  return keep(classes, `${z}/${u}/${y}`, 160, () => z < 8 ? sheetTile(z, u, y) : coverTile(z, u, y).catch(() => sheetTile(z, u, y)));
};
const relief = (z: number, x: number, y: number): Promise<Float32Array | null> => keep(reliefs, `${z}/${x}/${y}`, 48, async () => {
  const answer = await fetch(`${HOSTS[turn++ % 2]}/${z}/${x}/${y}.png`);
  if (!answer.ok) throw new Error('no relief');
  const image = await createImageBitmap(await answer.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), context = new OffscreenCanvas(SIDE, SIDE).getContext('2d', { willReadFrequently: true })!;
  context.drawImage(image, 0, 0); image.close();
  const p = context.getImageData(0, 0, SIDE, SIDE).data, out = new Float32Array(65536);
  for (let i = 0; i < 65536; i++) out[i] = p[i * 4]! * 256 + p[i * 4 + 1]! + p[i * 4 + 2]! / 256 - 32768;
  return out;
});

/** The classes of a tile with a margin of its neighbours, each pixel what most of those round it are. */
async function sheet(z: number, x: number, y: number): Promise<Uint8Array> {
  const around = await Promise.all(Array.from({ length: 9 }, (_, i) => cover(z, x + (i % 3) - 1, y + Math.floor(i / 3) - 1)));
  const raw = new Uint8Array(WIDE * WIDE), out = new Uint8Array(WIDE * WIDE), votes = new Uint8Array(10);
  for (let v = 0; v < WIDE; v++) for (let u = 0; u < WIDE; u++) {
    const a = u - PAD, b = v - PAD, tile = around[(b < 0 ? 0 : b < SIDE ? 1 : 2) * 3 + (a < 0 ? 0 : a < SIDE ? 1 : 2)]!;
    raw[v * WIDE + u] = tile[((b + SIDE) % SIDE) * SIDE + ((a + SIDE) % SIDE)]!;
  }
  const reach = z >= 6 ? 2 : 1;
  for (let v = 0; v < WIDE; v++) for (let u = 0; u < WIDE; u++) {
    votes.fill(0);
    let best = raw[v * WIDE + u]!, most = 0;
    for (let j = -reach; j <= reach; j++) for (let i = -reach; i <= reach; i++) {
      const s = Math.min(Math.max(v + j, 0), WIDE - 1) * WIDE + Math.min(Math.max(u + i, 0), WIDE - 1), c = raw[s]!, n = (votes[c]! += i || j ? 1 : 2);
      if (n > most) { most = n; best = c; }
    }
    out[v * WIDE + u] = best;
  }
  return out;
}

const hash = (x: number, y: number): number => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
/** The hand's unsteadiness, the same on both sides of a seam. */
function wobble(x: number, y: number, size: number): number {
  const u = x / size, v = y / size, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b);
  return (hash(i, j) * (1 - s) + hash(i + 1, j) * s) * (1 - t) + (hash(i, j + 1) * (1 - s) + hash(i + 1, j + 1) * s) * t - 0.5;
}

function paint(z: number, x: number, y: number, kinds: Uint8Array, heights: Float32Array | null): ImageBitmap {
  const canvas = new OffscreenCanvas(SIDE, SIDE), context = canvas.getContext('2d')!, image = context.createImageData(SIDE, SIDE), d = image.data;
  const half = z > 0 ? SIDE / 2 : SIDE, left = z > 0 ? (x % 2) * half : 0, top = z > 0 ? (y % 2) * half : 0, metre = (40075017 / 2 ** Math.max(z - 1, 0) / SIDE);
  const at = (u: number, v: number): number => {
    const a = Math.min(Math.max(left + (u * half) / SIDE, 0), SIDE - 1.001), b = Math.min(Math.max(top + (v * half) / SIDE, 0), SIDE - 1.001), i = Math.floor(a), j = Math.floor(b), s = a - i, t = b - j, k = j * SIDE + i;
    return (heights![k]! * (1 - s) + heights![k + 1]! * s) * (1 - t) + (heights![k + SIDE]! * (1 - s) + heights![k + SIDE + 1]! * s) * t;
  };
  const wet = new Uint8Array(WIDE * WIDE);
  const latitude = (v: number): number => (Math.atan(Math.sinh(Math.PI * (1 - (2 * (y + v / SIDE)) / 2 ** z))) * 180) / Math.PI;
  for (let v = 0; v < WIDE; v++) {
    const far = Math.abs(latitude(v - PAD)) > 58;
    for (let u = 0; u < WIDE; u++) {
      const i = v * WIDE + u, k = kinds[i]!;
      if (k === NONE) { const land = heights !== null && at(u - PAD, v - PAD) > 2; kinds[i] = land ? (far ? SNOW : BARE) : NONE; wet[i] = land ? 0 : 1; }
      // Water the survey maps along a coast is the sea; what stands higher is a lake.
      else if (k === WATER) wet[i] = heights === null || at(u - PAD, v - PAD) < 3 ? 1 : 2;
    }
  }
  const relief = 3.4 * 1.32 ** Math.max(9 - z, 0) / Math.max(Math.cos((latitude(128) * Math.PI) / 180), 0.2), steep = Math.min(relief, 60) / metre;
  for (let v = 0; v < SIDE; v++) for (let u = 0; u < SIDE; u++) {
    const i = (v + PAD) * WIDE + u + PAD, o = (v * SIDE + u) * 4, w = wet[i]!, gx = x * SIDE + u, gy = y * SIDE + v, n = wobble(gx, gy, 7) + wobble(gx, gy, 23) * 0.8;
    let c: Ink;
    if (w === 0) {
      const k = kinds[i]!, h = heights ? at(u, v) : 0;
      let slope = 0;
      if (heights) slope = ((at(u + 2, v) - at(u - 2, v)) + (at(u, v + 2) - at(u, v - 2)) * 0.8) * steep * 0.5;
      const lit = slope + n * 0.13;
      // Falling to the south-east is shade; the light comes over the left shoulder.
      c = LAND[k]!;
      if (h > 900) c = mixed(c, HIGH, Math.min((h - 900 + n * 500) / 5200, 0.4) * (k === SNOW ? 0.2 : 1));
      c = lit < -0.2 ? mixed(c, SHADE[k]!, Math.min((-lit - 0.2) * 14, 1)) : lit > 0.2 ? mixed(c, LIT[k]!, Math.min((lit - 0.2) * 12, 1)) : c;
    } else {
      let near = 9, land = false;
      for (let r = 1; r <= 6 && near === 9; r++) if (!wet[i - r] || !wet[i + r] || !wet[i - r * WIDE] || !wet[i + r * WIDE] || !wet[i + (r * 5 >> 3) * (WIDE + 1) + (r > 3 ? 0 : 0)] || !wet[i - (r * 5 >> 3) * (WIDE + 1)] || !wet[i + (r * 5 >> 3) * (WIDE - 1)] || !wet[i - (r * 5 >> 3) * (WIDE - 1)]) near = r;
      if (near === 1) land = true;
      if (w === 2) c = land ? LAKE : LAND[WATER]!;
      else {
        const h = heights ? Math.min(at(u, v), -1) * (1 + n * 0.09) : -300;
        c = DEPTHS.find(([depth]) => h > depth)![1];
        if (land) c = COAST; else if (near <= (z > 4 ? 5 : 3)) c = mixed(c, SHORE, near <= 3 ? 0.75 : 0.4);
      }
    }
    const grain = 1 + (hash(gx, gy) - 0.5) * 0.035;
    d[o] = c[0] * grain; d[o + 1] = c[1] * grain; d[o + 2] = c[2] * grain; d[o + 3] = 255;
  }
  context.putImageData(image, 0, 0);
  frontiers(context, z, x, y);
  return canvas.transferToImageBitmap();
}

function frontiers(context: OffscreenCanvasRenderingContext2D, z: number, x: number, y: number): void {
  const n = 2 ** z, margin = 8 / SIDE, path = new Path2D();
  let some = false;
  for (const { points, box } of lines) {
    if (box[0] * n > x + 1 + margin || box[2] * n < x - margin || box[1] * n > y + 1 + margin || box[3] * n < y - margin) continue;
    some = true;
    let lastX = NaN, lastY = NaN;
    for (let i = 0; i < points.length; i += 2) {
      const px = (points[i]! * n - x) * SIDE, py = (points[i + 1]! * n - y) * SIDE;
      if (i && i < points.length - 2 && Math.abs(px - lastX) + Math.abs(py - lastY) < 1.2) continue;
      if (i) path.lineTo(px, py); else path.moveTo(px, py);
      lastX = px; lastY = py;
    }
  }
  if (!some) return;
  context.lineJoin = context.lineCap = 'round';
  context.strokeStyle = '#d9432a2e'; context.lineWidth = z < 3 ? 2.5 : 7; context.stroke(path);
  context.strokeStyle = z < 3 ? '#8f3a4499' : '#8f3a44d9'; context.lineWidth = z < 3 ? 0.8 : 1.5; context.stroke(path);
}

async function make(key: string): Promise<void> {
  const [z, x, y] = key.split('/').map(Number) as [number, number, number];
  let whole = false, heights: Float32Array | null | undefined;
  const send = (kinds: Uint8Array): void => { const image = paint(z, x, y, kinds.slice(), heights ?? null); postMessage({ key, image, whole } satisfies PaperTile, { transfer: [image] }); };
  const height = (z > 0 ? relief(z - 1, x >> 1, y >> 1) : relief(0, 0, 0)).catch(() => null).then(h => { heights = h; });
  const [kinds] = await Promise.all([sheet(z, x, y), Promise.race([height, new Promise(r => setTimeout(r, 700))])]);
  if (heights === undefined) { send(kinds); await height; if (!heights) { done.set(key, false); return; } }
  whole = heights !== null;
  send(kinds); done.set(key, whole);
}

function pump(): void {
  for (const key of wanted) {
    if (busy.size >= 8) return;
    if (busy.has(key) || done.has(key) || (failed.get(key) ?? 0) > performance.now()) continue;
    busy.add(key);
    make(key).then(() => failed.delete(key), () => { failed.set(key, performance.now() + PATIENCE); setTimeout(pump, PATIENCE + 50); }).finally(() => { busy.delete(key); pump(); });
  }
}

/** Frontiers are kept as runs of steps in hundredths of a degree. */
async function survey(): Promise<void> {
  const runs = await (await fetch(`${base}data/borders.json`)).json() as number[][];
  lines = runs.map(run => {
    const points = new Float64Array(run.length), box: [number, number, number, number] = [2, 2, -1, -1];
    for (let i = 0, lon = 0, lat = 0; i < run.length; i += 2) {
      lon += run[i]!; lat += run[i + 1]!;
      const px = (points[i] = lon / 36000 + 0.5), py = (points[i + 1] = 0.5 - Math.asinh(Math.tan((Math.min(Math.max(lat / 100, -84), 84) * Math.PI) / 180)) / Math.PI / 2);
      box[0] = Math.min(box[0], px); box[1] = Math.min(box[1], py); box[2] = Math.max(box[2], px); box[3] = Math.max(box[3], py);
    }
    return { points, box };
  });
}

self.onmessage = async ({ data }: MessageEvent<PaperAsk>) => {
  if ('base' in data) { base = new URL(data.base, self.location.origin).href; opened = Promise.all([openCover(base), survey()]).then(() => undefined, () => undefined); return; }
  await opened;
  for (const key of done.keys()) if (!data.want.includes(key)) done.delete(key);
  wanted = data.want; pump();
};
