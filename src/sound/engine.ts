/** The plane: a soft radial, its propeller, the wind round it, and the other planes near by. */
import { Bed, Glide, wander, type Deck } from './deck.ts';
import type { SoundState } from './sound.ts';
import { clamp, mix } from './synth.ts';

/** Beyond this many units another plane is not heard. */
const EARSHOT = 420;
export class Engine {
  #turn = 0.4; #steady = 0; #heard = 0;
  #engine; #blades; #tone; #body; #wind; #windTone; #thin; #thinTone; #others;
  constructor(readonly deck: Deck, out: AudioNode) {
    const tone = deck.filter('lowpass', 700, 0.3, out), body = deck.filter('lowshelf', 160, 0, tone);
    const high = deck.filter('peaking', 540, 0.9, body, 3), mid = deck.filter('peaking', 270, 1, high, 5), low = deck.filter('highpass', 48, 0.7, mid);
    const windTone = deck.filter('bandpass', 400, 0.45, out), thinTone = deck.filter('bandpass', 2200, 0.5, out);
    this.#engine = new Bed(deck, 'engine', low, 0.5);
    this.#blades = new Bed(deck, 'propeller', low, 0.5);
    this.#wind = new Bed(deck, 'air', windTone, 0.7);
    this.#thin = new Bed(deck, 'air', thinTone, 1.2);
    this.#tone = new Glide(deck, tone.frequency, 0.4); this.#body = new Glide(deck, body.gain, 0.5);
    this.#windTone = new Glide(deck, windTone.frequency, 0.7); this.#thinTone = new Glide(deck, thinTone.frequency, 1.2);
    this.#others = [0, 1, 2, 3].map(() => {
      const place = deck.pan(0, out), far = deck.filter('lowpass', 500, 0.4, place);
      return { bed: new Bed(deck, 'engine', deck.filter('highpass', 70, 0.6, far), 0.3), pan: new Glide(deck, place.pan, 0.2), tone: new Glide(deck, far.frequency, 0.3) };
    });
  }
  update(s: SoundState, dt: number): void {
    const t = this.deck.now, on = s.flying && !s.menu ? 1 : 0, ease = (tau: number): number => 1 - Math.exp(-dt / tau);
    // In the air the wind turns the propeller; afloat at rest the engine only putters.
    const wish = Math.max(0.4 + 0.92 * clamp(s.throttle) ** 0.85 + 0.12 * s.boost, s.afloat ? 0 : 0.2 + 0.62 * s.speed) - 0.05 * s.load;
    this.#turn += (wish - this.#turn) * ease(wish > this.#turn ? 0.9 : 1.4);
    const power = clamp(this.#turn - 0.4), turn = this.#turn * (1 + wander(t, 1) * mix(0.025, 0.007, clamp(power * 3)));
    // Left alone, the engine sinks a little under everything else; a touch of the throttle brings it back.
    this.#steady = clamp(this.#steady + dt / 25 - Math.abs(wish - this.#heard) * dt * 2);
    this.#heard += (wish - this.#heard) * ease(4);
    const level = on * (1 - 0.3 * this.#steady) * (1 + 0.09 * wander(t * 0.5, 2));
    this.#engine.to(level * mix(0.2, 0.16, power) * (s.inside ? 0.8 : 1), turn);
    this.#blades.to(level * mix(0.07, 0.16, power) * (1 + 0.25 * s.load), turn);
    this.#tone.to(s.inside ? mix(260, 400, power) : mix(620, 900, power) + 60 * wander(t * 0.6, 4));
    this.#body.to(s.inside ? 2 : 0);
    const speed = on * clamp(s.speed), high = clamp((s.altitude - 60) / 340);
    this.#wind.to(speed ** 1.6 * (0.3 + 0.16 * s.load + 0.24 * s.boost) * (1 - 0.45 * high) * (1 + 0.22 * wander(t * 0.8, 7)) * (s.inside ? 0.5 : 1));
    this.#windTone.to((230 + 330 * speed + 130 * s.load + 260 * s.boost + 160 * high) * (1 + 0.1 * wander(t, 9)) * (s.inside ? 0.6 : 1));
    this.#thin.to(speed * (0.035 + 0.12 * high + 0.05 * s.boost) * (1 + 0.3 * wander(t * 0.6, 11)) * (s.inside ? 0.25 : 1));
    this.#thinTone.to(1700 + 900 * high + 500 * s.boost);
    this.#others.forEach(({ bed, pan, tone }, i) => {
      const { distance, pan: side, speed: pace } = s.others[i] ?? { distance: EARSHOT, pan: 0, speed: 0.5 }, near = 1 / (1 + (distance / 55) ** 2);
      bed.to(0.2 * near * clamp((EARSHOT - distance) / 120) * (s.inside ? 0.5 : 1), 0.95 + 0.4 * pace);
      pan.to(clamp(side, -1, 1) * 0.8);
      tone.to(260 + 640 * near);
    });
  }
}
