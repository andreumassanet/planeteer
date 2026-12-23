import type { Mood } from './mood.ts';

/** Central and eastern Europe: ribbons of wheat between dark forests, cornflower skies. */
export const heartland: Mood = {
  name: 'heartland',
  ground: {
    grass: '#a9b75c', grassDeep: '#84a052', dry: '#e6c765', wood: '#3a6b45', woodDeep: '#234f3f', rock: '#c0a383', rockPale: '#ebd9b8', high: '#cfc7ad',
    sand: '#f3dfab', town: '#e0a581', snow: '#fbf7ee', scrub: '#8f9c58', hedge: '#4c7145', lake: '#4c88ad',
    fields: ['#f0c653', '#f7d978', '#7fa04c', '#e2ac42', '#c4c45e', '#a8794c'], fieldKind: [0.8, 0.2, 0, 0], snowline: 2600,
    soil: '#a57a55', flowers: ['#e5452f', '#4f74dc', '#fff6e0'], crops: ['wheat', 'wheat', 'meadow', 'sunflower', 'meadow', 'plough'], wild: ['meadow', 'brush'], edges: [0.22, 0, 0.5],
  },
  hours: {
    dawn: {
      sun: { tint: [1.16, 0.95, 0.74], shade: [0.43, 0.49, 0.74], disc: '#fff3cf' },
      sky: { top: '#4c80c0', middle: '#c2c0cf', low: '#ffe0a0', streak: '#ffd3ab' },
      haze: { near: '#a6b6c4', far: '#f2d8b0', sun: '#ffe7a8', range: 5200 },
      sea: { deep: '#2f628f', middle: '#5389a5', shallow: '#86b5ac', shore: '#dfdcb6', foam: '#fff5dd', glint: '#ffecb8' },
      cloud: { light: '#fff2d2', middle: '#f3cfae', shade: '#9ba6c6' },
    },
    midday: {
      sun: { tint: [1.09, 1.03, 0.86], shade: [0.39, 0.5, 0.74], disc: '#fff9dd' },
      sky: { top: '#4289ce', middle: '#93c3e2', low: '#fdeec0', streak: '#e6eedd' },
      haze: { near: '#8fb6cf', far: '#ebe5c4', sun: '#fff0be', range: 7600 },
      sea: { deep: '#25598c', middle: '#3b7fa0', shallow: '#6bb0a5', shore: '#d3dfae', foam: '#fffaea', glint: '#fff6d0' },
      cloud: { light: '#fffcf2', middle: '#e9e4d8', shade: '#9cb1d6' },
    },
    evening: {
      sun: { tint: [1.24, 0.92, 0.55], shade: [0.41, 0.39, 0.64], disc: '#fff1b8' },
      sky: { top: '#3e5ca4', middle: '#d0949a', low: '#ffcf60', streak: '#ffc078' },
      haze: { near: '#a798a8', far: '#f0bf80', sun: '#ffdb74', range: 6200 },
      sea: { deep: '#34537f', middle: '#5e7f96', shallow: '#94a992', shore: '#ecce94', foam: '#fff2d2', glint: '#ffe28c' },
      cloud: { light: '#ffe6a6', middle: '#f0b07c', shade: '#8a7f9f' },
    },
    night: {
      sun: { tint: [0.42, 0.52, 0.76], shade: [0.16, 0.22, 0.42], disc: '#f6f0cf' },
      sky: { top: '#12294f', middle: '#2f5380', low: '#6c8aa0', streak: '#476a92' },
      haze: { near: '#2c4c72', far: '#5a7a95', sun: '#99a99f', range: 6200 },
      sea: { deep: '#10294e', middle: '#1e456b', shallow: '#33667f', shore: '#6b8d8e', foam: '#b4c5cf', glint: '#ece7c4' },
      cloud: { light: '#8fa3c0', middle: '#5a759d', shade: '#2c456e' },
    },
  },
  woods: { oak: 0.45, fir: 0.35, birch: 0.2 }, farms: { oak: 0.7, birch: 0.3 }, towns: { oak: 0.75, birch: 0.25 },
  air: { mares: 0.5, fleece: 0.45, sheets: 0.4, heaps: 0.7, towers: 0.4, fog: 0.35, veil: 0.1, lights: 0 },
};
