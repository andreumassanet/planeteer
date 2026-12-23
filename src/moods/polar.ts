import type { Mood } from './mood.ts';

/** The ice: blue in every fold, lilac in the distance, peach where the sun is, on ink water. */
export const polar: Mood = {
  name: 'polar',
  ground: {
    grass: '#bca892', grassDeep: '#9d9c9c', dry: '#cdbfa3', wood: '#5f7f7c', woodDeep: '#46686c', rock: '#7d80a0', rockPale: '#b9b4c9', high: '#e3dcec',
    sand: '#c9c3cc', town: '#d2795f', snow: '#f6f8ff', scrub: '#b98d78', hedge: '#6f8584', lake: '#58b4d8',
    fields: ['#b3b08f', '#c6bf9c', '#9fa58c', '#cdbfa3', '#8f9a88', '#d9cdb0'], fieldKind: [1, 0, 0, 0], snowline: 600,
    soil: '#8f8488', flowers: ['#ffffff', '#f4dc80', '#e08fb4'], crops: ['tussock', 'tussock', 'tussock', 'tussock', 'tussock', 'tussock'], wild: ['tussock', 'tussock'], edges: [0, 0.2, 0.1],
  },
  hours: {
    dawn: {
      sun: { tint: [1.1, 0.88, 0.86], shade: [0.5, 0.56, 0.86], disc: '#fff0e0' },
      sky: { top: '#7f9fdc', middle: '#d3bfe2', low: '#ffcdb8', streak: '#ffb7bd' },
      haze: { near: '#a9b1e0', far: '#efc3d0', sun: '#ffd4bc', range: 7000 },
      sea: { deep: '#1f3f78', middle: '#3f6ba0', shallow: '#74a9c8', shore: '#d9d9e8', foam: '#fff3ee', glint: '#ffdccb' },
      cloud: { light: '#ffeae2', middle: '#f3bdcb', shade: '#99a1dc' },
    },
    midday: {
      sun: { tint: [1.05, 0.99, 0.95], shade: [0.48, 0.64, 0.92], disc: '#fff8ee' },
      sky: { top: '#6fa9e0', middle: '#c3cbee', low: '#ffe1d0', streak: '#f1dcea' },
      haze: { near: '#a3bfe8', far: '#ddd6ec', sun: '#ffe6d6', range: 8800 },
      sea: { deep: '#122c5c', middle: '#1c4c80', shallow: '#3f91b8', shore: '#a9e0ea', foam: '#ffffff', glint: '#fff1e4' },
      cloud: { light: '#fffaf8', middle: '#e6dbee', shade: '#9fb3e6' },
    },
    evening: {
      sun: { tint: [1.16, 0.82, 0.78], shade: [0.44, 0.46, 0.86], disc: '#ffeed2' },
      sky: { top: '#4252b8', middle: '#b07cca', low: '#ffb591', streak: '#ff96a2' },
      haze: { near: '#9690d4', far: '#eda5b9', sun: '#ffc09c', range: 7600 },
      sea: { deep: '#1f2f6e', middle: '#454f9a', shallow: '#7a86bc', shore: '#f0b9c4', foam: '#ffe9e4', glint: '#ffc9a4' },
      cloud: { light: '#ffd6c4', middle: '#f590a4', shade: '#7f78cc' },
    },
    night: {
      sun: { tint: [0.42, 0.66, 0.78], shade: [0.17, 0.3, 0.54], disc: '#ecfaf0' },
      sky: { top: '#081b46', middle: '#165562', low: '#4aa492', streak: '#58d6a4' },
      haze: { near: '#205570', far: '#418a8e', sun: '#8fd0ba', range: 8000 },
      sea: { deep: '#081e42', middle: '#10405e', shallow: '#22707c', shore: '#6bb0ac', foam: '#c0e4dc', glint: '#d2fbe0' },
      cloud: { light: '#8fc9c4', middle: '#4a8a9c', shade: '#214c78' },
    },
  },
  woods: { fir: 0.7, birch: 0.3 }, farms: { birch: 1 }, towns: { fir: 1 },
  air: { mares: 0.35, fleece: 0.1, sheets: 0.35, heaps: 0.2, towers: 0, fog: 0.45, veil: 0.75, lights: 1 },
};
