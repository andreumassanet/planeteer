/** What stands or walks on the land, and what comes up for air at sea. */
import { Color } from 'three';
import { MOODS } from '../moods/index.ts';
import type { Atlas } from '../planet/atlas.ts';
import { across, kilometres, latOf, lonOf } from '../planet/chart.ts';
import type { Layers } from '../planet/layers.ts';
import type { BEASTS } from './beasts.ts';
import { Survey } from './course.ts';
import type { Frame } from './fleet.ts';
import { Lattice, type Square } from './lattice.ts';
import type { createSmoke } from './smoke.ts';
import type { Dress, Pose, Troupe } from './troupe.ts';
import type { Furrows } from './water.ts';

type Beast = keyof typeof BEASTS;
/** How many, how far apart, how fast, and whether they go in a file. */
interface Habit { many: readonly [number, number]; apart: number; speed: number; file?: boolean; size: number; a: readonly string[]; b: readonly string[] }
const HABITS: Record<Exclude<Beast, 'whale' | 'dolphin'>, Habit> = {
  elephant: { many: [4, 9], apart: 7, speed: 0.9, size: 1.15, a: ['#8d8290', '#7d7484'], b: ['#8d8290'] },
  antelope: { many: [16, 34], apart: 4.4, speed: 0.8, size: 1.25, a: ['#c98a52', '#a86b48', '#d9a066'], b: ['#6e4438'] },
  giraffe: { many: [2, 5], apart: 8, speed: 0.7, size: 1.2, a: ['#e8b25a'], b: ['#e8b25a', '#dca04a'] },
  camel: { many: [5, 10], apart: 5.4, speed: 1.4, file: true, size: 1.25, a: ['#d6a263', '#c48d54'], b: ['#c8432f', '#2f6fae', '#2fa08a', '#fff1d4'] },
  sheep: { many: [14, 30], apart: 3.4, speed: 0.25, size: 1.6, a: ['#fff6e6', '#f2e6d0'], b: ['#33365a'] },
  cow: { many: [6, 14], apart: 5.6, speed: 0.25, size: 1.45, a: ['#a8583a', '#fff1dc', '#5a4650'], b: ['#fff1dc'] },
  flamingo: { many: [26, 48], apart: 2.4, speed: 0.12, size: 1.3, a: ['#ff8fa0', '#ffa6a8', '#f9788c'], b: ['#e8432e'] },
};
type Grazer = keyof typeof HABITS;
const HOMES: Record<string, readonly Grazer[]> = {
  savanna: ['antelope', 'antelope', 'elephant', 'elephant', 'giraffe'], sahara: ['camel', 'camel', 'camel'], atlantic: ['sheep', 'sheep', 'cow'], heartland: ['cow', 'cow', 'sheep'], alpine: ['cow', 'sheep'], nordic: ['sheep', 'antelope'],
  taiga: ['antelope'], polar: ['antelope'], steppe: ['sheep', 'camel', 'antelope'], riviera: ['sheep', 'cow'], redrock: ['cow', 'antelope'], altiplano: ['sheep', 'sheep'], autumn: ['cow', 'sheep'], saffron: ['cow', 'elephant'], jade: ['cow'], ukiyo: ['cow'],
};
/** Lands of windmills: latitude, longitude, kilometres round it, and the share of squares with one. */
const MILLS: readonly (readonly [number, number, number, number])[] = [[52.3, 4.9, 110, 0.5], [39.42, -3.3, 110, 0.35], [37.3, 25.2, 120, 0.4], [39.6, 3, 50, 0.4], [38.9, -9.2, 50, 0.3], [54.6, 9.6, 120, 0.2], [51.2, 3.2, 60, 0.3], [35.19, 25.45, 15, 0.7]];

interface Herd { kind: Grazer; x: number; z: number; turn: number; seed: number; born: number; members: { u: number; v: number; dress: Dress; size: number; y: number }[] }
interface Mill { x: number; z: number; turn: number; dress: Dress; size: number; born: number }
interface Pod { whale: boolean; x: number; z: number; turn: number; seed: number }

const pose: Pose = { x: 0, y: 0, z: 0, size: 1, yaw: 0, pitch: 0, roll: 0, shown: 1 }, clamp = (v: number): number => Math.min(Math.max(v, 0), 1);
const SEA: Dress = { a: new Color('#4f78ad'), b: new Color('#fff6e6'), pattern: 0 };

export class Herds {
  private readonly herds: Lattice<Herd>;
  private readonly mills: Lattice<Mill>;
  private readonly pods: Lattice<Pod>;
  private readonly survey: Survey;
  private readonly wide: Survey;

  /** `free` says whether nothing is built at a place. */
  constructor(private readonly layers: Layers, private readonly atlas: Atlas, private readonly free: (x: number, z: number) => boolean) {
    this.survey = new Survey(layers, 0); this.wide = new Survey(layers, 1);
    this.herds = new Lattice(1024, 1500, 151, s => this.graze(s)); this.mills = new Lattice(512, 2400, 163, s => this.raise(s)); this.pods = new Lattice(2048, 2600, 173, s => this.swim(s));
  }

  private graze(s: Square): Herd[] | undefined {
    const { roll, scale } = s, survey = this.survey;
    survey.blind = false;
    const lat = latOf(s.z), lon = lonOf(s.x), kinds = HOMES[MOODS[this.atlas.mood(lat, lon)]?.name ?? ''], which = roll(), dice = roll();
    if (!kinds || dice > (kinds[0] === 'antelope' && kinds.length > 2 ? 0.85 : 0.45)) return [];
    for (let k = 0; k < 6; k++) {
      const x = s.x + roll() * s.size, z = s.z + roll() * s.size;
      const kind = kinds[Math.floor(which * kinds.length)]!; let fits = true;
      for (const [u, v] of [[0, 0], [30, 0], [-30, 0], [0, 30], [0, -30]] as const) {
        const px = x + u / scale, pz = z + v / scale, w = survey.water(px, pz), g = survey.ground(px, pz);
        // Open ground, neither water nor town nor wood nor cliff.
        if (w > -6 || g.built > 0.06 || g.woods > 0.35 || g.height > 700 || !this.free(px, pz)) fits = false;
      }
      if (survey.blind) return undefined;
      if (!fits) continue;
      const slope = Math.abs(survey.ground(x + 25 / scale, z).height - survey.ground(x - 25 / scale, z).height) + Math.abs(survey.ground(x, z + 25 / scale).height - survey.ground(x, z - 25 / scale).height);
      if (slope > 26) continue;
      const h = HABITS[kind], n = Math.round(h.many[0] + roll() * (h.many[1] - h.many[0]));
      const members = Array.from({ length: n }, (_, i) => {
        const r = Math.sqrt((i + 0.4) / n) * h.apart * Math.sqrt(n) * 0.62, a = i * 2.4 + roll() * 0.7;
        return { u: h.file ? (roll() - 0.5) * 1.2 : Math.cos(a) * r, v: h.file ? i * h.apart : Math.sin(a) * r, size: h.size * (roll() < 0.16 ? 0.62 : 0.9 + roll() * 0.2), y: NaN, dress: { a: new Color(h.a[Math.floor(roll() * h.a.length)]), b: new Color(h.b[Math.floor(roll() * h.b.length)]), pattern: 0 } };
      });
      return [{ kind, x, z, turn: roll() * Math.PI * 2, seed: roll() * 100, born: 0, members }];
    }
    return [];
  }
  private raise(s: Square): Mill[] | undefined {
    const { roll } = s, lat = latOf(s.z), lon = lonOf(s.x), land = MILLS.find(([a, b, km]) => Math.abs(a - lat) < 2 && kilometres(a, b, lat, lon) < km);
    if (!land || roll() > land[3]) return [];
    const survey = this.survey, out: Mill[] = [];
    survey.blind = false;
    // On the highest of a few places, one or a row of them.
    let best = -1, x = 0, z = 0;
    for (let k = 0; k < 6; k++) { const px = s.x + roll() * s.size, pz = s.z + roll() * s.size, g = survey.ground(px, pz); if (survey.water(px, pz) < -9 && g.built < 0.2 && g.woods < 0.3 && g.height > best && this.free(px, pz)) { best = g.height; x = px; z = pz; } }
    if (survey.blind) return undefined;
    if (best < 0) return [];
    const a = roll() * Math.PI, many = roll() < 0.4 ? 3 : 1, turn = Math.PI / 2 + (roll() - 0.5) * 0.7;
    for (let i = 0; i < many; i++) { const px = x + (Math.cos(a) * i * 26) / s.scale, pz = z + (Math.sin(a) * i * 26) / s.scale; if (survey.water(px, pz) < -8 && this.free(px, pz)) out.push({ x: px, z: pz, turn, size: 1.15, born: 0, dress: { a: new Color(roll() < 0.7 ? '#fff6e2' : '#e8c9a0'), b: new Color(roll() < 0.6 ? '#8a5438' : '#35427a'), pattern: roll() * 6 } }); }
    return out;
  }
  private swim(s: Square): Pod[] | undefined {
    const { roll } = s, x = s.x + roll() * s.size, z = s.z + roll() * s.size; this.wide.blind = false;
    const off = this.wide.water(x, z), dice = roll();
    if (this.wide.blind) return undefined;
    return off > 130 && dice < 0.42 ? [{ whale: dice < 0.1 && off > 300, x, z, turn: roll() * Math.PI * 2, seed: roll() * 100 }] : [];
  }

  update(f: Frame, troupe: Troupe, smoke: ReturnType<typeof createSmoke>, furrows: Furrows): void {
    for (const lattice of [this.herds, this.mills, this.pods]) lattice.update(f.x, f.z);
    for (const h of this.herds.all) {
      const habit = HABITS[h.kind], far0 = Math.hypot(across(h.x, f.x) * f.scale - f.eye.x, (h.z - f.z) * f.scale - f.eye.z);
      if (far0 > 1350) { h.born = 0; for (const m of h.members) m.y = NaN; continue; }
      h.born = Math.min(h.born + f.dt / 1.4, 1);
      // Round a wide ring, so slowly that they seem to go nowhere.
      const ring = habit.file ? 60 : 24, a = (f.now * habit.speed) / ring + h.seed, shown = h.born * (1 - clamp((far0 - 1050) / 300));
      h.members.forEach((m, i) => {
        const own = habit.file ? a - m.v / ring : a, yaw = -own + Math.PI, c = Math.cos(yaw), s = Math.sin(yaw), idle = habit.file ? 0 : 1, sway = Math.sin(f.now * 0.05 + i * 1.7) * idle * 1.4;
        const lx = m.u + sway, lz = habit.file ? 0 : m.v, x = across(h.x, f.x) * f.scale + Math.cos(own) * ring + lx * c + lz * s, z = (h.z - f.z) * f.scale + Math.sin(own) * ring - lx * s + lz * c;
        if (!f.seen(x, m.y || 0, z, 60)) return;
        const y = Math.max(this.layers.height(f.x + x / f.scale, f.z + z / f.scale), 0);
        m.y = Number.isNaN(m.y) ? y : m.y + (y - m.y) * Math.min(f.dt * 5, 1);
        const face = yaw + Math.sin(i * 5.1) * idle * 0.9 + Math.sin(f.now * 0.04 + i * 2.3) * idle * 0.6, step = f.now * (3 + habit.speed * 2) + i;
        Object.assign(pose, { x, y: m.y + Math.abs(Math.sin(step)) * 0.05 * m.size, z, size: m.size, yaw: face, pitch: Math.sin(step) * 0.025, roll: 0, shown });
        troupe.put(h.kind, pose, m.dress);
      });
    }
    for (const m of this.mills.all) {
      const x = across(m.x, f.x) * f.scale, z = (m.z - f.z) * f.scale, far = Math.hypot(x - f.eye.x, z - f.eye.z);
      if (far > 2200) { m.born = 0; continue; }
      m.born = Math.min(m.born + f.dt, 1);
      const y = this.layers.height(m.x, m.z);
      if (!f.seen(x, y + 8, z, 18)) continue;
      Object.assign(pose, { x, y: y - 0.3, z, size: m.size, yaw: m.turn, pitch: 0, roll: 0, shown: m.born * (1 - clamp((far - 1800) / 400)) });
      troupe.put('mill', pose, m.dress);
    }
    for (const p of this.pods.all) this.breathe(p, f, troupe, smoke, furrows);
  }

  /** A whale rolls through the surface and blows; dolphins leap one after another. */
  private breathe(p: Pod, f: Frame, troupe: Troupe, smoke: ReturnType<typeof createSmoke>, furrows: Furrows): void {
    const speed = p.whale ? 2.4 : 9, ring = p.whale ? 150 : 120, a = (f.now * speed) / ring + p.seed, cx = across(p.x, f.x) * f.scale, cz = (p.z - f.z) * f.scale;
    if (Math.hypot(cx - f.eye.x, cz - f.eye.z) > 1500) return;
    const count = p.whale ? 2 : 5, every = p.whale ? 21 : 2.6;
    for (let i = 0; i < count; i++) {
      const own = a - (i * (p.whale ? 16 : 3.4)) / ring, side = ring + (i % 2 ? 1 : -1) * (p.whale ? 9 : 2.4 + i), x = cx + Math.cos(own) * side, z = cz + Math.sin(own) * side, far = Math.hypot(x - f.eye.x, z - f.eye.z);
      const beat = ((f.now + p.seed * 7 + i * every * 0.37) % every) / every, up = p.whale ? 0.45 : 0.42, t = beat / up;
      if (t > 1.15 || !f.seen(x, 2, z, 14)) continue;
      const shown = 1 - clamp((far - 1100) / 400), arc = Math.sin(Math.min(t, 1) * Math.PI), yaw = -own + Math.PI, pitch = Math.cos(Math.min(t, 1) * Math.PI) * (p.whale ? 0.24 : 0.85), size = p.whale ? 1.2 : 1.35;
      Object.assign(pose, { x, y: p.whale ? -3.2 + arc * 3 : -0.9 + arc * 3.4, z, size, yaw, pitch, roll: 0, shown });
      if (t < 1) troupe.put(p.whale ? 'whale' : 'dolphin', pose, SEA);
      if (p.whale) {
        furrows.put(x, 0, z, 30, yaw, 2 * arc + 0.2, 0.3, 0, 8, 0, shown * arc, 0);
        const blow = (t - 0.22) / 0.4;
        if (blow > 0 && blow < 1) for (let k = 0; k < 18; k++) { const h = ((k * 0.618) % 1), q = k * 2.4 + p.seed, out = h * h * (1 + blow * 2.4) * ((k * 0.37) % 1); smoke.put(x - Math.sin(yaw) * 5 + Math.sin(q) * out + h * blow * 3, 1 + h * 9 * Math.min(blow * 3, 1) - blow * blow * 4, z - Math.cos(yaw) * 5 + Math.cos(q) * out, (0.16 + h * 0.8 * ((k * 0.73) % 1)) * (0.8 + blow), 1, 1, 1, shown * Math.min((1 - blow) * 2, 1)); }
      } else for (const when of [0.02, 0.9]) {
        // White water where it leaves the sea and where it comes back.
        const s = (t - when) / 0.25;
        if (s > 0 && s < 1) for (let k = 0; k < 4; k++) { const q = k * 1.57 + p.seed; smoke.put(x + Math.sin(q) * s * 1.3, 0.3 + Math.sin(s * Math.PI) * 1.1 * (0.6 + (k % 2) * 0.5), z + Math.cos(q) * s * 1.3, 0.42 * (1 - s * 0.6), 1, 1, 1, shown * (1 - s * s)); }
      }
    }
  }
}
