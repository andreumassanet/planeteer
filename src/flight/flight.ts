import { Euler, MathUtils, Quaternion, Vector3 } from 'three';
import type { Region } from '../world/region.ts';

export interface Stick { x: number; y: number; throttle: number; boost: boolean }

const { damp, clamp } = MathUtils;
const CRUISE = 62, SLOW = 34, FAST = 105, BOOST = 230, CEILING = 1500, CLEAR = 3.2;

/** An arcade plane: a bank is a turn, hands off is level, and the ground pushes it up. */
export class Flight {
  readonly at = new Vector3();
  readonly turn = new Quaternion();
  yaw = 0; pitch = 0; bank = 0; speed = CRUISE; load = 0;
  private target = CRUISE;
  private readonly region: Region;
  private readonly top: (x: number, z: number) => number;

  /** `top` is the height of what stands somewhere: roofs, crowns, spires. */
  constructor(region: Region, top: (x: number, z: number) => number) { this.region = region; this.top = top; }

  start(x: number, y: number, z: number, yaw: number): void {
    this.at.set(x, y, z); this.yaw = yaw; this.pitch = this.bank = 0; this.speed = this.target = CRUISE; this.pose();
  }

  step(stick: Stick, dt: number): void {
    this.target = clamp(this.target + stick.throttle * 30 * dt, SLOW, FAST);
    this.speed = damp(this.speed, stick.boost ? BOOST : this.target - this.pitch * 22, 1.3, dt);
    this.bank = damp(this.bank, stick.x * 1.12, 2.6, dt);
    let climb = stick.y * 0.72;
    const ahead = this.forward(new Vector3()), floor = (k: number): number => {
      const x = this.at.x + ahead.x * k, z = this.at.z + ahead.z * k;
      return Math.max(this.region.heightAt(x, z), 0) + this.top(x, z);
    };
    // Look a second and a half ahead, so a slope lifts the nose instead of stopping it.
    const reach = this.speed * 1.5, need = Math.atan2(Math.max(floor(reach), floor(reach * 0.75), floor(reach / 2), floor(reach / 4)) + CLEAR + 5 - this.at.y, reach);
    if (need > climb) climb = Math.min(need, 1.05);
    if (this.at.y > CEILING) climb = Math.min(climb, 0);
    this.pitch = damp(this.pitch, climb, need > this.pitch ? 4 : 2.2, dt);
    const rate = Math.sin(this.bank) * 0.82 * (CRUISE / Math.max(this.speed, CRUISE)) ** 0.45;
    this.yaw -= rate * dt;
    this.load = Math.abs(rate) + Math.abs(stick.y) * 0.25;
    this.at.addScaledVector(this.forward(ahead), this.speed * dt);
    this.at.y = Math.max(this.at.y, floor(0) + CLEAR);
    this.pose();
  }

  forward(out: Vector3): Vector3 {
    const c = Math.cos(this.pitch);
    return out.set(-Math.sin(this.yaw) * c, Math.sin(this.pitch), -Math.cos(this.yaw) * c);
  }

  private pose(): void { this.turn.setFromEuler(new Euler(this.pitch, this.yaw, -this.bank, 'YXZ')); }
}
