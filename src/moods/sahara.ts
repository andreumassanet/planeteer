import type { Mood } from './mood.ts';

/** The great deserts: apricot sand, violet in the hollows, a turquoise lid over gold dust. */
export const sahara: Mood = {
  name: 'sahara',
  ground: {
    grass: '#cdb56c', grassDeep: '#a9a35f', dry: '#efb473', wood: '#5c8a4e', woodDeep: '#3f7048', rock: '#d08a5f', rockPale: '#f0bd8a', high: '#e6b596',
    sand: '#f9cb8b', town: '#f3d9b0', snow: '#fff3e0', scrub: '#c9a566', hedge: '#6f8a4c', lake: '#2fa3a6',
    fields: ['#7fa04a', '#5f9150', '#a9b25a', '#e0c070', '#4f8453', '#c49a55'], fieldKind: [0.45, 0, 0, 0.55], snowline: 4300,
    soil: '#cf9560', flowers: ['#ffd65a', '#ffffff', '#e87aa0'], crops: ['meadow', 'meadow', 'wheat', 'wheat', 'meadow', 'plough'], wild: ['brush', 'brush'], edges: [0.05, 0.2, 0.4],
  },
  hours: {
    dawn: {
      sun: { tint: [1.14, 0.9, 0.78], shade: [0.56, 0.43, 0.74], disc: '#fff0d0' },
      sky: { top: '#5fa3b4', middle: '#d3c6c0', low: '#ffcfa0', streak: '#ffb9a4' },
      haze: { near: '#c4a9c0', far: '#fbc7a4', sun: '#ffdb9f', range: 6200 },
      sea: { deep: '#2c6b98', middle: '#4a9aae', shallow: '#82c9b6', shore: '#ecdfb4', foam: '#fff3dc', glint: '#ffe8b4' },
      cloud: { light: '#ffeccb', middle: '#fabfa2', shade: '#b494c0' },
    },
    midday: {
      sun: { tint: [1.08, 1.0, 0.84], shade: [0.56, 0.41, 0.68], disc: '#fffae0' },
      sky: { top: '#1b93b4', middle: '#83cbc4', low: '#ffe3a3', streak: '#d3e2b9' },
      haze: { near: '#e0c4a0', far: '#fbdda0', sun: '#fff0ba', range: 7600 },
      sea: { deep: '#0c5a94', middle: '#1290ac', shallow: '#3cc4b0', shore: '#c9ecc0', foam: '#fffae6', glint: '#fff6c8' },
      cloud: { light: '#fff8e4', middle: '#fbe0b6', shade: '#c6a4bc' },
    },
    evening: {
      sun: { tint: [1.22, 0.82, 0.52], shade: [0.52, 0.31, 0.62], disc: '#fff0b0' },
      sky: { top: '#38569a', middle: '#cf7c88', low: '#ffc060', streak: '#ff9a62' },
      haze: { near: '#c07f94', far: '#fb9f68', sun: '#ffcb66', range: 6400 },
      sea: { deep: '#2f4f8a', middle: '#5a7f9f', shallow: '#98ad98', shore: '#fbca8c', foam: '#ffeec8', glint: '#ffd878' },
      cloud: { light: '#ffd890', middle: '#f98d62', shade: '#9a5f94' },
    },
    night: {
      sun: { tint: [0.49, 0.55, 0.9], shade: [0.23, 0.2, 0.5], disc: '#fdf3d0' },
      sky: { top: '#142458', middle: '#31507f', low: '#8c88a8', streak: '#5a6496' },
      haze: { near: '#4a4a80', far: '#7a7499', sun: '#b8a5a4', range: 7000 },
      sea: { deep: '#102558', middle: '#1b4876', shallow: '#2f6e8a', shore: '#7a92a0', foam: '#c4c6d0', glint: '#f8eac0' },
      cloud: { light: '#a7a0c4', middle: '#6f6ca0', shade: '#3a3c78' },
    },
  },
  woods: { palm: 0.6, acacia: 0.4 }, farms: { palm: 1 }, towns: { palm: 0.9, cypress: 0.1 },
  air: { mares: 0.5, fleece: 0.1, sheets: 0.15, heaps: 0.06, towers: 0.05, fog: 0, veil: 0.15, lights: 0 },
};
