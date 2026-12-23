import type { Mood } from './mood.ts';

/** The American southwest, Australia, Namibia: vermilion rock cut out against cobalt. */
export const redrock: Mood = {
  name: 'redrock',
  ground: {
    grass: '#c9a068', grassDeep: '#a89765', dry: '#e08d57', wood: '#5f7a50', woodDeep: '#436449', rock: '#cf4f30', rockPale: '#f08e58', high: '#e8744a',
    sand: '#ec9c68', town: '#f0c69c', snow: '#fff4e6', scrub: '#a99f6c', hedge: '#6f7c50', lake: '#2b8fa8',
    fields: ['#8aa04e', '#b9a552', '#6f9150', '#e0b565', '#a4b05a', '#cf7f4a'], fieldKind: [0, 0.35, 0, 0.65], snowline: 3500,
    soil: '#c4683f', flowers: ['#fbc930', '#f0663c', '#f7a4c4'], crops: ['meadow', 'wheat', 'maize', 'wheat', 'meadow', 'plough'], wild: ['feather', 'brush'], edges: [0, 0.1, 0.6],
  },
  hours: {
    dawn: {
      sun: { tint: [1.18, 0.88, 0.76], shade: [0.5, 0.37, 0.7], disc: '#ffefd0' },
      sky: { top: '#4a78c4', middle: '#c9a9c9', low: '#ffc59c', streak: '#ff9f98' },
      haze: { near: '#ac97c4', far: '#f8b09c', sun: '#ffcf9c', range: 7600 },
      sea: { deep: '#28559c', middle: '#4c86b0', shallow: '#80bab4', shore: '#eed0ac', foam: '#fff0de', glint: '#ffe0b4' },
      cloud: { light: '#ffe6cb', middle: '#fba694', shade: '#9a83bf' },
    },
    midday: {
      sun: { tint: [1.12, 1.0, 0.86], shade: [0.46, 0.33, 0.62], disc: '#fff8e0' },
      sky: { top: '#0f49a8', middle: '#4a94d8', low: '#ffdfc0', streak: '#c0dcec' },
      haze: { near: '#a9a5cc', far: '#f8cfb0', sun: '#ffe6c0', range: 9000 },
      sea: { deep: '#0c4896', middle: '#1880b4', shallow: '#40bdb4', shore: '#e2dcb0', foam: '#fff8ea', glint: '#fff2cc' },
      cloud: { light: '#fffaf2', middle: '#fcdcc6', shade: '#a392c6' },
    },
    evening: {
      sun: { tint: [1.28, 0.78, 0.52], shade: [0.46, 0.26, 0.58], disc: '#ffedb0' },
      sky: { top: '#2c3796', middle: '#d0688a', low: '#ffa45c', streak: '#ff7a5a' },
      haze: { near: '#a0609c', far: '#f87f60', sun: '#ffb45c', range: 7400 },
      sea: { deep: '#2b3b88', middle: '#5b63a4', shallow: '#9590a8', shore: '#fbb088', foam: '#ffe4c8', glint: '#ffc870' },
      cloud: { light: '#ffc98a', middle: '#f8705a', shade: '#7c4a94' },
    },
    night: {
      sun: { tint: [0.47, 0.52, 0.9], shade: [0.23, 0.17, 0.46], disc: '#fcf2d6' },
      sky: { top: '#0f1c58', middle: '#30458c', low: '#8279a8', streak: '#5a5ca0' },
      haze: { near: '#40437f', far: '#6d6a9c', sun: '#b09aac', range: 7600 },
      sea: { deep: '#0e215a', middle: '#1a427c', shallow: '#2f6a90', shore: '#7a869c', foam: '#c0c2d4', glint: '#f6e6c8' },
      cloud: { light: '#9f9ccc', middle: '#6664a8', shade: '#343680' },
    },
  },
  woods: { pine: 0.6, acacia: 0.2, eucalyptus: 0.2 }, farms: { eucalyptus: 0.7, cactus: 0.3 }, towns: { palm: 0.5, cactus: 0.2, eucalyptus: 0.3 },
  air: { mares: 0.75, fleece: 0.3, sheets: 0.25, heaps: 0.35, towers: 0.35, fog: 0.05, veil: 0, lights: 0 },
};
