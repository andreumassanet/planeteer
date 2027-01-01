/** The land round the plane: six nested squares of tiles, each half as fine and twice as wide as the last. */
import { DataArrayTexture, FloatType, HalfFloatType, LinearFilter, Mesh, NearestFilter, OrthographicCamera, PlaneGeometry, RedFormat, RepeatWrapping, RGBAFormat, Scene, ShaderMaterial, UnsignedByteType, Vector2, Vector3, WebGLArrayRenderTarget, WebGLRenderer } from 'three';
import { LAYERS, shared } from '../render/glsl.ts';
import { across, FINEST_ZOOM, scaleAt, TILE, wrap } from './chart.ts';
import type { Ask, Finished } from './tiles.worker.ts';
import type { Mould } from './mould.ts';
import { BLENDS, tallGlsl } from '../render/able.ts';
import { createUpload, type Upload } from './upload.ts';

const SIDE = 256, HELD = 4, WIDE = SIDE * HELD;
/** Weights are kept 8 to a tile. */
const FINE = 8, GRID = FINE * HELD;
/** Tiles from the focus at which a layer starts and ends giving way to the next. */
const FADE_FROM = 1.05, FADE_TO = 1.42;
const RISE_SECONDS = 0.9;
/** The chart origin moves in steps every layer and every brush pattern repeats in. */
const ORIGIN_STEP = 2 ** 20;

interface Slot { key: string; x: number; y: number; data: Finished | null; baked: boolean; rise: number }

export interface Cover { woods: number; built: number; fields: number; lake: number; bare: number; snow: number; scrub: number }

const arrayOf = (type: typeof FloatType | typeof UnsignedByteType, format: typeof RedFormat | typeof RGBAFormat, size = WIDE, data: Uint8Array<ArrayBuffer> | null = null): DataArrayTexture => {
  const map = new DataArrayTexture(data, size, size, LAYERS);
  map.type = type; map.format = format;
  map.minFilter = map.magFilter = type === FloatType && !BLENDS ? NearestFilter : LinearFilter;
  map.wrapS = map.wrapT = RepeatWrapping;
  map.unpackAlignment = 1;
  map.needsUpdate = true;
  return map;
};

export class Layers {
  /** Goes up whenever the ground somewhere has changed. */
  version = 0;
  private readonly slots: Slot[][] = Array.from({ length: LAYERS }, () => Array.from({ length: HELD * HELD }, () => ({ key: '', x: 0, y: 0, data: null, baked: false, rise: 0 })));
  private readonly byKey = new Map<string, Slot>();
  private readonly arrived: Finished[] = [];
  private readonly weights = new Uint8Array(GRID * GRID * LAYERS);
  private readonly heights = arrayOf(FloatType, RedFormat);
  private readonly coverA = arrayOf(UnsignedByteType, RGBAFormat);
  private readonly coverB = arrayOf(UnsignedByteType, RGBAFormat);
  private readonly weightMap: DataArrayTexture;
  /** One for every other layer: a tile only ever looks at its neighbours in its own. */
  private readonly workers = [0, 1].map(() => new Worker(new URL('./tiles.worker.ts', import.meta.url), { type: 'module' }));
  private readonly floats: Upload;
  private readonly bytes: Upload;
  private readonly bake: (slot: Slot, layer: number) => void;
  private focusX = 0;
  private focusZ = 0;
  private turn = 0;
  private asked = '';
  private beat = 0;

  constructor(private readonly renderer: WebGLRenderer, base: string, moulds: Mould[]) {
    this.weightMap = arrayOf(UnsignedByteType, RedFormat, GRID, this.weights);
    this.floats = createUpload(renderer, 'floats', SIDE, SIDE);
    this.bytes = createUpload(renderer, 'bytes', SIDE, SIDE, 8);
    shared.uWeights.value = this.weightMap;
    shared.uHeights.value = this.heights;
    shared.uCoverA.value = this.coverA;
    shared.uCoverB.value = this.coverB;
    shared.uPlanet.value = 1;
    shared.uLayer.value.forEach((v, l) => v.set(0, 0, 1 / ((TILE * HELD) * 2 ** l)));
    this.bake = this.baker();
    for (const worker of this.workers) {
      worker.postMessage({ kind: 'open', base: new URL(base, location.href).href, moulds } satisfies Ask);
      worker.onmessage = ({ data }: MessageEvent<Finished>) => void this.arrived.push(data);
    }
  }

  /** Centres the layers and the drawn frame on a place of the chart; `spare` lifts the budget behind a curtain. */
  update(x: number, z: number, dt: number, spare: boolean): void {
    this.focusX = wrap(x); this.focusZ = z;
    const ox = Math.round(this.focusX / ORIGIN_STEP) * ORIGIN_STEP, oz = Math.round(z / ORIGIN_STEP) * ORIGIN_STEP;
    const hx = Math.floor((this.focusX - ox) / 64) * 64, hz = Math.floor((z - oz) / 64) * 64;
    shared.uFocusHigh.value.set(hx, hz);
    shared.uFocusLow.value.set(this.focusX - ox - hx, z - oz - hz);
    shared.uFocus.value.set(this.focusX - ox, z - oz);
    const scale = scaleAt(z);
    shared.uScale.value = scale;
    shared.uInk.value = scale > 0.71 ? 1 : scale > 0.354 ? 0.5 : 0.25;

    this.slide();
    for (let left = spare ? 6 : 1; left > 0 && this.arrived.length; left--) this.take(this.arrived.shift()!);
    this.bakeSome(spare ? 6 : 1);
    if (this.beat++ % 3 === 0 || spare) this.weigh(dt * (spare ? 6 : 3));
  }

  private slide(): void {
    const keys: [number, string][] = [];
    let changed = false;
    for (let l = LAYERS - 1; l >= 0; l--) {
      const size = TILE * 2 ** l, n = 2 ** (FINEST_ZOOM - l), left = Math.round(this.focusX / size) - HELD / 2, top = Math.round(this.focusZ / size) - HELD / 2;
      for (let j = 0; j < HELD; j++) for (let i = 0; i < HELD; i++) {
        const tx = (left + i + n) % n, ty = top + j, key = `${FINEST_ZOOM - l}/${tx}/${ty}`;
        const slot = this.slots[l]![((ty % HELD) + HELD) % HELD * HELD + (tx % HELD)]!;
        if (slot.key !== key) {
          this.byKey.delete(slot.key);
          Object.assign(slot, { key, x: tx, y: ty, data: null, baked: false, rise: 0 });
          this.byKey.set(key, slot);
          changed = true;
        }
        const far = Math.max(Math.abs(across((tx + 0.5) * size, this.focusX)), Math.abs((ty + 0.5) * size - this.focusZ)) / size;
        keys.push([(LAYERS - l) * 0.7 + far, key]);
      }
    }
    if (!changed && this.asked) return;
    keys.sort((a, b) => a[0] - b[0]);
    const list = keys.map(k => k[1]);
    this.asked = list.join();
    this.workers.forEach((worker, i) => worker.postMessage({ kind: 'want', keys: list.filter(key => (parseInt(key) & 1) === i) } satisfies Ask));
  }

  private take(tile: Finished): void {
    const slot = this.byKey.get(tile.key);
    if (!slot) return;
    const layer = FINEST_ZOOM - Number(tile.key.split('/')[0]);
    const x = (slot.x % HELD) * SIDE, y = (((slot.y % HELD) + HELD) % HELD) * SIDE;
    this.floats(tile.heights, this.heights, x, y, layer);
    this.bytes(tile.a, this.coverA, x, y, layer);
    this.bytes(tile.b, this.coverB, x, y, layer);
    slot.data = tile;
    // A second visit only sharpens the shores; what is drawn already stays.
    if (tile.first) { slot.baked = false; slot.rise = 0; }
    this.version++;
  }

  private bakeSome(count: number): void {
    for (let l = LAYERS - 1; l >= 0; l--) for (const slot of this.slots[l]!) if (slot.data && !slot.baked) {
      if (!count--) return;
      this.bake(slot, l); slot.baked = true;
    }
    // Then round and round, for the sun moves and neighbours arrive.
    for (let tries = 0; tries < LAYERS * HELD * HELD && count > 0; tries++) {
      const i = this.turn++ % (LAYERS * HELD * HELD), l = Math.floor(i / (HELD * HELD)), slot = this.slots[l]![i % (HELD * HELD)]!;
      if (slot.data) { this.bake(slot, l); count--; }
    }
  }

  /** Every layer gives way only where the one under it is wholly there. */
  private weigh(dt: number): void {
    for (let l = LAYERS - 1; l >= 0; l--) {
      const size = TILE * 2 ** l, cell = size / FINE, slots = this.slots[l]!, parent = l + 1, here = l * GRID * GRID;
      const solidUnder = (cx: number, cz: number): boolean => {
        if (parent === LAYERS) return true;
        const u = ((cx >> 1) % GRID + GRID) % GRID, v = ((cz >> 1) % GRID + GRID) % GRID;
        return this.weights[parent * GRID * GRID + v * GRID + u]! >= 254;
      };
      for (const slot of slots) if (slot.baked && slot.rise < 1) slot.rise = Math.min(1, slot.rise + dt / RISE_SECONDS);
      const valid = (cx: number, cz: number): number => {
        const u = ((cx % GRID) + GRID) % GRID, v = ((cz % GRID) + GRID) % GRID;
        return slots[(v >> 3) * HELD + (u >> 3)]!.rise;
      };
      const left = Math.round(this.focusX / size) - HELD / 2, top = Math.round(this.focusZ / size) - HELD / 2;
      for (let j = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) {
        const cx = left * FINE + i, cz = top * FINE + j;
        const off = Math.max(Math.abs((cx + 0.5) * cell - this.focusX), Math.abs((cz + 0.5) * cell - this.focusZ)) / size;
        let w = 1;
        if (l < LAYERS - 1) {
          w = Math.min(Math.max((FADE_TO - off) / (FADE_TO - FADE_FROM), 0), 1);
          if (w > 0) for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) w = solidUnder(cx + a, cz + b) ? Math.min(w, valid(cx + a, cz + b)) : 0;
          w = w * w * (3 - 2 * w);
        } else w = Math.min(w, valid(cx, cz));
        const at = here + (((cz % GRID) + GRID) % GRID) * GRID + (((cx % GRID) + GRID) % GRID);
        const next = Math.round(w * 255);
        if (this.weights[at] !== next) { this.weights[at] = next; this.version++; }
      }
    }
    this.weightMap.needsUpdate = true;
  }

  /** How much of what is wanted is on the ground, 0 to 1; `finest` asks for it only from that layer out. */
  settled(finest = 0): number {
    let have = 0, all = 0;
    for (let l = finest; l < LAYERS; l++) for (const slot of this.slots[l]!) {
      const size = TILE * 2 ** l, far = Math.max(Math.abs(across((slot.x + 0.5) * size, this.focusX)), Math.abs((slot.y + 0.5) * size - this.focusZ)) / size;
      if (far > 1.6) continue;
      all++; have += slot.rise;
    }
    return have / all;
  }

  // --- the same ground, for the plane and for what is planted on it

  /** Past its own four tiles a layer repeats itself. */
  private beyond(l: number, x: number, z: number): boolean { return Math.max(Math.abs(across(x, this.focusX)), Math.abs(z - this.focusZ)) > TILE * 1.92 * 2 ** l; }

  private weightAt(l: number, x: number, z: number): number {
    if (this.beyond(l, x, z)) return 0;
    const cell = (TILE * 2 ** l) / FINE, u = wrap(x) / cell - 0.5, v = z / cell - 0.5, i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j;
    const at = (a: number, b: number): number => this.weights[l * GRID * GRID + (((b % GRID) + GRID) % GRID) * GRID + (((a % GRID) + GRID) % GRID)]!;
    return ((at(i, j) * (1 - f) + at(i + 1, j) * f) * (1 - g) + (at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f) * g) / 255;
  }

  /** Reads four texels of a layer; `pick` turns a tile and an index into a value. */
  private read(l: number, x: number, z: number, pick: (tile: Finished, i: number) => number): number {
    const texel = (TILE * 2 ** l) / SIDE, u = wrap(x) / texel - 0.5, v = z / texel - 0.5, i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j;
    const at = (a: number, b: number): number => {
      const p = ((a % WIDE) + WIDE) % WIDE, q = ((b % WIDE) + WIDE) % WIDE, slot = this.slots[l]![(q >> 8) * HELD + (p >> 8)]!;
      return slot.data ? pick(slot.data, (q & 255) * SIDE + (p & 255)) : 0;
    };
    return (at(i, j) * (1 - f) + at(i + 1, j) * f) * (1 - g) + (at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f) * g;
  }

  private mixed(x: number, z: number, pick: (tile: Finished, i: number) => number, of: (value: number, l: number) => number = v => v): number {
    for (let l = 0; l < LAYERS - 1; l++) {
      const w = this.weightAt(l, x, z);
      if (w <= 0.002) continue;
      const a = of(this.read(l, x, z, pick), l);
      return w > 0.998 ? a : a * w + of(this.read(l + 1, x, z, pick), l + 1) * (1 - w);
    }
    return of(this.read(LAYERS - 1, x, z, pick), LAYERS - 1);
  }

  /** The finest layer that holds the ground there; `LAYERS` where none does yet. */
  grade(x: number, z: number): number {
    for (let l = 0; l < LAYERS; l++) if (this.weightAt(l, x, z) > 0.5) return l;
    return LAYERS;
  }
  /** Units above the sea; below it on the sea bed. */
  height(x: number, z: number): number { return this.mixed(x, z, (t, i) => t.heights[i]!); }
  /** Units to the nearest shore: positive on land. */
  coast(x: number, z: number): number {
    return this.mixed(x, z, (t, i) => t.b[i * 4 + 3]!, (v, l) => { const s = (v - 128) / 127; return Math.sign(s) * s * s * 512 * 2 ** l * scaleAt(z); });
  }
  /** What grows or stands there, each 0 to 1. */
  cover(x: number, z: number): Cover {
    const a = (k: number): number => this.mixed(x, z, (t, i) => t.a[i * 4 + k]!) / 255, b = (k: number): number => this.mixed(x, z, (t, i) => t.b[i * 4 + k]!) / 255;
    return { woods: a(0), built: a(1), fields: a(2), lake: a(3), bare: b(0), snow: b(1), scrub: b(2) };
  }
  /** Whether a floatplane could sit there: the sea, or a lake. */
  isWater(x: number, z: number): boolean { return this.height(x, z) < 0.2 || this.mixed(x, z, (t, i) => t.a[i * 4 + 3]!) > 140; }

  /** The tile that holds a place at a layer, its texels a map unit apart from its corner. */
  tile(l: number, x: number, z: number): Finished | null {
    const size = TILE * 2 ** l, slot = this.slots[l]![(((Math.floor(z / size) % HELD) + HELD) % HELD) * HELD + (Math.floor(wrap(x) / size) % HELD)]!;
    return slot.x === Math.floor(wrap(x) / size) && slot.y === Math.floor(z / size) ? slot.data : null;
  }

  /** One layer's ground read whole: height, shore, built, fields, lake and woods into `out`; false where it is not there yet. */
  sample(l: number, x: number, z: number, out: Float32Array): boolean {
    const texel = (TILE * 2 ** l) / SIDE, u = wrap(x) / texel - 0.5, v = z / texel - 0.5, i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j;
    let height = 0, shore = 0, built = 0, fields = 0, lake = 0, woods = 0;
    for (let k = 0; k < 4; k++) {
      const p = (i + (k & 1)) & (WIDE - 1), q = (j + (k >> 1)) & (WIDE - 1), data = this.slots[l]![(q >> 8) * HELD + (p >> 8)]!.data;
      if (!data) return false;
      const n = (q & 255) * SIDE + (p & 255), m = n * 4, w = (k & 1 ? f : 1 - f) * (k >> 1 ? g : 1 - g);
      height += data.heights[n]! * w; shore += data.b[m + 3]! * w;
      woods += data.a[m]! * w; built += data.a[m + 1]! * w; fields += data.a[m + 2]! * w; lake += data.a[m + 3]! * w;
    }
    const s = (shore - 128) / 127;
    out[0] = height; out[1] = Math.sign(s) * s * s * 512 * 2 ** l * scaleAt(z);
    out[2] = built / 255; out[3] = fields / 255; out[4] = lake / 255; out[5] = woods / 255;
    return true;
  }

  /** A number that changes when the layers under a square give way to one another. */
  blend(x: number, z: number, size: number): number {
    let sum = 0;
    for (let l = 0; l < LAYERS - 1; l++) {
      if (this.beyond(l, x + size / 2, z + size / 2)) continue;
      const cell = (TILE * 2 ** l) / FINE, i0 = Math.floor(x / cell - 0.5), j0 = Math.floor(z / cell - 0.5), i1 = Math.floor((x + size) / cell + 0.5), j1 = Math.floor((z + size) / cell + 0.5);
      let least = 255;
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const w = this.weights[l * GRID * GRID + (((j % GRID) + GRID) % GRID) * GRID + (((i % GRID) + GRID) % GRID)]!;
        sum = (sum * 31 + w) % 1000003; if (w < least) least = w;
      }
      if (least > 253) break;
    }
    return sum;
  }

  private tall(l: number, x: number, z: number): number {
    const texel = (TILE * 2 ** l) / SIDE, u = x / texel - 0.5, v = z / texel - 0.5, i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, slots = this.slots[l]!;
    const a = i & 255, b = j & 255;
    if (a < 255 && b < 255) {
      const data = slots[((j >> 8) & (HELD - 1)) * HELD + ((i >> 8) & (HELD - 1))]!.data;
      if (!data) return 0;
      const h = data.heights, o = b * SIDE + a;
      return (h[o]! * (1 - f) + h[o + 1]! * f) * (1 - g) + (h[o + SIDE]! * (1 - f) + h[o + SIDE + 1]! * f) * g;
    }
    return this.read(l, x, z, (t, k) => t.heights[k]!);
  }

  /** `height` for many places at once, given as steps from a corner; quick where one layer covers them all. */
  heightsFrom(x: number, z: number, size: number, dx: Float32Array, dz: Float32Array, count: number, out: Float32Array): void {
    const X = wrap(x);
    let first = LAYERS - 1, pure = true;
    for (let l = LAYERS - 2; l >= 0; l--) {
      if (this.beyond(l, X + size / 2, z + size / 2)) break;
      const cell = (TILE * 2 ** l) / FINE, i0 = Math.floor(X / cell - 0.5), j0 = Math.floor(z / cell - 0.5), i1 = Math.floor((X + size) / cell + 0.5), j1 = Math.floor((z + size) / cell + 0.5);
      let least = 255, most = 0;
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const w = this.weights[l * GRID * GRID + (((j % GRID) + GRID) % GRID) * GRID + (((i % GRID) + GRID) % GRID)]!;
        if (w < least) least = w; if (w > most) most = w;
      }
      if (most > 0) { first = l; pure = least > 253; }
    }
    for (let k = 0; k < count; k++) {
      const px = X + dx[k]!, pz = z + dz[k]!;
      let l = first, w = pure ? 1 : this.weightAt(l, px, pz);
      while (w <= 0.002 && l < LAYERS - 1) { l++; w = l === LAYERS - 1 ? 1 : this.weightAt(l, px, pz); }
      out[k] = w > 0.998 || l === LAYERS - 1 ? this.tall(l, px, pz) : this.tall(l, px, pz) * w + this.tall(l + 1, px, pz) * (1 - w);
    }
  }

  // --- what the light makes of the relief, once a tile

  private baker(): (slot: Slot, layer: number) => void {
    const target = new WebGLArrayRenderTarget(WIDE, WIDE, LAYERS, { type: HalfFloatType, format: RGBAFormat, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false });
    target.texture.wrapS = target.texture.wrapT = RepeatWrapping;
    shared.uBaked.value = target.texture;
    const uniforms = { uHeights: shared.uHeights, uSun: shared.uSun, uSlot: { value: new Vector3() }, uWider: { value: [new Vector3(), new Vector3(), new Vector3()] }, uDeeper: { value: [0, 0, 0] }, uUnit: { value: 1 }, uSpan: { value: new Vector2(SIDE / WIDE, 1 / WIDE) } };
    const material = new ShaderMaterial({
      uniforms,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: /* glsl */ `
        precision highp sampler2DArray;
        uniform sampler2DArray uHeights; uniform vec3 uSun, uSlot, uWider[3]; uniform float uDeeper[3]; uniform float uUnit; uniform vec2 uSpan; varying vec2 vUv;
        ${tallGlsl(WIDE)}
        float h(vec2 uv){ return max(tallAt(vec3(uv, uSlot.z)), 0.); }
        void main(){
          vec2 at = uSlot.xy + vUv * uSpan.x; float t = uSpan.y;
          vec2 g = vec2(0.);
          for (int j = -1; j <= 1; j++) {
            float w = j == 0 ? .5 : .25, o = float(j) * t;
            g.x += w * (h(at + vec2(t, o)) - h(at + vec2(-t, o)));
            g.y += w * (h(at + vec2(o, t)) - h(at + vec2(o, -t)));
          }
          vec3 n = normalize(vec3(-g.x, 2. * uUnit, -g.y));
          float here = h(at), open = 1., d = 0.;
          vec2 way = normalize(uSun.xz + 1e-5); float climb = max(uSun.y, .02) / max(length(uSun.xz), .02);
          for (int i = 1; i <= 30; i++) {
            d += 1. + float(i) * .035;
            float over = h(at + way * d * t) - (here + d * uUnit * climb + uUnit * .12);
            open = min(open, 1. - smoothstep(0., .6 + d * uUnit * .012, over));
          }
          // The long shadows of far ranges are looked up in the wider, coarser layers.
          for (int k = 0; k < 3; k++) {
            vec2 from = uWider[k].xy + vUv * uWider[k].z;
            for (int i = 0; i < 10; i++) {
              d += 3.5 * exp2(float(k) * 1.2);
              float over = max(tallAt(vec3(from + way * d * uWider[k].z / 256., uDeeper[k])), 0.) - (here + d * uUnit * climb + uUnit);
              open = min(open, 1. - smoothstep(0., .6 + d * uUnit * .02, over));
            }
          }
          float sky = 0.;
          for (int i = 0; i < 8; i++) {
            float a = float(i) * .7854 + .2, top = 0.; vec2 o = vec2(cos(a), sin(a));
            for (int k = 1; k <= 4; k++) { float r = float(k * k) * 1.4; top = max(top, (h(at + o * r * t) - here) / (r * uUnit)); }
            sky += 1. / (1. + top * top * 3.);
          }
          gl_FragColor = vec4(n.x, n.z, open, sky / 8.);
        }`,
      depthTest: false, depthWrite: false,
    });
    const scene = new Scene().add(new Mesh(new PlaneGeometry(2, 2), material)), camera = new OrthographicCamera();
    return (slot, layer) => {
      const i = slot.x % HELD, j = ((slot.y % HELD) + HELD) % HELD, size = TILE * 2 ** layer;
      uniforms.uSlot.value.set(i / HELD, j / HELD, layer);
      uniforms.uWider.value.forEach((v, n) => {
        const deeper = Math.min(layer + n + 1, LAYERS - 1), span = HELD * 2 ** (deeper - layer);
        v.set((slot.x % span) / span, (((slot.y % span) + span) % span) / span, 1 / span); uniforms.uDeeper.value[n] = deeper;
      });
      uniforms.uUnit.value = (size / SIDE) * scaleAt((slot.y + 0.5) * size);
      target.viewport.set(i * SIDE, j * SIDE, SIDE, SIDE);
      this.renderer.setRenderTarget(target, layer);
      this.renderer.render(scene, camera);
      this.renderer.setRenderTarget(null);
    };
  }
}
