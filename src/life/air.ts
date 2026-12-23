/** What flies by itself: balloons over the places that are known for them, airships, airliners and somebody's biplane. */
import { Color } from 'three';
import { across, latOf, scaleAt, xOf, zOf } from '../planet/chart.ts';
import type { Layers } from '../planet/layers.ts';
import { stream } from '../planet/random.ts';
import { shared } from '../render/glsl.ts';
import { Survey } from './course.ts';
import type { Frame } from './fleet.ts';
import { Lattice, type Square } from './lattice.ts';
import type { createTrails } from './smoke.ts';
import type { Dress, Pose, Troupe } from './troupe.ts';
import type { createLamps } from './water.ts';

/** Latitude, longitude, how many, and units they spread over. */
const FIELDS: readonly (readonly [number, number, number, number])[] = [
  [38.643, 34.83, 64, 640], [25.73, 32.61, 16, 360], [21.17, 94.86, 16, 420], [-2.33, 34.83, 9, 700], [47.4, 0.98, 10, 700], [35.16, -106.62, 40, 620], [46.47, 7.13, 12, 420], [-37.68, 145.45, 8, 520],
  [19.69, -98.84, 14, 380], [18.93, 102.45, 8, 300], [27.17, 78.04, 5, 360], [38.5, -122.4, 9, 520], [51.44, -2.64, 14, 460], [36.98, -110.1, 8, 460], [37.92, 29.12, 9, 320], [26.99, 75.85, 7, 340], [39.57, 3.2, 5, 600], [43.77, 11.25, 6, 420], [-33.92, 18.95, 6, 460], [23.13, 72.02, 6, 500], [-22.95, 14.9, 4, 600],
];
/** Where an airship is sure to be about. */
const MOORINGS: readonly (readonly [number, number])[] = [[40.72, -74.02], [47.66, 9.48], [-22.93, -43.2], [48.86, 2.3], [51.5, -0.12], [37.8, -122.42], [50.05, 8.57]];
const CLOTHS = [['#e8432e', '#fff1d4'], ['#f2b03a', '#e8432e'], ['#2f6fae', '#f2b84a'], ['#2fa08a', '#fff1d4'], ['#35427a', '#f07a3a'], ['#e85a7a', '#f7c94a'], ['#7a4fa0', '#f7c94a'], ['#e8432e', '#35427a'], ['#3fae9a', '#e8513a'], ['#f07a3a', '#35427a']] as const;
const LINES = [['#e8432e', '#2f6fae'], ['#2f6fae', '#f2b84a'], ['#2fa08a', '#e8432e'], ['#f2a03a', '#35427a'], ['#35427a', '#e8432e']] as const;

interface Balloon { x: number; z: number; rank: number; high: number; wander: number; phase: number; size: number; dress: Dress; floor: number; born: number }
interface Flyer { kind: 'propliner' | 'biplane' | 'airship'; x: number; z: number; y: number; turn: number; reach: number; speed: number; share: number; size: number; dress: Dress; born: number }

const pose: Pose = { x: 0, y: 0, z: 0, size: 1, yaw: 0, pitch: 0, roll: 0, shown: 1 }, flame = new Color('#ffb04a'), lampOf = { red: new Color('#ff5a3c'), white: new Color('#fff1c8') };
const clamp = (v: number): number => Math.min(Math.max(v, 0), 1), ease = (a: number, b: number, v: number): number => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const dressed = ([a, b]: readonly [string, string], pattern = 0): Dress => ({ a: new Color(a), b: new Color(b), pattern });

/** Share of the balloons that are up: all at dawn, many towards evening, a few glowing at night. */
const aloft = (hour: number): number => Math.max(ease(4.8, 5.8, hour) * (1 - 0.6 * ease(9.5, 11.5, hour)), 0.95 * ease(15.2, 17, hour)) * (1 - 0.75 * ease(19.8, 21, hour)) + 0.25 * (hour < 5.8 ? 1 - ease(4.8, 5.8, hour) : 0);

export class Air {
  private readonly fields = FIELDS.map(([lat, lon, count, spread], i) => ({ x: xOf(lon), z: zOf(lat), count, spread, seed: 7919 * (i + 1), all: [] as Balloon[] }));
  private readonly lone: Lattice<Balloon>;
  private readonly flyers: Lattice<Flyer>[];
  private readonly survey: Survey;

  constructor(private readonly layers: Layers) {
    this.survey = new Survey(layers, 3);
    this.lone = new Lattice(8192, 7000, 71, s => this.single(s));
    this.flyers = [new Lattice(16384, 19000, 83, s => this.airliner(s)), new Lattice(4096, 4200, 97, s => this.biplane(s)), new Lattice(32768, 16000, 101, s => this.airship(s))];
  }

  private balloon(roll: () => number, x: number, z: number, rank: number): Balloon {
    return { x, z, rank, high: 42 + roll() ** 1.4 * 190, wander: 30 + roll() * 60, phase: roll() * Math.PI * 2, size: 0.92 + roll() * 0.34, dress: dressed(CLOTHS[Math.floor(roll() * CLOTHS.length)]!, Math.floor(roll() * 8) + 0.5), floor: NaN, born: 0 };
  }
  private single(s: Square): Balloon[] | undefined {
    const x = s.x + s.roll() * s.size, z = s.z + s.roll() * s.size, off = this.survey.water(x, z);
    if (this.survey.blind) { this.survey.blind = false; return undefined; }
    const lat = Math.abs(latOf(z)), { height } = this.survey.ground(x, z);
    return s.roll() < 0.34 && off < 0 && lat < 62 && height < 420 ? [this.balloon(s.roll, x, z, 0.3 + s.roll() * 0.7)] : [];
  }
  private airliner(s: Square): Flyer[] {
    const { roll } = s, x = s.x + roll() * s.size, z = s.z + roll() * s.size;
    return roll() < 0.8 ? [{ kind: 'propliner', x, z, y: 800 + roll() * 620, turn: roll() * Math.PI * 2, reach: 8500, speed: 44 + roll() * 10, share: roll(), size: 1.7, dress: dressed(LINES[Math.floor(roll() * LINES.length)]!), born: 0 }] : [];
  }
  /** The top of the ground a loop goes over. */
  private crest(s: Square, x: number, z: number, reach: number): number {
    let most = 0;
    for (let k = 0; k < 9; k++) { const a = (k / 8) * Math.PI * 2, r = k ? reach / s.scale : 0; most = Math.max(most, this.survey.ground(x + Math.cos(a) * r, z + Math.sin(a) * r).height, this.survey.ground(x + Math.cos(a) * r * 0.5, z + Math.sin(a) * r * 0.5).height); }
    return most;
  }
  private biplane(s: Square): Flyer[] | undefined {
    const { roll } = s, x = s.x + roll() * s.size, z = s.z + roll() * s.size, reach = 190 + roll() * 260, dice = roll();
    if (Math.abs(latOf(z)) > 66) return [];
    this.survey.blind = false;
    const off = this.survey.water(x, z), top = this.crest(s, x, z, reach);
    if (this.survey.blind) return undefined;
    if (dice > 0.3 || off > 900 || top > 700) return [];
    return [{ kind: 'biplane', x, z, y: top + 85 + roll() * 90, turn: roll() * Math.PI * 2, reach, speed: 25 + roll() * 9, share: roll(), size: 1.25, dress: dressed([LINES[Math.floor(roll() * LINES.length)]![0], CLOTHS[Math.floor(roll() * 4)]![1]]), born: 0 }];
  }
  private airship(s: Square): Flyer[] | undefined {
    const { roll } = s, port = MOORINGS.find(([lat, lon]) => { const x = xOf(lon), z = zOf(lat); return x >= s.x && x < s.x + s.size && z >= s.z && z < s.z + s.size; }), dice = roll();
    const x = port ? xOf(port[1]) : s.x + roll() * s.size, z = port ? zOf(port[0]) : s.z + roll() * s.size, reach = port ? 620 : 1500 + roll() * 1200;
    if (Math.abs(latOf(z)) > 70 || (!port && dice > 0.4)) return [];
    this.survey.blind = false;
    const top = this.crest(s, x, z, reach);
    if (this.survey.blind) return undefined;
    return [{ kind: 'airship', x, z, y: top + (port ? 175 : 190) + roll() * 90, turn: roll() * Math.PI * 2, reach, speed: 7, share: roll(), size: port ? 1.15 : 1, dress: dressed(LINES[Math.floor(roll() * LINES.length)]!), born: 0 }];
  }

  update(f: Frame, hour: number, troupe: Troupe, trails: ReturnType<typeof createTrails>, lamps: ReturnType<typeof createLamps>): void {
    const up = aloft(hour), night = shared.uNight.value;
    for (const field of this.fields) {
      const far = Math.hypot(across(field.x, f.x), field.z - f.z) * f.scale;
      if (far > 9000) { field.all.length = 0; continue; }
      if (!field.all.length) {
        const roll = stream(field.seed), s = scaleAt(field.z);
        for (let i = 0; i < field.count; i++) { const a = roll() * Math.PI * 2, r = (Math.sqrt(roll()) * field.spread) / s; field.all.push(this.balloon(roll, field.x + Math.cos(a) * r, field.z + Math.sin(a) * r * 0.8, i / field.count)); }
      }
      for (const b of field.all) this.float(b, f, up, night, troupe, lamps);
    }
    this.lone.update(f.x, f.z);
    for (const b of this.lone.all) this.float(b, f, up, night, troupe, lamps);
    for (const lattice of this.flyers) { lattice.update(f.x, f.z); for (const v of lattice.all) this.fly(v, f, night, troupe, trails, lamps); }
  }

  private float(b: Balloon, f: Frame, up: number, night: number, troupe: Troupe, lamps: ReturnType<typeof createLamps>): void {
    const aired = clamp((up - b.rank) * 9 + 0.15), slow = f.now * 0.013 + b.phase, drift = b.wander / f.scale;
    if (!aired) return;
    const x = b.x + Math.sin(slow) * drift, z = b.z + Math.sin(slow * 0.73 + 2) * drift, dx = across(x, f.x) * f.scale, dz = (z - f.z) * f.scale, far = Math.hypot(dx - f.eye.x, dz - f.eye.z);
    if (far > 6500) { b.born = 0; return; }
    b.born = Math.min(b.born + f.dt / 1.6, 1);
    const ground = Math.max(this.layers.height(x, z), 0);
    b.floor = Number.isNaN(b.floor) ? ground : b.floor + (ground - b.floor) * Math.min(f.dt * 0.35, 1);
    const y = Math.max(b.floor, ground) + 6 + (b.high + Math.sin(slow * 1.9) * 22) * (0.25 + 0.75 * aired);
    if (!f.seen(dx, y + 14, dz, 22)) return;
    Object.assign(pose, { x: dx, y, z: dz, size: b.size, yaw: b.phase + slow * 0.8, pitch: 0, roll: Math.sin(f.now * 0.5 + b.phase) * 0.03, shown: b.born * aired * (1 - clamp((far - 5200) / 1300)) });
    troupe.put('balloon', pose, b.dress);
    if (night > 0.05 && Math.sin(f.now * 1.3 + b.phase * 7) > 0.3) lamps.put(dx, y + 4.6 * b.size, dz, 0.1, flame.r, flame.g, flame.b, 0.7);
  }

  private fly(v: Flyer, f: Frame, night: number, troupe: Troupe, trails: ReturnType<typeof createTrails>, lamps: ReturnType<typeof createLamps>): void {
    let ox = 0, oz = 0, yaw = 0, roll = 0, ends = 1;
    if (v.kind === 'propliner') {
      const long = v.reach * 2, s = ((f.now * v.speed + v.share * long * 1.1) % (long * 1.1)) - v.reach;
      ox = -Math.sin(v.turn) * s; oz = -Math.cos(v.turn) * s; yaw = v.turn; ends = clamp((v.reach - Math.abs(s)) / 900);
    } else {
      // A lazy eight for the biplane, a wide ring for the airship.
      const eight = v.kind === 'biplane', long = v.reach * (eight ? 6.1 : 5.4), a = ((f.now * v.speed) / long + v.share) * Math.PI * 2, c = Math.cos(v.turn), n = Math.sin(v.turn);
      const at = (t: number): [number, number] => { const p = Math.sin(t) * v.reach, q = (eight ? Math.sin(t * 2) * 0.5 : Math.cos(t) * 0.72) * v.reach; return [p * c - q * n, p * n + q * c]; };
      const [x0, z0] = at(a), [x1, z1] = at(a + 0.02), [x2, z2] = at(a + 0.04), one = Math.atan2(x0 - x1, z0 - z1), two = Math.atan2(x1 - x2, z1 - z2);
      ox = x0; oz = z0; yaw = one; roll = Math.max(Math.min((Math.atan2(Math.sin(two - one), Math.cos(two - one)) / ((0.02 * long) / (Math.PI * 2))) * v.speed * v.speed * 0.045, 0.85), -0.85) * (eight ? 1 : 0.2);
    }
    const x = across(v.x, f.x) * f.scale + ox, z = (v.z - f.z) * f.scale + oz, far = Math.hypot(x - f.eye.x, z - f.eye.z), seen = v.kind === 'propliner' ? 9500 : v.kind === 'airship' ? 6500 : 2600;
    if (far > seen || !ends) { v.born = 0; return; }
    v.born = Math.min(v.born + f.dt / 1.6, 1);
    const shown = v.born * ends * (1 - clamp((far / seen - 0.8) / 0.2)), y = v.y + Math.sin(f.now * 0.4 + v.share * 9) * (v.kind === 'biplane' ? 3 : 0.6);
    if (v.kind === 'propliner') trails.put(x + Math.sin(yaw) * 17, y - 1, z + Math.cos(yaw) * 17, 2600, yaw, 5, shown, 9);
    if (!f.seen(x, y, z, 44)) return;
    Object.assign(pose, { x, y, z, size: v.size, yaw, pitch: 0, roll, shown });
    troupe.put(v.kind, pose, v.dress);
    if (night > 0.05) {
      const blink = (f.now + v.share * 5) % 1.6 < 0.14 ? 2.4 : 1, c = blink > 1 ? lampOf.white : lampOf.red;
      lamps.put(x, y - (v.kind === 'airship' ? 9 : 0), z, 0.1, c.r, c.g, c.b, 0.5 * blink * v.size);
    }
  }
}
