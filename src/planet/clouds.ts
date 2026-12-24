import { BufferAttribute, type Color, DynamicDrawUsage, Frustum, Group, InstancedBufferAttribute, InstancedBufferGeometry, Matrix4, Mesh, type PerspectiveCamera, ShaderMaterial, Sphere } from 'three';
import { type Air, patch } from '../moods/air.ts';
import type { LightPaint } from '../moods/mood.ts';
import { colours } from '../render/colours.ts';
import { shared } from '../render/glsl.ts';
import { across, scaleAt, WORLD } from './chart.ts';
import { CLOUD_FRAGMENT, CLOUD_VERTEX } from './cloud-paint.ts';
import { GRAINS, headsOf, type Kind, SHAPES } from './cloud-shapes.ts';
import type { Sculpted } from './clouds.worker.ts';
import type { Blot, Shade } from './overcast.ts';
import { stream } from './random.ts';
import { createShowers, type Showers } from './showers.ts';

/** Cells each way round the plane; one cloud and its scraps may stand in each. */
const HALF = 9, SIDE = HALF * 2, SLOTS = SIDE * SIDE * 2, MOST = 220;
/** Units from the eye, over the cloud's own size, where the coarser skins take over. */
const FINE = 7, FAIR = 20;
/** Units a second the wind carries them east. */
const WIND = 16;

interface Slot extends Blot { cx: number; cz: number; own: number; px: number; pz: number; shape: number; tall: number; seed: number; low: number; grown: number; wish: number; /** How readily it rains. */ rain: number }
export interface Clouds { group: Group; showers: Showers; use(light: LightPaint, air: Air): void; update(x: number, z: number, camera: PerspectiveCamera, dt: number, fresh: boolean): void }

const of = (kind: Kind): number[] => SHAPES.flatMap(([k], i) => (k === kind ? [i] : []));
const BY_KIND = { scrap: of('scrap'), heap: of('heap'), bank: of('bank'), tower: of('tower') };

/** Cumulus to fly to, round and through: a lattice of the chart that drifts, where the weather lets each cloud grow or thin away. */
export function createClouds(ground: (x: number, z: number) => number, shade: Shade): Clouds {
  const group = new Group(), paint = colours({ uLight: '#000', uMiddle: '#000', uShade: '#000', uStreak: '#000', uDisc: '#000' }), dusk = { value: 0 }, showers = createShowers(paint);
  group.add(showers.group);
  const material = new ShaderMaterial({ uniforms: { ...shared, ...paint, uDusk: dusk, uFlash: showers.flash }, vertexShader: CLOUD_VERTEX, fragmentShader: CLOUD_FRAGMENT });
  const skins = SHAPES.flatMap(() => GRAINS.map(() => {
    const geometry = new InstancedBufferGeometry(), place = new InstancedBufferAttribute(new Float32Array(MOST * 4), 4), turn = new InstancedBufferAttribute(new Float32Array(MOST * 4), 4);
    place.usage = turn.usage = DynamicDrawUsage;
    geometry.setAttribute('iPlace', place); geometry.setAttribute('iTurn', turn); geometry.instanceCount = 0;
    const mesh = new Mesh(geometry, material); mesh.frustumCulled = false; mesh.visible = false; group.add(mesh);
    return { mesh, geometry, place, turn, there: false, count: 0 };
  }));
  const worker = new Worker(new URL('./clouds.worker.ts', import.meta.url), { type: 'module' });
  let waiting = skins.length;
  worker.onmessage = ({ data: { shape, grain, skin } }: MessageEvent<Sculpted>) => {
    const s = skins[shape * GRAINS.length + grain]!;
    s.geometry.setAttribute('position', new BufferAttribute(skin.position, 3)); s.geometry.setAttribute('facing', new BufferAttribute(skin.normal, 4, true)); s.geometry.setAttribute('broad', new BufferAttribute(skin.broad, 4, true));
    s.geometry.setIndex(new BufferAttribute(skin.index, 1)); s.there = true;
    if (!--waiting) worker.terminate();
  };

  const slots = Array.from({ length: SLOTS }, (): Slot => ({ cx: -1, cz: -1, own: 0, px: 0, pz: 0, x: 0, y: 0, z: 0, size: 0, tall: 1, angle: 0, shape: 0, seed: 0, low: 0, grown: 0, wish: 0, shown: 0, rain: 0 }));
  const frustum = new Frustum(), matrix = new Matrix4(), ball = new Sphere(), heads = SHAPES.map(([kind, seed]) => headsOf(kind, seed));
  let air: Air | null = null, step = 4096, turn = 0, young = 0, travelled = 0, wasX = 0, wasZ = 0;

  /** Clouds stand on a level of the air, and over high ground that level lifts. */
  const base = (s: Slot): number => { const land = Math.max(ground(s.px, s.pz), 0); return Math.max(s.low + land * 0.55, land + s.low * 0.3); };
  /** What stands in a cell: it is the same for everyone; only how far it has grown is the weather's. */
  const settle = (s: Slot, cx: number, cz: number, scrap: boolean): void => {
    const next = stream(cx * 7919 + cz * 104729 + (scrap ? 977 : 0)), roll = next();
    s.cx = cx; s.cz = cz; s.own = roll; s.px = (cx + 0.1 + next() * 0.8) * step; s.pz = (cz + 0.1 + next() * 0.8) * step;
    s.angle = next() * Math.PI * 2; s.seed = next() * 60;
    const big = patch(cx * step, cz * step, 21, 16384), tower = !scrap && next() < (air?.towers ?? 0) * (0.1 + 0.75 * big * big);
    const kind: Kind = scrap ? 'scrap' : tower ? 'tower' : next() < 0.2 + 0.5 * big ? 'bank' : 'heap', from = BY_KIND[kind];
    s.shape = from[Math.floor(next() * from.length)]!;
    const grade = next(), low = next();
    s.size = { scrap: 60 + 90 * grade, heap: 140 + 240 * grade * (0.5 + big), bank: 340 + 420 * grade * (0.4 + big), tower: 380 + 340 * grade }[kind];
    s.tall = kind === 'scrap' ? 0.8 : 0.85 + 0.4 * next();
    s.low = (scrap ? 210 : tower ? 330 : 290) + 330 * low * low; s.y = base(s);
    s.rain = tower && next() < 0.5 ? 1 : kind === 'bank' && next() < 0.45 * (air?.towers ?? 0) ? 0.75 : 0;
  };
  const weather = (s: Slot, scrap: boolean): void => {
    const here = patch(s.px, s.pz, 20, 13000), want = (air?.heaps ?? 0) * (0.3 + 1.7 * here * here) * (scrap ? 0.75 : 1);
    s.wish = Math.min(Math.max((want - s.own * 0.92) * 7, 0), 1);
    s.y += (base(s) - s.y) * (young > 0 ? 1 : 0.12);
  };

  return {
    group, showers,
    use({ cloud, sky, sun }, now) {
      const set = (k: string, c: Color): void => void paint[k]!.value.copy(c);
      set('uLight', cloud.light); set('uMiddle', cloud.middle); set('uShade', cloud.shade); set('uStreak', sky.streak); set('uDisc', sun.disc);
      dusk.value = Math.min(Math.max((0.5 - shared.uDiscAt.value.y) / 0.36, 0), 1) * (1 - shared.uNight.value * 0.75); air = now;
    },
    update(x, z, camera, dt, fresh) {
      const scale = scaleAt(z), eye = camera.position;
      // Cells of one size on the ground, near enough: they double where the chart has shrunk to half, and none stands on that line.
      const level = Math.log2(2900 / scale), wide = 2 ** Math.floor(level), line = Math.min(Math.abs(level - Math.round(level)) * 60, 1);
      if (wide !== step) { step = wide; fresh = true; }
      const goneX = across(wasX, x) * scale, goneZ = (z - wasZ) * scale; travelled += Math.hypot(goneX, goneZ); wasX = x; wasZ = z;
      const cells = WORLD / step, drift = ((Date.now() / 1000) * WIND) % WORLD, gx = Math.floor((x - drift) / step), gz = Math.floor(z / step), reach = (HALF - 0.6) * step * scale;
      if (fresh) { slots.forEach(s => { s.cx = -1; }); young = 12; }
      young -= dt;
      for (let j = -HALF; j < HALF; j++) for (let i = -HALF; i < HALF; i++) {
        const cx = (((gx + i) % cells) + cells) % cells, cz = gz + j, k = ((((gx + i) % SIDE) + SIDE) % SIDE) + SIDE * (((cz % SIDE) + SIDE) % SIDE);
        for (let n = 0; n < 2; n++) { const s = slots[k * 2 + n]!; if (s.cx !== cx || s.cz !== cz) { settle(s, cx, cz, n === 1); weather(s, n === 1); s.grown = s.wish; } }
      }
      for (let i = 0; i < 14; i++) { turn = (turn + 1) % SLOTS; weather(slots[turn]!, turn % 2 === 1); }

      frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      for (const s of skins) s.count = 0;
      let mist = 0; showers.begin(eye);
      const slow = Math.min(dt * 0.12, 1);
      for (const s of slots) {
        s.grown += Math.min(Math.max(s.wish - s.grown, -slow), slow);
        s.x = across(s.px + drift, x) * scale; s.z = (s.pz - z) * scale;
        const dx = s.x - eye.x, dz = s.z - eye.z, d = Math.hypot(dx, dz), shown = s.grown * line * Math.min(Math.max((reach - d) / (reach * 0.12), 0), 1);
        s.shown = shown;
        if (shown < 0.02) continue;
        const size = s.size * (0.35 + 0.65 * shown);
        if (s.rain) showers.add(s);
        if (d < size * 1.6) mist = Math.max(mist, inside(s, heads[s.shape]!, eye, size) * shown);
        ball.center.set(s.x, s.y + size * 0.55 * s.tall - (d * d) / 130000, s.z); ball.radius = size * 1.45;
        if (!frustum.intersectsSphere(ball)) continue;
        const near = d / s.size; let grain = near < FINE ? 0 : near < FAIR ? 1 : 2;
        while (grain < GRAINS.length && !skins[s.shape * GRAINS.length + grain]!.there) grain++;
        const skin = skins[s.shape * GRAINS.length + grain];
        if (!skin || skin.count >= MOST) continue;
        skin.place.setXYZW(skin.count, s.x, s.y, s.z, size); skin.turn.setXYZW(skin.count++, s.angle, s.tall, s.seed, shown);
      }
      for (const s of skins) {
        s.mesh.visible = s.count > 0; s.geometry.instanceCount = s.count;
        if (s.count) for (const a of [s.place, s.turn]) { a.clearUpdateRanges(); a.addUpdateRange(0, s.count * 4); a.needsUpdate = true; }
      }
      // The wool is thick and thin by turns as the plane goes through it.
      showers.end(goneX, goneZ, dt, fresh);
      const tone = paint.uMiddle!.value, bright = paint.uLight!.value, m = shared.uMist.value;
      m.set((tone.r + bright.r) / 2, (tone.g + bright.g) / 2, (tone.b + bright.b) / 2, Math.max(mist * 0.012 * (0.55 + 0.45 * Math.sin(travelled * 0.021) * Math.sin(travelled * 0.0083)), showers.wet * 0.0007));
      shade.update(slots, x, z, scale);
    },
  };
}

/** How deep the eye is in a cloud: 0 outside, 1 well within. */
function inside(s: Slot, heads: ReturnType<typeof headsOf>, eye: { x: number; y: number; z: number }, size: number): number {
  const dx = eye.x - s.x, dz = eye.z - s.z, c = Math.cos(s.angle), n = Math.sin(s.angle), qx = (c * dx + n * dz) / size, qz = (c * dz - n * dx) / size, qy = (eye.y - s.y) / (size * s.tall);
  if (qy < -0.05) return 0;
  let least = 9;
  for (const h of heads) least = Math.min(least, Math.hypot(qx - h.x, (qy - h.y) / h.flat, qz - h.z) - h.r * 1.22);
  return Math.min(Math.max((6 - least * size) / 26, 0), 1);
}
