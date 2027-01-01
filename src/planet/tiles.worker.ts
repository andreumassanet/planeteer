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

/** `water` is 1 where it is the sea and 2 where it is low water that may turn out to be. */
interface Raw { metres: Float32Array; cover: Uint8Array; water: Uint8Array }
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
  for (let pass = 0, found = true; pass < 2 && found; pass++) { found = false; for (let v = 0; v < SIDE; v++) for (let u = 0; u < SIDE; u++) {
    const i = Math.min(Math.max(v, 3), SIDE - 4) * SIDE + Math.min(Math.max(u, 3), SIDE - 4), here = v * SIDE + u, h = metres[here]!, wild = Math.abs(h) > 9000;
    // One neighbour near its height is enough to let it stand.
    if (!wild && h - metres[i + 3]! <= most) continue;
    let top = -1e9, sum = 0;
    for (let k = 0; k < 8; k++) { const o = metres[i + ring[k]!]!; if (o > top) top = o; sum += o; }
    if (wild || h - top > most) { metres[here] = sum / 8; found = true; }
  } }
  return metres;
}

async function load(key: TileKey): Promise<void> {
  const [z, x, y] = parse(key);
  if (y < 0 || y >= 2 ** z) { raws.set(key, { metres: new Float32Array(65536).fill(10), cover: new Uint8Array(65536).fill(SNOW), water: new Uint8Array(65536) }); return; }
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
  const water = new Uint8Array(65536);
  for (let i = 0; i < 65536; i++) if (classes[i] === WATER) water[i] = heights[i]! < 4 ? 1 : heights[i]! < 28 ? 2 : 0;
  raws.set(key, { metres: heights, cover: classes, water });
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

/**
 * What follows is done for every tile while somebody waits, and a phone may run it dozens of times slower than a
 * desk does: it copies whole rows, looks up what it can and skips what cannot matter.
 */
const PAST = REACH + 1, PAST2 = PAST * PAST;
const kinds = new Uint8Array(WIDE * WIDE), sea = new Uint8Array(WIDE * WIDE), away = new Uint8Array(WIDE * WIDE), queue = new Int32Array(WIDE * WIDE), shore = new Uint8Array(SIDE * SIDE);
const line = new Int32Array(WIDE), root = new Int32Array(WIDE), edge = new Float32Array(WIDE + 1), sum = new Float32Array(10);
/** The shore as it is stored, by squared distance in texels, on land and afloat: 128 is the shore, 0 and 255 are 64 texels off. */
const [ASHORE, AFLOAT] = [1, -1].map(side => Uint8Array.from({ length: PAST2 + 1 }, (_, d) => 128 + side * Math.sqrt(Math.min(Math.abs(Math.sqrt(d) - 0.5) / REACH, 1)) * 127)) as [Uint8Array, Uint8Array];

/** The distance from every texel to the other side of the shore, exact (Felzenszwalb), into `shore`. */
function measure(): void {
  // Down the columns the nearest one is simply the last one passed, either way.
  for (let down = 0; down < 2; down++) {
    const step = down ? -WIDE : WIDE, first = down ? WIDE * (WIDE - 1) : 0;
    away.fill(PAST, first, first + WIDE);
    for (let y = 1, from = first + step; y < WIDE; y++, from += step) for (let k = from; k < from + WIDE; k++) {
      const d = sea[k] === sea[k - step] ? away[k - step]! + 1 : 1, known = down ? away[k]! : PAST;
      away[k] = d < known ? d : known;
    }
  }
  for (let v = 0; v < SIDE; v++) {
    const from = (v + REACH) * WIDE;
    for (let afloat = 0; afloat < 2; afloat++) {
      const table = afloat ? AFLOAT : ASHORE;
      let k = -1, any = false;
      for (let u = 0; u < SIDE && !any; u++) any = sea[from + REACH + u] === afloat;
      if (!any) continue;
      for (let q = 0; q < WIDE; q++) {
        const far = sea[from + q] === afloat ? away[from + q]! : 0;
        // What is past the last distance there is a number for is as good as nothing.
        if (far >= PAST) continue;
        const d = (line[q] = far * far);
        let s = -1e9;
        while (k >= 0) { const r = root[k]!; s = (d + q * q - line[r]! - r * r) / (2 * (q - r)); if (s > edge[k]!) break; k--; }
        if (k < 0) s = -1e9;
        k++; root[k] = q; edge[k] = s; edge[k + 1] = 1e9;
      }
      if (k < 0) { for (let u = 0; u < SIDE; u++) if (sea[from + REACH + u] === afloat) shore[v * SIDE + u] = table[PAST2]!; continue; }
      k = 0;
      for (let u = 0, q = REACH; u < SIDE; u++, q++) {
        if (sea[from + q] !== afloat) continue;
        while (edge[k + 1]! < q) k++;
        const r = root[k]!, d = (q - r) * (q - r) + line[r]!;
        shore[v * SIDE + u] = table[d < PAST2 ? d : PAST2]!;
      }
    }
  }
}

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
  for (let part = 0; part < 9; part++) {
    const raw = around[part], i = part % 3, j = (part - i) / 3, { cover, water } = raw ?? own;
    const left = i === 2 ? SIDE : i ? 0 : -REACH, right = i === 2 ? SIDE + REACH : i ? SIDE : 0;
    for (let v = j === 2 ? SIDE : j ? 0 : -REACH; v < (j === 2 ? SIDE + REACH : j ? SIDE : 0); v++) {
      const to = (v + REACH) * WIDE + REACH;
      if (raw) {
        const n = (v & 255) * SIDE;
        kinds.set(cover.subarray(n + (left & 255), n + (left & 255) + right - left), to + left); sea.set(water.subarray(n + (left & 255), n + (left & 255) + right - left), to + left);
      } else {
        // A neighbour that is not there yet is what the edge of this one is.
        const row = Math.min(Math.max(v, 0), SIDE - 1) * SIDE;
        if (i === 1) { kinds.set(cover.subarray(row, row + SIDE), to); sea.set(water.subarray(row, row + SIDE), to); }
        else { const n = row + (i ? SIDE - 1 : 0); kinds.fill(cover[n]!, to + left, to + right); sea.fill(water[n]!, to + left, to + right); }
      }
    }
  }
  // The survey of heights blurs harbours and fjords: low water that touches the sea is the sea.
  let waiting = 0;
  const wets = (k: number): boolean => { const u = k % WIDE; return (u > 0 && sea[k - 1] === 1) || (u < WIDE - 1 && sea[k + 1] === 1) || (k >= WIDE && sea[k - WIDE] === 1) || (k < sea.length - WIDE && sea[k + WIDE] === 1); };
  for (let k = sea.indexOf(2); k >= 0; k = sea.indexOf(2, k + 1)) if (wets(k)) { sea[k] = 1; queue[waiting++] = k; }
  const reached = (n: number): void => { if (sea[n] === 2) { sea[n] = 1; queue[waiting++] = n; } };
  while (waiting) {
    const k = queue[--waiting]!, u = k % WIDE;
    if (u) reached(k - 1);
    if (u < WIDE - 1) reached(k + 1);
    if (k >= WIDE) reached(k - WIDE);
    if (k < sea.length - WIDE) reached(k + WIDE);
  }
  for (let k = sea.indexOf(2); k >= 0; k = sea.indexOf(2, k + 1)) sea[k] = 0;
  const some = sea.indexOf(1) >= 0;
  // A jetty or a rock a texel wide would stand as a sandbank ringed with foam.
  if (some) for (let v = 0; v < SIDE; v++) for (let k = (v + REACH) * WIDE + REACH, end = k + SIDE; k < end; k++) {
    if (sea[k] || (!sea[k - 1] && !sea[k + 1] && !sea[k - WIDE])) continue;
    const round = sea[k - 1]! + sea[k + 1]! + sea[k - WIDE]! + sea[k + WIDE]! + sea[k - WIDE - 1]! + sea[k - WIDE + 1]! + sea[k + WIDE - 1]! + sea[k + WIDE + 1]!;
    if (round >= 6 && own.metres[v * SIDE + k - end + SIDE]! < 8) sea[k] = 1;
  }
  if (!some) shore.fill(255); else if (sea.indexOf(0) < 0) shore.fill(1); else measure();

  const heights = new Float32Array(65536), a = new Uint8Array(262144), b = new Uint8Array(262144), wordsA = new Uint32Array(a.buffer), wordsB = new Uint32Array(b.buffer), { metres } = own;
  /** What nine texels of one class come to, and the last one worked out. */
  let last = -1, wordA = 0, wordB = 0;
  for (let v = 0, i = 0; v < SIDE; v++) for (let u = 0, k = (v + REACH) * WIDE + REACH, run = 0; u < SIDE; u++, k++, i++) {
    const h = metres[i]!, afloat = sea[k]!, n = k - WIDE, s = k + WIDE, kind = kinds[k]!, next = kinds[k + 1]!;
    heights[i] = afloat ? (h < 0 ? Math.max(lift(h), -400) - 0.5 : -0.5) : Math.max(lift(h), 0.5);
    // Columns of three, all of one class, one after another: three of them make nine.
    if (!u) run = kinds[k - 1] === kind && kinds[n - 1] === kind && kinds[s - 1] === kind && kinds[n] === kind && kinds[s] === kind ? 2 : kinds[n] === kind && kinds[s] === kind ? 1 : 0;
    run = kinds[n + 1] !== next || kinds[s + 1] !== next ? 0 : next === kind ? run + 1 : 1;
    const plain = run > 2, name = kind * 2 + afloat;
    if (!plain || name !== last) {
      sum.fill(0);
      sum[kinds[n - 1]!]! += 1; sum[kinds[n]!]! += 2; sum[kinds[n + 1]!]! += 1;
      sum[kinds[k - 1]!]! += 2; sum[kind]! += 4; sum[kinds[k + 1]!]! += 2;
      sum[kinds[s - 1]!]! += 1; sum[kinds[s]!]! += 2; sum[kinds[s + 1]!]! += 1;
      const lake = afloat ? 0 : sum[WATER]!;
      wordA = ((sum[WOODS]! + sum[MARSH]! * 0.46) * 15.9) | ((sum[BUILT]! * 15.9) << 8) | ((sum[FIELDS]! * 15.9) << 16) | ((lake * 15.9) << 24);
      wordB = (sum[BARE]! * 15.9) | ((sum[SNOW]! * 15.9) << 8) | (((sum[SCRUB]! + sum[MARSH]!) * 15.9) << 16);
      last = plain ? name : -1;
    }
    wordsA[i] = wordA; wordsB[i] = wordB | (shore[i]! << 24);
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
