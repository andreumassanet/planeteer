import type { Mood } from './mood.ts';

/** Siberia and Canada: spruce without end, larches of copper, a pale sky as long as the forest. */
export const taiga: Mood = {
  name: 'taiga',
  ground: {
    grass: '#c9a45a', grassDeep: '#98995a', dry: '#e3c27c', wood: '#94783f', woodDeep: '#2b524c', rock: '#8f8d92', rockPale: '#cfc8bf', high: '#c9c6c4',
    sand: '#e9d9b4', town: '#c99a78', snow: '#fbf5ea', scrub: '#c4793f', hedge: '#31584f', lake: '#4d86a3',
    fields: ['#dcb766', '#c99a4e', '#e9cf8a', '#a59a55', '#d7a54f', '#8f8a50'], fieldKind: [0.3, 0.7, 0, 0], snowline: 1700,
    soil: '#927258', flowers: ['#e274b6', '#ffffff', '#f5d54e'], crops: ['wheat', 'wheat', 'wheat', 'meadow', 'wheat', 'meadow'], wild: ['meadow', 'heather'], edges: [0.15, 0.05, 0.35],
  },
  hours: {
    dawn: {
      sun: { tint: [1.14, 0.94, 0.8], shade: [0.42, 0.48, 0.74], disc: '#fff3da' },
      sky: { top: '#6496c0', middle: '#d9d6cf', low: '#ffdfb6', streak: '#fbcab0' },
      haze: { near: '#a3b3bf', far: '#f0d6bd', sun: '#ffe5b9', range: 6000 },
      sea: { deep: '#2f5f7b', middle: '#5a8c9c', shallow: '#8cb6ac', shore: '#dcdcc0', foam: '#fdf4e2', glint: '#ffebc2' },
      cloud: { light: '#fff1da', middle: '#efcbb2', shade: '#98a4bd' },
    },
    midday: {
      sun: { tint: [1.07, 1.01, 0.9], shade: [0.34, 0.47, 0.68], disc: '#fffaea' },
      sky: { top: '#76b0c6', middle: '#c3dcd6', low: '#fbeccb', streak: '#f1efdc' },
      haze: { near: '#98b9bf', far: '#ebe3cb', sun: '#fbedc9', range: 7200 },
      sea: { deep: '#1d5069', middle: '#3d7f8d', shallow: '#76ae9f', shore: '#cfdcb8', foam: '#fdf9ee', glint: '#fff6dc' },
      cloud: { light: '#fffaf0', middle: '#e7e0d2', shade: '#9ab0c0' },
    },
    evening: {
      sun: { tint: [1.24, 0.87, 0.6], shade: [0.37, 0.4, 0.62], disc: '#ffefc0' },
      sky: { top: '#446e9e', middle: '#c69aa4', low: '#ffc070', streak: '#fba674' },
      haze: { near: '#a0979f', far: '#ecb088', sun: '#ffd083', range: 6400 },
      sea: { deep: '#2c5069', middle: '#5b7f8a', shallow: '#94a78f', shore: '#ebc897', foam: '#fdeed2', glint: '#ffdb94' },
      cloud: { light: '#ffe2b0', middle: '#ed9f78', shade: '#7e839c' },
    },
    night: {
      sun: { tint: [0.43, 0.58, 0.8], shade: [0.16, 0.24, 0.39], disc: '#f4f3e2' },
      sky: { top: '#153248', middle: '#3c6577', low: '#83a59f', streak: '#5d8a8c' },
      haze: { near: '#36586b', far: '#6a8e93', sun: '#a3b8a8', range: 6600 },
      sea: { deep: '#122f47', middle: '#234d60', shallow: '#3f6f77', shore: '#76958d', foam: '#bccbc8', glint: '#edefd4' },
      cloud: { light: '#9cb3b8', middle: '#647f90', shade: '#365166' },
    },
  },
  woods: { fir: 0.6, birch: 0.36, maple: 0.04 }, farms: { birch: 0.8, fir: 0.2 }, towns: { birch: 0.6, fir: 0.4 },
  air: { mares: 0.45, fleece: 0.35, sheets: 0.4, heaps: 0.5, towers: 0.15, fog: 0.6, veil: 0.35, lights: 0.5 },
};
