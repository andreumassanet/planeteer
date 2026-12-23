/** What grows knee-high, or lies on the ground: a shape and a colour each. The order is the number the shaders know it by. */
import { Color } from 'three';

export type Growth = 'none' | 'meadow' | 'bloom' | 'wheat' | 'maize' | 'lavender' | 'vine' | 'rice' | 'sunflower' | 'tulip' | 'tea' | 'plough' | 'savanna' | 'feather'
  | 'tussock' | 'dune' | 'reed' | 'heather' | 'brush' | 'fern' | 'flower' | 'hedge' | 'wall' | 'stone';

interface Shape {
  /** Units it stands, units a blade is wide, units it covers, and how far its blades fall open, 0 to 1. */
  tall: number; wide: number; spread: number; lean: number;
  /** Blades that end in something, its width, where up the blade it begins, and how blunt it is. */
  heads: number; head: number; from: number; blunt: number;
  /** How tall the plain blades are beside them, how much it gives to the wind, the dark heart of its flower, and 1 for a mound. */
  leaf: number; sway: number; heart: number; mound: number;
  /** How many stand on a square pattern unit, how far apart its rows are, how much earth shows between them, and how high the light tone begins. */
  many: number; rows: number; bare: number; lit: number;
  /** Its own colour and how much of it goes over the ground's, for the blade and for the head. */
  own: string; much: number; top: string; crown: number;
}

const grass: Shape = { tall: 1.5, wide: 0.23, spread: 0.7, lean: 0.62, heads: 0, head: 0, from: 1, blunt: 0, leaf: 1, sway: 1, heart: 0, mound: 0, many: 2.2, rows: 0, bare: 0, lit: 0.62, own: '#a9d05a', much: 0.16, top: '#e9ef9a', crown: 0.34 };
const mound: Shape = { ...grass, tall: 1.2, wide: 1, spread: 1, lean: 0, sway: 0.12, mound: 1, many: 0.6 };

export const GROWTHS: Record<Growth, Shape> = {
  none: grass,
  meadow: grass,
  bloom: { ...grass, tall: 1.15, heads: 4, head: 0.44, from: 0.68, blunt: 0.7, leaf: 0.7, many: 3, rows: 2, bare: 0.3, own: '#5f9a4c', much: 0.7, top: '#ffffff', crown: 0 },
  wheat: { ...grass, tall: 1.6, wide: 0.13, spread: 0.6, lean: 0.3, heads: 4, head: 0.22, from: 0.55, blunt: 0.1, leaf: 0.75, sway: 1.35, many: 2.6, rows: 0, bare: 0, own: '#e8b84a', much: 0.1, top: '#ffe9a0', crown: 0.4 },
  maize: { ...grass, tall: 1.9, wide: 0.26, spread: 0.5, lean: 0.55, heads: 1, head: 0.16, from: 0.8, sway: 0.7, many: 2.4, rows: 2, bare: 0.7, own: '#6fae46', much: 0.4, top: '#efd27a', crown: 0.7 },
  lavender: { ...grass, tall: 1.05, wide: 0.12, spread: 0.55, lean: 0.62, heads: 6, head: 0.3, from: 0.34, blunt: 0.12, leaf: 0.6, sway: 0.8, many: 3, rows: 4, bare: 0.85, own: '#8fa47c', much: 0.8, top: '#8a68cc', crown: 0.72 },
  vine: { ...mound, tall: 1.45, spread: 0.72, many: 1.1, rows: 4, bare: 0.8, own: '#6d9a3e', much: 0.45, top: '#c3d264', crown: 0.5 },
  rice: { ...grass, tall: 0.85, wide: 0.14, spread: 0.42, lean: 0.4, heads: 2, head: 0.12, from: 0.6, many: 3, rows: 1.5, bare: 0, own: '#a6cf55', much: 0.45, top: '#e6e08a', crown: 0.45 },
  sunflower: { ...grass, tall: 1.9, wide: 0.3, spread: 0.55, lean: 0.3, heads: 3, head: 0.72, from: 0.66, blunt: 0.75, leaf: 0.55, sway: 0.5, heart: 0.42, many: 1.5, rows: 2, bare: 0.4, own: '#5f9143', much: 0.85, top: '#ffc21f', crown: 1 },
  tulip: { ...grass, tall: 0.95, wide: 0.2, spread: 0.5, lean: 0.3, heads: 4, head: 0.34, from: 0.6, blunt: 0.85, leaf: 0.62, sway: 0.5, many: 4, rows: 2, bare: 0.2, own: '#5da05c', much: 0.8, top: '#ffffff', crown: 0 },
  tea: { ...mound, tall: 0.95, spread: 0.95, many: 1.2, rows: 3, bare: 0.5, own: '#3f8f48', much: 0.35, top: '#a7cf5a', crown: 0.5 },
  plough: { ...grass, tall: 0, many: 0, rows: 2, bare: 1 },
  savanna: { ...grass, tall: 2.3, wide: 0.19, spread: 0.85, lean: 0.62, heads: 2, head: 0.2, from: 0.66, leaf: 0.82, sway: 1.3, many: 1.9, own: '#dca640', much: 0.3, top: '#ffe3a0', crown: 0.55 },
  feather: { ...grass, tall: 1.8, wide: 0.13, spread: 0.65, lean: 0.7, heads: 3, head: 0.24, from: 0.45, leaf: 0.65, sway: 1.7, many: 1.9, own: '#c8c27a', much: 0.25, top: '#fffbe6', crown: 0.6 },
  tussock: { ...grass, tall: 0.85, wide: 0.15, spread: 0.6, lean: 0.75, heads: 2, head: 0.34, from: 0.66, blunt: 0.6, leaf: 0.8, sway: 1.1, many: 2, own: '#b9a860', much: 0.35, top: '#ffffff', crown: 0.9 },
  dune: { ...grass, tall: 1.45, wide: 0.13, spread: 0.7, lean: 0.85, sway: 1.3, many: 1.4, own: '#a7b06a', much: 0.75, top: '#e8e0a0', crown: 0.4 },
  reed: { ...grass, tall: 2.5, wide: 0.17, spread: 0.6, lean: 0.24, heads: 2, head: 0.24, from: 0.72, blunt: 0.7, leaf: 0.86, sway: 0.8, many: 2.4, own: '#7fa552', much: 0.75, top: '#8a5a3c', crown: 0.9 },
  heather: { ...grass, tall: 0.95, wide: 0.2, spread: 0.7, lean: 0.85, heads: 4, head: 0.34, from: 0.45, blunt: 0.35, leaf: 0.8, sway: 0.5, many: 1.8, own: '#6f6a5a', much: 0.55, top: '#c873b0', crown: 0.8 },
  brush: { ...grass, tall: 1.25, wide: 0.34, spread: 0.55, lean: 1, sway: 0.4, many: 0.9, lit: 0.5, own: '#8f9a5e', much: 0.5, top: '#d6cf8c', crown: 0.4 },
  fern: { ...grass, tall: 0.95, wide: 0.36, spread: 0.8, lean: 1.05, sway: 0.6, many: 1.6, own: '#5fa04a', much: 0.35, top: '#b6d768', crown: 0.35 },
  flower: { ...grass, tall: 1.6, heads: 3, head: 0.42, from: 0.74, blunt: 0.75, leaf: 0.8, heart: 0.34, top: '#ffffff', crown: 0 },
  hedge: { ...mound, tall: 2, spread: 1.35, many: 1.1, own: '#5a8f46', much: 0.2, top: '#a8c860', crown: 0.35 },
  wall: { ...mound, tall: 0.85, spread: 0.72, sway: 0, many: 1.5, own: '#b9b2ac', much: 0.3, top: '#ffffff', crown: 0.2 },
  stone: { ...mound, tall: 1, spread: 1.15, sway: 0, many: 0.16, own: '#b9b2ac', much: 0.15, top: '#ffffff', crown: 0.2 },
};
export const NAMES = Object.keys(GROWTHS) as Growth[];
/** Its number as a shader writes it. */
export const numberOf = (kind: Growth): string => NAMES.indexOf(kind).toFixed(1);

const list = (of: (s: Shape) => number[]): Float32Array => new Float32Array(NAMES.flatMap(n => of(GROWTHS[n])));
const paint = (hex: string, share: number): number[] => [...new Color(hex).toArray(), share];
export const shapes = {
  uStand: { value: list(s => [s.tall, s.wide, s.spread, s.lean]) },
  uHead: { value: list(s => [s.heads, s.head, s.from, s.blunt]) },
  uHabit: { value: list(s => [s.leaf, s.sway, s.heart, s.mound]) },
  uSow: { value: list(s => [s.many, s.rows, s.bare, s.lit]) },
  uOwn: { value: list(s => paint(s.own, s.much)) },
  uTop: { value: list(s => paint(s.top, s.crown)) },
};
