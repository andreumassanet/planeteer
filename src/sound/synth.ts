/** Small signal tools for baking samples. Loops are filtered twice round, so they join without a seam. */
export const RATE = 32000;
export type Wave = Float32Array<ArrayBuffer>;
/** A sample as it is baked: its channels. */
export type Take = Wave[];
export type Random = () => number;
export const TAU = Math.PI * 2;
export const hertz = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);
export const clamp = (v: number, a = 0, b = 1): number => Math.min(b, Math.max(a, v));
export const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
export const seconds = (s: number): Wave => new Float32Array(Math.round(s * RATE));
export function seeded(seed: number): Random {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const white = (n: number, rnd: Random): Wave => new Float32Array(n).map(() => rnd() * 2 - 1);
/** Noise that falls 3 dB an octave, periodic over its length. */
export function pink(n: number, rnd: Random): Wave {
  const x = white(n, rnd), y = new Float32Array(n);
  let a = 0, b = 0, c = 0;
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < n; i++) {
      a = 0.99765 * a + x[i] * 0.099; b = 0.963 * b + x[i] * 0.2965; c = 0.57 * c + x[i] * 1.0527;
      y[i] = (a + b + c + x[i] * 0.1848) * 0.2;
    }
  }
  return y;
}
/** A two-pole filter whose corner may move with the sample index. Unity at the peak for `band`. */
export function filter(x: Wave, kind: 'low' | 'band' | 'high', corner: number | ((i: number) => number), q = 0.7, loop = false): Wave {
  const y = new Float32Array(x.length), k = 1 / q;
  let s1 = 0, s2 = 0, g = 0;
  for (let pass = loop ? 0 : 1; pass < 2; pass++) {
    for (let i = 0; i < x.length; i++) {
      if (i % 16 === 0) g = Math.tan(Math.PI * Math.min(0.45, (typeof corner === 'number' ? corner : corner(i)) / RATE));
      const high = (x[i] - (g + k) * s1 - s2) / (1 + g * (g + k)), band = g * high + s1, low = g * band + s2;
      s1 = g * high + band; s2 = g * band + low;
      y[i] = kind === 'low' ? low : kind === 'band' ? band * k : high;
    }
  }
  return y;
}
/** Adds a sine of moving pitch and gain, both read at 0 to 1 of its length; `wrap` carries its tail round to the start of a loop. */
export function chirp(y: Wave, at: number, length: number, pitch: (t: number) => number, gain: (t: number) => number, wrap = false): void {
  const start = Math.round(at * RATE), n = Math.min(Math.round(length * RATE), wrap ? Infinity : y.length - start);
  for (let i = 0, phase = 0; i < n; i++) {
    phase += (TAU * pitch(i / n)) / RATE;
    y[(start + i) % y.length] += Math.sin(phase) * gain(i / n);
  }
}
/** Adds a steady sine by rotation, which costs two products a sample. */
export function sine(y: Wave, frequency: number, amplitude: number, phase: number, decay = 0): void {
  const w = (TAU * frequency) / RATE, fade = decay ? Math.exp(-1 / (decay * RATE)) : 1, k = 2 * Math.cos(w) * fade, f2 = fade * fade;
  let a = amplitude * Math.sin(phase), b = (amplitude * Math.sin(phase - w)) / fade;
  for (let i = 0; i < y.length; i++) {
    y[i] += a;
    const next = k * a - f2 * b;
    b = a; a = next;
  }
}
/** A hump that rises over the first `rise` of its span and falls over the rest. */
export const hump = (rise: number, power = 2) => (t: number): number =>
  t < rise ? Math.sin((t / rise) * (Math.PI / 2)) ** 2 : ((1 + Math.cos(((t - rise) / (1 - rise)) * Math.PI)) / 2) ** power;
/** Removes the offset and sets the loudness: a loop to an RMS, a one-shot to a peak. */
export function finish(channels: Wave[], loop: boolean, level: number): Take {
  let sum = 0, peak = 0;
  for (const y of channels) {
    if (loop) {
      const mean = y.reduce((a, v) => a + v, 0) / y.length;
      for (let i = 0; i < y.length; i++) y[i] -= mean;
    } else {
      const tail = Math.min(y.length >> 2, RATE / 5);
      for (let i = 0; i < tail; i++) y[y.length - 1 - i] *= Math.sin((i / tail) * (Math.PI / 2)) ** 2;
      for (let i = 0; i < 48; i++) y[i] *= i / 48;
    }
    for (const v of y) { sum += v * v; peak = Math.max(peak, Math.abs(v)); }
  }
  const gain = level / (loop ? Math.sqrt(sum / (channels.length * channels[0].length)) : peak);
  for (const y of channels) for (let i = 0; i < y.length; i++) y[i] *= gain;
  return channels;
}
