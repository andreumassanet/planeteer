import type { Mood } from './mood.ts';

/** India: marigold fields in a haze of rose dust, and evenings the colour of silk. */
export const saffron: Mood = {
  name: 'saffron',
  ground: {
    grass: '#c0b858', grassDeep: '#8fa650', dry: '#ecb85c', wood: '#4f8a50', woodDeep: '#2c6a4c', rock: '#cf7a62', rockPale: '#f2b48c', high: '#d99c84',
    sand: '#fbd39c', town: '#f0a09a', snow: '#fff5ec', scrub: '#aca252', hedge: '#4f7a48', lake: '#4a9ca4',
    fields: ['#ffb02e', '#8fb050', '#f4cc4c', '#e87f3c', '#64994c', '#d9608a'], fieldKind: [0.75, 0, 0.25, 0], snowline: 2900,
  },
  hours: {
    dawn: {
      sun: { tint: [1.16, 0.92, 0.78], shade: [0.54, 0.42, 0.7], disc: '#fff0c4' },
      sky: { top: '#8aa0cc', middle: '#f0c0c0', low: '#ffd49c', streak: '#ffb0a8' },
      haze: { near: '#cfaac0', far: '#fbc8b0', sun: '#ffe09c', range: 4800 },
      sea: { deep: '#3c6a98', middle: '#6a9cac', shallow: '#a4c8b4', shore: '#f0dcb8', foam: '#fff2e0', glint: '#ffe4b0' },
      cloud: { light: '#ffecd0', middle: '#fcb8ac', shade: '#b494c4' },
    },
    midday: {
      sun: { tint: [1.12, 1.0, 0.82], shade: [0.52, 0.4, 0.66], disc: '#fff8d8' },
      sky: { top: '#5c94cc', middle: '#e6c8c4', low: '#ffdfa8', streak: '#fbd8c4' },
      haze: { near: '#dcb4b8', far: '#fcd4b4', sun: '#ffe8b0', range: 6000 },
      sea: { deep: '#1c5c90', middle: '#3490a4', shallow: '#74c2a8', shore: '#eee2b0', foam: '#fff9e8', glint: '#fff2c0' },
      cloud: { light: '#fff8ea', middle: '#fcd6c4', shade: '#c09cc0' },
    },
    evening: {
      sun: { tint: [1.28, 0.78, 0.56], shade: [0.52, 0.26, 0.6], disc: '#fff09c' },
      sky: { top: '#6a3f98', middle: '#e0508c', low: '#ffb040', streak: '#ff7470' },
      haze: { near: '#b05c9c', far: '#f87c78', sun: '#ffbc4c', range: 5400 },
      sea: { deep: '#48408c', middle: '#8c5c9c', shallow: '#c88c9c', shore: '#ffbc80', foam: '#ffe6c8', glint: '#ffcc58' },
      cloud: { light: '#ffc468', middle: '#f45c84', shade: '#843c90' },
    },
    night: {
      sun: { tint: [0.56, 0.5, 0.82], shade: [0.26, 0.19, 0.48], disc: '#fff2cc' },
      sky: { top: '#1c1f5c', middle: '#4c4488', low: '#a88cac', streak: '#7c60a0' },
      haze: { near: '#544a88', far: '#8c7aa4', sun: '#c8a8a8', range: 5400 },
      sea: { deep: '#18265c', middle: '#2c4880', shallow: '#4c7090', shore: '#948fa4', foam: '#d0c4d0', glint: '#fce6b8' },
      cloud: { light: '#b8a4cc', middle: '#7c6cac', shade: '#443c84' },
    },
  },
  woods: { jungle: 0.5, acacia: 0.3, palm: 0.2 }, farms: { palm: 0.5, acacia: 0.5 }, towns: { palm: 0.6, jungle: 0.4 },
  clouds: 0.45,
};
