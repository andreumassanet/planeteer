import { WORLD } from '../planet/chart.ts';

/** What hangs in a sky, each from 0 to 1: a region has its character, the weather bends it. */
export interface Air {
  /** Mares' tails: high hooked strands. */
  mares: number;
  /** Fleece: a mackerel sky, small heads in ripples. */
  fleece: number;
  /** Broken grey-bellied sheets. */
  sheets: number;
  /** Cumulus one can fly to, and how readily they grow into towers. */
  heaps: number; towers: number;
  /** Mist over the water and in the valleys, mostly at dawn. */
  fog: number;
  /** A thin high veil that rings the sun. */
  veil: number;
  /** The northern lights. */
  lights: number;
}
export const AIR = ['mares', 'fleece', 'sheets', 'heaps', 'towers', 'fog', 'veil', 'lights'] as const;

/** How much of each there is by night, at dawn, at midday, in the evening. */
const BY_HOUR: Record<keyof Air, [number, number, number, number]> = {
  mares: [0.45, 1, 0.8, 1.15], fleece: [0.5, 1.1, 0.7, 1.1], sheets: [0.6, 1.2, 0.6, 1.6], heaps: [0.55, 0.65, 1, 0.95], towers: [0.5, 0.25, 0.7, 1.1],
  fog: [0.35, 1.1, 0.12, 0.35], veil: [0.6, 1, 0.9, 1], lights: [1, 0, 0, 0],
};

const lot = (x: number, z: number, t: number, k: number): number => {
  let h = Math.imul(x, 374761393) ^ Math.imul(z, 668265263) ^ Math.imul(t, 2147483647) ^ Math.imul(k, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const ease = (v: number): number => v * v * (3 - 2 * v);
/** The world's clock, in weather ticks: everyone who looks up sees the same sky. */
const tick = (): number => (Date.now() / 480000) % 1e6;

/** Weather number `k` over a point of the chart, 0 to 1: it lies in patches `size` map units wide and changes in minutes. */
export function patch(x: number, z: number, k: number, size: number): number {
  const across = WORLD / size, at = tick(), cx = Math.floor(x / size), cz = Math.floor(z / size), ct = Math.floor(at);
  const fx = ease(x / size - cx), fz = ease(z / size - cz), ft = ease(at - ct);
  let sum = 0;
  for (let i = 0; i < 8; i++) {
    const a = i & 1, b = (i >> 1) & 1, c = i >> 2, wx = (((cx + a) % across) + across) % across;
    sum += lot(wx, cz + b, ct + c, k) * (a ? fx : 1 - fx) * (b ? fz : 1 - fz) * (c ? ft : 1 - ft);
  }
  // Averages crowd round the middle; weather has its extremes.
  return Math.min(Math.max((sum - 0.5) * 1.7 + 0.5, 0), 1);
}

/** The sky over a point: the region's own, at this hour, under the weather there. */
export function weigh(own: Air, hours: ArrayLike<number>, x: number, z: number, into: Air): Air {
  AIR.forEach((name, k) => {
    let now = 0;
    for (let h = 0; h < 4; h++) now += BY_HOUR[name][h]! * hours[h]!;
    // Heaps and towers find their own weather, cloud by cloud.
    const here = name === 'heaps' || name === 'towers' ? 1 : 0.35 + 1.1 * patch(x, z, k + 1, 32768);
    into[name] = Math.min(own[name] * now * here, 1);
  });
  // No sky is left bare: what is most its own comes forward.
  const high = ['mares', 'fleece', 'sheets'] as const, most = Math.max(...high.map(k => own[k]), 0.01), least = Math.min(0.62, own.mares + own.fleece + own.sheets);
  for (const k of high) into[k] = Math.max(into[k], least * (own[k] / most) ** 5);
  return into;
}
