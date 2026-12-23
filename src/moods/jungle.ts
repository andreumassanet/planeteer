import type { Mood } from './mood.ts';

/** The rainforests: emerald under a jade mist that thickens with every ridge. */
export const jungle: Mood = {
  name: 'jungle',
  ground: {
    grass: '#7dbb52', grassDeep: '#4f9f4e', dry: '#c0c45c', wood: '#1f8052', woodDeep: '#0c5a48', rock: '#8a7f63', rockPale: '#c4b88c', high: '#8fae7c',
    sand: '#f6e6b4', town: '#dc9a6a', snow: '#fbf8ea', scrub: '#66a34f', hedge: '#2c6f49', lake: '#7a9a72',
    fields: ['#98c654', '#6fb24f', '#d9cd62', '#aecf6a', '#4c9a50', '#c87f4c'], fieldKind: [0.65, 0, 0.35, 0], snowline: 2600,
    soil: '#b56a42', flowers: ['#f4563c', '#fbb92e', '#ec62a4'], crops: ['maize', 'rice', 'rice', 'meadow', 'tea', 'plough'], wild: ['meadow', 'fern'], edges: [0.35, 0, 0.4],
  },
  hours: {
    dawn: {
      sun: { tint: [1.12, 0.99, 0.74], shade: [0.38, 0.52, 0.64], disc: '#fff6cc' },
      sky: { top: '#6fb0ae', middle: '#cddcb9', low: '#ffe6a4', streak: '#fbd4a4' },
      haze: { near: '#94c0b0', far: '#eae0b0', sun: '#ffeca8', range: 3900 },
      sea: { deep: '#23708a', middle: '#46a09c', shallow: '#82cbaa', shore: '#dde8b8', foam: '#fffae0', glint: '#fff0b4' },
      cloud: { light: '#fff6d8', middle: '#f0d8b0', shade: '#8cb4b8' },
    },
    midday: {
      sun: { tint: [1.08, 1.05, 0.84], shade: [0.3, 0.52, 0.62], disc: '#fffde2' },
      sky: { top: '#3f9f9c', middle: '#98d0b4', low: '#eef4c8', streak: '#d9ecc8' },
      haze: { near: '#7cc0a4', far: '#d6eac4', sun: '#f4f6c8', range: 5000 },
      sea: { deep: '#0c5f78', middle: '#1a9490', shallow: '#4cc49c', shore: '#c4ecb8', foam: '#fdfcea', glint: '#fffbd0' },
      cloud: { light: '#fcfef0', middle: '#d6ecd4', shade: '#7cb4ac' },
    },
    evening: {
      sun: { tint: [1.2, 0.92, 0.52], shade: [0.34, 0.4, 0.58], disc: '#fff6ac' },
      sky: { top: '#2a6088', middle: '#b4a480', low: '#ffd460', streak: '#ffac64' },
      haze: { near: '#84a08c', far: '#f0c06c', sun: '#ffe06c', range: 4300 },
      sea: { deep: '#245a7c', middle: '#4e8a8c', shallow: '#8cb48c', shore: '#f4d48c', foam: '#fff4cc', glint: '#ffe67c' },
      cloud: { light: '#ffe894', middle: '#f0a868', shade: '#6c8494' },
    },
    night: {
      sun: { tint: [0.4, 0.6, 0.7], shade: [0.13, 0.26, 0.38], disc: '#f4f8d8' },
      sky: { top: '#0c2c48', middle: '#1f5c68', low: '#6ca49a', streak: '#3f8080' },
      haze: { near: '#255c66', far: '#4f8a88', sun: '#94bca0', range: 4600 },
      sea: { deep: '#0a2c4a', middle: '#125064', shallow: '#24787a', shore: '#66a094', foam: '#b8d8cc', glint: '#eef8cc' },
      cloud: { light: '#8cb8b0', middle: '#4c848c', shade: '#235068' },
    },
  },
  woods: { jungle: 0.88, palm: 0.12 }, farms: { palm: 0.6, jungle: 0.3, bamboo: 0.1 }, towns: { palm: 0.7, jungle: 0.3 },
  air: { mares: 0.2, fleece: 0.15, sheets: 0.45, heaps: 0.8, towers: 1, fog: 0.8, veil: 0, lights: 0 },
};
