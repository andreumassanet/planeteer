import { Group, MathUtils, Vector3 } from 'three';
import type { Flight } from './flight.ts';
import { DROPS, paintWake, PAST, wakeUniforms } from './wake-paint.ts';

const { clamp, damp, smoothstep } = MathUtils;
/** Units between two points of the furrow, and units over the sea at which a plane begins to ruffle it. */
const STEP = 3, SKIM = 17;

/** What the plane does to the water: it lies in it, ploughs it, planes over it, lands on it, drips on it and combs it from the air. */
export class Wake {
  readonly group = new Group();
  private readonly uniforms = wakeUniforms();
  private readonly art = paintWake(this.uniforms);
  private readonly drops = Array.from({ length: DROPS }, () => ({ at: new Vector3(), go: new Vector3(), life: 0, long: 1, size: 1, solid: 1 }));
  private next = 0;
  private travelled = 0;
  private since = 0;
  private known = 0;
  private level = 0;
  private bow = 0;
  private still = 0;
  /** Seconds since the last landing, and seconds for which the floats still drip. */
  private landed = 9;
  private wet = 0;
  private due = 0;

  constructor() {
    const { furrow, rings, sheets, crown, drops } = this.art;
    this.group.add(furrow, rings, sheets, crown, drops);
  }

  /** Forgets everything: the plane is somewhere else. */
  clear(): void { this.known = 0; this.landed = 9; this.wet = this.bow = this.still = 0; for (const d of this.drops) d.life = 0; }

  /** From `side` units beside the plane and `back` behind its middle, off with a share of its speed. */
  private throw(flight: Flight, side: number, up: number, back: number, out: number, rise: number, carried: number, life: number, size: number, solid = 1): void {
    const d = this.drops[this.next = (this.next + 1) % DROPS]!, c = Math.cos(flight.yaw), s = Math.sin(flight.yaw), along = flight.speed * carried;
    d.at.set(side * c + back * s, up, -side * s + back * c); d.go.set(out * c - along * s, rise, -out * s - along * c);
    d.life = d.long = life; d.size = size; d.solid = solid;
  }

  /** `beam` is from the middle to each float, 0 for a boat hull; `water` the level of the water under the plane, NaN over land. */
  update(flight: Flight, dt: number, beam: number, water: number): void {
    const { uniforms: u, art } = this, { speed, moved, afloat } = flight, random = Math.random, side = (): number => (random() < 0.5 ? -1 : 1);
    const wide = beam || 0.9, bows = flight.y - flight.waterline, over = Number.isNaN(water) ? SKIM : bows - water;
    if (!Number.isNaN(water)) this.level = water; else if (afloat) this.level = bows;
    const plough = afloat ? smoothstep(speed, 0.6, 15) : 0, plane = smoothstep(speed, 13, 34), throwing = afloat ? smoothstep(speed, 4, 17) * (1 - 0.35 * plane) : 0;
    const skim = afloat ? 0 : clamp(1 - over / SKIM, 0, 1) * smoothstep(speed, 25, 60);
    this.landed += dt; this.wet = Math.max(this.wet - dt, 0);
    this.bow = damp(this.bow, throwing, throwing > this.bow ? 9 : 6, dt); this.still = damp(this.still, afloat ? 1 - smoothstep(speed, 0.8, 5) : 0, 2.5, dt);

    // The way it came, with what it did there.
    const past = u.uPast.value, done = u.uDone.value, c = Math.cos(flight.yaw), s = Math.sin(flight.yaw), ahead = afloat ? 2.6 : 5;
    for (const p of past) { p.x -= moved.x; p.y -= moved.z; p.z += dt; }
    const step = Math.hypot(moved.x, moved.z); this.travelled = (this.travelled + step) % 8192; this.since += step;
    if (this.since > (afloat ? STEP : STEP * 2.2) || !this.known) {
      this.since = 0; this.known = Math.min(this.known + 1, PAST);
      past.unshift(past.pop()!); done.unshift(done.pop()!);
    }
    past[0]!.set(-s * ahead, -c * ahead, 0, this.travelled + ahead);
    done[0]!.set(Math.min(plough + (this.landed < 0.5 ? 1 - this.landed * 2 : 0), 1), skim, 0, 0);
    for (let i = this.known; i < PAST; i++) { past[i]!.copy(past[Math.max(this.known - 1, 0)]!); done[i]!.set(0, 0, 0, 0); }
    // The path is measured round: where it starts over nothing is drawn.
    for (let i = 1; i < this.known; i++) if (past[i]!.w > past[i - 1]!.w + 100) done[i]!.set(0, 0, 0, 0);

    if (flight.touch === 'splash') {
      const power = clamp(0.75 + Math.max(-moved.y / Math.max(dt, 0.004), 0) / 16, 0.75, 1.5);
      this.landed = 0; u.uCrown.value.set(-s * 1.2, -c * 1.2, 0, power);
      for (let i = 0; i < 130; i++) this.throw(flight, side() * (wide + random() * 0.8), bows + 0.2, (random() - 0.65) * 7, side() * (2 + random() * 7) * power, (5 + random() * 9) * power, 0.35 + random() * 0.35, 0.7 + random() * 0.6, 0.05 + random() ** 2 * 0.2);
      for (let i = 0; i < 9; i++) this.throw(flight, side() * wide, bows + 0.5, (random() - 0.3) * 6, side() * random() * 4, 1 + random() * 2.5, 0.25, 0.9 + random() * 0.7, 1.6 + random() * 1.6, 0.4);
    }
    if (flight.touch === 'leave') this.wet = 3.2;
    for (this.due += dt * (this.bow * (150 + plane * 90) + (afloat ? 0 : this.wet * 22 + smoothstep(skim, 0.45, 0.9) * 26)); this.due > 1; this.due--) {
      if (!afloat && this.wet > 0) this.throw(flight, side() * beam + (random() - 0.5) * 0.3, bows + 0.15, 0.4 + random() * 3.4, (random() - 0.5) * 0.8, -1, 0.8, 1.6, 0.05 + random() * 0.09);
      else if (!afloat) this.throw(flight, (random() - 0.5) * 6, this.level + 0.4, 4 + random() * 5, (random() - 0.5) * 5, 2.5 + random() * 3.5, 0.12, 0.7 + random() * 0.6, 0.6 + random() * 1.1, 0.3);
      else if (random() < 0.07) this.throw(flight, side() * (wide + 1), bows + 0.4, 2 + plane * 3 + random() * 4, side() * random() * 2, 1.2 + random() * 1.6, 0.3, 0.6 + random() * 0.6, 0.7 + random() * 1.1 * (0.5 + plane), 0.3);
      else { const which = side(); this.throw(flight, which * (wide + 0.5 + random() * 0.8), bows + 0.2 + random() * 0.9, plane * 3 - 2 + random() * 4, which * (2 + random() * 5) * this.bow, (2.5 + random() * 6) * (0.4 + this.bow * 0.6), 0.45 + random() * 0.2, 0.5 + random() * 0.5, 0.03 + random() ** 3 * 0.17); }
    }

    let n = 0;
    const [place, go] = art.rows as [(typeof art.rows)[0], (typeof art.rows)[0]];
    for (const d of this.drops) {
      if (d.life <= 0) continue;
      const mist = d.solid < 1; d.life -= dt;
      if (mist) d.go.multiplyScalar(Math.exp(-1.8 * dt)); else d.go.y -= 20 * dt;
      d.at.addScaledVector(d.go, dt); d.at.x -= moved.x; d.at.z -= moved.z;
      if (d.at.y < this.level - 0.1) { d.life = 0; continue; }
      const t = clamp(d.life / d.long, 0, 1);
      place.setXYZW(n, d.at.x, d.at.y, d.at.z, mist ? d.size * (1.7 - t * 0.9) : d.size * Math.min(t * 3, 1)); go.setXYZW(n++, d.go.x, d.go.y, d.go.z, mist ? d.solid * Math.min(t * 1.6, 1) : 1);
    }
    for (const row of art.rows) { row.clearUpdateRanges(); row.addUpdateRange(0, n * 4); row.needsUpdate = n > 0; }
    art.drops.geometry.instanceCount = n; art.drops.visible = n > 0;

    u.uHead.value.set(-s, -c, 0, 0); u.uBeam.value = beam; u.uWater.value = this.level;
    u.uBow.value.set(bows, this.bow, plane, this.still);
    const crown = u.uCrown.value; crown.x -= moved.x * 0.55; crown.y -= moved.z * 0.55; crown.z = clamp(this.landed / 1.05, 0, 1);
    art.crown.visible = crown.z < 1; art.sheets.visible = this.bow > 0.03; art.rings.visible = this.still > 0.03;
    art.furrow.visible = done.some(d => d.x > 0.01 || d.y > 0.01);
  }
}
