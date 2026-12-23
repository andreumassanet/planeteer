import type { Mood } from './mood.ts';

/** Africa's grass: ochre and umber in a white-hot haze, and evenings that burn. */
export const savanna: Mood = {
  name: 'savanna',
  ground: {
    grass: '#d8b566', grassDeep: '#b49c5c', dry: '#edd08a', wood: '#7f8b3f', woodDeep: '#5a6f3c', rock: '#b06d43', rockPale: '#dc9f66', high: '#cfa27a',
    sand: '#f3cf8e', town: '#d99a68', snow: '#fff6e4', scrub: '#a88742', hedge: '#6f6a38', lake: '#5fa39a',
    fields: ['#e6bd55', '#bf7f3f', '#a4a04a', '#f3d27a', '#8a8f42', '#a5603a'], fieldKind: [1, 0, 0, 0], snowline: 2800,
    soil: '#b9673c', flowers: ['#f8ae3c', '#ffffff', '#e8623c'], crops: ['maize', 'plough', 'savanna', 'wheat', 'maize', 'plough'], wild: ['savanna', 'savanna'], edges: [0.25, 0, 0.55],
  },
  hours: {
    dawn: {
      sun: { tint: [1.16, 0.92, 0.68], shade: [0.52, 0.42, 0.6], disc: '#fff1c4' },
      sky: { top: '#8fb0b4', middle: '#ecd3a9', low: '#ffd084', streak: '#ffbd8a' },
      haze: { near: '#ccb2a0', far: '#fbcf92', sun: '#ffde8a', range: 5000 },
      sea: { deep: '#3a6f84', middle: '#629c98', shallow: '#9cc2a0', shore: '#eedca6', foam: '#fff3d6', glint: '#ffe8a4' },
      cloud: { light: '#ffeec2', middle: '#f8c08c', shade: '#b094a4' },
    },
    midday: {
      sun: { tint: [1.09, 1.03, 0.88], shade: [0.5, 0.42, 0.56], disc: '#ffffee' },
      sky: { top: '#62aac2', middle: '#d9e2c4', low: '#fff6d2', streak: '#fbf6da' },
      haze: { near: '#e0d3ac', far: '#fcf0c6', sun: '#fffadc', range: 5800 },
      sea: { deep: '#1f6a84', middle: '#3a9a98', shallow: '#7cc2a0', shore: '#e2e6b0', foam: '#fffcea', glint: '#fffad0' },
      cloud: { light: '#fffef4', middle: '#f8eac8', shade: '#c4b8b0' },
    },
    evening: {
      sun: { tint: [1.22, 0.82, 0.54], shade: [0.46, 0.27, 0.54], disc: '#fff3a0' },
      sky: { top: '#663680', middle: '#e25a48', low: '#ffb03c', streak: '#ff7a3a' },
      haze: { near: '#b0586a', far: '#f8803c', sun: '#ffc244', range: 5400 },
      sea: { deep: '#54407a', middle: '#94607e', shallow: '#cc8a72', shore: '#ffbc68', foam: '#ffe8b8', glint: '#ffd658' },
      cloud: { light: '#ffc860', middle: '#f4683c', shade: '#8a3c6a' },
    },
    night: {
      sun: { tint: [0.5, 0.61, 0.98], shade: [0.21, 0.22, 0.46], disc: '#fff2c4' },
      sky: { top: '#1a2a62', middle: '#3f5992', low: '#a8a0a8', streak: '#6a75a4' },
      haze: { near: '#47588c', far: '#8b89a4', sun: '#c4b498', range: 5800 },
      sea: { deep: '#16305a', middle: '#285270', shallow: '#467a84', shore: '#8c9f98', foam: '#c9ccc8', glint: '#fceeb8' },
      cloud: { light: '#b0aabb', middle: '#787a9c', shade: '#434a78' },
    },
  },
  woods: { acacia: 0.9, palm: 0.1 }, farms: { acacia: 1 }, towns: { acacia: 0.6, palm: 0.4 },
  air: { mares: 0.4, fleece: 0.2, sheets: 0.35, heaps: 0.6, towers: 0.9, fog: 0.2, veil: 0, lights: 0 },
};
