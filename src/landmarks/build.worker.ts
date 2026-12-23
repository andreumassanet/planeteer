/** Models a landmark away from the frame, and measures what of it stands on the ground. */
import { type BufferAttribute, ColorManagement } from 'three';
import { LANDMARKS } from './index.ts';

ColorManagement.enabled = false;
export const GRID = 64;
export interface Built { slug: string; position: Float32Array; normal: Float32Array; tint: Float32Array; tops: Float32Array; half: number; high: number }

/** A wall counts from here up; what starts higher is a deck or an arch, and can be flown under. */
const FOOT = 9;

self.onmessage = ({ data: slug }: MessageEvent<string>) => {
  const geometry = LANDMARKS.get(slug)!.build(), get = (n: string): Float32Array => new Float32Array((geometry.getAttribute(n) as BufferAttribute).array);
  const position = get('position'), normal = get('normal'), tint = get('tint');
  let half = 1, high = 0;
  for (let i = 0; i < position.length; i += 3) { half = Math.max(half, Math.abs(position[i]!), Math.abs(position[i + 2]!)); high = Math.max(high, position[i + 1]!); }
  const tops = new Float32Array(GRID * GRID), feet = new Float32Array(GRID * GRID).fill(1e6), cell = (v: number): number => Math.min(Math.max(Math.floor(((v / half + 1) / 2) * GRID), 0), GRID - 1);
  for (let i = 0; i < position.length; i += 9) {
    const xs = [position[i]!, position[i + 3]!, position[i + 6]!], ys = [position[i + 1]!, position[i + 4]!, position[i + 7]!], zs = [position[i + 2]!, position[i + 5]!, position[i + 8]!];
    const top = Math.max(...ys), foot = Math.min(...ys);
    for (let v = cell(Math.min(...zs)); v <= cell(Math.max(...zs)); v++) for (let u = cell(Math.min(...xs)); u <= cell(Math.max(...xs)); u++) {
      tops[v * GRID + u] = Math.max(tops[v * GRID + u]!, top); feet[v * GRID + u] = Math.min(feet[v * GRID + u]!, foot);
    }
  }
  for (let i = 0; i < tops.length; i++) if (feet[i]! > FOOT) tops[i] = 0;
  const built: Built = { slug, position, normal, tint, tops, half, high };
  (self as unknown as Worker).postMessage(built, [position.buffer, normal.buffer, tint.buffer, tops.buffer]);
};
