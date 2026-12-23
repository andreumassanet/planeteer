import type { Mood } from './mood.ts';

/** The Mediterranean: ochre stone, umbrella pines, a sea that goes from mint to cobalt. */
export const riviera: Mood = {
  name: 'riviera',
  ground: {
    grass: '#bdb069', grassDeep: '#99a161', dry: '#dbbd78', wood: '#45784a', woodDeep: '#2b5e47', rock: '#edb380', rockPale: '#fadbb0', high: '#eddbcc',
    sand: '#ffe8b3', town: '#e6cca3', snow: '#fff6e8', scrub: '#93a066', hedge: '#546e4d', lake: '#3f9bb0',
    fields: ['#edc26b', '#db995c', '#9ead57', '#f2d694', '#709457', '#cc7552'], fieldKind: [1, 0, 0, 0], snowline: 2800,
    soil: '#c07a50', flowers: ['#ea4330', '#fff4dc', '#937cd8'], crops: ['wheat', 'plough', 'vine', 'wheat', 'vine', 'plough'], wild: ['meadow', 'brush'], edges: [0.1, 0.55, 0.25],
  },
  hours: {
    dawn: {
      sun: { tint: [1.16, 0.92, 0.74], shade: [0.47, 0.45, 0.74], disc: '#fff1cf' },
      sky: { top: '#4a74b8', middle: '#bda6c8', low: '#ffd6a6', streak: '#ffc7b0' },
      haze: { near: '#a9a5c8', far: '#f3c4ac', sun: '#ffe0a6', range: 5600 },
      sea: { deep: '#2c5f99', middle: '#4a8cb4', shallow: '#7cc3bd', shore: '#d3e3c8', foam: '#fff5e2', glint: '#ffe9b8' },
      cloud: { light: '#fff0d8', middle: '#f8c5b0', shade: '#a49cc9' },
    },
    midday: {
      sun: { tint: [1.1, 1.02, 0.86], shade: [0.42, 0.47, 0.76], disc: '#fff7dc' },
      sky: { top: '#2478b5', middle: '#77c0cd', low: '#fae6b9', streak: '#d5ead9' },
      haze: { near: '#7fb0cb', far: '#e6dfc3', sun: '#ffedc0', range: 7600 },
      sea: { deep: '#0d4c8c', middle: '#1578ab', shallow: '#2fb7b5', shore: '#a4e6cf', foam: '#fff8e4', glint: '#fff3c9' },
      cloud: { light: '#fffaf0', middle: '#f3dfcf', shade: '#a9b3d6' },
    },
    evening: {
      sun: { tint: [1.24, 0.87, 0.56], shade: [0.4, 0.36, 0.68], disc: '#fff3c4' },
      sky: { top: '#3a3e94', middle: '#c8729c', low: '#ffd083', streak: '#ffb48a' },
      haze: { near: '#a587b4', far: '#f0a98d', sun: '#ffd68c', range: 6400 },
      sea: { deep: '#26407f', middle: '#3f6a9f', shallow: '#5fa9ae', shore: '#f0c7a4', foam: '#fff0d6', glint: '#ffe0a0' },
      cloud: { light: '#ffe2b4', middle: '#f3a08c', shade: '#7f6ba6' },
    },
    night: {
      sun: { tint: [0.4, 0.5, 0.8], shade: [0.17, 0.19, 0.44], disc: '#f4f1da' },
      sky: { top: '#101c4a', middle: '#25407c', low: '#4f6fa2', streak: '#365490' },
      haze: { near: '#223b72', far: '#456396', sun: '#7f97b8', range: 6200 },
      sea: { deep: '#0b1e4d', middle: '#13346a', shallow: '#1f5580', shore: '#4a7f98', foam: '#a9bfd6', glint: '#e6e6cf' },
      cloud: { light: '#7f95c4', middle: '#4e659f', shade: '#26386f' },
    },
  },
  woods: { pine: 0.5, oak: 0.44, cypress: 0.06 }, farms: { olive: 0.8, cypress: 0.2 }, towns: { cypress: 0.4, pine: 0.35, palm: 0.25 },
  air: { mares: 0.6, fleece: 0.35, sheets: 0.35, heaps: 0.5, towers: 0.15, fog: 0.35, veil: 0.1, lights: 0 },
};
