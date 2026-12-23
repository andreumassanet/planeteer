import type { Mood } from './mood.ts';

/** The warm islands: water no one believes, white sand, and a coral evening. */
export const lagoon: Mood = {
  name: 'lagoon',
  ground: {
    grass: '#94c65c', grassDeep: '#5fae5c', dry: '#d9d077', wood: '#2f9a5f', woodDeep: '#157554', rock: '#a08a7c', rockPale: '#dcc8a8', high: '#a4bd84',
    sand: '#fff4d6', town: '#ffc4a4', snow: '#fffaf0', scrub: '#83b85c', hedge: '#3a8a58', lake: '#1fc0c4',
    fields: ['#a4d060', '#c4d668', '#74ba5c', '#ecdc84', '#5caa5c', '#e08c68'], fieldKind: [0.8, 0.2, 0, 0], snowline: 2300,
    soil: '#d8926a', flowers: ['#ff6f61', '#ffd640', '#ffffff'], crops: ['maize', 'meadow', 'maize', 'wheat', 'tea', 'plough'], wild: ['meadow', 'fern'], edges: [0.35, 0.05, 0.35],
  },
  hours: {
    dawn: {
      sun: { tint: [1.12, 0.95, 0.82], shade: [0.44, 0.5, 0.82], disc: '#fff4d8' },
      sky: { top: '#58a8e0', middle: '#c4d0ec', low: '#ffd8c0', streak: '#ffb8c0' },
      haze: { near: '#a0c0e4', far: '#fccfc4', sun: '#ffe4c0', range: 7000 },
      sea: { deep: '#1c78b8', middle: '#38b0cc', shallow: '#78dcd0', shore: '#e0f4dc', foam: '#fff8ec', glint: '#ffecc8' },
      cloud: { light: '#fff2e2', middle: '#ffc4c0', shade: '#a0a8e0' },
    },
    midday: {
      sun: { tint: [1.08, 1.03, 0.92], shade: [0.36, 0.54, 0.84], disc: '#fffdec' },
      sky: { top: '#1a88e4', middle: '#62ccf2', low: '#e2f8ea', streak: '#d4f4f2' },
      haze: { near: '#7cd0ea', far: '#d2f0ea', sun: '#f8f6dc', range: 8400 },
      sea: { deep: '#0468b8', middle: '#00a4cc', shallow: '#22dcd0', shore: '#b4fce0', foam: '#ffffff', glint: '#fffce0' },
      cloud: { light: '#ffffff', middle: '#e4f6f6', shade: '#8cc4ee' },
    },
    evening: {
      sun: { tint: [1.24, 0.86, 0.72], shade: [0.46, 0.38, 0.78], disc: '#fff4d0' },
      sky: { top: '#4058c8', middle: '#dc78b8', low: '#ffc09c', streak: '#ff8c94' },
      haze: { near: '#c090c8', far: '#ff9ca0', sun: '#ffd09c', range: 7000 },
      sea: { deep: '#3464b8', middle: '#4ca0c8', shallow: '#74d0c8', shore: '#ffd4c0', foam: '#fff0e4', glint: '#ffdca8' },
      cloud: { light: '#ffd8c4', middle: '#ff8c98', shade: '#9478c8' },
    },
    night: {
      sun: { tint: [0.44, 0.6, 0.9], shade: [0.16, 0.24, 0.52], disc: '#fcfbe4' },
      sky: { top: '#0a2468', middle: '#1c60a4', low: '#64b0c8', streak: '#3888bc' },
      haze: { near: '#205c98', far: '#4490b4', sun: '#8cc4cc', range: 7200 },
      sea: { deep: '#062a70', middle: '#085c98', shallow: '#1494a8', shore: '#6cd0c4', foam: '#c4ece8', glint: '#f4f8d8' },
      cloud: { light: '#94bce0', middle: '#5084c0', shade: '#244c98' },
    },
  },
  woods: { palm: 0.6, jungle: 0.4 }, farms: { palm: 1 }, towns: { palm: 1 },
  air: { mares: 0.45, fleece: 0.2, sheets: 0.28, heaps: 0.8, towers: 0.35, fog: 0.05, veil: 0, lights: 0 },
};
