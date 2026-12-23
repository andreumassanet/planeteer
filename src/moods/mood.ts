import { Color } from 'three';
import type { Growth } from '../planet/grass-kinds.ts';
import { AIR, type Air } from './air.ts';

type Hex = string;
type Tint = [number, number, number];

/** The colours of the land by day; the light does the rest. */
export interface Ground {
  grass: Hex; grassDeep: Hex; dry: Hex; wood: Hex; woodDeep: Hex; rock: Hex; rockPale: Hex; high: Hex;
  sand: Hex; town: Hex; snow: Hex; scrub: Hex; hedge: Hex; lake: Hex;
  fields: [Hex, Hex, Hex, Hex, Hex, Hex];
  /** How the farmland is drawn: small plots, square sections, paddies, wheels. They add up to 1. */
  fieldKind: [number, number, number, number];
  /** Bare earth: tracks, furrows, the gaps between vines. */
  soil: Hex;
  /** What dots the meadows. */
  flowers: [Hex, Hex, Hex];
  /** What each of the fields bears, and what grows where nobody sows: on grass and in the scrub. */
  crops: [Growth, Growth, Growth, Growth, Growth, Growth]; wild: [Growth, Growth];
  /** Shares of the plots that a hedge, a wall and a track run along. */
  edges: [number, number, number];
  /** Metres over the sea where the white begins, outside the tropics. */
  snowline: number;
}

/** One hour of a region: every colour its poster is printed with. */
export interface Light {
  sun: { tint: Tint; shade: Tint; disc: Hex };
  sky: { top: Hex; middle: Hex; low: Hex; streak: Hex };
  haze: { near: Hex; far: Hex; sun: Hex; range: number };
  sea: { deep: Hex; middle: Hex; shallow: Hex; shore: Hex; foam: Hex; glint: Hex };
  cloud: { light: Hex; middle: Hex; shade: Hex };
}
export const HOURS = ['night', 'dawn', 'midday', 'evening'] as const;
export type Hour = (typeof HOURS)[number];

/** What grows: shares of each kind of tree in the woods, on farmland and in towns. */
export type Tree = 'pine' | 'oak' | 'olive' | 'cypress' | 'palm' | 'fir' | 'birch' | 'acacia' | 'jungle' | 'cactus' | 'bamboo' | 'maple' | 'blossom' | 'eucalyptus' | 'snag' | 'bent' | 'ceiba';
export type Mix = Partial<Record<Tree, number>>;

export interface Mood {
  name: string;
  ground: Ground;
  hours: Record<Hour, Light>;
  woods: Mix; farms: Mix; towns: Mix;
  /** What hangs in its sky. */
  air: Air;
}

/** The white climbs towards the equator. */
export const snowlineAt = (base: number, lat: number): number => base + Math.min(Math.max(34 - Math.abs(lat), 0) * 380, 2400);

// --- mixing: a mood at an hour is a row of numbers, and rows add up

const GROUND = ['grass', 'grassDeep', 'dry', 'wood', 'woodDeep', 'rock', 'rockPale', 'high', 'sand', 'town', 'snow', 'scrub', 'hedge', 'lake', 'soil'] as const;
const LIGHT = { sun: ['disc'], sky: ['top', 'middle', 'low', 'streak'], haze: ['near', 'far', 'sun'], sea: ['deep', 'middle', 'shallow', 'shore', 'foam', 'glint'], cloud: ['light', 'middle', 'shade'] } as const;

export type LandPaint = Record<(typeof GROUND)[number], Color> & { fields: Color[]; flowers: Color[]; fieldKind: number[]; edges: number[]; snowline: number; crops: Growth[]; wild: Growth[] };
export interface LightPaint {
  tint: Color; shade: Color; range: number;
  sun: { disc: Color }; sky: Record<'top' | 'middle' | 'low' | 'streak', Color>; haze: Record<'near' | 'far' | 'sun', Color>;
  sea: Record<'deep' | 'middle' | 'shallow' | 'shore' | 'foam' | 'glint', Color>; cloud: Record<'light' | 'middle' | 'shade', Color>;
}

const rgb = (hex: string): number[] => new Color(hex).toArray();
const groundRow = (g: Ground): number[] => [...GROUND.flatMap(k => rgb(g[k])), ...g.fields.flatMap(rgb), ...g.flowers.flatMap(rgb), ...g.fieldKind, ...g.edges, g.snowline];
const lightRow = (l: Light): number[] => [...l.sun.tint, ...l.sun.shade, l.haze.range, ...Object.entries(LIGHT).flatMap(([part, names]) => names.flatMap(n => rgb((l[part as keyof typeof LIGHT] as unknown as Record<string, string>)[n]!)))];

/** The rows of a list of moods, ready to be mixed by share and by hour. */
export class Mixer {
  readonly land: LandPaint;
  readonly light: LightPaint;
  readonly air = Object.fromEntries(AIR.map(k => [k, 0])) as unknown as Air;
  private readonly grounds: number[][];
  private readonly lights: number[][][];

  constructor(private readonly moods: Mood[]) {
    this.grounds = moods.map(m => groundRow(m.ground));
    this.lights = moods.map(m => HOURS.map(h => lightRow(m.hours[h])));
    this.land = { ...Object.fromEntries(GROUND.map(k => [k, new Color()])), fields: Array.from({ length: 6 }, () => new Color()), flowers: Array.from({ length: 3 }, () => new Color()), fieldKind: [1, 0, 0, 0], edges: [0, 0, 0], snowline: 9000, crops: [], wild: [] } as unknown as LandPaint;
    this.light = {
      tint: new Color(), shade: new Color(), range: 7000,
      ...Object.fromEntries(Object.entries(LIGHT).map(([part, names]) => [part, Object.fromEntries(names.map(n => [n, new Color()]))])),
    } as unknown as LightPaint;
  }

  /** `shares` one a mood, `hours` one an hour; both add up to 1. */
  mix(shares: ArrayLike<number>, hours: ArrayLike<number>): void {
    const ground = new Float64Array(this.grounds[0]!.length), light = new Float64Array(this.lights[0]![0]!.length);
    for (const k of AIR) this.air[k] = 0;
    let most = 0;
    this.moods.forEach((mood, m) => {
      const share = shares[m]!;
      if (share < 1e-4) return;
      // Colours blend; what is sown is the region's that has most of a place.
      if (share > most) { most = share; this.land.crops = mood.ground.crops; this.land.wild = mood.ground.wild; }
      for (const k of AIR) this.air[k] += mood.air[k] * share;
      this.grounds[m]!.forEach((v, i) => { ground[i]! += v * share; });
      this.lights[m]!.forEach((row, h) => { const w = share * hours[h]!; if (w > 1e-5) row.forEach((v, i) => { light[i]! += v * w; }); });
    });
    let i = 0;
    const next = (from: Float64Array, to: Color): void => { to.setRGB(from[i]!, from[i + 1]!, from[i + 2]!); i += 3; };
    for (const k of GROUND) next(ground, this.land[k]);
    for (const c of this.land.fields) next(ground, c);
    for (const c of this.land.flowers) next(ground, c);
    for (let k = 0; k < 4; k++) this.land.fieldKind[k] = ground[i++]!;
    for (let k = 0; k < 3; k++) this.land.edges[k] = ground[i++]!;
    this.land.snowline = ground[i++]!;
    i = 0;
    next(light, this.light.tint); next(light, this.light.shade); this.light.range = light[i++]!;
    for (const [part, names] of Object.entries(LIGHT)) for (const n of names) next(light, (this.light[part as keyof typeof LIGHT] as Record<string, Color>)[n]!);
  }
}
