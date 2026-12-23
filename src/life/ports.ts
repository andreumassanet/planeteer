/** Which boats belong to which waters, and how they are painted. */
import type { Boat } from './boats.ts';

export interface Craft {
  /** Units: length and beam, how far it is seen, how fast it goes, and how much water it wants on either side. */
  long: number; wide: number; seen: number; speed: number; clear: number;
  a: readonly string[]; b: readonly string[];
  /** Leans to the wind. */
  sail?: boolean;
  /** A funnel that smokes: its height, how far behind the middle it stands, and its radius. */
  stack?: readonly [number, number, number];
  /** Height of its lights. */
  lamp: number;
}
const HULLS = ['#e8513a', '#2f6fae', '#fff1d4', '#2fa08a', '#f0a53a', '#35427a'], CANVAS = ['#fff6e2', '#fff6e2', '#e8513a', '#f2b84a', '#2f7fb0'], TANS = ['#d9713f', '#c8553c', '#e8a254', '#fff0d2'], BOWLS = ['#8a5438', '#6e4438', '#a8683f'];
const STACKS = ['#e8513a', '#f2b84a', '#2f6fae', '#e8513a'];

export const CRAFTS: Record<Boat, Craft> = {
  skiff: { long: 5, wide: 1.9, seen: 1100, speed: 1.2, clear: 5, a: HULLS, b: HULLS, lamp: 0 },
  canoe: { long: 7.6, wide: 1.2, seen: 1300, speed: 2.6, clear: 5, a: BOWLS, b: ['#f2b84a', '#e8513a', '#2fa08a'], lamp: 0 },
  fisher: { long: 9, wide: 3.1, seen: 1900, speed: 3.6, clear: 8, a: HULLS, b: ['#e8513a', '#f2b84a', '#2f6fae', '#fff1d4'], lamp: 6 },
  runabout: { long: 8.4, wide: 2.5, seen: 1600, speed: 15, clear: 14, a: HULLS, b: ['#2f6fae', '#e8513a'], lamp: 1 },
  sloop: { long: 9, wide: 2.5, seen: 2300, speed: 4.4, clear: 9, a: ['#fff6e2', '#35427a', '#e8513a', '#fff6e2', '#2fa08a'], b: CANVAS, sail: true, lamp: 12 },
  felucca: { long: 10.5, wide: 3.3, seen: 2300, speed: 3.6, clear: 9, a: ['#fff1d4', '#2f7fb0', '#fff1d4'], b: ['#e8513a', '#2f6fae', '#2fa08a'], sail: true, lamp: 2 },
  gondola: { long: 9.4, wide: 1.7, seen: 1500, speed: 1.7, clear: 6, a: ['#2f3150'], b: ['#c8432f', '#2f6fae', '#f2b84a'], lamp: 1.6 },
  longtail: { long: 12, wide: 2, seen: 1700, speed: 8, clear: 8, a: ['#2f7fb0', '#e8513a', '#8a5438', '#2fa08a'], b: ['#e8513a', '#f2b84a', '#2fa08a', '#fff1d4'], lamp: 1.6 },
  proa: { long: 9.6, wide: 1.3, seen: 1900, speed: 5, clear: 10, a: ['#8a5438', '#e8513a', '#fff1d4'], b: ['#f2b84a', '#e8513a', '#fff1d4', '#d9713f'], sail: true, lamp: 0 },
  reed: { long: 9, wide: 2.6, seen: 1700, speed: 1.6, clear: 8, a: BOWLS, b: ['#2fa08a', '#8f3f8a'], lamp: 0 },
  vaporetto: { long: 15, wide: 4.2, seen: 2300, speed: 5, clear: 9, a: HULLS, b: ['#fff6e2', '#f2b84a'], lamp: 3.6 },
  dhow: { long: 16, wide: 4.6, seen: 3000, speed: 4.2, clear: 14, a: BOWLS, b: ['#fff1d4', '#fff1d4', '#e8b26a', '#d9713f'], sail: true, lamp: 4 },
  ketch: { long: 15, wide: 4, seen: 3200, speed: 4.4, clear: 14, a: ['#35427a', '#2f3150', '#fff1d4', '#2c6b5c'], b: TANS, sail: true, lamp: 14 },
  junk: { long: 18, wide: 5.6, seen: 3400, speed: 3.6, clear: 14, a: ['#8a5438', '#a4512f', '#6e4438'], b: ['#d9713f', '#c8432f', '#f0b04a', '#e8dcc0'], sail: true, lamp: 3.6 },
  tug: { long: 13, wide: 4.8, seen: 2800, speed: 5, clear: 12, a: ['#2f3150', '#c8432f', '#2c6b5c'], b: STACKS, stack: [7.4, 1, 0.72], lamp: 9.5 },
  barge: { long: 27, wide: 4.8, seen: 3000, speed: 3, clear: 8, a: ['#35427a', '#c8432f', '#2c6b5c', '#2f3150'], b: ['#c8432f', '#2fa08a', '#f2b84a'], lamp: 3.7 },
  packet: { long: 30, wide: 9, seen: 4400, speed: 4, clear: 14, a: ['#c8432f', '#2f6fae'], b: ['#c8432f'], stack: [17.4, -7.4, 0.9], lamp: 11 },
  ferry: { long: 32, wide: 8, seen: 5000, speed: 7, clear: 18, a: ['#35427a', '#fff1d4', '#2c6b5c', '#2f3150'], b: STACKS, stack: [12.4, 0.8, 0.95], lamp: 14 },
  clipper: { long: 44, wide: 7.4, seen: 7000, speed: 6, clear: 60, a: ['#2f3150', '#2c4a7a', '#fff1d4'], b: ['#e8513a', '#2f6fae'], sail: true, lamp: 30 },
  tramp: { long: 54, wide: 9.4, seen: 7000, speed: 5.4, clear: 60, a: ['#2f3150', '#8f3f3a', '#2c5a6b', '#35427a'], b: STACKS, stack: [15.6, 2.6, 1.35], lamp: 18 },
  liner: { long: 104, wide: 13, seen: 9000, speed: 9, clear: 100, a: ['#2b3358', '#2b3358', '#fff1d4'], b: ['#e8513a', '#e8513a', '#f2b84a'], stack: [26.8, -9, 2.3], lamp: 24 },
  berg: { long: 20, wide: 18, seen: 6000, speed: 0.12, clear: 26, a: ['#ffffff'], b: ['#ffffff'], lamp: 0 },
  jetty: { long: 20, wide: 2.6, seen: 1500, speed: 0, clear: 0, a: ['#a8683f'], b: ['#e8513a'], lamp: 3.4 },
};

/** The small craft of a water, the ones of middle size, and the ships; with how many times as many as elsewhere. */
export interface Water { small: string; middle: string; large: string; crowd?: number }
const OCEAN = 'tramp*4 liner*3 clipper*2';
export const WATERS: Record<string, Water> = {
  riviera: { small: 'sloop*5 fisher*4 felucca*1 runabout*1', middle: 'ferry*3 ketch*3', large: OCEAN },
  atlantic: { small: 'fisher*4 sloop*3 skiff*1', middle: 'ketch*4 ferry*2 barge*2', large: OCEAN },
  heartland: { small: 'skiff*2 canoe*2 sloop*2', middle: 'barge*3 packet*2', large: OCEAN },
  alpine: { small: 'sloop*4 skiff*2 runabout*1', middle: 'ferry*1', large: OCEAN },
  nordic: { small: 'fisher*5 sloop*2 skiff*1', middle: 'ketch*3 ferry*3', large: OCEAN },
  taiga: { small: 'canoe*3 fisher*2', middle: 'barge*2 ferry*1', large: 'tramp*3 clipper*1' },
  polar: { small: 'berg*5 fisher*1', middle: 'berg*4 ketch*1', large: 'berg*3 tramp*1', crowd: 1.4 },
  steppe: { small: 'fisher*2 skiff*2', middle: 'barge*2', large: 'tramp*3' },
  sahara: { small: 'felucca*6 dhow*1', middle: 'dhow*2 packet*1', large: 'tramp*3 liner*1' },
  redrock: { small: 'canoe*2 sloop*2 runabout*1', middle: 'packet*2', large: OCEAN },
  savanna: { small: 'canoe*3 dhow*2', middle: 'dhow*4', large: 'tramp*3 clipper*1' },
  jungle: { small: 'canoe*5 longtail*2', middle: 'packet*3 dhow*0', large: OCEAN },
  lagoon: { small: 'proa*4 sloop*2 fisher*1', middle: 'ketch*3 ferry*1', large: 'clipper*4 liner*3 tramp*2' },
  ukiyo: { small: 'fisher*4 junk*1 sloop*1', middle: 'junk*3 ferry*3', large: OCEAN },
  jade: { small: 'longtail*3 junk*2 skiff*1', middle: 'junk*5 ferry*1', large: OCEAN },
  saffron: { small: 'longtail*3 dhow*2 canoe*1', middle: 'dhow*3 ferry*1', large: OCEAN },
  altiplano: { small: 'reed*5 canoe*1', middle: '', large: OCEAN },
  autumn: { small: 'sloop*4 fisher*2 canoe*1', middle: 'ferry*2 ketch*2 tug*1', large: OCEAN },
};
/** Waters with ways of their own: latitude, longitude, kilometres round it. */
export const PORTS: readonly (readonly [number, number, number, Water])[] = [
  [45.43, 12.34, 9, { small: 'gondola*6 vaporetto*2 skiff*1', middle: 'vaporetto*4 ketch*1', large: OCEAN, crowd: 3 }],
  [40.68, -74.03, 16, { small: 'sloop*2 tug*2 fisher*2', middle: 'ferry*3 tug*3', large: 'liner*5 tramp*3', crowd: 2.4 }],
  [37.82, -122.43, 18, { small: 'sloop*7 fisher*3 skiff*1', middle: 'ferry*4 ketch*2 tug*1', large: 'liner*2 clipper*3 tramp*2', crowd: 2.6 }],
  [22.29, 114.17, 18, { small: 'junk*3 longtail*3', middle: 'junk*4 ferry*3', large: 'liner*2 tramp*3', crowd: 2.6 }],
  [20.9, 107.1, 40, { small: 'junk*3 longtail*3', middle: 'junk*5', large: OCEAN, crowd: 2.4 }],
  [13.74, 100.49, 20, { small: 'longtail*6 canoe*1', middle: 'barge*2 ferry*1', large: OCEAN, crowd: 2 }],
  [7.9, 98.6, 90, { small: 'longtail*5 sloop*2', middle: 'ketch*1 junk*2', large: OCEAN, crowd: 1.8 }],
  [-33.85, 151.22, 16, { small: 'sloop*7 skiff*1', middle: 'ferry*5 ketch*1', large: 'liner*4 tramp*2', crowd: 2.6 }],
  [41.03, 29, 18, { small: 'fisher*4 skiff*2 felucca*1', middle: 'ferry*6', large: 'tramp*3 liner*1', crowd: 2.4 }],
  [25.72, 32.64, 60, { small: 'felucca*7 skiff*1', middle: 'packet*2 felucca*2', large: OCEAN, crowd: 3 }],
  [24.09, 32.9, 50, { small: 'felucca*7 skiff*1', middle: 'packet*2 felucca*2', large: OCEAN, crowd: 3 }],
  [30.04, 31.23, 40, { small: 'felucca*7 skiff*1', middle: 'packet*2 felucca*2', large: OCEAN, crowd: 3 }],
  [48.86, 2.32, 20, { small: 'barge*4 skiff*2', middle: 'barge*3', large: OCEAN, crowd: 1.6 }],
  [51.5, -0.05, 30, { small: 'barge*3 tug*2 skiff*1', middle: 'barge*2 tug*2 ketch*1', large: 'tramp*3 liner*1', crowd: 1.8 }],
  [-22.93, -43.17, 16, { small: 'sloop*4 fisher*3', middle: 'ferry*3 ketch*1', large: 'liner*4 tramp*2', crowd: 2 }],
  [43.7, 7.35, 35, { small: 'sloop*4 runabout*4 fisher*1', middle: 'ketch*3 ferry*1', large: 'liner*4 clipper*2', crowd: 2 }],
  [46, 9.25, 25, { small: 'runabout*3 skiff*3 sloop*2', middle: 'ferry*3', large: OCEAN, crowd: 1.8 }],
  [40.6, 14.35, 35, { small: 'fisher*5 sloop*3 runabout*2', middle: 'ferry*3', large: 'liner*4 tramp*2', crowd: 2 }],
  [52.37, 4.95, 25, { small: 'barge*3 sloop*2 skiff*1', middle: 'ketch*3 barge*3', large: OCEAN, crowd: 1.8 }],
  [38.68, -9.18, 16, { small: 'fisher*3 sloop*3 felucca*1', middle: 'ferry*3 ketch*2', large: 'liner*4 tramp*3 clipper*1', crowd: 2 }],
];
/** What lies at the quays and beaches of a water that goes about in this. */
export const MOORED: Partial<Record<Boat, Boat>> = { runabout: 'runabout', sloop: 'sloop', fisher: 'fisher', gondola: 'gondola', longtail: 'longtail', junk: 'longtail', canoe: 'canoe', felucca: 'felucca', dhow: 'fisher', proa: 'proa', reed: 'reed', barge: 'skiff', vaporetto: 'gondola', skiff: 'skiff' };
