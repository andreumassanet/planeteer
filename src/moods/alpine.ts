import type { Mood } from './mood.ts';

/** The high ranges: cream snow, cobalt shade, black-green firs under meadows cut like velvet. */
export const alpine: Mood = {
  name: 'alpine',
  ground: {
    grass: '#9cc25a', grassDeep: '#6fa551', dry: '#d3cd77', wood: '#24614e', woodDeep: '#14463f', rock: '#a8a6b8', rockPale: '#d2c8cf', high: '#b9b2c6',
    sand: '#ece3cc', town: '#d9a47c', snow: '#fffaee', scrub: '#8ea860', hedge: '#357053', lake: '#1f97b3',
    fields: ['#a9cc5f', '#7fb256', '#d9d675', '#93bd58', '#c3d169', '#e4c866'], fieldKind: [1, 0, 0, 0], snowline: 2350,
    soil: '#b0855f', flowers: ['#ffffff', '#f7cb3e', '#6f6fd6'], crops: ['meadow', 'meadow', 'wheat', 'meadow', 'meadow', 'wheat'], wild: ['meadow', 'heather'], edges: [0.2, 0.35, 0.25],
  },
  hours: {
    dawn: {
      sun: { tint: [1.2, 0.9, 0.8], shade: [0.4, 0.46, 0.84], disc: '#fff1d6' },
      sky: { top: '#3f74c4', middle: '#a9b7e0', low: '#ffd2c0', streak: '#ffbfb9' },
      haze: { near: '#8ba3d6', far: '#eec6cb', sun: '#ffdcc0', range: 7600 },
      sea: { deep: '#1f559c', middle: '#3f87b8', shallow: '#74bfc4', shore: '#d6e4d8', foam: '#fff6ea', glint: '#ffe8cc' },
      cloud: { light: '#fff0e2', middle: '#f9c3bd', shade: '#8f9cd6' },
    },
    midday: {
      sun: { tint: [1.16, 1.09, 0.97], shade: [0.4, 0.52, 0.82], disc: '#fffcec' },
      sky: { top: '#1454b8', middle: '#5ba3e2', low: '#d9ecee', streak: '#cfe6f4' },
      haze: { near: '#6d9fdc', far: '#c4dcea', sun: '#eef2e4', range: 9400 },
      sea: { deep: '#0b4796', middle: '#1a7fb6', shallow: '#46bdbd', shore: '#c0ead6', foam: '#fffdf2', glint: '#fffbe4' },
      cloud: { light: '#ffffff', middle: '#dfeaf6', shade: '#86a6e0' },
    },
    evening: {
      sun: { tint: [1.28, 0.84, 0.66], shade: [0.33, 0.35, 0.78], disc: '#fff0c8' },
      sky: { top: '#2844a6', middle: '#a486c8', low: '#ffbf95', streak: '#ff9f94' },
      haze: { near: '#7f7fc6', far: '#e9a3a6', sun: '#ffcb97', range: 8200 },
      sea: { deep: '#23408f', middle: '#4367ac', shallow: '#6fa0b8', shore: '#f0c4ae', foam: '#ffeede', glint: '#ffdca8' },
      cloud: { light: '#ffdcbc', middle: '#f79a93', shade: '#6d68b8' },
    },
    night: {
      sun: { tint: [0.44, 0.56, 0.92], shade: [0.13, 0.2, 0.5], disc: '#f7f6ea' },
      sky: { top: '#0a1d57', middle: '#1f4490', low: '#5d86bf', streak: '#3a64ab' },
      haze: { near: '#24488e', far: '#4c74b0', sun: '#8babcd', range: 8400 },
      sea: { deep: '#0a2259', middle: '#133f7d', shallow: '#246596', shore: '#5f95ab', foam: '#b9cfe6', glint: '#eef0dc' },
      cloud: { light: '#96b0dc', middle: '#5576b6', shade: '#23418a' },
    },
  },
  woods: { fir: 0.86, birch: 0.08, pine: 0.06 }, farms: { oak: 0.6, fir: 0.4 }, towns: { oak: 0.6, fir: 0.4 },
  air: { mares: 0.5, fleece: 0.3, sheets: 0.35, heaps: 0.5, towers: 0.35, fog: 0.95, veil: 0.1, lights: 0 },
};
