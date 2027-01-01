/** Fetches relief and cover, and hands each tile over ready for the layers. */
import { FINEST_ZOOM, latOf, lift, WORLD } from './chart.ts';
import { mould, type Mould } from './mould.ts';
import { metresIn } from './png.ts';
import { BARE, BUILT, coverTile, FIELDS, GRASS, MARSH, NONE, openCover, SCRUB, sheetTile, SNOW, WATER, WOODS } from './cover.ts';

const SIDE = 256, REACH = 64, WIDE = SIDE + REACH * 2;
/** S3 speaks HTTP/1.1, six at a time a host; it answers to two names. */
const HOSTS = ['https://elevation-tiles-prod.s3.amazonaws.com/terrarium', 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium'];
const AT_ONCE = 8, KEPT = 66;
/** Milliseconds a request may take: one that hangs would hold its place in the queue for ever. */
const PATIENCE = 12000;

export type TileKey = string;
export interface Finished { key: TileKey; heights: Float32Array; a: Uint8Array; b: Uint8Array; first: boolean }
export type Ask = { kind: 'open'; base: string; moulds: Mould[] } | { kind: 'want'; keys: TileKey[] };

interface Raw { metres: Float32Array; cover: Uint8Array }
const raws = new Map<TileKey, Raw>(), sent = new Map<TileKey, number>(), busy = new Set<TileKey>(), failed = new Map<TileKey, number>();
let moulds: Mould[] = [], wanted: TileKey[] = [], opened: Promise<void> | undefined, turn = 0;
const again = new Set<TileKey>();

const parse = (key: TileKey): [number, number, number] => key.split('/').map(Number) as [number, number, number];
const keyOf = (z: number, x: number, y: number): TileKey => `${z}/${((x % 2 ** z) + 2 ** z) % 2 ** z}/${y}`;

async function relief(z: number, x: number, y: number): Promise<Float32Array> {
  const answer = await fetch(`${HOSTS[turn++ % 2]}/${z}/${x}/${y}.png`, { signal: AbortSignal.timeout(PATIENCE) });
  if (!answer.ok) throw new Error(`relief ${answer.status}`);
  return blunted(await metresIn(await answer.arrayBuffer()), 500 * 2 ** (FINEST_ZOOM - z));
}

/** The survey has needles kilometres high that are not there: whatever stands steeper over all round it than rock can is levelled. */
function blunted(metres: Float32Array, most: number): Float32Array {
  // Where two surveys meet, the last texels of a row may fall towards the number that stands for nothing.
  for (let row = 0; row < metres.length; row += SIDE) for (const [edge, way] of [[row, 1], [row + SIDE - 1, -1]] as const) {
    const sound = metres[edge + way * 5]!;
    if (metres[edge]! < -450 && sound - metres[edge]! > 900) metres.fill(sound, Math.min(edge, edge + way * 4), Math.max(edge, edge + way * 4) + 1);
  }
  const ring = [-3 * SIDE, 3 * SIDE, -3, 3, -2 * SIDE - 2, -2 * SIDE + 2, 2 * SIDE - 2, 2 * SIDE + 2];
  for (let pass = 0; pass < 2; pass++) for (let v = 0; v < SIDE; v++) for (let u = 0; u < SIDE; u++) {
    const i = Math.min(Math.max(v, 3), SIDE - 4) * SIDE + Math.min(Math.max(u, 3), SIDE - 4), here = v * SIDE + u, h = metres[here]!, wild = Math.abs(h) > 9000;
    // One neighbour near its height is enough to let it stand.
    if (!wild && h - metres[i + 3]! <= most) continue;
    let top = -1e9, sum = 0;
    for (let k = 0; k < 8; k++) { const o = metres[i + ring[k]!]!; if (o > top) top = o; sum += o; }
    if (wild || h - top > most) metres[here] = sum / 8;
  }
  return metres;
}

async function load(key: TileKey): Promise<void> {
  const [z, x, y] = parse(key);
  if (y < 0 || y >= 2 ** z) { raws.set(key, { metres: new Float32Array(65536).fill(10), cover: new Uint8Array(65536).fill(SNOW) }); return; }
  const [metres, cover] = await Promise.all([
    relief(z, x, y).catch(() => relief(z, x, y)).catch(() => null),
    coverTile(z, x, y).catch(() => sheetTile(z, x, y)).catch(() => null),
  ]);
  if (!metres && z > 7) throw new Error('no relief');
  const classes = cover ?? new Uint8Array(65536), heights = metres ?? new Float32Array(65536);
  // The survey leaves a strip of water along the date line, islands or not.
  const turn = z > 7 && Math.min(x, 2 ** z - 1 - x) < 2 ** (z - 8);
  for (let j = 0; j < SIDE; j++) {
    const lat = Math.abs(latOf(((y + (j + 0.5) / SIDE) / 2 ** z) * WORLD));
    for (let i = j * SIDE; i < j * SIDE + SIDE; i++) {
      if (!metres && classes[i] !== NONE && classes[i] !== WATER) heights[i] = 12;
      if (turn && classes[i] === WATER && heights[i]! > 3) classes[i] = lat < 40 ? WOODS : GRASS;
      // Where the survey says nothing: ice if it stands above the sea in the far latitudes.
      if (classes[i] === NONE) classes[i] = heights[i]! > 2 ? (lat > 58 ? SNOW : BARE) : WATER;
    }
  }
  if (z > 7) { levelled(heights, classes); mould(moulds, [z, x, y], heights, classes); }
  raws.set(key, { metres: heights, cover: classes });
  if (raws.size > KEPT) for (const old of raws.keys()) {
    if (raws.size <= KEPT) break;
    if (!wanted.includes(old)) { raws.delete(old); sent.delete(old); }
  }
}

/** The survey of heights drapes small lakes over what stands round them: water lies flat. */
function levelled(metres: Float32Array, cover: Uint8Array): void {
  const seen = new Uint8Array(SIDE * SIDE), pool: number[] = [];
  for (let start = 0; start < seen.length; start++) {
    if (seen[start] || cover[start] !== WATER) continue;
    let open = false;
    pool.length = 0; pool.push(start); seen[start] = 1;
    for (let k = 0; k < pool.length; k++) {
      const i = pool[k]!, u = i % SIDE, v = i >> 8;
      if (!u || !v || u === SIDE - 1 || v === SIDE - 1) { open = true; continue; }
      for (const n of [i - 1, i + 1, i - SIDE, i + SIDE]) if (!seen[n] && cover[n] === WATER) { seen[n] = 1; pool.push(n); }
    }
    if (open || pool.length < 6) continue;
    const heights = Float32Array.from(pool, i => metres[i]!).sort(), low = heights[heights.length >> 3]!;
    // A river that runs down a valley keeps its fall.
    if (heights[(heights.length * 7) >> 3]! - low < 60) for (const i of pool) metres[i] = Math.min(metres[i]!, low);
  }
}

const line = new Float32Array(WIDE), root = new Int32Array(WIDE), edge = new Float32Array(WIDE + 1);
/** Squared distance to the nearest cell that is `want`, exact (Felzenszwalb), in the rows of the tile itself. */
function squareDistance(mask: Uint8Array, want: number, f: Float32Array): void {
  // Down the columns the nearest one is simply the last one passed, either way.
  for (let x = 0; x < WIDE; x++) {
    let away = 1000;
    for (let k = x; k < f.length; k += WIDE) { away = mask[k] === want ? 0 : away + 1; f[k] = away; }
    away = 1000;
    for (let k = f.length - WIDE + x; k >= 0; k -= WIDE) { away = mask[k] === want ? 0 : away + 1; const d = Math.min(away, f[k]!); f[k] = d >= 1000 ? 1e6 : d * d; }
  }
  for (let y = REACH; y < REACH + SIDE; y++) {
    const start = y * WIDE;
    for (let q = 0; q < WIDE; q++) line[q] = f[start + q]!;
    let k = 0; root[0] = 0; edge[0] = -1e9; edge[1] = 1e9;
    for (let q = 1; q < WIDE; q++) {
      let s = 0;
      do { const r = root[k]!; s = (line[q]! + q * q - line[r]! - r * r) / (2 * q - 2 * r); } while (s <= edge[k]! && --k >= 0);
      k++; root[k] = q; edge[k] = s; edge[k + 1] = 1e9;
    }
    k = 0;
    for (let q = 0; q < WIDE; q++) { while (edge[k + 1]! < q) k++; const r = root[k]!; f[start + q] = (q - r) ** 2 + line[r]!; }
  }
}

/** The tile with a margin of its neighbours: classes, sea, and low water that may turn out to be sea. */
const kinds = new Uint8Array(WIDE * WIDE), sea = new Uint8Array(WIDE * WIDE), low = new Uint8Array(WIDE * WIDE), queue = new Int32Array(WIDE * WIDE);
const toSea = new Float32Array(WIDE * WIDE), toLand = new Float32Array(WIDE * WIDE), sum = new Float32Array(10);

/** Joins a tile to its neighbours, so that shores and the edges of woods cross the seams. */
function finish(key: TileKey): void {
  const own = raws.get(key);
  if (!own) return;
  const [z, x, y] = parse(key), around: (Raw | undefined)[] = [];
  let mask = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const raw = raws.get(keyOf(z, x + i, y + j)); if (raw) mask |= 1 << around.length; around.push(raw); }
  const before = sent.get(key);
  if (before === mask) return;
  sent.set(key, mask);
  sea.fill(0); low.fill(0);
  let wet = 0, waiting = 0;
  for (let part = 0; part < 9; part++) {
    const raw = around[part], i = part % 3, j = (part - i) / 3, { metres, cover } = raw ?? own;
    for (let v = j === 2 ? SIDE : j ? 0 : -REACH; v < (j === 2 ? SIDE + REACH : j ? SIDE : 0); v++) for (let u = i === 2 ? SIDE : i ? 0 : -REACH; u < (i === 2 ? SIDE + REACH : i ? SIDE : 0); u++) {
      // A neighbour that is not there yet is what the edge of this one is.
      const n = raw ? (v & 255) * SIDE + (u & 255) : Math.min(Math.max(v, 0), SIDE - 1) * SIDE + Math.min(Math.max(u, 0), SIDE - 1), k = (v + REACH) * WIDE + u + REACH, kind = cover[n]!;
      kinds[k] = kind;
      if (kind !== WATER) continue;
      if (metres[n]! < 4) { sea[k] = 1; wet++; queue[waiting++] = k; } else if (metres[n]! < 28) low[k] = 1;
    }
  }
  // The survey of heights blurs harbours and fjords: low water that touches the sea is the sea.
  const reached = (n: number): void => { if (low[n]) { low[n] = 0; sea[n] = 1; wet++; queue[waiting++] = n; } };
  while (waiting) {
    const k = queue[--waiting]!, u = k % WIDE;
    if (u) reached(k - 1);
    if (u < WIDE - 1) reached(k + 1);
    if (k >= WIDE) reached(k - WIDE);
    if (k < low.length - WIDE) reached(k + WIDE);
  }
  // A jetty or a rock a texel wide would stand as a sandbank ringed with foam.
  if (wet) for (let v = 0; v < SIDE; v++) for (let u = 0; u < SIDE; u++) {
    const k = (v + REACH) * WIDE + u + REACH;
    if (sea[k]) continue;
    const round = sea[k - 1]! + sea[k + 1]! + sea[k - WIDE]! + sea[k + WIDE]! + sea[k - WIDE - 1]! + sea[k - WIDE + 1]! + sea[k + WIDE - 1]! + sea[k + WIDE + 1]!;
    if (round >= 6 && own.metres[v * SIDE + u]! < 8) { sea[k] = 1; wet++; }
  }
  const all = wet === sea.length;
  if (wet) squareDistance(sea, 1, toSea);
  if (wet && !all) squareDistance(sea, 0, toLand);

  const heights = new Float32Array(65536), a = new Uint8Array(262144), b = new Uint8Array(262144);
  for (let v = 0; v < SIDE; v++) for (let u = 0; u < SIDE; u++) {
    const i = v * SIDE + u, k = (v + REACH) * WIDE + u + REACH, metres = own.metres[i]!, afloat = sea[k] === 1;
    heights[i] = afloat ? -0.5 + Math.max(lift(Math.min(metres, 0)), -400) : Math.max(lift(metres), 0.5);
    // Signed distance to the shore in texels, by its square root: 128 is the shore, 0 and 255 are 64 texels off.
    const off = afloat ? (all ? -REACH : 0.5 - Math.sqrt(toLand[k]!)) : wet ? Math.sqrt(toSea[k]!) - 0.5 : REACH;
    const coast = 128 + Math.sign(off) * Math.sqrt(Math.min(Math.abs(off) / REACH, 1)) * 127;
    const n = k - WIDE, s = k + WIDE, kind = kinds[k]!;
    sum.fill(0);
    if (kinds[n - 1] === kind && kinds[n] === kind && kinds[n + 1] === kind && kinds[k - 1] === kind && kinds[k + 1] === kind && kinds[s - 1] === kind && kinds[s] === kind && kinds[s + 1] === kind) sum[kind] = 16;
    else {
      sum[kinds[n - 1]!]! += 1; sum[kinds[n]!]! += 2; sum[kinds[n + 1]!]! += 1;
      sum[kinds[k - 1]!]! += 2; sum[kind]! += 4; sum[kinds[k + 1]!]! += 2;
      sum[kinds[s - 1]!]! += 1; sum[kinds[s]!]! += 2; sum[kinds[s + 1]!]! += 1;
    }
    const lake = afloat ? 0 : sum[WATER]!;
    a[i * 4] = (sum[WOODS]! + sum[MARSH]! * 0.46) * 15.9; a[i * 4 + 1] = sum[BUILT]! * 15.9; a[i * 4 + 2] = sum[FIELDS]! * 15.9; a[i * 4 + 3] = lake * 15.9;
    b[i * 4] = sum[BARE]! * 15.9; b[i * 4 + 1] = sum[SNOW]! * 15.9; b[i * 4 + 2] = (sum[SCRUB]! + sum[MARSH]!) * 15.9; b[i * 4 + 3] = coast;
  }
  const message: Finished = { key, heights, a, b, first: before === undefined };
  (self as unknown as Worker).postMessage(message, [heights.buffer, a.buffer, b.buffer]);
}

function pump(): void {
  const now = performance.now();
  for (const key of wanted) {
    if (busy.size >= AT_ONCE) return;
    if (busy.has(key) || (failed.get(key) ?? 0) > now) continue;
    if (raws.has(key)) { if (!sent.has(key)) finish(key); continue; }
    busy.add(key);
    load(key).then(() => {
      failed.delete(key);
      // One that is no longer wanted is not sent, or it would be taken for sent when it is.
      if (wanted.includes(key)) finish(key);
      const [z, x, y] = parse(key);
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (i || j) { const n = keyOf(z, x + i, y + j); if (raws.has(n) && wanted.includes(n)) again.add(n); }
    }).catch(() => failed.set(key, performance.now() + 8000)).finally(() => { busy.delete(key); pump(); });
  }
}
// Neighbours that arrived meanwhile are joined in once the rush is over, a few at a time.
setInterval(() => {
  if (busy.size > 2) return;
  let left = 3;
  for (const key of again) { if (!left--) break; again.delete(key); if (wanted.includes(key)) finish(key); }
  if (failed.size) pump();
}, 60);

self.onmessage = async ({ data }: MessageEvent<Ask>) => {
  if (data.kind === 'open') { moulds = data.moulds; opened = openCover(data.base).catch(() => undefined); return; }
  await opened;
  // A tile that left the layers and comes back has to be sent again.
  const keep = new Set(data.keys);
  for (const key of sent.keys()) if (!keep.has(key)) sent.delete(key);
  wanted = data.keys;
  pump();
};
