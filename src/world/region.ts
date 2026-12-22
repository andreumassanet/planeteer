import { DataTexture, FloatType, LinearFilter, RGBAFormat, RGFormat, UnsignedByteType } from 'three';
import { shared } from '../render/glsl.ts';

/** One unit is ten real metres on the ground; heights are drawn 2.4 times taller. */
const METRES = 10;
const RISE = 2.4 / METRES;

interface Meta { west: number; north: number; east: number; south: number; width: number; height: number; metresPerTexel: number }

export interface Region {
  columns: number; rows: number; texel: number; width: number; depth: number;
  heights: Float32Array;
  /** Units above the sea, or below it, on the drawn relief. */
  heightAt(x: number, z: number): number;
  /** Units to the coast: positive on land. */
  coastAt(x: number, z: number): number;
  woods(x: number, z: number): number;
  built(x: number, z: number): number;
  fields(x: number, z: number): number;
  toXZ(lat: number, lon: number): [number, number];
}

async function pixels(url: string): Promise<Uint8ClampedArray> {
  const blob = await (await fetch(url)).blob();
  const image = await createImageBitmap(blob, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
  const canvas = new OffscreenCanvas(image.width, image.height);
  const context = canvas.getContext('2d', { willReadFrequently: true })!;
  context.drawImage(image, 0, 0);
  return context.getImageData(0, 0, image.width, image.height).data;
}

export async function loadRegion(name: string): Promise<Region> {
  const base = `${import.meta.env.BASE_URL}data/${name}`;
  const [meta, relief, cover] = await Promise.all([
    fetch(`${base}.json`).then(r => r.json() as Promise<Meta>), pixels(`${base}-relief.png`), pixels(`${base}-cover.png`),
  ]);
  const { width: columns, height: rows } = meta;
  const texel = meta.metresPerTexel / METRES, count = columns * rows;
  const heights = new Float32Array(count), coasts = new Float32Array(count), pair = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    const metres = (relief[i * 4]! * 256 + relief[i * 4 + 1]!) / 16 - 1024;
    const s = (relief[i * 4 + 2]! - 128.5) / 127;
    const coast = (Math.sign(s) * s * s * 4000) / METRES;
    coasts[i] = coast;
    heights[i] = coast > 0 ? Math.max(metres * RISE, 0.4) : Math.max(coast * 0.25, -40) - 0.4;
    pair[i * 2] = heights[i]!; pair[i * 2 + 1] = coast;
  }
  const width = columns * texel, depth = rows * texel;
  const sample = (from: ArrayLike<number>, stride: number, offset: number, x: number, z: number): number => {
    const u = Math.min(Math.max((x / width + 0.5) * columns - 0.5, 0), columns - 1.001);
    const v = Math.min(Math.max((z / depth + 0.5) * rows - 0.5, 0), rows - 1.001);
    const i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j;
    const at = (a: number, b: number): number => from[(b * columns + a) * stride + offset]!;
    return (at(i, j) * (1 - f) + at(i + 1, j) * f) * (1 - g) + (at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f) * g;
  };

  const reliefMap = new DataTexture(pair, columns, rows, RGFormat, FloatType);
  const coverMap = new DataTexture(new Uint8Array(cover.buffer), columns, rows, RGBAFormat, UnsignedByteType);
  for (const map of [reliefMap, coverMap]) { map.minFilter = map.magFilter = LinearFilter; map.needsUpdate = true; }
  shared.uRelief.value = reliefMap;
  shared.uCover.value = coverMap;
  shared.uWorld.value.set(width, depth);

  return {
    columns, rows, texel, width, depth, heights,
    heightAt: (x, z) => sample(heights, 1, 0, x, z),
    coastAt: (x, z) => sample(coasts, 1, 0, x, z),
    woods: (x, z) => sample(cover, 4, 0, x, z) / 255,
    built: (x, z) => sample(cover, 4, 1, x, z) / 255,
    fields: (x, z) => sample(cover, 4, 2, x, z) / 255,
    toXZ: (lat, lon) => [((lon - meta.west) / (meta.east - meta.west) - 0.5) * width, ((meta.north - lat) / (meta.north - meta.south) - 0.5) * depth],
  };
}
