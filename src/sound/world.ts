/** The world below, heard faintly and only from low down: water, woods, crickets, a town and its bell. */
import { Bed, Glide, wander, type Deck } from './deck.ts';
import type { SoundState } from './sound.ts';
import { clamp } from './synth.ts';

export class World {
  #sea; #rain; #leaves; #crickets; #town; #wake; #wakeTone; #ears; #near; #far;
  #wait: Record<string, number> = { gull: 4, bird: 3, bell: 25, lap: 1 };
  constructor(readonly deck: Deck, out: AudioNode, room: AudioNode) {
    this.#near = deck.filter('lowpass', 9000, 0.3, out);
    this.#far = deck.gain(1, this.#near, deck.gain(0.7, room));
    const bed = (name: string, to: AudioNode = this.#near, tau = 1.5): Bed => new Bed(deck, name, to, tau), wake = deck.filter('lowpass', 900, 0.4, this.#near);
    this.#sea = bed('sea'); this.#rain = bed('air', deck.filter('bandpass', 3600, 0.4, this.#near)); this.#leaves = bed('air', deck.filter('bandpass', 2300, 0.45, this.#near)); this.#crickets = bed('crickets');
    this.#town = bed('air', deck.filter('bandpass', 210, 0.6, this.#near)); this.#wake = bed('wake', wake, 0.3);
    this.#wakeTone = new Glide(deck, wake.frequency, 0.4); this.#ears = new Glide(deck, this.#near.frequency, 0.4);
  }
  touch(kind: 'splash' | 'leave', speed: number): void {
    this.deck.shot(kind, this.#near, kind === 'splash' ? 0.42 + 0.4 * clamp(speed) : 0.4, 0.9 + this.deck.random() * 0.15);
  }
  thunder(near: number): void { this.deck.shot('thunder', this.deck.filter('lowpass', 160 + 700 * near * near, 0.4, this.#far), 0.1 + 0.3 * near * near, 0.85 + this.deck.random() * 0.25, this.deck.random() - 0.5); }
  update(s: SoundState, dt: number): void {
    const { deck } = this, { random, now } = deck, day = 1 - clamp(s.night), ears = s.menu ? 0.35 : 1;
    const low = ears / (1 + (Math.max(0, s.altitude) / 38) ** 2), coast = ears / (1 + (s.height / 60) ** 2);
    this.#ears.to(s.inside ? 850 : 9000);
    this.#sea.to(0.2 * s.sea * Math.max(low / 2, coast) * (1 + 0.2 * wander(now * 0.3, 3)));
    this.#rain.to(0.26 * s.rain * ears * (1 + 0.2 * wander(now * 0.8, 5)));
    this.#leaves.to(0.17 * s.woods * low * (1 + 0.45 * wander(now * 0.7, 8)));
    this.#crickets.to(0.07 * clamp(s.night * 1.4 - 0.4) * (1 - 0.7 * s.sea) * (0.35 + 0.65 * s.woods) * low * (0.8 + 0.3 * wander(now * 0.25, 6)));
    this.#town.to(0.22 * s.town * low * (0.4 + 0.6 * day));
    const slide = s.afloat ? clamp(s.speed * 1.6) : 0;
    this.#wake.to(0.32 * slide ** 0.8);
    this.#wakeTone.to(700 + 2300 * slide);
    // A call counts down only where it could be heard, then waits about `every` seconds for the next.
    const call = (name: string, kinds: number, near: number, every: number, gain: number): void => {
      if (near < 0.12 || (this.#wait[name] -= dt) > 0) return;
      this.#wait[name] = every * (0.5 + random());
      const pan = random() * 1.6 - 0.8, rate = 0.88 + random() * 0.24, kind = name + Math.floor(random() * kinds);
      for (let k = name === 'bell' ? Math.floor(random() * 3) + 1 : 0; k >= 0; k--) deck.shot(kind, this.#far, gain * near * (0.6 + 0.4 * random()), rate, pan, k * 2.7);
    };
    call('gull', 4, s.sea * low * day, 15, 0.085);
    call('bird', 6, s.woods * low * day, 5, 0.05);
    call('bell', 1, s.menu ? 0 : s.town * low, 130, 0.09);
    call('lap', 3, s.afloat && slide < 0.25 ? 1 : 0, 2.2, 0.2);
  }
}
