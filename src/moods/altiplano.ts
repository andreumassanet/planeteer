import type { Mood } from './mood.ts';

/** The Andes and Tibet: air so thin the sky is nearly ultramarine, on rust, ochre and white. */
export const altiplano: Mood = {
  name: 'altiplano',
  ground: {
    grass: '#cda658', grassDeep: '#b07a4a', dry: '#e2b768', wood: '#6a7a48', woodDeep: '#475f46', rock: '#a5563c', rockPale: '#d99360', high: '#c08a78',
    sand: '#f3e2c4', town: '#cf8a64', snow: '#ffffff', scrub: '#b56a40', hedge: '#7a7248', lake: '#1260b4',
    fields: ['#d9b058', '#b5763f', '#9a9a50', '#ecca74', '#8f5a48', '#c4a850'], fieldKind: [1, 0, 0, 0], snowline: 2700,
    soil: '#a8664a', flowers: ['#f0c63c', '#e2583c', '#f3dbe6'], crops: ['wheat', 'plough', 'feather', 'wheat', 'plough', 'wheat'], wild: ['feather', 'brush'], edges: [0, 0.7, 0.2],
  },
  hours: {
    dawn: {
      sun: { tint: [1.2, 0.9, 0.74], shade: [0.38, 0.36, 0.74], disc: '#fff2d0' },
      sky: { top: '#20489c', middle: '#8f98d0', low: '#ffcfa8', streak: '#ff9f9c' },
      haze: { near: '#7f8cc8', far: '#ecb8b0', sun: '#ffd8a8', range: 9200 },
      sea: { deep: '#184c98', middle: '#3a80b4', shallow: '#74b8bc', shore: '#e4dcc0', foam: '#fff4e4', glint: '#ffe4bc' },
      cloud: { light: '#ffeed8', middle: '#fcb0a0', shade: '#7c80c8' },
    },
    midday: {
      sun: { tint: [1.12, 1.03, 0.9], shade: [0.28, 0.3, 0.7], disc: '#ffffff' },
      sky: { top: '#0a2478', middle: '#1f5cbc', low: '#b8dcec', streak: '#6fa4dc' },
      haze: { near: '#5c8ccc', far: '#b4d4e6', sun: '#e8ecdc', range: 11000 },
      sea: { deep: '#083c90', middle: '#1070b4', shallow: '#38b0c0', shore: '#c4e8d8', foam: '#ffffff', glint: '#fffce8' },
      cloud: { light: '#ffffff', middle: '#e4ecfa', shade: '#6c8cd4' },
    },
    evening: {
      sun: { tint: [1.3, 0.82, 0.56], shade: [0.32, 0.26, 0.66], disc: '#fff0b8' },
      sky: { top: '#16267c', middle: '#6c54a8', low: '#ffa868', streak: '#fc7468' },
      haze: { near: '#6c5cac', far: '#e08484', sun: '#ffb86c', range: 9600 },
      sea: { deep: '#1c3088', middle: '#4058a8', shallow: '#7c8cb4', shore: '#f8bc94', foam: '#ffe8d0', glint: '#ffcc84' },
      cloud: { light: '#ffcc94', middle: '#f4746c', shade: '#5c449c' },
    },
    night: {
      sun: { tint: [0.48, 0.6, 0.98], shade: [0.16, 0.17, 0.46], disc: '#ffffff' },
      sky: { top: '#060e44', middle: '#152c78', low: '#4c78b8', streak: '#2c4c9c' },
      haze: { near: '#223c84', far: '#4468a8', sun: '#8ca4cc', range: 9600 },
      sea: { deep: '#081c58', middle: '#103c80', shallow: '#20649c', shore: '#6090b0', foam: '#c0d0e8', glint: '#fafae8' },
      cloud: { light: '#94a8dc', middle: '#4c68b4', shade: '#1c2f7c' },
    },
  },
  woods: { eucalyptus: 0.5, pine: 0.3, fir: 0.2 }, farms: { eucalyptus: 1 }, towns: { eucalyptus: 0.8, pine: 0.2 },
  air: { mares: 0.55, fleece: 0.15, sheets: 0.25, heaps: 0.4, towers: 0.35, fog: 0.4, veil: 0, lights: 0 },
};
