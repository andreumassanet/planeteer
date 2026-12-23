import type { Mood } from './mood.ts';

/** Britain, the Low Countries, New Zealand: soft greens under a pearl, a sea of grey jade. */
export const atlantic: Mood = {
  name: 'atlantic',
  ground: {
    grass: '#a3bd7c', grassDeep: '#7da36c', dry: '#d3cf98', wood: '#4d7d5c', woodDeep: '#33614f', rock: '#a9a79f', rockPale: '#ebe6d8', high: '#c3c1a4',
    sand: '#f2e6c6', town: '#d9b7a0', snow: '#f7f6f1', scrub: '#9a9f78', hedge: '#3f6b50', lake: '#6f9fae',
    fields: ['#b4c981', '#8db274', '#dcd594', '#a3bd7c', '#6f9d6b', '#e6cf7f'], fieldKind: [1, 0, 0, 0], snowline: 1900,
    soil: '#9d8069', flowers: ['#ffffff', '#f7d44c', '#e0688a'], crops: ['meadow', 'meadow', 'wheat', 'meadow', 'maize', 'wheat'], wild: ['meadow', 'heather'], edges: [0.62, 0.2, 0.12],
  },
  hours: {
    dawn: {
      sun: { tint: [1.1, 0.95, 0.86], shade: [0.47, 0.51, 0.72], disc: '#fff4dc' },
      sky: { top: '#6488b8', middle: '#bfb9cf', low: '#fbe2cb', streak: '#f3cfc6' },
      haze: { near: '#a9b8c6', far: '#ecd9d0', sun: '#ffe9cb', range: 5000 },
      sea: { deep: '#3d6884', middle: '#5f8f9f', shallow: '#8dbab4', shore: '#d5ded0', foam: '#fbf6ea', glint: '#fff0d4' },
      cloud: { light: '#fdf0e2', middle: '#e3cdcc', shade: '#9da9c4' },
    },
    midday: {
      sun: { tint: [1.05, 1.03, 0.94], shade: [0.46, 0.54, 0.7], disc: '#fffbee' },
      sky: { top: '#5c96b8', middle: '#b7d0cf', low: '#f3efdd', streak: '#eef1e6' },
      haze: { near: '#a3bfc4', far: '#e2e6da', sun: '#f8f2dc', range: 6200 },
      sea: { deep: '#2c6072', middle: '#4b8589', shallow: '#7cb3a5', shore: '#cbe0c9', foam: '#fdfbf2', glint: '#fffbe8' },
      cloud: { light: '#fbfaf4', middle: '#d9dfdd', shade: '#93a8bb' },
    },
    evening: {
      sun: { tint: [1.16, 0.94, 0.72], shade: [0.42, 0.44, 0.68], disc: '#fff2cd' },
      sky: { top: '#4e6ca2', middle: '#b794b2', low: '#ffd690', streak: '#f1bfa9' },
      haze: { near: '#9a9fbb', far: '#e9c9b3', sun: '#ffe2ab', range: 5600 },
      sea: { deep: '#345877', middle: '#58819a', shallow: '#88aeab', shore: '#e3d1b5', foam: '#fdf3df', glint: '#ffe9bb' },
      cloud: { light: '#ffeccb', middle: '#e3b4a8', shade: '#8287ab' },
    },
    night: {
      sun: { tint: [0.42, 0.54, 0.74], shade: [0.18, 0.23, 0.42], disc: '#f3f3e6' },
      sky: { top: '#182f50', middle: '#3a597c', low: '#6d8ba3', streak: '#547291' },
      haze: { near: '#35526f', far: '#5f7e98', sun: '#92a9b5', range: 5600 },
      sea: { deep: '#142f4c', middle: '#224a66', shallow: '#3a6a7c', shore: '#6d929a', foam: '#b7c9d3', glint: '#e9ecdd' },
      cloud: { light: '#8ea5b9', middle: '#5f7a97', shade: '#334b6c' },
    },
  },
  woods: { oak: 0.8, birch: 0.12, pine: 0.08 }, farms: { oak: 1 }, towns: { oak: 0.8, birch: 0.2 },
  air: { mares: 0.35, fleece: 0.3, sheets: 0.6, heaps: 0.75, towers: 0.2, fog: 0.5, veil: 0.2, lights: 0 },
};
