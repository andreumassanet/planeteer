/** The dice a town is built with: cast for a place, they fall the same for everyone. */
export const clamp = (v: number, a = 0, b = 1): number => Math.min(Math.max(v, a), b);
export const mix = (a: number, b: number, k: number): number => a + (b - a) * k;
let state = 0;
export const roll = (): number => { state = (state + 0x6d2b79f5) | 0; let t = Math.imul(state ^ (state >>> 15), 1 | state); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const cast = (a: number, b: number, c = 0): void => { state = Math.imul(a, 73856093) ^ Math.imul(b, 19349663) ^ Math.imul(c, 83492791); roll(); };
