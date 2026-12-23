/**
 * Where a pilot is, between the poses that arrive.
 *
 * Poses are stamped with the sender's clock, so the network's jitter does not reach
 * the motion: it is drawn a fixed delay behind, on a cubic through the samples, and
 * runs on for a moment when the next one is late. Whatever a new sample changes about
 * the pose on screen is kept as an offset that fades out, so nothing ever jumps.
 */
import { WORLD, across, wrap } from '../../server/src/wire.ts';
import type { Pose } from '../../server/src/wire.ts';

/** How far behind the sender a pilot is drawn, ms: one pose gap, one relay tick, some jitter. */
const DELAY = 240;
/** How long the motion runs on without news, ms: live it eases to a stop, afar it keeps its course. */
const COAST_LIVE = 350;
const COAST_FAR = 7_000;
/** How fast a correction fades, ms. */
const SETTLE = 250;
/** A step this far from where the course led is a new place, not a movement; map units. */
const TELEPORT = 3_000;
/** A clock this far out has been restarted or has slept, ms. */
const CLOCK_BREAK = 8_000;
const KEPT = 8;

const TAU = Math.PI * 2;
/** x, z, alt, yaw, pitch, bank, speed: the size each wraps at, or 0. */
const TURNS = [WORLD, 0, 0, TAU, TAU, TAU, 0];
const N = TURNS.length;

interface Sample {
  /** Sender's clock, ms, unwrapped from the first sample. */
  t: number;
  /** The wire's stamp, eighths of a ms modulo 2^32. */
  stamp: number;
  /** Unwrapped from the sample before, so they can be blended as plain numbers. */
  v: number[];
  afloat: boolean;
}

const slope = (a: Sample, b: Sample, i: number) => (b.v[i] - a.v[i]) / (b.t - a.t);

export class Track {
  live = false;
  private samples: Sample[] = [];
  /** Our clock minus the sender's, by the quickest delivery seen. */
  private lag = 0;
  private readonly offset: number[] = new Array(N).fill(0);
  private offsetAt = 0;
  private readonly at: number[] = new Array(N).fill(0);
  private readonly out: Pose = { x: 0, z: 0, alt: 0, yaw: 0, pitch: 0, bank: 0, speed: 0, afloat: false };

  push(pose: Pose, stamp: number, now: number, live: boolean): void {
    const raw = [pose.x, pose.z, pose.alt, pose.yaw, pose.pitch, pose.bank, pose.speed];
    const last = this.samples.at(-1);
    if (!last) {
      this.live = live;
      this.samples.push({ t: 0, stamp, v: raw, afloat: pose.afloat });
      this.lag = now;
      return;
    }
    if (stamp === last.stamp && live === this.live) return;
    const before = this.locate(now).slice();
    this.live = live;
    const dt = ((stamp - last.stamp) | 0) / 8;
    // Older news than what is drawn says nothing, unless the clock itself went back.
    if (dt > 0 || dt < -CLOCK_BREAK) {
      const v = raw.map((value, i) => (TURNS[i] ? last.v[i] + across(last.v[i], value, TURNS[i]) : value));
      const broken = dt < 0 || Math.abs(now - (last.t + dt) - this.lag) > CLOCK_BREAK;
      const prior = this.samples.at(-2);
      const run = prior && !broken ? Math.min(dt, COAST_FAR) : 0;
      const astray = Math.hypot(...[0, 1].map((i) => v[i] - last.v[i] - (prior && run ? slope(prior, last, i) * run : 0)));
      const teleport = astray > TELEPORT;
      if (broken || teleport) this.samples = [];
      const t = broken ? 0 : last.t + dt;
      this.samples.push({ t, stamp, v, afloat: pose.afloat });
      if (this.samples.length > KEPT) this.samples.shift();
      const late = now - t - this.lag;
      if (broken || late < 0) this.lag = now - t;
      else if (live) this.lag += late * 0.01;
      if (teleport) {
        this.offset.fill(0);
        return;
      }
    }
    this.offset.fill(0);
    const after = this.locate(now);
    for (let i = 0; i < N; i++) this.offset[i] = TURNS[i] ? across(after[i], before[i], TURNS[i]) : before[i] - after[i];
    this.offsetAt = now;
  }

  /** The pose to draw at `now`. The object is reused by the next call. */
  sample(now: number): Pose {
    const v = this.locate(now);
    const angle = (n: number) => across(0, n, TAU);
    const out = this.out;
    out.x = wrap(v[0], WORLD);
    out.z = v[1];
    out.alt = v[2];
    out.yaw = angle(v[3]);
    out.pitch = angle(v[4]);
    out.bank = angle(v[5]);
    out.speed = Math.max(0, v[6]);
    const t = now - this.lag - DELAY;
    out.afloat = this.samples[0].afloat;
    for (const sample of this.samples) if (sample.t <= t) out.afloat = sample.afloat;
    return out;
  }

  private locate(now: number): number[] {
    const { samples, at } = this;
    const t = now - this.lag - DELAY;
    const end = samples.length - 1;
    const last = samples[end];
    if (end === 0 || t <= samples[0].t) {
      const only = end === 0 ? last : samples[0];
      for (let i = 0; i < N; i++) at[i] = only.v[i];
    } else if (t >= last.t) {
      const late = t - last.t;
      const run = this.live ? COAST_LIVE * (1 - Math.exp(-late / COAST_LIVE)) : Math.min(late, COAST_FAR);
      // Afar only the place runs on: a turn carried for seconds would be a spin.
      for (let i = 0; i < N; i++) at[i] = last.v[i] + (this.live || i < 2 ? slope(samples[end - 1], last, i) * run : 0);
    } else {
      let k = end;
      while (samples[k - 1].t > t) k--;
      const a = samples[k - 1];
      const b = samples[k];
      const h = b.t - a.t;
      const s = (t - a.t) / h;
      for (let i = 0; i < N; i++) {
        const va = this.speedAt(k - 1, i) * h;
        const vb = this.speedAt(k, i) * h;
        const d = b.v[i] - a.v[i];
        at[i] = a.v[i] + s * (va + s * (3 * d - 2 * va - vb + s * (va + vb - 2 * d)));
      }
    }
    const fade = Math.exp(-Math.max(0, now - this.offsetAt) / SETTLE);
    for (let i = 0; i < N; i++) at[i] += this.offset[i] * fade;
    return at;
  }

  /** The rate of change at a sample, from its two sides, the nearer in time counting more. */
  private speedAt(k: number, i: number): number {
    const { samples } = this;
    const here = samples[k];
    const a = samples[k - 1];
    const b = samples[k + 1];
    if (!a) return slope(here, b, i);
    if (!b) return slope(a, here, i);
    const h0 = here.t - a.t;
    const h1 = b.t - here.t;
    return (slope(a, here, i) * h1 + slope(here, b, i) * h0) / (h0 + h1);
  }
}
