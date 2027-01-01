import { Euler, MathUtils, Quaternion, Vector3 } from 'three';
import { across, EDGE_LATITUDE, scaleAt, WORLD, wrap, zOf } from '../planet/chart.ts';
import type { Stick } from './controls.ts';

const { damp, clamp, smoothstep } = MathUtils;
const SLOW = 30, FAST = 118, BOOST = 250, LIFT = 40, CEILING = 3300, CLEAR = 3.4;
/** From the centre to the tip of the floats, and the ways round when a shore is in front of them. */
const BOW = 4.5, SLIDES = [0.3, -0.3, 0.65, -0.65, 1, -1, 1.35, -1.35];
const LIMIT = zOf(EDGE_LATITUDE);
/** Radians a second a full stick rolls and a full rudder turns, and how far the plane leans into that turn. */
const ROLL = 1.9, TURN = 0.58, LEAN = 0.62;
/** The same lean when the plane banks for a thumb, and how quickly it goes over and turns. */
const BANK = 1.05, OVERGO = 2.6, CARVE = 0.78;
/** Past this bank it rests on its back; left alone there for so many seconds, or this near the ground, it rolls on round. */
const OVER = 1.75, PATIENCE = 3, LOW = 45;

/** What the plane needs to know of the world under it. */
export interface Ground {
  height(x: number, z: number): number;
  isWater(x: number, z: number): boolean;
  /** Units that stand on the ground there: roofs, crowns, spires. */
  top(x: number, z: number): number;
  /** Units the swell lifts the water there, now. */
  swell?(x: number, z: number): number;
}

/** A forgiving seaplane: hands off is level, the rudder turns it, the stick only rolls and pitches it, the ground lifts it, any water takes it. */
export class Flight {
  /** On the chart, in map units. */
  x = 0;
  z = 0;
  /** Units above the sea. */
  y = 0;
  readonly turn = new Quaternion();
  yaw = 0; pitch = 0; bank = 0;
  speed = 62;
  /** Where the throttle stands, 0 to 1. */
  throttle = 0.4;
  boost = 0;
  load = 0;
  afloat = false;
  /** Set for one frame when the floats meet the water or leave it. */
  touch: 'none' | 'splash' | 'leave' = 'none';
  /** Smoothed stick, for the control surfaces. */
  readonly stick = { pitch: 0, roll: 0, yaw: 0 };
  /** Height of the centre when the plane sits on the water. */
  waterline = 2.4;
  /** Units moved in the last frame, for whatever is left behind in the air. */
  readonly moved = new Vector3();
  /** Which way it was last rolled, and seconds since a hand was on the stick. */
  private way = 1;
  private idle = 0;
  private banks = false;
  private readonly nose = new Vector3();
  private readonly side = new Vector3();
  private readonly spin = new Quaternion();
  private readonly euler = new Euler(0, 0, 0, 'YXZ');

  private readonly ground: Ground;

  constructor(ground: Ground) { this.ground = ground; }

  place(x: number, y: number, z: number, yaw: number, afloat = false): void {
    this.x = wrap(x); this.z = z; this.y = afloat ? this.waterline : y; this.yaw = yaw; this.pitch = this.bank = 0;
    this.afloat = afloat; this.speed = afloat ? 0 : 62; this.throttle = afloat ? 0 : 0.4; this.boost = 0;
    this.stick.pitch = this.stick.roll = this.stick.yaw = this.idle = 0;
    this.turn.setFromEuler(this.euler.set(0, yaw, 0));
  }

  forward(out: Vector3): Vector3 { return out.set(0, 0, -1).applyQuaternion(this.turn); }

  /** Thin air carries it faster, so crossing an ocean is a climb away. */
  private get wind(): number { return 1 + clamp(this.y - 250, 0, CEILING) / 1500; }

  /** Flies a frame, in steps small enough for the ground never to be missed. */
  step(stick: Stick, dt: number): void {
    const { x, y, z, yaw } = this, steps = Math.max(Math.ceil(dt * 60 - 0.1), 1);
    this.touch = 'none';
    for (let i = 0; i < steps; i++) this.advance(stick, dt / steps);
    if (!Number.isFinite(this.x + this.y + this.z + this.speed + this.turn.w)) this.place(x, y, z, yaw);
    const scale = scaleAt(this.z);
    this.moved.set(across(this.x, x) * scale, this.y - y, (this.z - z) * scale);
  }

  private advance(stick: Stick, dt: number): void {
    this.throttle = clamp(this.throttle + stick.throttle * 0.5 * dt, 0, 1);
    this.boost = damp(this.boost, stick.boost ? 1 : 0, 2.2, dt);
    for (const k of ['pitch', 'roll', 'yaw'] as const) this.stick[k] = damp(this.stick[k], stick[k], stick[k] ? 3.6 : 5, dt);
    this.banks = stick.banks ?? false;
    this.idle = stick.pitch || stick.roll || stick.yaw ? 0 : this.idle + dt;
    if (this.afloat) this.taxi(dt, stick.throttle < 0 && this.throttle < 0.01); else this.fly(dt);
    if (this.afloat) this.drift(dt); else this.move(this.nose.x * this.speed * dt, this.nose.z * this.speed * dt);
    this.settle(dt);
  }

  private fly(dt: number): void {
    const { stick } = this;
    const want = (SLOW + (FAST - SLOW) * this.throttle) * (1 - this.boost) + BOOST * this.boost;
    this.speed = damp(this.speed, Math.max(want * this.wind - Math.sin(this.pitch) * 26, SLOW * 0.8), 1.1, dt);
    const grip = clamp(this.speed / 60, 0.7, 1.15);

    // The stick turns the plane about its own axes and never its course: a roll goes straight on, and a pull in a bank is a steep turn.
    if (Math.abs(stick.roll) > 0.3) this.way = Math.sign(stick.roll);
    const levelling = Math.abs(stick.pitch) > 0.08 ? 0 : -this.pitch * 0.6;
    this.rotate(this.side.set(0, 0, -1), (stick.roll * ROLL * grip + this.righting() * (1 - Math.min(Math.abs(stick.roll), 1)) ** 2) * dt);
    this.rotate(this.side.set(1, 0, 0), stick.pitch * 0.62 * grip * dt);
    this.forward(this.nose);
    this.world(this.level(), levelling * dt);
    // The rudder turns the course, about the world's own upright, whichever way up the plane is.
    // Banked for a thumb, it comes round as far as it has gone over.
    const rudder = this.banks && Math.abs(this.bank) < OVER ? (stick.yaw * 0.25 + (this.bank / BANK) * 0.75) * CARVE : stick.yaw * TURN;
    const turning = rudder * (62 / Math.max(this.speed / this.wind, 62)) ** 0.3 * Math.cos(this.pitch);
    this.world(this.side.set(0, 1, 0), -turning * dt);
    this.load = Math.abs(turning) + Math.abs(stick.pitch) * 0.5 + Math.abs(stick.roll) * 0.2;
    this.read();

    // Look ahead: a slope lifts the nose long before it would stop it.
    const need = this.need();
    if (need > this.pitch) {
      this.world(this.level(), Math.min((need - this.pitch) * 4.5, 2.6) * dt);
      if (need > 0.8) this.speed = damp(this.speed, SLOW * 1.2, 1.6, dt);
      if (Math.abs(this.bank) > 1.1 && !stick.roll) this.rotate(this.side.set(0, 0, -1), -Math.sign(this.bank) * 1.6 * dt);
      this.read();
    }
    // The air gives out: up there it can only be flown level.
    const thin = smoothstep(this.y, CEILING - 500, CEILING);
    this.y += this.nose.y * (this.nose.y > 0 ? 1 - thin : 1) * this.speed * dt;
    if (thin > 0 && this.pitch > 0) { this.world(this.level(), -this.pitch * 1.6 * thin * dt); this.read(); }
    // Slow over water with the engine back, it lets itself down.
    const over = this.y - Math.max(this.ground.height(this.x, this.z), 0);
    if (over < 160 && this.throttle < 0.25 && stick.pitch < 0.1 && this.ground.isWater(this.x, this.z)) this.y -= (0.25 - this.throttle) * (22 + over * 0.25) * dt;
  }

  /** How it rolls by itself: into the turn, back to level, or steady on its back for as long as it is flown there. */
  private righting(): number {
    const { bank, stick } = this, held = (1 - 0.85 * Math.abs(stick.pitch)) * Math.cos(this.pitch);
    if (Math.abs(bank) < OVER) return this.banks ? (stick.yaw * BANK - bank) * OVERGO * Math.cos(this.pitch) : (stick.yaw * LEAN - bank) * 1.3 * held;
    const low = this.y - Math.max(this.ground.height(this.x, this.z), 0) < LOW;
    // It goes on the way it was going, and so ends the roll it began.
    return this.idle > PATIENCE || low ? this.way * 1.6 : (Math.sign(bank) * Math.PI - bank) * 1.3 * held;
  }

  /** The pitch that clears what is coming; negative, and out of the way, over open water. */
  private need(): number {
    const reach = Math.max(this.speed * 2.3, 90), flat = Math.max(Math.hypot(this.nose.x, this.nose.z), 0.3);
    let most = -1.5;
    for (const share of [0.16, 0.33, 0.55, 0.78, 1]) {
      const d = reach * share;
      most = Math.max(most, Math.atan2(this.floor((this.nose.x / flat) * d, (this.nose.z / flat) * d, 2.6) - this.y, d));
    }
    return Math.min(most, 1.15);
  }

  private at(dx: number, dz: number): [number, number] { const s = scaleAt(this.z); return [this.x + dx / s, this.z + dz / s]; }
  /** The lowest the centre may be over a place, in units off the plane; over land, so many times the clearance. */
  private floor(dx: number, dz: number, clear = 1): number {
    const [x, z] = this.at(dx, dz), h = Math.max(this.ground.height(x, z), 0);
    return this.ground.isWater(x, z) ? h + this.waterline : h + this.ground.top(x, z) + CLEAR * clear;
  }

  private wet(dx: number, dz: number): boolean { return this.ground.isWater(...this.at(dx, dz)); }

  private settle(dt: number): void {
    const low = this.floor(0, 0);
    if (this.afloat) { this.y = damp(this.y, low + (this.ground.swell?.(this.x, this.z) ?? 0), 12, dt); return; }
    if (this.y > low) return;
    this.y = low;
    if (this.ground.isWater(this.x, this.z) && this.pitch < 0.12 && Math.abs(this.bank) < 1) { this.afloat = true; this.touch = 'splash'; }
  }

  /** Over the water as far as it goes: a shore is a soft edge to slide along, and at speed a ramp into the air. */
  private drift(dt: number): void {
    const ahead = Math.sign(this.speed) * BOW, { x, z } = this.nose, step = this.speed * dt;
    const free = (turn: number): boolean => { const c = Math.cos(turn), s = Math.sin(turn), nx = x * c - z * s, nz = z * c + x * s; return this.wet(nx * step + x * ahead, nz * step + z * ahead) && this.wet(nx * step, nz * step); };
    if (free(0)) { this.move(x * step, z * step); return; }
    if (!this.wet(0, 0)) { this.ashore(dt); return; }
    if (this.speed > LIFT * 0.7) { this.leave(0.2); return; }
    for (const turn of SLIDES) if (free(turn)) {
      const c = Math.cos(turn), s = Math.sin(turn);
      this.move((x * c - z * s) * step * c, (z * c + x * s) * step * c); this.speed = damp(this.speed, 0, 1.2 + 3 * (1 - c), dt);
      return;
    }
    this.speed = damp(this.speed, 0, 7, dt);
  }

  /** Finer ground may arrive and leave the floats on dry land: they slip back to the nearest water, or take to the air. */
  private ashore(dt: number): void {
    this.speed = damp(this.speed, 0, 6, dt);
    for (let far = 4; far < 90; far += 6) for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a);
      if (this.wet(dx * far, dz * far)) { this.move(dx * 14 * dt, dz * 14 * dt); return; }
    }
    this.leave(0.3);
  }

  private move(dx: number, dz: number): void {
    const [x, z] = this.at(dx, dz);
    this.x = wrap(x); this.z = clamp(z, LIMIT, WORLD - LIMIT);
  }

  private leave(climb: number): void {
    this.afloat = false; this.touch = 'leave'; this.y += 0.4; this.speed = Math.max(this.speed, SLOW * 0.9);
    this.world(this.level(), climb);
    this.read();
  }

  /** `back` holds the engine under idle, which lets it slip off a beach stern first. */
  private taxi(dt: number, back: boolean): void {
    const { stick } = this, want = back ? -7 : this.throttle * 78 * (1 - this.boost) + 110 * this.boost;
    this.speed = damp(this.speed, want, want > this.speed ? 0.42 : 0.65, dt);
    const grip = clamp(Math.abs(this.speed) / 9, 0, 1) * (1 - 0.55 * smoothstep(this.speed, 20, 60));
    this.yaw -= (clamp(stick.yaw + stick.roll, -1, 1) * 0.75 * Math.max(grip, this.throttle > 0.02 ? 0.25 : 0.12)) * dt;
    const planing = smoothstep(this.speed, 10, 45);
    this.pitch = damp(this.pitch, 0.05 * planing * (1 - planing * 0.6) * 2 + Math.max(stick.pitch, 0) * 0.09 * planing, 3, dt);
    this.bank = damp(this.bank, stick.yaw * 0.07 * planing, 3, dt);
    this.turn.setFromEuler(this.euler.set(this.pitch, this.yaw, -this.bank));
    this.forward(this.nose); this.nose.y = 0;
    this.load = 0;
    if (this.speed > LIFT && (stick.pitch > 0.3 || this.speed > LIFT * 1.45) && stick.pitch > -0.3) {
      this.leave(0.13);
    }
  }

  /** The level line to the right of the nose: turning about it lifts the nose. */
  private level(): Vector3 { return this.side.set(-this.nose.z, 0, this.nose.x).normalize(); }
  private rotate(axis: Vector3, angle: number): void { this.turn.multiply(this.spin.setFromAxisAngle(axis, angle)); }
  private world(axis: Vector3, angle: number): void { this.turn.premultiply(this.spin.setFromAxisAngle(axis, angle)); }
  private read(): void {
    this.turn.normalize();
    this.forward(this.nose);
    const up = this.side.set(0, 1, 0).applyQuaternion(this.turn), flat = Math.hypot(this.nose.x, this.nose.z);
    this.pitch = Math.asin(clamp(this.nose.y, -1, 1));
    if (flat > 0.02) this.yaw = Math.atan2(-this.nose.x, -this.nose.z);
    const rx = -this.nose.z / Math.max(flat, 0.02), rz = this.nose.x / Math.max(flat, 0.02);
    // Bank to the right leans the plane's up towards the level right.
    const along = up.x * rx + up.z * rz;
    this.bank = Math.atan2(along, up.y / Math.max(Math.cos(this.pitch), 0.05));
  }
}
