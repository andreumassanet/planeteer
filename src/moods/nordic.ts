import type { Mood } from './mood.ts';

/** Norway, Iceland, Patagonia: slate and moss, water of cold teal, a low pink light all day. */
export const nordic: Mood = {
  name: 'nordic',
  ground: {
    grass: '#93a05a', grassDeep: '#6f8751', dry: '#c0a868', wood: '#34635c', woodDeep: '#224a4d', rock: '#6f7c8e', rockPale: '#a7aeb6', high: '#b9bcc4',
    sand: '#cfc6b8', town: '#c2705a', snow: '#f9f1ee', scrub: '#8a8450', hedge: '#3a5f55', lake: '#2f7f8f',
    fields: ['#a9b465', '#84995a', '#cbb873', '#93a05a', '#6f8b57', '#d6c98c'], fieldKind: [1, 0, 0, 0], snowline: 1450,
    soil: '#8d7a68', flowers: ['#8f74dc', '#ffffff', '#f5d54e'], crops: ['meadow', 'meadow', 'wheat', 'meadow', 'meadow', 'wheat'], wild: ['meadow', 'heather'], edges: [0.05, 0.45, 0.25],
  },
  hours: {
    dawn: {
      sun: { tint: [1.14, 0.9, 0.86], shade: [0.42, 0.48, 0.72], disc: '#fff0e0' },
      sky: { top: '#54789a', middle: '#b7b9cc', low: '#f9cfc4', streak: '#f3b3b0' },
      haze: { near: '#8fa0b8', far: '#e2bfc4', sun: '#fbd6c6', range: 7000 },
      sea: { deep: '#1f5570', middle: '#3f7c8d', shallow: '#74a9a8', shore: '#cfd3cb', foam: '#faf0ea', glint: '#ffdfd0' },
      cloud: { light: '#fbe6df', middle: '#e8b8b8', shade: '#8290b4' },
    },
    midday: {
      sun: { tint: [1.09, 0.99, 0.92], shade: [0.38, 0.49, 0.68], disc: '#fff6ea' },
      sky: { top: '#41718e', middle: '#8fb3ba', low: '#f3d9cd', streak: '#d9d8d6' },
      haze: { near: '#7f9fae', far: '#dccfcb', sun: '#f8dfd0', range: 8000 },
      sea: { deep: '#0c4657', middle: '#1c6a75', shallow: '#4c9a93', shore: '#b3cfbf', foam: '#f7f4ee', glint: '#ffeee0' },
      cloud: { light: '#f4efec', middle: '#cfcfd4', shade: '#7489a3' },
    },
    evening: {
      sun: { tint: [1.2, 0.83, 0.74], shade: [0.36, 0.39, 0.67], disc: '#ffeed4' },
      sky: { top: '#2a4680', middle: '#9674ae', low: '#ffb99a', streak: '#f48f8c' },
      haze: { near: '#7c83a8', far: '#dd9c9c', sun: '#ffc3a0', range: 7200 },
      sea: { deep: '#1d4566', middle: '#3f6983', shallow: '#74949d', shore: '#dcb8ac', foam: '#fbe8de', glint: '#ffcfaa' },
      cloud: { light: '#ffd3bd', middle: '#e58d8c', shade: '#666c98' },
    },
    night: {
      sun: { tint: [0.4, 0.58, 0.74], shade: [0.15, 0.24, 0.42], disc: '#eef3ea' },
      sky: { top: '#081f3e', middle: '#1a4a60', low: '#43837f', streak: '#3f8f86' },
      haze: { near: '#1e465e', far: '#38707a', sun: '#83aba6', range: 7200 },
      sea: { deep: '#0a2942', middle: '#14475c', shallow: '#2a6b74', shore: '#5f9090', foam: '#aecbcb', glint: '#dff0dc' },
      cloud: { light: '#83a9ae', middle: '#4d7688', shade: '#244762' },
    },
  },
  woods: { fir: 0.6, birch: 0.3, pine: 0.1 }, farms: { birch: 0.8, fir: 0.2 }, towns: { birch: 0.7, fir: 0.3 },
  air: { mares: 0.5, fleece: 0.25, sheets: 0.5, heaps: 0.45, towers: 0.1, fog: 0.6, veil: 0.5, lights: 0.8 },
};
