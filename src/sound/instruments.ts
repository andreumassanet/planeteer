/** Samples of the band: one take every few semitones, played at the nearest one's rate. */
import { RATE, TAU, filter, finish, hertz, seconds, seeded, sine, white, type Random, type Take, type Wave } from './synth.ts';

export type Voice = 'piano' | 'mallet' | 'pad' | 'horn' | 'accordion';
export const RANGE: Record<Voice, { low: number; high: number; step: number }> = {
  piano: { low: 36, high: 92, step: 4 }, mallet: { low: 55, high: 95, step: 5 }, pad: { low: 36, high: 78, step: 6 },
  horn: { low: 54, high: 84, step: 5 }, accordion: { low: 50, high: 86, step: 6 },
};

/** Piano with felt under the hammers: few partials, a slow bloom, two strings that beat. */
function piano(midi: number, rnd: Random): Take {
  const f = hertz(midi), y = seconds(midi < 60 ? 6.5 : 4.5), sustain = 2.4 * 2 ** ((60 - midi) / 22);
  for (let h = 1; h <= 14; h++) {
    const partial = h * f * Math.sqrt(1 + 0.0003 * h * h);
    if (partial > 5200) break;
    const gain = (0.25 + Math.abs(Math.sin((Math.PI * h) / 7.3))) * Math.exp(-0.52 * (h - 1) - partial / 2600), phase = rnd() * TAU;
    sine(y, partial, gain * 0.62, phase, sustain / (1 + 0.3 * (h - 1)));
    sine(y, partial + 0.25 + rnd() * 0.3, gain * 0.38, phase, (sustain * 1.7) / (1 + 0.3 * (h - 1)));
  }
  const thud = filter(white(RATE * 0.12, rnd), 'low', 260, 0.7);
  for (let i = 0; i < y.length; i++) {
    const t = i / RATE;
    y[i] *= t < 0.009 ? Math.sin((t / 0.009) * (Math.PI / 2)) ** 2 : 1;
    if (i < thud.length) y[i] += thud[i] * 0.35 * Math.min(1, t / 0.004) * Math.exp(-t / 0.018);
  }
  return finish([y], false, 0.5);
}
/** A rosewood bar under a yarn mallet. */
function mallet(midi: number): Take {
  const f = hertz(midi), y = seconds(2.6), sustain = 0.75 * 2 ** ((67 - midi) / 24);
  for (const [ratio, gain, decay] of [[1, 1, 1], [3.95, 0.1, 0.22], [9.1, 0.02, 0.1]]) {
    if (f * ratio < 9000) sine(y, f * ratio, gain, 0, sustain * decay);
  }
  for (let i = 0; i < 160; i++) y[i] *= Math.sin((i / 160) * (Math.PI / 2)) ** 2;
  return finish([y], false, 0.5);
}
/** A loop of many close sines a harmonic, every one a whole number of turns long. */
function choir(midi: number, rnd: Random, partials: (h: number) => number, players: (h: number) => number[], length = 4): Take {
  const f = hertz(midi), sides: Wave[] = [seconds(length), seconds(length)];
  for (let h = 1; h * f < 5000 && h <= 16; h++) {
    const gain = partials(h) * Math.exp((-h * f) / 3500);
    if (gain < 0.002) continue;
    for (const y of sides) for (const cents of players(h)) sine(y, Math.round(h * f * 2 ** (cents / 1200) * length) / length, gain, rnd() * TAU);
  }
  return finish(sides, true, 0.2);
}
const pad = (midi: number, rnd: Random): Take =>
  choir(midi, rnd, h => h ** -1.5 * (h % 2 ? 1 : 0.7), () => Array.from({ length: 5 }, () => (rnd() + rnd() - 1) * 22), 5);
const HORN = [0, 0.8, 1, 0.62, 0.34, 0.17, 0.08, 0.04];
const horn = (midi: number, rnd: Random): Take => choir(midi, rnd, h => HORN[h] ?? 0, () => [(rnd() - 0.5) * 5, (rnd() - 0.5) * 5]);
const accordion = (midi: number, rnd: Random): Take => choir(midi, rnd, h => h ** -1.25 * (h % 2 ? 1 : 0.6), () => [0, 7]);
/** The room: sparse at first, then a dense tail whose highs die sooner than its lows. */
export function room(rate: number): Take {
  const rnd = seeded(77), n = Math.round(2.4 * rate);
  return [0, 1].map(() => {
    const y: Wave = new Float32Array(n);
    let low = 0, rumble = 0;
    for (let i = Math.round(0.016 * rate); i < n; i++) {
      const t = i / rate - 0.016, damp = 0.1 + 0.5 * Math.exp(-t / 0.35);
      low += ((rnd() * 2 - 1) - low) * damp;
      rumble += (low - rumble) * 0.02;
      y[i] = ((low - rumble) / Math.sqrt(damp)) * Math.min(1, t / 0.03) * Math.exp(-t / 0.55) * (1 - t / 2.4);
    }
    return y;
  });
}
export function instruments(): Record<string, Take> {
  const make: Record<Voice, (midi: number, rnd: Random) => Take> = { piano, mallet, pad, horn, accordion }, takes: Record<string, Take> = {};
  for (const voice of Object.keys(RANGE) as Voice[]) {
    const { low, high, step } = RANGE[voice];
    for (let midi = low; midi <= high; midi += step) takes[voice + midi] = make[voice](midi, seeded(midi * 7 + voice.length));
  }
  return takes;
}
