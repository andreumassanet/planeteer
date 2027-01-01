/** The hour of the day, and how finely the machine can paint. */
import { handheld } from './plane/touch.ts';
import type { Settings } from './settings.ts';

const HELD = { dawn: 7, midday: 13.2, evening: 18.9, night: 23.5 } as const;
/** Hours of the world a second: a day goes by in some fifty minutes, the night a little faster. */
const DAY = 24 / (50 * 60), NIGHT = DAY * 1.9, HURRY = 2.2;

export class Clock {
  /** It opens late in the afternoon, with the sun low over the water in front of the doors. */
  hour = 17.2;
  hold: Settings['time'] = 'moving';
  private frozen = false;
  set(hour: number): void { this.hour = hour; this.frozen = true; }
  tick(dt: number): void {
    if (this.frozen) return;
    if (this.hold === 'moving') { this.hour = (this.hour + dt * (this.hour > 20.5 || this.hour < 5 ? NIGHT : DAY)) % 24; return; }
    // Asked for an hour, the sky runs there and stays.
    const away = ((((HELD[this.hold] - this.hour) % 24) + 36) % 24) - 12;
    this.hour = (this.hour + Math.sign(away) * Math.min(Math.abs(away), dt * HURRY) + 24) % 24;
  }
}

/** A small screen hides a coarser hand. */
const ROWS = handheld ? { low: 480, high: 1080 } : { low: 640, high: 1440 }, STEPS = handheld ? [760, 620, 500] : [1080, 900, 760];

export class Detail {
  onChange: () => void = () => {};
  private step = 0;
  private asked: Settings['detail'] = 'auto';
  private slow = 0;
  private count = 0;
  get rows(): number { return this.asked === 'auto' ? STEPS[this.step]! : ROWS[this.asked]; }
  set wish(wish: Settings['detail']) { if (wish !== this.asked) { this.asked = wish; this.step = 0; this.onChange(); } }
  /** Another place may be lighter: it starts again from the finest. */
  renew(): void { this.count = this.slow = 0; if (this.step) { this.step = 0; this.onChange(); } }
  /** Takes the time between two frames; a machine that keeps falling behind paints fewer rows. */
  watch(took: number): void {
    if (this.asked !== 'auto' || document.hidden || took > 250) return;
    this.count++; if (took > 21) this.slow++;
    if (this.count < 150) return;
    if (this.slow > 30 && this.step < STEPS.length - 1) { this.step++; this.onChange(); }
    this.count = this.slow = 0;
  }
}
