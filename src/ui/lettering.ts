/** The names on the map: which there is room for at this height, and how each kind is lettered. */
import type { Landmark } from '../landmarks/landmark.ts';
import type { Atlas, Country, Town } from '../planet/atlas.ts';
import { WORLD, xOf, zOf } from '../planet/chart.ts';
import { clamp } from './dom.ts';
import { stamp } from './stamps.ts';
import { called } from './words.ts';

export type Subject = { kind: 'country'; country: Country } | { kind: 'town'; town: Town } | { kind: 'landmark'; landmark: Landmark } | { kind: 'region'; name: string; lat: number; lon: number; sea: boolean };
interface Name { key: string; text: string; x: number; y: number; subject: Subject; /** Half the breadth it covers, in shares of the world. */ span: number }
interface Placed { name: Name; font: string; colour: string; spacing: number; slant: boolean; dx: number; dy: number; half: number; tall: number; mark: 'none' | 'town' | 'capital' | 'stamp' | 'gem'; size: number }
interface Shown { placed: Placed; alpha: number; wanted: boolean }
export interface View { /** Top left corner, in shares of the world. */ x: number; y: number; /** The world's width in pixels. */ size: number; width: number; height: number }

const HALO = '#fdf3dce6', INK = '#1f3260', SEA = '#1f5c78', EARTH = '#7a4a3c', RED = '#b5311d';
/** The world comes round again to the east. */
const round = (x: number): number => ((x % 1) + 1) % 1;
const share = (lat: number, lon: number): [number, number] => [xOf(lon) / WORLD, zOf(lat) / WORLD];

export class Lettering {
  private readonly countries: Name[];
  private readonly towns: Name[];
  private readonly landmarks: Name[];
  private regions: Name[] = [];
  private readonly shown = new Map<string, Shown>();
  private readonly widths = new Map<string, number>();
  private readonly measure = document.createElement('canvas').getContext('2d')!;
  private stamps = 0;
  private laid = '';

  constructor(atlas: Atlas, landmarks: readonly Landmark[]) {
    this.countries = atlas.countries.filter(country => called(country)).map(country => { const [x, y] = share(clamp(country.lat, -78, 82), country.lon); return { key: `c${country.iso}${country.name}`, text: called(country).toUpperCase(), x, y, span: 0, subject: { kind: 'country', country } }; });
    this.towns = atlas.towns.map((town, i) => { const [x, y] = share(town.lat, town.lon); return { key: `t${i}`, text: town.name, x, y, span: 0, subject: { kind: 'town', town } }; });
    this.landmarks = landmarks.map(landmark => { const [x, y] = share(landmark.lat, landmark.lon); return { key: `l${landmark.name}`, text: landmark.name, x, y, span: 0, subject: { kind: 'landmark', landmark } }; });
    setTimeout(() => this.survey(atlas), 60);
  }

  /** Where each sea and range lies, felt out on a grid of half degrees. */
  private survey(atlas: Atlas): void {
    const found = new Map<string, { n: number; sea: number; x: number; y: number; z: number; low: number; cells: [number, number][] }>();
    for (let lat = 79.75; lat > -72; lat -= 0.5) for (let lon = -179.75; lon < 180; lon += 0.5) {
      const name = atlas.region(lat, lon);
      if (!name) continue;
      // The great oceans are named once on each side of the line.
      const key = /^(Pacific|Atlantic) Ocean$/.test(name) ? `${name}${lat > 0 ? 'N' : 'S'}` : name, a = (lat * Math.PI) / 180, o = (lon * Math.PI) / 180, w = Math.cos(a);
      let f = found.get(key);
      if (!f) found.set(key, (f = { n: 0, sea: 0, x: 0, y: 0, z: 0, low: 0, cells: [] }));
      f.n++; if (!atlas.country(lat, lon)) f.sea++;
      f.x += Math.cos(o) * w; f.y += Math.sin(o) * w; f.z += Math.sin(a); f.cells.push([lat, lon]);
    }
    for (const [key, f] of found) {
      const long = Math.hypot(f.x, f.y, f.z) || 1, lat0 = (Math.asin(f.z / long) * 180) / Math.PI, lon0 = (Math.atan2(f.y, f.x) * 180) / Math.PI, narrow = Math.cos((lat0 * Math.PI) / 180);
      // The cell nearest the middle: the middle of a bent sea may be on land.
      let best = f.cells[0]!, least = 1e9;
      for (const cell of f.cells) { let d = Math.abs(cell[1] - lon0); if (d > 180) d = 360 - d; const far = Math.hypot(cell[0] - lat0, d * narrow); if (far < least) { least = far; best = cell; } }
      const name = key.replace(/Ocean[NS]$/, 'Ocean'), [x, y] = share(best[0], best[1]);
      this.regions.push({ key: `r${key}`, text: name, x, y, span: (Math.sqrt(f.n) * 0.5) / 360, subject: { kind: 'region', name, lat: best[0], lon: best[1], sea: f.sea > f.n / 2 } });
    }
    this.regions.sort((a, b) => b.span - a.span);
    this.laid = '';
  }

  private breadth(text: string, font: string, spacing: number): number {
    const key = font + text;
    let w = this.widths.get(key);
    if (w === undefined) { this.measure.font = font; w = this.measure.measureText(text).width; if (this.widths.size > 6000) this.widths.clear(); this.widths.set(key, w); }
    return w + spacing * text.length;
  }

  /** Finds room for the names, the great ones first; those already standing keep their place. */
  private lay(view: View, taken: number[][]): void {
    const z = Math.log2(view.size / 256), next: Placed[] = [], boxes = taken.map(b => [...b]);
    const place = (name: Name, look: Omit<Placed, 'name' | 'half' | 'tall'>): boolean => {
      let x = round(name.x - view.x) * view.size;
      if (x > view.width + 60) x -= view.size;
      const y = (name.y - view.y) * view.size;
      if (x < -60 || y < -60 || x > view.width + 60 || y > view.height + 60) return false;
      const px = Number(/(\d+(\.\d+)?)px/.exec(look.font)![1]), half = this.breadth(name.text, look.font, look.spacing) / 2, tall = px * 0.42, a = look.size;
      const box = [x + look.dx - half - 3, y + look.dy - tall - 2, x + look.dx + half + 3, y + look.dy + tall + 2], own = [x - a, look.mark === 'stamp' ? y - a * 2 : y - a, x + a, y + a];
      for (const b of boxes) if ((b[0]! < box[2]! && b[2]! > box[0]! && b[1]! < box[3]! && b[3]! > box[1]!) || (a && b[0]! < own[2]! && b[2]! > own[0]! && b[1]! < own[3]! && b[3]! > own[1]!)) return false;
      boxes.push(box); if (a) boxes.push(own);
      next.push({ ...look, name, half, tall });
      return true;
    };
    const marks = (): void => {
      for (const l of this.landmarks) {
        const big = z >= 4.2, size = big ? clamp(15 + (z - 4) * 3.2, 15, 34) : 6;
        place(z < 3.4 ? { ...l, text: '' } : l, { font: `600 ${z >= 7 ? 15 : 13.5}px Jost, sans-serif`, colour: RED, spacing: 0, slant: false, dx: 0, dy: size + (big ? 9 : 10), mark: big ? 'stamp' : 'gem', size: big ? size : z < 3.4 ? 11 : size });
      }
    };
    // From far off the countries matter more.
    if (z >= 3.4) marks();
    if (z < 8) for (const c of this.countries) {
      const { rank } = (c.subject as { country: Country }).country, from = [0, 0, 1.6, 2.9, 3.7, 4.6][Math.min(rank, 5)]!;
      if (z < from) continue;
      const px = clamp(12.5 + (z - from) * 2.4 - (rank - 2) * 0.6, 11.5, 25);
      place(c, { font: `600 ${px.toFixed(1)}px Jost, sans-serif`, colour: INK, spacing: px * 0.16, slant: false, dx: 0, dy: 0, mark: 'none', size: 0 });
    }
    if (z < 3.4) marks();
    for (const r of this.regions) {
      const { sea } = r.subject as { sea: boolean }, room = r.span * view.size, px = clamp(room / 9, sea ? 13 : 12.5, sea ? 27 : 18);
      if (room < (sea ? 62 : 95)) { if (room < 30) break; continue; }
      if (room > view.width * 2.5) continue;
      place(r, { font: `500 ${px.toFixed(1)}px Jost, sans-serif`, colour: sea ? SEA : EARTH, spacing: px * (sea ? 0.12 : 0.05), slant: true, dx: 0, dy: 0, mark: 'none', size: 0 });
    }
    const least = z > 10.4 ? 0 : 14000 * 2.32 ** -(z - 1.6), left = view.x - 0.01, right = view.x + view.width / view.size + 0.01, most = clamp((view.width * view.height) / 9000, 40, 190);
    let n = 0;
    for (const t of this.towns) {
      const { town } = t.subject as { town: Town }, weight = town.thousands * (town.capital ? 3 : 1);
      if (town.thousands < least / 3 || n > most) break;
      if (weight < least || (t.x < left && t.x + 1 > right) || t.y < view.y || t.y > view.y + view.height / view.size) continue;
      const px = clamp(12.5 + Math.log2(Math.max(weight / Math.max(least, 1), 1)) * 0.9, 12.5, 18), r = px > 15 ? 4 : 3;
      if (place(t, { font: `${px > 14.5 ? 600 : 500} ${px.toFixed(1)}px Jost, sans-serif`, colour: INK, spacing: 0, slant: false, dx: 0, dy: -r - px * 0.52, mark: town.capital ? 'capital' : 'town', size: r })) n++;
    }
    for (const s of this.shown.values()) s.wanted = false;
    for (const placed of next) { const s = this.shown.get(placed.name.key); if (s) { s.placed = placed; s.wanted = true; } else this.shown.set(placed.name.key, { placed, alpha: 0, wanted: true }); }
  }

  /** Draws them; true while any is still coming or going. */
  draw(c: CanvasRenderingContext2D, view: View, ratio: number, dt: number, taken: number[][], hovered: string): boolean {
    const step = `${Math.round(Math.log2(view.size) * 9)}/${Math.round(view.x * view.size / 70)}/${Math.round(view.y * view.size / 70)}/${view.width}x${view.height}/${this.regions.length}`;
    if (step !== this.laid) { this.laid = step; this.lay(view, taken); }
    let moving = false;
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    for (const [key, s] of this.shown) {
      const { alpha, wanted, placed: { name, font, colour, spacing, slant, dx, dy, mark, size, tall } } = s, goal = wanted ? 1 : 0;
      s.alpha = Math.abs(goal - alpha) < 0.02 ? goal : alpha + Math.sign(goal - alpha) * Math.min(dt * 5, Math.abs(goal - alpha));
      if (s.alpha !== goal) moving = true;
      if (!wanted && s.alpha === 0) { this.shown.delete(key); continue; }
      const y = (name.y - view.y) * view.size, over = key === hovered;
      for (let x = (round(name.x - view.x) - 1) * view.size; x < view.width + 120; x += view.size) {
        if (x < -120) continue;
        c.globalAlpha = s.alpha;
        this.symbol(c, mark, name, x, y, size, over);
        c.setTransform(ratio, 0, slant ? -0.2 * ratio : 0, ratio, (x + dx) * ratio, (y + dy) * ratio);
        c.font = font; c.letterSpacing = `${spacing.toFixed(1)}px`;
        c.lineWidth = clamp(tall * 0.62, 3, 5); c.strokeStyle = HALO; c.globalAlpha = s.alpha * (slant ? 0.45 : 0.85); c.strokeText(name.text, spacing / 2, 0);
        c.globalAlpha = s.alpha; c.fillStyle = over ? '#d9432a' : colour; c.fillText(name.text, spacing / 2, 0);
        c.setTransform(ratio, 0, 0, ratio, 0, 0);
      }
    }
    c.globalAlpha = 1; c.letterSpacing = '0px';
    return moving || this.stamps > 0 && this.stamps-- > 0;
  }

  private symbol(c: CanvasRenderingContext2D, mark: Placed['mark'], name: Name, x: number, y: number, size: number, over: boolean): void {
    if (mark === 'none') return;
    if (mark === 'stamp') {
      const picture = stamp((name.subject as { landmark: Landmark }).landmark, () => { this.stamps = 2; });
      if (picture) { const w = size * (over ? 3.5 : 3.2); c.drawImage(picture, x - w / 2, y + size * 0.8 - w, w, w); return; }
    }
    if (mark === 'stamp' || mark === 'gem') {
      const r = 5; c.beginPath(); c.moveTo(x, y - r - 2); c.lineTo(x + r + 2, y); c.lineTo(x, y + r + 2); c.lineTo(x - r - 2, y); c.closePath(); c.fillStyle = '#fdf3dc'; c.fill();
      c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + r, y); c.lineTo(x, y + r); c.lineTo(x - r, y); c.closePath(); c.fillStyle = '#d9432a'; c.fill();
      return;
    }
    c.beginPath(); c.arc(x, y, size, 0, 7); c.fillStyle = mark === 'capital' ? '#d9432a' : '#fdf3dc'; c.fill(); c.lineWidth = 1.6; c.strokeStyle = INK; c.stroke();
  }

  /** What stands under the pointer. */
  pick(view: View, px: number, py: number): Name | null {
    let best: Name | null = null, least = 1;
    for (const { placed: { name, dx, dy, half, tall, size, mark }, wanted } of this.shown.values()) {
      if (!wanted) continue;
      const x = round(name.x - view.x) * view.size, y = (name.y - view.y) * view.size, r = Math.max(size, 6) + 5, middle = mark === 'stamp' ? y - size * 0.6 : y;
      const onText = Math.abs(px - x - dx) < half + 4 && Math.abs(py - y - dy) < tall + 4, onMark = mark !== 'none' && Math.hypot(px - x, py - middle) < (mark === 'stamp' ? size * 1.3 : r);
      // Small things win over the great names they stand on.
      const weight = name.subject.kind === 'landmark' ? 0.1 : name.subject.kind === 'town' ? 0.2 : name.subject.kind === 'country' ? 0.4 : 0.6;
      if ((onText || onMark) && weight < least) { least = weight; best = name; }
    }
    return best;
  }
}
