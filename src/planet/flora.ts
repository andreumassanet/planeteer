/** The trees: every one kept in a texture, drawn a handful to an instance, one draw call a kind and distance. */
import { Color, DataTexture, DynamicDrawUsage, Group, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, NearestFilter, type PerspectiveCamera, RGBAIntegerFormat, ShaderMaterial, UnsignedIntType, Vector3, type WebGLRenderer } from 'three';
import type { LandPaint, Mood } from '../moods/mood.ts';
import { shared, VERTEX } from '../render/glsl.ts';
import type { Atlas } from './atlas.ts';
import { wrap } from './chart.ts';
import { type Chunk, Chunks } from './chunks.ts';
import { HIGH, MIDDLE, NEAR, paintOf, PLACE, REACH, ROWS, THIN, WIDE } from './flora-paint.ts';
import type { Layers } from './layers.ts';
import { FRESH, LEAVING, MOST, Planter, sown, type Verge } from './planting.ts';
import { handheld } from '../plane/touch.ts';
import { createUpload } from './upload.ts';
import { grove, HABITS, KINDS } from './trees.ts';

const PACKS = [1, 8, 16] as const, FAR_PACK = 16, GRID = 16, GROW_SECONDS = 1.6, SHEET = 32;
/** Corners of trees a frame has room for. */
const PLENTY = 7e6;

/** The trees of a kind in a square, by rank; `steps[i]` of them have a rank under i / 16. */
interface Stand { kind: number; start: number; count: number; steps: Uint16Array }
/** On a small screen a tree is plain sooner. */
const LEAN = handheld ? 0.65 : 1;
interface Wood {
  stands: Stand[]; row: number; rows: number; count: number;
  /** 0 to 1 while what is new in it comes up and what is gone goes down. */
  age: number; leaving: boolean; gone: boolean;
  before: Uint8Array; tops: Uint8Array;
  /** The ground it was sown from, and the mix of layers it is seated on. */
  tile: object | null; layer: number; blend: number;
}
interface Draw { mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>; at: InstancedBufferAttribute; count: number }

export interface Flora {
  group: Group;
  /** What the shadow cast leaves out: the horizon, and the near trees, whose plainer shapes stand in for them. */
  plain: Group;
  use(paint: LandPaint): void;
  /** `spare` plants with all the time there is, behind a curtain, and nothing is seen to grow. */
  update(x: number, z: number, camera: PerspectiveCamera, dt: number, spare: boolean): void;
  /** Units round the eye within which every square is planted. */
  stands(): number;
  /** Units from the ground to the tallest crown round there. */
  top(x: number, z: number): number;
  /** Squares and trees standing, trees drawn, and the longest a square has taken to sow and to seat, in ms. */
  stats: { squares: number; trees: number; drawn: number; sow: number; seat: number; corners: number };
}

/** `taken` keeps the ground clear for what is built, `verge` finds a tree its place in a town; both must answer the same whenever they are asked. */
export function createFlora(renderer: WebGLRenderer, layers: Layers, atlas: Atlas, moods: Mood[], taken: (x: number, z: number) => boolean = () => false, verge: Verge = () => 0): Flora {
  const plants = new Uint32Array(WIDE * ROWS * 4), map = new DataTexture(plants, WIDE, ROWS, RGBAIntegerFormat, UnsignedIntType);
  map.internalFormat = 'RGBA32UI'; map.minFilter = map.magFilter = NearestFilter; map.needsUpdate = true;
  const send = createUpload(renderer, 'numbers', WIDE, SHEET, 8);
  const used = new Uint8Array(ROWS), planter = new Planter(layers, atlas, moods, taken, verge);
  const uniforms = { uPlants: { value: map }, uSide: { value: 1 }, uWood: { value: new Color() }, uWoodDeep: { value: new Color() }, uSnow: { value: new Color() }, uWhite: { value: 0 } };
  const bands: [number, number][] = [[0, NEAR], [NEAR, MIDDLE], [MIDDLE, 1e9]], group = new Group(), plain = new Group(), draws: (Draw | undefined)[] = [];
  group.add(plain);
  const stats = { squares: 0, trees: 0, drawn: 0, sow: 0, seat: 0, corners: 0 };

  const draw = (kind: number, level: 0 | 1 | 2): Draw => {
    const known = draws[kind * 3 + level];
    if (known) return known;
    const name = KINDS[kind]!, habit = HABITS[name], base = grove(name, level, PACKS[level]), geometry = new InstancedBufferGeometry();
    geometry.setIndex(base.index);
    for (const [key, attribute] of Object.entries(base.attributes)) geometry.setAttribute(key, attribute);
    const at = new InstancedBufferAttribute(new Float32Array([4096, 6144, 16384][level]! * 4), 4).setUsage(DynamicDrawUsage);
    geometry.setAttribute('iPack', at);
    const mesh = new Mesh(geometry, new ShaderMaterial({
      uniforms: { ...shared, ...uniforms, uBand: { value: bands[level] }, uLeaf: { value: habit.leaf.map(c => new Color(c)) }, uBark: { value: new Color(habit.bark) }, uLocal: { value: habit.local } },
      vertexShader: VERTEX + PLACE, fragmentShader: paintOf(level === 2),
    }));
    // Painted before the land, so no ground is paid for under a crown.
    mesh.frustumCulled = false; mesh.renderOrder = -4; (level === 1 ? group : plain).add(mesh);
    return (draws[kind * 3 + level] = { mesh, at, count: 0 });
  };

  // --- planting

  const tally = new Uint16Array(KINDS.length * 256 + 1), order = new Uint16Array(MOST);
  const room = (rows: number): number => {
    for (let r = 0, run = 0; r < ROWS; r++) { run = used[r] ? 0 : run + 1; if (run === rows) { used.fill(1, r - rows + 1, r + 1); return r - rows + 1; } }
    return -1;
  };

  /** `settle` lets go of what was leaving. */
  function sow(wood: Wood, chunk: Chunk<Wood>, settle: boolean): void {
    const began = performance.now(), { size } = chunk;
    planter.sow(chunk.x, chunk.z, size, wood.layer, wood.before);
    wood.tile = layers.tile(wood.layer, chunk.x, chunk.z);
    // By kind, then by rank: thinning a far square is drawing fewer of each.
    tally.fill(0);
    for (let k = 0; k < sown.count; k++) tally[sown.kind[k]! * 256 + sown.rank[k]! + 1]!++;
    for (let i = 1; i < tally.length; i++) tally[i]! += tally[i - 1]!;
    const stands: Stand[] = [];
    let slots = 0;
    for (let kind = 0; kind < KINDS.length; kind++) {
      const from = tally[kind * 256]!, count = tally[kind * 256 + 256]! - from;
      if (!count) continue;
      const steps = new Uint16Array(17);
      for (let i = 0; i < 17; i++) steps[i] = tally[kind * 256 + i * 16]! - from;
      stands.push({ kind, start: slots, count, steps });
      slots += Math.ceil(count / FAR_PACK) * FAR_PACK;
    }
    for (let k = 0; k < sown.count; k++) order[tally[sown.kind[k]! * 256 + sown.rank[k]!]!++] = k;
    used.fill(0, wood.row, wood.row + wood.rows);
    const rows = Math.ceil(slots / WIDE), row = rows ? room(rows) : 0, count = row < 0 ? 0 : sown.count;
    stats.trees += count - wood.count;
    wood.leaving = false; wood.tops.fill(0);
    wood.stands = count ? stands : []; wood.row = Math.max(row, 0); wood.rows = count ? rows : 0; wood.count = count;
    plants.fill(0, wood.row * WIDE * 4, (wood.row + wood.rows) * WIDE * 4);
    let k = 0;
    for (const stand of wood.stands) {
      stand.start += row * WIDE;
      for (let i = 0; i < stand.count; i++) {
        const s = order[k++]!, o = (stand.start + i) * 4, flags = settle ? sown.flags[s]! & ~FRESH : sown.flags[s]!, units = sown.size[s]!;
        const u = Math.min(Math.round((sown.dx[s]! / size) * 65535), 65535), v = Math.min(Math.round((sown.dz[s]! / size) * 65535), 65535);
        plants[o] = u | (v << 16);
        plants[o + 1] = (Math.min(Math.round(units * 8), 255) << 16) | (sown.yaw[s]! << 24);
        plants[o + 2] = sown.tone[s]! | (sown.rank[s]! << 8) | (sown.snow[s]! << 16) | (flags << 24);
        if (flags & LEAVING) { wood.leaving = true; continue; }
        const cell = (v >> 12) * GRID + (u >> 12), tall = Math.min(units * HABITS[KINDS[stand.kind]!].tall * 1.05, 255);
        if (tall > wood.tops[cell]!) wood.tops[cell] = tall;
      }
    }
    seat(wood, chunk);
    stats.sow = Math.max(stats.sow, performance.now() - began);
  }

  /** The land as it is drawn: heights at points ever farther apart, 8 map units to 128, joined by triangles. */
  const nets = [0, 1, 2, 3, 4].map(k => ({ apart: 8 << k, dx: new Float32Array(0), dz: new Float32Array(0), high: new Float32Array(0), size: 0 }));
  function survey(chunk: Chunk<Wood>): void {
    for (const net of nets) {
      const side = Math.max(chunk.size / net.apart, 1) + 1;
      if (net.size !== chunk.size) {
        net.size = chunk.size; net.dx = Float32Array.from({ length: side * side }, (_, i) => (i % side) * net.apart); net.dz = Float32Array.from({ length: side * side }, (_, i) => Math.floor(i / side) * net.apart); net.high = new Float32Array(side * side);
      }
      layers.heightsFrom(chunk.x, chunk.z, chunk.size, net.dx, net.dz, side * side, net.high);
    }
  }
  function drawn(k: number, chunk: Chunk<Wood>, x: number, z: number): number {
    const { apart, high } = nets[k]!, side = Math.max(chunk.size / apart, 1) + 1, u = x / apart, v = z / apart, i = Math.min(Math.floor(u), side - 2), j = Math.min(Math.floor(v), side - 2), f = u - i, g = v - j, o = j * side + i;
    const a = high[o]!, b = high[o + 1]!, c = high[o + side]!, d = high[o + side + 1]!;
    if ((chunk.x / apart + chunk.z / apart + i + j) % 2) return f + g < 1 ? a + (b - a) * f + (c - a) * g : d + (c - d) * (1 - f) + (b - d) * (1 - g);
    return g > f ? a + (c - a) * g + (d - c) * f : a + (b - a) * f + (d - b) * g;
  }

  /** Sets every root on the ground as it is drawn now. */
  function seat(wood: Wood, chunk: Chunk<Wood>): void {
    const began = performance.now(), { size } = chunk;
    let low = HIGH, top = 0;
    survey(chunk);
    for (const s of wood.stands) for (let i = 0, o = s.start * 4; i < s.count; i++, o += 4) {
      const r = plants[o]!, x = ((r & 65535) / 65535) * size, z = ((r >>> 16) / 65535) * size, own = drawn(0, chunk, x, z), y = Math.min(Math.max(own, 0), HIGH - 1);
      low = Math.min(low, y); top = Math.max(top, y);
      plants[o + 1] = (plants[o + 1]! & 0xffff0000) | Math.round((y / HIGH) * 65535);
      let drops = 0;
      for (let k = 1; k < 5; k++) drops |= Math.min(Math.max(Math.round((Math.max(drawn(k, chunk, x, z), 0) - y) * 2) + 128, 0), 255) << ((k - 1) * 8);
      plants[o + 3] = drops;
    }
    chunk.low = Math.min(low, top); chunk.high = top + 24;
    wood.blend = layers.blend(chunk.x, chunk.z, size);
    for (let r = 0; r < wood.rows; r += SHEET) { const rows = Math.min(SHEET, wood.rows - r), from = (wood.row + r) * WIDE * 4; send(plants.subarray(from, from + rows * WIDE * 4), map, 0, wood.row + r, -1, rows); }
    stats.seat = Math.max(stats.seat, performance.now() - began);
  }

  const chunks = new Chunks<Wood>(layers, {
    side: 420, reach: REACH,
    make(chunk) {
      const wood: Wood = { stands: [], row: 0, rows: 0, count: 0, age: 0, leaving: false, gone: false, before: new Uint8Array(planter.sites(chunk.z, chunk.size)), tops: new Uint8Array(GRID * GRID), tile: null, layer: chunk.grade, blend: 0 };
      sow(wood, chunk, false);
      return wood;
    },
    drop(wood) { stats.trees -= wood.count; used.fill(0, wood.row, wood.row + wood.rows); wood.rows = 0; wood.gone = true; },
  });

  /** The ground sharpens under what stands on it: a few squares are looked at a frame. */
  const round: Chunk<Wood>[] = [];
  let turn = 0;
  function tend(budget: number): void {
    const began = performance.now();
    if (turn >= round.length) { round.length = turn = 0; for (const c of chunks.live.values()) if (c.held) round.push(c); }
    for (let checks = 0; checks < 40 && turn < round.length && performance.now() - began < budget; checks++) {
      const chunk = round[turn++]!, wood = chunk.held!;
      if (wood.gone || wood.age < 1) continue;
      const grade = layers.grade(chunk.x + chunk.size / 2, chunk.z + chunk.size / 2), tile = grade <= wood.layer ? layers.tile(grade, chunk.x, chunk.z) : null;
      if (tile && tile !== wood.tile) { wood.layer = grade; sow(wood, chunk, false); wood.age = 0; }
      else if (wood.leaving && layers.tile(wood.layer, chunk.x, chunk.z)) sow(wood, chunk, true);
      else if (wood.count && layers.blend(chunk.x, chunk.z, chunk.size) !== wood.blend) seat(wood, chunk);
    }
  }

  // --- drawing; every shape is made while the curtain is down

  /** How far off trees keep their shape, as a share of the whole: less in a wood so dense that it would hold the frame up. */
  let made = 0, near = NEAR * LEAN, middle = MIDDLE * LEAN, share = 1;
  const ahead = new Vector3();
  const push = (d: Draw, x: number, z: number, at: number, age: number): void => {
    const o = d.count * 4, a = d.at.array;
    if (o >= a.length) return;
    a[o] = x; a[o + 1] = z; a[o + 2] = at; a[o + 3] = age; d.count++;
  };
  /** At hand every tree is asked for by itself. */
  function nearby(stand: Stand, { x, z }: Vector3, side: number, eye: Vector3, age: number): void {
    const d = draw(stand.kind, 0), reach = (near * 1.09) ** 2;
    for (let i = 0, o = stand.start * 4; i < stand.count; i++, o += 4) {
      const r = plants[o]!, dx = x + ((r & 65535) / 65535) * side - eye.x, dz = z + ((r >>> 16) / 65535) * side - eye.z;
      if (dx * dx + dz * dz < reach && dx * ahead.x + dz * ahead.z > -70) push(d, x, z, stand.start + i, age);
    }
  }

  return {
    group, plain, stats,
    use(paint) {
      uniforms.uWood.value.copy(paint.wood); uniforms.uWoodDeep.value.copy(paint.woodDeep); uniforms.uSnow.value.copy(paint.snow);
      // A region whose very grass is white is under snow.
      uniforms.uWhite.value = Math.min(Math.max((Math.min(paint.grass.r, paint.grass.g, paint.grass.b) - 0.74) / 0.1, 0), 1);
    },
    stands: () => chunks.missing,
    update(x, z, camera, dt, spare) {
      if (made < KINDS.length * 3) { draw(Math.floor(made / 3), (made % 3) as 0 | 1 | 2); made++; }
      const few = chunks.live.size < 60, eye = camera.position;
      chunks.update(x, z, camera, spare ? 14 : few ? 9 : 2.5);
      tend(few ? 3 : 1.2);
      camera.getWorldDirection(ahead);
      for (const d of draws) if (d) d.count = 0;
      uniforms.uSide.value = chunks.size * shared.uScale.value;
      for (const chunk of chunks.live.values()) {
        const wood = chunk.held;
        if (!wood) continue;
        wood.age = spare ? 1 : Math.min(wood.age + dt / GROW_SECONDS, 1);
        const age = wood.age + (chunk.size === chunks.size ? 0 : chunk.size > chunks.size ? 2 : 4);
        if (!chunk.seen || !wood.count) continue;
        const side = chunk.size * shared.uScale.value, half = side / 2, { at } = chunk;
        const mx = Math.abs(at.x + half - eye.x), mz = Math.abs(at.z + half - eye.z);
        const least = Math.hypot(Math.max(mx - half, 0), Math.max(mz - half, 0), Math.max(eye.y - chunk.high, chunk.low - eye.y, 0));
        const most = Math.hypot(mx + half, mz + half, Math.max(Math.abs(eye.y - chunk.low), Math.abs(chunk.high - eye.y)));
        const step = Math.ceil(Math.min(Math.max(1.15 - least / THIN, 0), 1) ** 2 * 16);
        for (const stand of wood.stands) {
          const { kind, start } = stand, count = stand.steps[step]!;
          if (!count) continue;
          if (least < near * 1.08) nearby(stand, at, side, eye, age);
          if (least < middle * 1.08) { const d = draw(kind, 1); for (let i = 0; i < count; i += PACKS[1]) push(d, at.x, at.z, start + i, age); }
          if (most > middle * 0.92) { const d = draw(kind, 2); for (let i = 0; i < count; i += FAR_PACK) push(d, at.x, at.z, start + i, age); }
        }
      }
      let corners = 0;
      stats.drawn = 0; stats.squares = chunks.live.size;
      for (let i = 0; i < draws.length; i++) {
        const d = draws[i];
        if (!d) continue;
        d.mesh.visible = d.count > 0; d.mesh.geometry.instanceCount = d.count;
        stats.drawn += d.count * PACKS[(i % 3) as 0 | 1 | 2];
        corners += d.count * d.mesh.geometry.index!.count;
        if (d.count) { d.at.clearUpdateRanges(); d.at.addUpdateRange(0, d.count * 4); d.at.needsUpdate = true; }
      }
      stats.corners = corners;
      if (corners > PLENTY * LEAN) share = Math.max(share - dt * 0.5, 0.45);
      else if (corners < PLENTY * LEAN * 0.7) share = Math.min(share + dt * 0.1, 1);
      near = NEAR * LEAN * (0.4 + 0.6 * share); middle = MIDDLE * LEAN * share;
      bands[0]![1] = bands[1]![0] = near; bands[1]![1] = bands[2]![0] = middle;
    },
    top(x, z) {
      if (!chunks.size) return 0;
      const u = wrap(x) / chunks.size, v = z / chunks.size, i = Math.floor(u), j = Math.floor(v), wood = chunks.live.get(`${i}:${j}`)?.held;
      return wood ? wood.tops[Math.floor((v - j) * GRID) * GRID + Math.floor((u - i) * GRID)]! : 0;
    },
  };
}
