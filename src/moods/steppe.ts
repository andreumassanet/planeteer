import type { Mood } from './mood.ts';

/** The grass ocean: straw and sage to a line, and above it nothing but sky. */
export const steppe: Mood = {
  name: 'steppe',
  ground: {
    grass: '#e6d58e', grassDeep: '#cec990', dry: '#f3e0a0', wood: '#6b8f66', woodDeep: '#4b7560', rock: '#c4a58c', rockPale: '#e6d3bb', high: '#ddd2c4',
    sand: '#f3e3b8', town: '#dcbb98', snow: '#fcf8ee', scrub: '#b4c09a', hedge: '#8c9a70', lake: '#5fa3c4',
    fields: ['#f0d983', '#d9c173', '#a9b684', '#f5e4a6', '#c4bb7c', '#b98f62'], fieldKind: [0.1, 0.8, 0, 0.1], snowline: 3700,
    soil: '#b08a60', flowers: ['#e63e38', '#fbd84c', '#9c82e0'], crops: ['wheat', 'wheat', 'meadow', 'wheat', 'meadow', 'plough'], wild: ['feather', 'brush'], edges: [0, 0, 0.6],
  },
  hours: {
    dawn: {
      sun: { tint: [1.12, 0.94, 0.8], shade: [0.48, 0.52, 0.78], disc: '#fff4d9' },
      sky: { top: '#6aa3dc', middle: '#c6d3e4', low: '#ffdcb8', streak: '#ffc9ba' },
      haze: { near: '#a9bcd8', far: '#f3d6c2', sun: '#ffe4b8', range: 7600 },
      sea: { deep: '#3f77a8', middle: '#66a0bd', shallow: '#9cc9c2', shore: '#e6e2c4', foam: '#fff6e6', glint: '#ffeec6' },
      cloud: { light: '#fff3e0', middle: '#f8cfbb', shade: '#9fb0da' },
    },
    midday: {
      sun: { tint: [1.06, 1.02, 0.9], shade: [0.44, 0.55, 0.78], disc: '#fffbe6' },
      sky: { top: '#2f86dc', middle: '#86c8f0', low: '#eff4dc', streak: '#e2f1f0' },
      haze: { near: '#a0c9dc', far: '#e4ead2', sun: '#fbf3d0', range: 9600 },
      sea: { deep: '#2f74a8', middle: '#4e9fbe', shallow: '#86c9bf', shore: '#dde9c4', foam: '#fffcf0', glint: '#fffadc' },
      cloud: { light: '#ffffff', middle: '#e9eef0', shade: '#8fbce6' },
    },
    evening: {
      sun: { tint: [1.2, 0.9, 0.64], shade: [0.45, 0.42, 0.74], disc: '#fff3c0' },
      sky: { top: '#3a64c4', middle: '#b88ccc', low: '#ffcf9a', streak: '#ff9fa0' },
      haze: { near: '#ab9fc9', far: '#f3b9a2', sun: '#ffd898', range: 8200 },
      sea: { deep: '#41639c', middle: '#6e8db4', shallow: '#a3b7b4', shore: '#f3d3aa', foam: '#fff2dc', glint: '#ffe4a4' },
      cloud: { light: '#ffe3b8', middle: '#ff9f90', shade: '#8486c4' },
    },
    night: {
      sun: { tint: [0.46, 0.56, 0.84], shade: [0.2, 0.25, 0.48], disc: '#f8f5e0' },
      sky: { top: '#0e2560', middle: '#2c559c', low: '#7ba0c6', streak: '#4a78b4' },
      haze: { near: '#34588f', far: '#6187b2', sun: '#9fb8c4', range: 8200 },
      sea: { deep: '#122c60', middle: '#234f82', shallow: '#3d7596', shore: '#7c9fa8', foam: '#bfd0dc', glint: '#f0efd6' },
      cloud: { light: '#9ab2d8', middle: '#6282b8', shade: '#305090' },
    },
  },
  woods: { birch: 0.5, pine: 0.3, oak: 0.2 }, farms: { birch: 0.6, oak: 0.4 }, towns: { oak: 0.6, birch: 0.4 },
  air: { mares: 1, fleece: 0.3, sheets: 0.2, heaps: 0.45, towers: 0.25, fog: 0.15, veil: 0.05, lights: 0 },
};
