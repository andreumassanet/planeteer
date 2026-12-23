import type { Mood } from './mood.ts';

/** South China and the Red River: ink-washed hills one behind another, jade water, gold paddies. */
export const jade: Mood = {
  name: 'jade',
  ground: {
    grass: '#9dba84', grassDeep: '#74a07c', dry: '#d6c37c', wood: '#5c8c78', woodDeep: '#38696a', rock: '#6f8a88', rockPale: '#b4c0ae', high: '#a3b5a6',
    sand: '#e9ddb8', town: '#b9a594', snow: '#f7f6ec', scrub: '#83a37c', hedge: '#4a7a68', lake: '#7fb8a8',
    fields: ['#e6c052', '#c6c45c', '#8fbc74', '#f0d272', '#6fa86c', '#d9a748'], fieldKind: [0.1, 0, 0.9, 0], snowline: 3000,
    soil: '#a07a58', flowers: ['#f58aa4', '#ffe27a', '#ffffff'], crops: ['rice', 'rice', 'rice', 'rice', 'tea', 'rice'], wild: ['meadow', 'fern'], edges: [0.2, 0.05, 0.4],
  },
  hours: {
    dawn: {
      sun: { tint: [1.08, 0.97, 0.84], shade: [0.44, 0.52, 0.64], disc: '#ffe9c4' },
      sky: { top: '#7f9fa4', middle: '#cfd2c0', low: '#fbe2b8', streak: '#f0cbb0' },
      haze: { near: '#a4b9b4', far: '#ecdcc0', sun: '#fce6b8', range: 3900 },
      sea: { deep: '#3f6f7c', middle: '#669a94', shallow: '#98c0a8', shore: '#dcdfc0', foam: '#fbf6e2', glint: '#ffecc0' },
      cloud: { light: '#fbf0da', middle: '#e3d0ba', shade: '#98abb0' },
    },
    midday: {
      sun: { tint: [1.03, 1.02, 0.9], shade: [0.42, 0.55, 0.62], disc: '#fffbe6' },
      sky: { top: '#7c9f98', middle: '#bdd0bd', low: '#f1ecd2', streak: '#e3e6d0' },
      haze: { near: '#9cbcb0', far: '#e3e6d0', sun: '#f5efd2', range: 4200 },
      sea: { deep: '#2f6a70', middle: '#4c948a', shallow: '#84c0a0', shore: '#d3e4c0', foam: '#fcfaec', glint: '#fffadc' },
      cloud: { light: '#fbfaee', middle: '#dbe0d0', shade: '#94aaa8' },
    },
    evening: {
      sun: { tint: [1.14, 0.91, 0.66], shade: [0.42, 0.42, 0.58], disc: '#ffdc94' },
      sky: { top: '#4a6284', middle: '#bf9494', low: '#fbd08c', streak: '#ec9c74' },
      haze: { near: '#9c9c9c', far: '#ebbd90', sun: '#fcd890', range: 4300 },
      sea: { deep: '#3f5c70', middle: '#6c8884', shallow: '#a4b494', shore: '#ecd0a0', foam: '#fbf0d4', glint: '#ffdf98' },
      cloud: { light: '#fce4b4', middle: '#e0a884', shade: '#827f90' },
    },
    night: {
      sun: { tint: [0.44, 0.58, 0.7], shade: [0.18, 0.27, 0.38], disc: '#f6f4dc' },
      sky: { top: '#16324a', middle: '#3a6474', low: '#8caaa0', streak: '#587f88' },
      haze: { near: '#3a6070', far: '#6c908e', sun: '#a8bca4', range: 4600 },
      sea: { deep: '#123248', middle: '#23546a', shallow: '#3f7c7c', shore: '#7ca294', foam: '#bfd0c6', glint: '#f0f2d0' },
      cloud: { light: '#a0b8b4', middle: '#688890', shade: '#365668' },
    },
  },
  woods: { bamboo: 0.4, pine: 0.35, oak: 0.25 }, farms: { bamboo: 0.8, palm: 0.2 }, towns: { bamboo: 0.4, oak: 0.35, blossom: 0.25 },
  air: { mares: 0.25, fleece: 0.5, sheets: 0.5, heaps: 0.55, towers: 0.3, fog: 1, veil: 0.15, lights: 0 },
};
