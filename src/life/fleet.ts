/** The boats: which sail where, and where each of them is now. */
import { Color, type Vector3 } from 'three';
import { MOODS } from '../moods/index.ts';
import type { Atlas } from '../planet/atlas.ts';
import { across, kilometres, latOf, lonOf } from '../planet/chart.ts';
import type { Layers } from '../planet/layers.ts';
import { swellAt } from '../planet/swell.ts';
import { shared } from '../render/glsl.ts';
import type { Boat } from './boats.ts';
import { type Course, Survey, trace } from './course.ts';
import { Lattice, type Square } from './lattice.ts';
import { type Craft, CRAFTS, MOORED, PORTS, type Water, WATERS } from './ports.ts';
import type { Birds } from './birds.ts';
import type { createPlumes } from './smoke.ts';
import type { Dress, Pose, Troupe } from './troupe.ts';
import type { createFurrows, createLamps } from './water.ts';

interface Vessel {
  kind: Boat; craft: Craft; dress: Dress; size: number; speed: number;
  /** The way it goes, or where it lies. */
  course: Course | null; x: number; z: number; yaw: number; share: number;
  sea: boolean; seed: number; born: number; lifted: number;
}
/** What the sky and the sea show this frame, and from where. */
export interface Frame { x: number; z: number; scale: number; eye: Vector3; seen(x: number, y: number, z: number, radius: number): boolean; dt: number; /** Seconds of the clock on the wall. */ now: number }

const dice = new Map<string, readonly (readonly [Boat, number])[]>();
/** One of a list like `sloop*5 fisher*3`. */
function pick(list: string, roll: number): Boat | null {
  let parsed = dice.get(list);
  if (!parsed) dice.set(list, parsed = list.split(' ').filter(Boolean).map(w => { const [name, share] = w.split('*'); return [name as Boat, Number(share)] as const; }));
  let left = roll * parsed.reduce((sum, [, w]) => sum + w, 0);
  for (const [name, w] of parsed) if ((left -= w) < 0) return name;
  return null;
}
const lamp = new Color('#ffd27a'), warm = new Color('#ff9a4a'), at = { x: 0, z: 0, yaw: 0, bend: 0 }, pose: Pose = { x: 0, y: 0, z: 0, size: 1, yaw: 0, pitch: 0, roll: 0, shown: 1 };
const clamp = (v: number): number => Math.min(Math.max(v, 0), 1);

export class Fleet {
  private readonly lattices: Lattice<Vessel>[];
  private readonly near: Survey;
  private readonly wide: Survey;
  private readonly far: Survey;

  constructor(private readonly layers: Layers, private readonly atlas: Atlas) {
    this.near = new Survey(layers, 0); this.wide = new Survey(layers, 1); this.far = new Survey(layers, 3);
    this.lattices = [
      new Lattice(512, 2300, 11, s => this.small(s)), new Lattice(512, 1600, 23, s => this.quays(s)),
      new Lattice(2048, 5600, 37, s => this.middle(s)), new Lattice(4096, 9600, 53, s => this.large(s)),
    ];
  }

  private water(x: number, z: number): Water {
    const lat = latOf(z), lon = lonOf(x);
    for (const [a, b, km, water] of PORTS) if (Math.abs(a - lat) < 1.5 && kilometres(a, b, lat, lon) < km) return water;
    return WATERS[MOODS[this.atlas.mood(lat, lon)]?.name ?? 'riviera'] ?? WATERS['riviera']!;
  }

  private launch(kind: Boat, roll: () => number, x: number, z: number, sea: boolean, course: Course | null, yaw = 0): Vessel {
    const craft = CRAFTS[kind], pale = 0.9 + roll() * 0.16, a = new Color(craft.a[Math.floor(roll() * craft.a.length)]).multiplyScalar(pale), b = new Color(craft.b[Math.floor(roll() * craft.b.length)]);
    return { kind, craft, dress: { a, b, pattern: 0 }, size: (kind === 'berg' ? 0.5 + roll() ** 2 * 1.6 : 0.94 + roll() * 0.24), speed: craft.speed * (0.8 + roll() * 0.4), course, x, z, yaw, share: roll(), sea, seed: roll() * 100, born: 0, lifted: NaN };
  }

  /** Finds a kind of boat a way from a place, if there is water for it. */
  private send(survey: Survey, kind: Boat | null, s: Square, x: number, z: number, most: number): Vessel | null | undefined {
    if (!kind) return null;
    const craft = CRAFTS[kind], sea = survey.water(x, z) > 1.001;
    const clear = sea && survey.water(x, z) >= 45 ? Math.max(craft.clear, 42) : craft.clear + (survey === this.near ? 1 : 13), step = Math.max(craft.long * 0.9, 9), course = trace(survey, x, z, NaN, { step, most, clear, turn: Math.min(24 / craft.long, 1) * 0.8, lane: sea ? craft.wide * 2.6 + 3 : craft.wide * 1.7 }, s.roll);
    return course && this.launch(kind, s.roll, x, z, sea, course);
  }

  private small(s: Square): Vessel[] | undefined {
    const out: Vessel[] = [], survey = this.near; let tries = 0;
    survey.blind = false;
    for (let k = 0; k < 9 && tries < 3; k++) {
      const x = s.x + s.roll() * s.size, z = s.z + s.roll() * s.size, w = survey.water(x, z), dice = s.roll(), which = s.roll();
      if (survey.blind) return undefined;
      if (w < 0.99) continue;
      tries++;
      const water = this.water(x, z), off = w > 1.01 ? w : 20, rough = w > 1.01 && w < 45;
      // Most of them keep to the coast, more before a town; out at sea there is one now and then.
      const [ox, oz] = off < 200 && w > 1.01 ? survey.out(x, z) : [0, 0], town = off < 200 ? survey.ground(x - (ox * (off + 26)) / s.scale, z - (oz * (off + 26)) / s.scale).built : 0;
      // Nobody sails through the surf of an open shore.
      if (rough && survey.water(x + (ox * 70) / s.scale, z + (oz * 70) / s.scale) > w + 52) continue;
      if (dice > (0.03 + 0.3 * Math.exp(-off / 420) + 0.3 * town) * (water.crowd ?? 1)) continue;
      const vessel = this.send(survey, pick(water.small, which), s, x, z, 44);
      if (survey.blind) return undefined;
      if (vessel) out.push(vessel);
    }
    return out;
  }

  /** Boats at rest: beside a jetty, or in a row along the shore. */
  private quays(s: Square): Vessel[] | undefined {
    const out: Vessel[] = [], survey = this.near, { scale, roll } = s;
    survey.blind = false;
    for (let k = 0; k < 7 && !out.length; k++) {
      let x = s.x + roll() * s.size, z = s.z + roll() * s.size; const off = survey.water(x, z), dice = roll(), which = roll();
      if (survey.blind) return undefined;
      if (off < 1.01 || off > 70) continue;
      const [ox, oz] = survey.out(x, z);
      const on = (q: number, along: number): [number, number] => [x + (ox * q - oz * along) / scale, z + (oz * q + ox * along) / scale];
      [x, z] = on(9 - off, 0);
      const left = survey.water(x, z); if (left < 4 || left > 16) continue;
      const land = survey.ground(...on(-26, 0)), water = this.water(x, z), kind = MOORED[pick(water.small, which)!];
      if (land.height > 14 || land.height < 0.2 || dice > (0.16 + land.built * 1.4) * Math.min(water.crowd ?? 1, 1.6)) continue;
      const yaw = Math.atan2(-ox, -oz), pier = roll() < 0.62, many = 2 + Math.floor(roll() * 4 + land.built * 4), wide = kind ? CRAFTS[kind].wide : 2;
      const lay = (of: Boat, q: number, along: number, turn: number): void => { const [px, pz] = on(q, along), w = survey.water(px, pz); if (of === 'jetty' || (w > 4.5 && w < 30)) out.push(this.launch(of, roll, px, pz, true, null, turn)); };
      if (pier) lay('jetty', -1.5, 0, yaw);
      for (let i = 0; i < many && kind; i++) {
        const side = i % 2 ? 1 : -1, row = Math.floor(i / 2);
        if (pier && i < 4) lay(kind, 1.5 + row * 7.2, side * (2 + wide * 0.62), yaw + (roll() - 0.5) * 0.12 + (roll() < 0.5 ? Math.PI : 0));
        else lay(roll() < 0.6 ? kind : 'skiff', 1 + roll() * 3 + (pier ? 0 : 2), side * (9 + row * (wide + 3.4) + roll() * 2), yaw + (roll() - 0.5) * 0.9);
      }
    }
    if (survey.blind) return undefined;
    return out;
  }

  private middle(s: Square): Vessel[] | undefined {
    const out: Vessel[] = [], survey = this.wide; let tries = 0;
    survey.blind = false;
    for (let k = 0; k < 14 && tries < 4; k++) {
      const x = s.x + s.roll() * s.size, z = s.z + s.roll() * s.size, w = survey.water(x, z), dice = s.roll(), which = s.roll();
      if (survey.blind) return undefined;
      if (w < 0.99 || (w > 1.01 && w < 30)) continue;
      tries++;
      const water = this.water(x, z), off = w > 1.01 ? w : 60;
      if (dice > (0.1 + 0.4 * Math.exp(-off / 900)) * (water.crowd ?? 1)) continue;
      const vessel = this.send(survey, pick(water.middle, which), s, x, z, 60);
      if (survey.blind) return undefined;
      if (vessel) out.push(vessel);
    }
    return out;
  }

  private large(s: Square): Vessel[] | undefined {
    const survey = this.far, out: Vessel[] = [];
    survey.blind = false;
    for (let k = 0; k < 3 && !out.length; k++) {
      const x = s.x + s.roll() * s.size, z = s.z + s.roll() * s.size, w = survey.water(x, z), dice = s.roll(), which = s.roll();
      if (survey.blind) return undefined;
      const water = this.water(x, z);
      if (w < 130 || dice > 0.4 * (water.crowd ?? 1)) continue;
      const kind = pick(water.large, which), craft = kind && CRAFTS[kind];
      if (!kind || !craft) continue;
      const course = trace(survey, x, z, NaN, { step: 90, most: 46, clear: Math.max(craft.clear, 90), turn: 0.35, lane: 170 }, s.roll);
      if (survey.blind) return undefined;
      if (course) out.push(this.launch(kind, s.roll, x, z, true, course));
    }
    return out;
  }

  update(f: Frame, troupe: Troupe, furrows: ReturnType<typeof createFurrows>, lamps: ReturnType<typeof createLamps>, plumes: ReturnType<typeof createPlumes>, birds: Birds): void {
    const night = shared.uNight.value;
    for (const lattice of this.lattices) {
      lattice.update(f.x, f.z);
      for (const v of lattice.all) {
        const { craft, course, size } = v, seen = craft.seen * (v.kind === 'berg' ? size : 1);
        if (course) course.at(v.share + ((f.now * v.speed) % course.long) / course.long, at); else { at.x = v.x; at.z = v.z; at.yaw = v.yaw; at.bend = 0; }
        const x = across(at.x, f.x) * f.scale, z = (at.z - f.z) * f.scale, far = Math.hypot(x - f.eye.x, z - f.eye.z);
        if (far > seen) { v.born = 0; continue; }
        v.born = Math.min(v.born + f.dt / 1.4, 1);
        if (!f.seen(x, 6, z, craft.long * 0.7 + 14) && far > 260) continue;
        const wx = at.x, wz = at.z, close = far < 900, off = v.sea && close ? -this.layers.coast(wx, wz) : 0;
        let y = 0, pitch = 0, roll = 0;
        if (!v.sea) { const h = Math.max(this.layers.height(wx, wz), 0); v.lifted = Number.isNaN(v.lifted) ? h : v.lifted + (h - v.lifted) * Math.min(f.dt * 1.5, 1); y = v.lifted + far * 0.0012; }
        else if (close) {
          y = swellAt(wx, wz, off);
          const l = Math.min(craft.long, 40) * 0.45, sx = (-Math.sin(at.yaw) * l) / f.scale, sz = (-Math.cos(at.yaw) * l) / f.scale;
          pitch = Math.atan2(swellAt(wx + sx, wz + sz, off) - swellAt(wx - sx, wz - sz, off), l * 2) * 1.2;
          roll = (Math.atan2(swellAt(wx + sz * 0.6, wz - sx * 0.6, off) - swellAt(wx - sz * 0.6, wz + sx * 0.6, off), l * 1.2) + Math.sin(f.now * 1.1 + v.seed) * 0.02) * (12 / (craft.long + 8));
        }
        // The wind blows east; sails swing to the far side of it, and the boat leans with them.
        const wind = Math.cos(at.yaw), swing = Math.max(Math.min(wind * 2.6, 1), -1) || 0.05;
        if (craft.sail && course) roll -= swing * (0.1 - Math.min(craft.long, 60) * 0.0012);
        if (v.kind === 'berg' || v.kind === 'jetty') { pitch = roll = 0; if (v.kind === 'jetty') y = 0; }
        const fast = course ? v.speed / 7 : 0, moored = course ? 1 : 0.5;
        pose.x = x; pose.y = y; pose.z = z; pose.size = size; pose.yaw = at.yaw; pose.pitch = pitch + clamp(fast - 1) * 0.04; pose.roll = roll;
        pose.shown = v.born * (1 - clamp((far / seen - 0.78) / 0.22));
        troupe.put(v.kind, pose, v.dress, Math.abs(swing) < 0.12 ? 0.12 : swing);
        const half = (craft.long * size) / 2;
        if (v.kind !== 'jetty' && (course || far < 420)) furrows.put(x, y * (v.sea ? 0 : 1), z, half * 2 + (course ? 30 + v.speed * 12 + craft.long * 1.4 : 4), at.yaw, (craft.wide * size) / 2, course && v.kind !== 'berg' ? clamp(0.22 + v.speed / 11) : 0.05, at.bend / f.scale, half, v.sea ? 0 : 1, pose.shown * moored * (1 - clamp((far - seen * 0.5) / (seen * 0.4))), 0);
        if (craft.stack && course && far < 5200) { const [high, aft, wide] = craft.stack; plumes.put(x + Math.sin(at.yaw) * aft, y + high * size, z + Math.cos(at.yaw) * aft, wide * size, at.yaw, v.speed, at.bend / f.scale, pose.shown * (1 - clamp((far - 4000) / 1200)), v.seed % 7, 0, 0, 0); }
        if (v.kind === 'fisher' && course && v.seed < 60 && far < 620 && night < 0.5) birds.follow(f, x, y, z, at.yaw, v.seed, pose.shown);
        if (night > 0.02 && craft.lamp > 0 && (course || v.seed > 55 || v.kind === 'jetty')) {
          const big = Math.min(0.5 + craft.long * 0.014, 1.5), c = v.seed % 3 < 1 ? warm : lamp;
          lamps.put(x, y + craft.lamp * size, z, craft.lamp * size, c.r, c.g, c.b, big);
          if (craft.long > 28) for (const k of [-0.28, 0.24]) lamps.put(x + Math.sin(at.yaw) * craft.long * k, y + craft.lamp * 0.4, z + Math.cos(at.yaw) * craft.long * k, craft.lamp * 0.4, lamp.r, lamp.g, lamp.b, big);
        }
      }
    }
  }
  /** Boats there are now, for the notes. */
  get count(): number { return this.lattices.reduce((n, l) => n + l.all.length, 0); }
}
