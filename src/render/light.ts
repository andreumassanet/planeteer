import { Color, Vector3 } from 'three';
import { shared } from './glsl.ts';

/** A country's light: every colour the poster is printed with. */
export interface Light {
  sun: { azimuth: number; height: number; tint: [number, number, number]; shade: [number, number, number]; disc: string };
  sky: { top: string; middle: string; low: string; streak: string };
  haze: { near: string; far: string; sun: string; range: number };
  sea: { deep: string; middle: string; shallow: string; shore: string; foam: string; glint: string };
  cloud: { light: string; middle: string; shade: string };
}

export const LIGHTS: Record<'midday' | 'evening', Light> = {
  midday: {
    sun: { azimuth: 235, height: 36, tint: [1.1, 1.02, 0.86], shade: [0.42, 0.47, 0.76], disc: '#fff7dc' },
    sky: { top: '#2478b5', middle: '#77c0cd', low: '#fae6b9', streak: '#d5ead9' },
    haze: { near: '#7fb0cb', far: '#e6dfc3', sun: '#ffedc0', range: 7600 },
    sea: { deep: '#0d4c8c', middle: '#1578ab', shallow: '#2fb7b5', shore: '#a4e6cf', foam: '#fff8e4', glint: '#fff3c9' },
    cloud: { light: '#fffaf0', middle: '#f3dfcf', shade: '#a9b3d6' },
  },
  evening: {
    sun: { azimuth: 262, height: 13, tint: [1.24, 0.87, 0.56], shade: [0.4, 0.36, 0.68], disc: '#fff3c4' },
    sky: { top: '#47559f', middle: '#dd8a90', low: '#ffd083', streak: '#ffb48a' },
    haze: { near: '#a587b4', far: '#f0a98d', sun: '#ffd68c', range: 6400 },
    sea: { deep: '#26407f', middle: '#3f6a9f', shallow: '#5fa9ae', shore: '#f0c7a4', foam: '#fff0d6', glint: '#ffe0a0' },
    cloud: { light: '#ffe2b4', middle: '#f3a08c', shade: '#7f6ba6' },
  },
};

export const sunOf = (light: Light): Vector3 => {
  const a = (light.sun.azimuth * Math.PI) / 180, h = (light.sun.height * Math.PI) / 180;
  return new Vector3(Math.sin(a) * Math.cos(h), Math.sin(h), -Math.cos(a) * Math.cos(h));
};

export function useLight(light: Light): void {
  shared.uSun.value.copy(sunOf(light));
  shared.uSunTint.value.fromArray(light.sun.tint);
  shared.uShadeTint.value.fromArray(light.sun.shade);
  shared.uHazeNear.value.set(light.haze.near);
  shared.uHazeFar.value.set(light.haze.far);
  shared.uHazeSun.value.set(light.haze.sun);
  shared.uHazeRange.value = light.haze.range;
}

export const colours = (names: Record<string, string>): Record<string, { value: Color }> =>
  Object.fromEntries(Object.entries(names).map(([k, v]) => [k, { value: new Color(v) }]));
