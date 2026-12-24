/** Samples of the plane and of the world. Every function draws from its own seed. */
import { RATE, TAU, chirp, filter, finish, hump, mix, pink, seconds, seeded, white, type Random, type Take, type Wave } from './synth.ts';

/** One engine cycle (two turns, nine firings) at the pitch the loops are baked at. */
const CYCLE = RATE / 10, CYCLES = 64;
/** The nine cylinders of a radial, each a little early or late, strong or weak. */
function engine(rnd: Random): Take {
  const cylinders = Array.from({ length: 9 }, () => ({ late: (rnd() - 0.5) * 0.16, force: 0.78 + rnd() * 0.44, side: rnd() }));
  const side = (left: boolean): Wave => {
    const n = CYCLE * CYCLES, pulses = new Float32Array(n), breath = new Float32Array(n), air = white(n, rnd);
    for (let cycle = 0; cycle < CYCLES; cycle++) {
      cylinders.forEach((c, k) => {
        const start = Math.round((cycle + (k + c.late + (rnd() - 0.5) * 0.05) / 9) * CYCLE) + n;
        const force = c.force * (0.88 + rnd() * 0.24) * mix(0.7, 1.15, left ? c.side : 1 - c.side), tau = 44 + rnd() * 10;
        for (let i = 0; i < tau * 12; i++) {
          const x = i / tau, j = (start + i) % n;
          pulses[j] += force * x * Math.exp(1 - x);
          breath[j] += force * air[j] * (x / 3) * Math.exp(1 - x / 3);
        }
      });
    }
    const chuff = filter(breath, 'band', 420, 0.6, true);
    return pulses.map((v, i) => v + chuff[i] * 1.3);
  };
  return finish([side(true), side(false)], true, 0.2);
}
/** Two blades passing: air that swells four times a cycle, over a soft beat. */
function propeller(rnd: Random): Take {
  const side = (shift: number): Wave => {
    const n = CYCLE * CYCLES, air = filter(pink(n, rnd), 'band', 330, 0.5, true);
    return air.map((v, i) => {
      const turn = (i / CYCLE) * 4 + shift, beat = 0.5 + 0.5 * Math.cos(TAU * turn), blade = 1 + 0.1 * Math.cos(Math.PI * Math.floor(turn));
      return v * (0.25 + beat ** 3 * 1.5) * blade + (Math.sin(TAU * turn) + 0.3 * Math.sin(TAU * turn * 2)) * 0.07;
    });
  };
  return finish([side(0), side(0.07)], true, 0.2);
}
const air = (rnd: Random): Take => finish([pink(RATE * 13, rnd), pink(RATE * 13, rnd)], true, 0.2);
/** Swells that come in unevenly, brighten as they break, and draw back. */
function sea(rnd: Random): Take {
  const length = 31, at = [0.5, 6.4, 11.1, 17.9, 23.2, 28], size = at.map(() => 0.6 + rnd() * 0.3);
  const side = (shift: number): Wave => {
    const n = length * RATE, rise = hump(0.32, 1.6);
    const swell = (i: number): number => at.reduce((sum, start, k) => {
      const t = ((i / RATE - start - shift + length) % length) / 7.5;
      return t < 1 ? sum + rise(t) * size[k] : sum;
    }, 0);
    const body = filter(pink(n, rnd), 'low', i => 260 + 1500 * swell(i) ** 1.5, 0.55, true);
    return filter(body.map((v, i) => v * (0.22 + swell(i))), 'high', 90, 0.7, true);
  };
  return finish([side(0), side(0.45)], true, 0.2);
}
function crickets(rnd: Random): Take {
  const length = 14, sides = [seconds(length), seconds(length)];
  for (let singer = 0; singer < 5; singer++) {
    const calls = 15 + Math.floor(rnd() * 8), pitch = 3300 + rnd() * 900, place = rnd(), loud = 0.4 + rnd() * 0.6;
    for (let call = 0; call < calls; call++) {
      if (rnd() < 0.22) continue;
      const at = ((call + rnd() * 0.12) / calls) * length, force = loud * (0.7 + rnd() * 0.3);
      for (let pulse = 0; pulse < 3; pulse++) {
        sides.forEach((y, s) => chirp(y, at + pulse * 0.042, 0.034, t => pitch * (1 - 0.015 * t), t => hump(0.4, 1)(t) * force * (s ? place : 1 - place), true));
      }
    }
  }
  return finish(sides, true, 0.1);
}
/** Water along the floats: a soft rush with bubbles in it. */
function wake(rnd: Random): Take {
  const side = (): Wave => {
    const n = RATE * 9, flutter = filter(white(n, rnd), 'low', 5, 0.7, true), depth = 0.35 / flutter.reduce((top, v) => Math.max(top, Math.abs(v)), 0);
    const y = filter(pink(n, rnd), 'band', i => 620 + 900 * flutter[i] * depth, 0.5, true).map((v, i) => v * (0.7 + flutter[i] * depth * 1.6));
    for (let k = 0; k < 90; k++) bubble(y, rnd() * 9, 0.045 * rnd(), rnd, true);
    return y;
  };
  return finish([side(), side()], true, 0.2);
}
function bubble(y: Wave, at: number, gain: number, rnd: Random, wrap = false): void {
  const f = 380 + rnd() ** 2 * 1100, rise = 0.15 + rnd() * 0.35;
  chirp(y, at, 0.03 + rnd() * 0.05, t => f * (1 + rise * t), t => gain * hump(0.12, 2)(t), wrap);
}
/** The hull meeting the water: a round slap, a sheet of spray, drops falling back. Leaving it: a rush that thins and drips. */
function splash(rnd: Random, leaving: boolean): Take {
  const side = (): Wave => {
    const n = RATE * 2.8, body = filter(pink(n, rnd), 'low', i => 500 + (leaving ? 1500 : 4200 * Math.exp(-i / RATE / 0.32)), 0.6);
    const y = body.map((v, i) => { const t = i / RATE; return v * ((leaving ? 0 : Math.min(1, t / 0.03) * Math.exp(-t / 0.34)) + 0.35 * hump(0.2)(Math.min(1, t / 2.4))); });
    for (let k = 0; k < 30; k++) bubble(y, 0.3 + rnd() * 1.7, 0.05 * rnd(), rnd);
    if (!leaving) chirp(y, 0.004, 0.32, t => 105 - 53 * t, t => 0.42 * hump(0.06, 3)(t));
    return y;
  };
  return finish([side(), side()], false, 0.6);
}
/** Thunder a long way off: a few soft rolls, one over another, that sink as they go. */
function thunder(rnd: Random): Take {
  const rolls = Array.from({ length: 6 }, (_, k) => ({ at: k * 0.55 + rnd() * 0.5, force: (1 - k * 0.12) * (0.5 + rnd() * 0.5) }));
  const side = (): Wave => filter(pink(RATE * 6.5, rnd), 'low', i => 420 * Math.exp(-i / RATE / 2.4) + 70, 0.6).map((v, i) => v * rolls.reduce((sum, { at, force }) => { const t = (i / RATE - at) / 2.6; return t > 0 && t < 1 ? sum + force * hump(0.16, 1.6)(t) : sum; }, 0));
  return finish([side(), side()], false, 0.6);
}
function lap(rnd: Random): Take {
  const y = filter(pink(RATE * 0.9, rnd), 'low', 520, 0.8).map((v, i) => v * hump(0.25, 2)(i / (RATE * 0.9)));
  for (let k = 0; k < 4; k++) bubble(y, 0.2 + rnd() * 0.45, 0.05, rnd);
  return finish([y], false, 0.5);
}
/** A few notes of a small songbird: each kind has its own figure. */
function bird(rnd: Random): Take {
  const y = seconds(1.8), base = 2300 + rnd() * 1100, notes = 3 + Math.floor(rnd() * 4), trill = rnd() < 0.4;
  let at = 0.02;
  for (let k = 0; k < notes; k++) {
    const length = trill ? 0.07 : 0.09 + rnd() * 0.12, from = base * (trill ? 1 : 0.85 + rnd() * 0.4), to = from * (0.8 + rnd() * 0.4);
    for (const [h, gain] of [[1, 1 - k * 0.09], [2, 0.06]]) chirp(y, at, length, t => h * mix(from, to, t), t => gain * hump(0.3, 1.5)(t));
    at += length + (trill ? 0.03 : 0.05 + rnd() * 0.12);
  }
  return finish([y], false, 0.5);
}
/** Gulls far off: a rising and falling cry, a few times over, each shorter. */
function gull(rnd: Random): Take {
  const y = seconds(2.6), base = 820 + rnd() * 160, cries = 2 + Math.floor(rnd() * 3);
  for (let k = 0, at = 0.02; k < cries; k++) {
    const length = (0.42 - k * 0.05) * (0.9 + rnd() * 0.2), cry = (t: number): number => base * (1 + 0.42 * Math.sin(Math.PI * Math.min(1, t * 1.25) ** 0.7));
    for (const [h, gain] of [[1, 1], [2, 0.4], [3, 0.14]]) chirp(y, at, length, t => h * cry(t), t => gain * (1 - k * 0.15) * hump(0.22, 1.3)(t));
    at += length + 0.09 + rnd() * 0.1;
  }
  return finish([filter(y, 'low', 2400, 0.6)], false, 0.5);
}
/** A church bell across the fields: hum, prime, minor third, fifth and nominal. */
function bell(): Take {
  const y = seconds(5.5), prime = 294;
  for (const [ratio, gain, decay] of [[0.5, 0.5, 2.2], [1, 0.8, 1.5], [1.19, 0.5, 1.1], [1.5, 0.22, 0.8], [2, 0.5, 0.8], [2.52, 0.12, 0.4], [3.01, 0.1, 0.3]]) {
    chirp(y, 0, 5.5, () => prime * ratio, t => gain * Math.min(1, t * 700) * Math.exp((-t * 5.5) / decay));
  }
  return finish([y], false, 0.5);
}
/** Interface touches in wood and felt, tuned to a fifth so they sit with any piece. */
function knock(decay: number, ...notes: [at: number, pitch: number, gain: number][]): Take {
  const y = seconds(0.6);
  for (const [at, pitch, gain] of notes) {
    chirp(y, at, 0.5, () => pitch, t => gain * Math.min(1, t * 160) * Math.exp((-t * 0.5) / decay));
    chirp(y, at, 0.06, () => pitch * 3.9, t => gain * 0.1 * hump(0.08, 3)(t));
  }
  return finish([y], false, 0.4);
}
/** The two soft clicks of a leaf shutter. */
function shutter(rnd: Random): Take {
  const leaf = (t: number, decay: number): number => (t < 0 ? 0 : Math.min(1, t / 0.002) * Math.exp(-t / decay));
  return finish([filter(white(RATE * 0.3, rnd), 'band', 1500, 0.7).map((v, i) => v * (leaf(i / RATE - 0.002, 0.009) + 0.7 * leaf(i / RATE - 0.085, 0.014)))], false, 0.4);
}
export function nature(): Record<string, Take> {
  const many = (name: string, count: number, make: (rnd: Random) => Take): [string, Take][] => Array.from({ length: count }, (_, k) => [name + k, make(seeded(name.length * 100 + k))]);
  return {
    engine: engine(seeded(1)), propeller: propeller(seeded(2)), air: air(seeded(3)), sea: sea(seeded(4)),
    crickets: crickets(seeded(6)), wake: wake(seeded(7)), splash: splash(seeded(8), false), leave: splash(seeded(10), true), shutter: shutter(seeded(9)), thunder: thunder(seeded(11)),
    move: knock(0.03, [0, 587, 1]), press: knock(0.07, [0, 440, 1], [0, 659, 0.35]),
    open: knock(0.1, [0, 440, 0.8], [0.075, 659, 1]), close: knock(0.09, [0, 659, 0.8], [0.075, 440, 1]),
    ...Object.fromEntries([...many('lap', 3, lap), ...many('bird', 6, bird), ...many('gull', 4, gull), ...many('bell', 1, bell)]),
  };
}
