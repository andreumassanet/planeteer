import type { Mood } from './mood.ts';

/** Japan and Korea as a woodblock: indigo wiped down the top, washed pink below, bands of mist. */
export const ukiyo: Mood = {
  name: 'ukiyo',
  ground: {
    grass: '#bfc08a', grassDeep: '#94a878', dry: '#e6cfa0', wood: '#54848a', woodDeep: '#2f5876', rock: '#9c8f9f', rockPale: '#dcc8bf', high: '#c78a80',
    sand: '#f6e4c6', town: '#c9a49c', snow: '#fff8f0', scrub: '#a3a677', hedge: '#4f7466', lake: '#3a6c9c',
    fields: ['#c4cc88', '#9fb679', '#ead9a0', '#b3c490', '#83a274', '#e6a08f'], fieldKind: [0.3, 0, 0.7, 0], snowline: 2800,
    soil: '#9c7a62', flowers: ['#fbaec6', '#ffffff', '#8392e8'], crops: ['rice', 'rice', 'rice', 'rice', 'tea', 'bloom'], wild: ['meadow', 'fern'], edges: [0.25, 0.1, 0.35],
  },
  hours: {
    dawn: {
      sun: { tint: [1.12, 0.92, 0.88], shade: [0.46, 0.46, 0.72], disc: '#f4664a' },
      sky: { top: '#3f5f9c', middle: '#cfc4d3', low: '#ffcfc0', streak: '#ff9f94' },
      haze: { near: '#a9aecb', far: '#f8cdc6', sun: '#ffd3b8', range: 4600 },
      sea: { deep: '#274c88', middle: '#517fa8', shallow: '#8fb9bc', shore: '#e6ddd0', foam: '#fff4ea', glint: '#ffd9c8' },
      cloud: { light: '#fff0e6', middle: '#fbc3bb', shade: '#99a0cc' },
    },
    midday: {
      sun: { tint: [1.06, 1.0, 0.92], shade: [0.4, 0.45, 0.7], disc: '#fff1dc' },
      sky: { top: '#1f3f86', middle: '#9fc0cf', low: '#fbdfce', streak: '#f6d3c8' },
      haze: { near: '#9fb9cc', far: '#f4dcd0', sun: '#fde6d2', range: 5400 },
      sea: { deep: '#143a78', middle: '#2c679c', shallow: '#6aa6b4', shore: '#d3e0cf', foam: '#fffaf0', glint: '#fff0dc' },
      cloud: { light: '#fffaf2', middle: '#f8dcd2', shade: '#93a5cb' },
    },
    evening: {
      sun: { tint: [1.2, 0.8, 0.68], shade: [0.42, 0.33, 0.64], disc: '#ff5a3c' },
      sky: { top: '#2c3a86', middle: '#c48aa6', low: '#ffa988', streak: '#f0604e' },
      haze: { near: '#9c7fae', far: '#f49a8e', sun: '#ffb48c', range: 4900 },
      sea: { deep: '#26387c', middle: '#5463a0', shallow: '#9494b4', shore: '#fbc3ac', foam: '#ffeadc', glint: '#ff9f80' },
      cloud: { light: '#ffd3ba', middle: '#f0807a', shade: '#75609f' },
    },
    night: {
      sun: { tint: [0.46, 0.54, 0.84], shade: [0.18, 0.2, 0.46], disc: '#fdf3dc' },
      sky: { top: '#0c1a52', middle: '#2b4a8c', low: '#8c94b8', streak: '#5a6caa' },
      haze: { near: '#34508c', far: '#707fae', sun: '#aeb0c0', range: 5000 },
      sea: { deep: '#0c2058', middle: '#1a4480', shallow: '#306a98', shore: '#7a98ac', foam: '#c6d0dc', glint: '#f6ead6' },
      cloud: { light: '#a4aed2', middle: '#6476b0', shade: '#2c4488' },
    },
  },
  woods: { fir: 0.53, pine: 0.22, blossom: 0.22, maple: 0.03 }, farms: { blossom: 0.6, bamboo: 0.4 }, towns: { blossom: 0.6, pine: 0.25, maple: 0.15 },
  air: { mares: 0.3, fleece: 0.8, sheets: 0.5, heaps: 0.45, towers: 0.2, fog: 0.8, veil: 0.1, lights: 0 },
};
