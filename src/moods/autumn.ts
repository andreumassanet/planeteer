import type { Mood } from './mood.ts';

/** Eastern North America in October: scarlet and orange hills, clapboard white, clean air. */
export const autumn: Mood = {
  name: 'autumn',
  ground: {
    grass: '#b7b45c', grassDeep: '#8fa054', dry: '#dfb65e', wood: '#d9692c', woodDeep: '#b03a30', rock: '#9c8c88', rockPale: '#d6c8b8', high: '#b8a498',
    sand: '#f2deb4', town: '#e3c8ac', snow: '#fcf7ee', scrub: '#c98f40', hedge: '#a8522f', lake: '#2f78a8',
    fields: ['#dfbc5c', '#a9b45c', '#eccf7c', '#c99a48', '#84a054', '#c46a3a'], fieldKind: [0.45, 0.55, 0, 0], snowline: 2500,
    soil: '#a5714e', flowers: ['#a878cc', '#f6b83e', '#ffffff'], crops: ['wheat', 'meadow', 'wheat', 'maize', 'meadow', 'maize'], wild: ['meadow', 'fern'], edges: [0.3, 0.35, 0.2],
  },
  hours: {
    dawn: {
      sun: { tint: [1.14, 0.93, 0.78], shade: [0.46, 0.42, 0.7], disc: '#fff2d0' },
      sky: { top: '#6494c8', middle: '#cfc9d6', low: '#ffd8a8', streak: '#ffbca4' },
      haze: { near: '#aeb0cb', far: '#f4cfb8', sun: '#ffe2ae', range: 5400 },
      sea: { deep: '#2c5c90', middle: '#5088a8', shallow: '#84b4b0', shore: '#e0dcc0', foam: '#fff4e2', glint: '#ffe8bc' },
      cloud: { light: '#fff0d8', middle: '#f8c4ac', shade: '#9c9fc8' },
    },
    midday: {
      sun: { tint: [1.09, 1.01, 0.87], shade: [0.43, 0.39, 0.68], disc: '#fff9e0' },
      sky: { top: '#2f74c0', middle: '#8cc4dc', low: '#ffecc8', streak: '#e4ecdc' },
      haze: { near: '#a0b4d0', far: '#f0e0c4', sun: '#ffeec4', range: 7800 },
      sea: { deep: '#154a80', middle: '#2f7898', shallow: '#64a8a0', shore: '#d4dcb8', foam: '#fffaec', glint: '#fff4d0' },
      cloud: { light: '#fffcf4', middle: '#f0e2d4', shade: '#a0acd4' },
    },
    evening: {
      sun: { tint: [1.24, 0.84, 0.58], shade: [0.44, 0.3, 0.6], disc: '#fff0b8' },
      sky: { top: '#384a9e', middle: '#be6c9a', low: '#ffc078', streak: '#fc8c70' },
      haze: { near: '#a47ca4', far: '#f0a07c', sun: '#ffcc80', range: 6400 },
      sea: { deep: '#2c4480', middle: '#54709c', shallow: '#8ca4a4', shore: '#f0c8a0', foam: '#ffeed8', glint: '#ffd890' },
      cloud: { light: '#ffdca8', middle: '#f48c78', shade: '#7c689c' },
    },
    night: {
      sun: { tint: [0.72, 0.74, 1.08], shade: [0.27, 0.29, 0.62], disc: '#fcf0d0' },
      sky: { top: '#122450', middle: '#34508c', low: '#7c8cb0', streak: '#4c649c' },
      haze: { near: '#384c80', far: '#647aa4', sun: '#a8a8b0', range: 6400 },
      sea: { deep: '#0e2450', middle: '#1c4474', shallow: '#306888', shore: '#70909c', foam: '#bcc8d4', glint: '#f4e8c4' },
      cloud: { light: '#98a4cc', middle: '#6474a8', shade: '#304078' },
    },
  },
  woods: { maple: 0.72, birch: 0.14, fir: 0.14 }, farms: { maple: 1 }, towns: { maple: 0.75, oak: 0.25 },
  air: { mares: 0.75, fleece: 0.7, sheets: 0.45, heaps: 0.5, towers: 0.1, fog: 0.8, veil: 0.05, lights: 0 },
};
