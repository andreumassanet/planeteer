/** Birds of the place, whales and dolphins now and then. */
import { BufferAttribute, Color, DoubleSide, DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, ShaderMaterial } from 'three';
import { MOODS } from '../moods/index.ts';
import type { Atlas } from '../planet/atlas.ts';
import { across, kilometres, latOf, lonOf } from '../planet/chart.ts';
import type { Layers } from '../planet/layers.ts';
import { FRAGMENT, shared, VERTEX } from '../render/glsl.ts';
import { Survey } from './course.ts';
import type { Frame } from './fleet.ts';
import { Lattice, type Square } from './lattice.ts';

type Manner = 'wheel' | 'line' | 'soar' | 'dash';
interface Kind { manner: Manner; many: readonly [number, number]; size: number; /** Beats a second, and the share of the time it only glides. */ beat: number; glide: number; speed: number; high: readonly [number, number]; spread: number; body: string; tip: string; seen: number }
const KINDS = {
  gull: { manner: 'wheel', many: [6, 12], size: 1.5, beat: 1.5, glide: 0.6, speed: 8, high: [7, 34], spread: 26, body: '#fffaf0', tip: '#4a5474', seen: 700 },
  goose: { manner: 'line', many: [9, 19], size: 1.8, beat: 1.7, glide: 0, speed: 17, high: [70, 150], spread: 3.4, body: '#6f665e', tip: '#3f3f55', seen: 1300 },
  crane: { manner: 'line', many: [7, 13], size: 2.1, beat: 1.2, glide: 0.1, speed: 14, high: [60, 130], spread: 4, body: '#fff6e6', tip: '#33365a', seen: 1300 },
  stork: { manner: 'soar', many: [4, 9], size: 2.3, beat: 0.9, glide: 0.86, speed: 9, high: [36, 110], spread: 34, body: '#fffaf0', tip: '#2f3150', seen: 1100 },
  raptor: { manner: 'soar', many: [1, 3], size: 2.6, beat: 0.8, glide: 0.93, speed: 9, high: [30, 90], spread: 46, body: '#6e4a3a', tip: '#33293c', seen: 1100 },
  flamingo: { manner: 'dash', many: [16, 30], size: 2, beat: 1.9, glide: 0, speed: 14, high: [8, 26], spread: 15, body: '#ff8fa0', tip: '#e8432e', seen: 1200 },
  macaw: { manner: 'dash', many: [3, 7], size: 1.6, beat: 2.6, glide: 0.1, speed: 15, high: [16, 34], spread: 7, body: '#e8432e', tip: '#2f6fd0', seen: 800 },
  dove: { manner: 'dash', many: [12, 22], size: 1.1, beat: 3, glide: 0.25, speed: 15, high: [16, 36], spread: 9, body: '#dfe0ea', tip: '#8f98b4', seen: 700 },
  albatross: { manner: 'soar', many: [1, 2], size: 3, beat: 0.6, glide: 0.95, speed: 13, high: [5, 20], spread: 70, body: '#fffaf0', tip: '#3a3f5c', seen: 900 },
} satisfies Record<string, Kind>;
type Bird = keyof typeof KINDS;

/** Shallow lakes that turn pink. */
const PINK: readonly (readonly [number, number, number])[] = [[-0.36, 36.09, 9], [-2.4, 36.05, 28], [0.25, 36.1, 10], [43.5, 4.5, 24], [36.98, -6.35, 26], [37.1, -4.75, 8], [39.35, 3, 5], [-23.3, -68.2, 22], [-22.18, -67.8, 14], [20.86, -90.37, 18], [-22.98, 14.5, 12], [23.9, 70, 50], [38.76, 33.36, 30], [44.7, 12.25, 16], [39.2, 9.05, 12], [25.1, 55.35, 10]];
const FLOCKS: Record<string, readonly Bird[]> = {
  riviera: ['stork', 'dove', 'raptor'], atlantic: ['goose', 'dove', 'stork'], heartland: ['goose', 'stork', 'crane'], alpine: ['raptor', 'raptor', 'goose'], nordic: ['goose', 'crane', 'raptor'], taiga: ['goose', 'goose', 'raptor'],
  polar: ['goose'], steppe: ['crane', 'raptor'], sahara: ['raptor', 'stork'], redrock: ['raptor', 'raptor'], savanna: ['raptor', 'crane', 'stork'], jungle: ['macaw', 'macaw', 'macaw'], lagoon: ['macaw', 'dove'], ukiyo: ['crane', 'crane', 'dove'],
  jade: ['crane', 'dove'], saffron: ['raptor', 'dove', 'crane'], altiplano: ['raptor', 'raptor'], autumn: ['goose', 'goose', 'raptor'],
};

interface Flock { kind: Bird; x: number; z: number; count: number; high: number; turn: number; reach: number; share: number; floor: number; born: number }

/** Two wings of two joints each, a body and a tail; `x` past the shoulder beats. */
function shape(): InstancedBufferGeometry {
  const g = new InstancedBufferGeometry(), p: number[] = [];
  for (const s of [-1, 1]) p.push(0.05 * s, 0, -0.14, 0.46 * s, 0, -0.22, 0.42 * s, 0, 0.1, 0.05 * s, 0, -0.14, 0.42 * s, 0, 0.1, 0.05 * s, 0, 0.2, 0.46 * s, 0, -0.22, 1.02 * s, 0, 0.12, 0.42 * s, 0, 0.1);
  for (const s of [-1, 1]) p.push(0, 0.05, -0.52, 0.1 * s, 0, -0.12, 0, 0.07, 0.3, 0, -0.07, -0.4, 0.1 * s, 0, -0.12, 0, -0.05, 0.3);
  p.push(0, 0.03, 0.2, -0.13, 0.02, 0.56, 0.13, 0.02, 0.56);
  g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3));
  return g;
}
const MOST = 420, TAU = Math.PI * 2, clamp = (v: number): number => Math.min(Math.max(v, 0), 1);

export class Birds {
  readonly mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>;
  private readonly rows: InstancedBufferAttribute[];
  private readonly tones = new Map<Bird, [Color, Color]>(Object.entries(KINDS).map(([k, v]) => [k as Bird, [new Color(v.body), new Color(v.tip)]]));
  private readonly lattice: Lattice<Flock>;
  private readonly survey: Survey;
  private count = 0;

  constructor(private readonly layers: Layers, private readonly atlas: Atlas) {
    this.survey = new Survey(layers, 1);
    this.lattice = new Lattice(1024, 1900, 131, s => this.settle(s));
    const g = shape();
    this.rows = ['iPlace', 'iPose', 'iBody', 'iTip'].map(name => { const row = new InstancedBufferAttribute(new Float32Array(MOST * 4), 4); row.setUsage(DynamicDrawUsage); g.setAttribute(name, row); return row; });
    this.mesh = new Mesh(g, new ShaderMaterial({
      uniforms: { ...shared }, side: DoubleSide,
      vertexShader: /* glsl */ `
        ${VERTEX} attribute vec4 iPlace, iPose, iBody, iTip; varying vec3 vPaint; varying float vShown;
        void main(){
          vec3 q = position; float out_ = abs(q.x), beat = iPose.w;
          // The arm beats, the hand follows it a moment later.
          float arm = max(out_ - .05, 0.), hand = max(out_ - .44, 0.);
          q.y += arm * sin(beat) * .5 + hand * sin(beat - .9) * .6 + arm * .14;
          vec3 s = sin(iPose.xyz), k = cos(iPose.xyz);
          mat3 turn = mat3(k.x, 0., -s.x, 0., 1., 0., s.x, 0., k.x) * mat3(1., 0., 0., 0., k.y, s.y, 0., -s.y, k.y) * mat3(k.z, s.z, 0., -s.z, k.z, 0., 0., 0., 1.);
          vPaint = mix(iBody.rgb, iTip.rgb, max(smoothstep(.44, .47, out_), iTip.a * smoothstep(.3, .56, q.z))); vShown = iBody.a;
          vNormalW = turn * normalize(vec3(-q.x * .3, 1., 0.));
          gl_Position = place(turn * q * iPlace.w + iPlace.xyz);
        }`,
      fragmentShader: /* glsl */ `
        ${FRAGMENT} varying vec3 vPaint; varying float vShown;
        void main(){
          if (hash(gl_FragCoord.xy) > vShown) discard;
          vec3 c = vPaint * mix(uShadeTint, uSunTint, gl_FrontFacing ? .95 : .35);
          gl_FragColor = vec4(haze(c, vWorld), 1.);
        }`,
    }));
    this.mesh.frustumCulled = false;
  }

  private settle(s: Square): Flock[] | undefined {
    const { roll } = s, x = s.x + roll() * s.size, z = s.z + roll() * s.size, dice = roll(), which = roll(), survey = this.survey, out: Flock[] = [];
    survey.blind = false;
    const off = survey.water(x, z), ground = survey.ground(x, z), lat = latOf(z), lon = lonOf(x);
    if (survey.blind) return undefined;
    const add = (kind: Bird, px = x, pz = z, reach = 0): void => { const k: Kind = KINDS[kind], [a, b] = k.many, [low, high] = k.high; out.push({ kind, x: px, z: pz, count: Math.round(a + roll() * (b - a)), high: low + roll() * (high - low), turn: roll() * Math.PI * 2, reach: reach || (k.manner === 'line' ? 1500 : k.manner === 'dash' ? 150 + roll() * 200 : k.spread), share: roll(), floor: NaN, born: 0 }); };
    if (PINK.some(([a, b, km]) => Math.abs(a - lat) < 1 && kilometres(a, b, lat, lon) < km)) { if (dice < 0.8) add('flamingo'); if (which < 0.4) add('flamingo', x + s.size * 0.2, z); return out; }
    if (off > 0.9 && off < 260 || (off < 0 && off > -40)) { if (dice < 0.62) add('gull'); return out; }
    if (off > 0) { if (dice < 0.16) add('albatross'); return out; }
    const kinds = FLOCKS[MOODS[this.atlas.mood(lat, lon)]?.name ?? ''] ?? ['raptor'], kind: Bird = ground.built > 0.45 ? 'dove' : ground.height > 330 ? 'raptor' : kinds[Math.floor(which * kinds.length)]!;
    if (dice < 0.3) add(kind);
    return out;
  }

  /** One bird: its place in the drawn frame, where it heads, how it leans and where its wings are. */
  private put(kind: Bird, x: number, y: number, z: number, yaw: number, pitch: number, roll: number, beat: number, shown: number, size: number): void {
    if (this.count >= MOST) return;
    const i = this.count++, [body, tip] = this.tones.get(kind)!, [place, pose, a, b] = this.rows as [InstancedBufferAttribute, InstancedBufferAttribute, InstancedBufferAttribute, InstancedBufferAttribute];
    place.setXYZW(i, x, y, z, size); pose.setXYZW(i, yaw % TAU, pitch, roll, beat % TAU); a.setXYZW(i, body.r, body.g, body.b, shown); b.setXYZW(i, tip.r, tip.g, tip.b, kind === 'raptor' || kind === 'macaw' ? 1 : 0);
  }

  /** Gulls that hang over the stern of a boat. */
  follow(f: Frame, x: number, y: number, z: number, yaw: number, seed: number, shown: number): void {
    for (let i = 0; i < 4 + (seed % 4); i++) {
      const a = f.now * (0.5 + ((seed + i * 3.7) % 1) * 0.35) + i * 2.4 + seed, r = 3 + (i % 3) * 1.8, bx = x + Math.sin(yaw) * (6 + i) + Math.sin(a) * r, bz = z + Math.cos(yaw) * (6 + i) + Math.cos(a * 0.8) * r;
      this.put('gull', bx, y + 6 + i * 0.9 + Math.sin(a * 1.7) * 1.2, bz, yaw + Math.sin(a) * 0.5, 0.05, Math.cos(a) * 0.3, f.now * 9 + i * 2, shown, 1.4);
    }
  }

  begin(): void { this.count = 0; }
  update(f: Frame, night: number): void {
    this.lattice.update(f.x, f.z);
    const awake = 1 - clamp((night - 0.35) / 0.4), t = f.now;
    if (!awake) return;
    for (const b of this.lattice.all) {
      const k: Kind = KINDS[b.kind];
      let ox = 0, oz = 0, yaw = b.turn, ends = 1;
      if (k.manner === 'line') { const long = b.reach * 2.2, s = ((t * k.speed + b.share * long) % long) - b.reach * 1.1; ox = -Math.sin(yaw) * s; oz = -Math.cos(yaw) * s; ends = clamp((b.reach * 1.1 - Math.abs(s)) / 250); }
      else if (k.manner === 'dash') {
        const a = ((t * k.speed) / (b.reach * 6.1) + b.share) * Math.PI * 2, at = (q: number): [number, number] => [Math.sin(q) * b.reach, Math.sin(q * 2 + b.turn) * b.reach * 0.6], [x0, z0] = at(a), [x1, z1] = at(a + 0.03);
        ox = x0; oz = z0; yaw = Math.atan2(x0 - x1, z0 - z1);
      }
      const x = across(b.x, f.x) * f.scale + ox, z = (b.z - f.z) * f.scale + oz, far = Math.hypot(x - f.eye.x, z - f.eye.z);
      if (far > k.seen || !ends) { b.born = 0; continue; }
      b.born = Math.min(b.born + f.dt / 1.5, 1);
      const ground = Math.max(this.layers.height(b.x + ox / f.scale, b.z + oz / f.scale), 0);
      b.floor = Number.isNaN(b.floor) ? ground : b.floor + (ground - b.floor) * Math.min(f.dt * 0.6, 1);
      const y = Math.max(b.floor, ground) + b.high, shown = b.born * ends * awake * (1 - clamp((far / k.seen - 0.75) / 0.25));
      if (!f.seen(x, y, z, k.manner === 'line' ? k.spread * b.count * 0.6 : k.spread * 1.8 + 10)) continue;
      // From afar a bird is drawn a little larger, or it would be nothing.
      const size = k.size * Math.max(1, Math.min(far / 330, 2.6));
      for (let i = 0; i < b.count; i++) {
        const u = ((i * 0.618 + b.share * 7) % 1), v = ((i * 0.755 + b.share * 3) % 1), own = i * 2.399 + b.share * 40;
        const rest = Math.sin(t * 0.7 + own * 1.7) * 0.5 + 0.5 < k.glide ? 0 : 1, beat = rest ? t * k.beat * Math.PI * 2 * (0.92 + u * 0.16) + own : 0.35 + Math.sin(t * 1.1 + own) * 0.12;
        if (k.manner === 'line') {
          // A wedge that breathes, one arm longer than the other.
          const side = i % 3 ? 1 : -1, row = i ? (side > 0 ? i - Math.floor(i / 3) : Math.ceil(i / 3)) : 0, dx = side * row * k.spread * 0.8, dz = row * k.spread + Math.sin(t * 0.5 + own) * 0.9, c = Math.cos(yaw), s = Math.sin(yaw);
          this.put(b.kind, x + dx * c + dz * s, y + Math.sin(t * 0.9 + own) * 0.7, z - dx * s + dz * c, yaw, 0, 0, t * k.beat * Math.PI * 2 - row * 0.5, shown, size);
        } else if (k.manner === 'dash') {
          const a = t * (0.5 + u * 0.4) + own, r = k.spread * (0.35 + v * 0.75);
          this.put(b.kind, x + Math.sin(own) * r + Math.sin(a) * 2, y + (u - 0.5) * k.spread * 0.7 + Math.sin(a * 1.3) * 1.3, z + Math.cos(own) * r + Math.cos(a * 0.9) * 2, yaw + Math.sin(a) * 0.14, 0, Math.sin(a * 0.8) * 0.25, beat, shown, size);
        } else {
          const way = b.share < 0.5 ? 1 : -1, r = k.spread * (0.4 + u * 0.8), a = (way * t * k.speed) / r + own, slow = Math.sin(t * 0.09 + own) * 0.5 + 0.5;
          this.put(b.kind, x + Math.cos(a) * r + Math.sin(t * 0.11 + own) * k.spread * 0.4, y + (v - 0.3) * k.spread * 0.6 + slow * k.spread * 0.3, z + Math.sin(a) * r, way > 0 ? -a + Math.PI : -a, 0, -way * (0.3 + 0.2 * u) * (k.manner === 'soar' ? 1 : 1.3), beat, shown, size);
        }
      }
    }
  }
  end(): void {
    this.mesh.visible = this.count > 0; this.mesh.geometry.instanceCount = this.count;
    if (this.count) for (const row of this.rows) { row.clearUpdateRanges(); row.addUpdateRange(0, this.count * 4); row.needsUpdate = true; }
  }
}
