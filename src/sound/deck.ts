/** What every part of the sound shares: the context, the samples, one-shots, loops and smooth parameters. */
import { RATE, type Random, type Take } from './synth.ts';

export class Deck {
  #buffers = new Map<string, AudioBuffer>();
  constructor(readonly context: BaseAudioContext, readonly random: Random) {}
  get now(): number { return this.context.currentTime; }
  add(takes: Record<string, Take>, rate = RATE): void {
    for (const [name, channels] of Object.entries(takes)) {
      const buffer = this.context.createBuffer(channels.length, channels[0].length, rate);
      channels.forEach((c, i) => buffer.copyToChannel(c, i));
      this.#buffers.set(name, buffer);
    }
  }
  #wire<N extends AudioNode>(node: N, to: AudioNode[]): N {
    for (const next of to) node.connect(next);
    return node;
  }
  gain(gain: number, ...to: AudioNode[]): GainNode { return this.#wire(new GainNode(this.context, { gain }), to); }
  pan(pan: number, ...to: AudioNode[]): StereoPannerNode { return this.#wire(new StereoPannerNode(this.context, { pan }), to); }
  filter(type: BiquadFilterType, frequency: number, Q: number, to: AudioNode, gain = 0): BiquadFilterNode {
    const node = new BiquadFilterNode(this.context, { type, frequency, Q, gain });
    // Moving a corner once a block instead of once a sample saves most of a filter's cost.
    for (const param of [node.frequency, node.gain, node.Q, node.detune]) param.automationRate = 'k-rate';
    return this.#wire(node, [to]);
  }
  source(name: string, to: AudioNode, playbackRate = 1, loop = false): AudioBufferSourceNode {
    return this.#wire(new AudioBufferSourceNode(this.context, { buffer: this.#buffers.get(name)!, loop, playbackRate }), [to]);
  }
  /** Plays a sample once; its nodes go when it ends. */
  shot(name: string, to: AudioNode, gain: number, rate = 1, pan = 0, wait = 0): void {
    const place = this.pan(pan, to), source = this.source(name, this.gain(gain, place), rate);
    source.onended = () => place.disconnect();
    source.start(this.now + wait);
  }
}

/** A parameter that eases towards what it is told, and stays quiet while that holds. */
export class Glide {
  #last: number;
  constructor(readonly deck: Deck, readonly param: AudioParam, readonly tau: number) { this.#last = param.value; }
  to(value: number): void {
    if (value === this.#last || (value !== 0 && Math.abs(value - this.#last) < Math.abs(this.#last) * 0.004)) return;
    this.#last = value;
    this.param.setTargetAtTime(value, this.deck.now, this.tau);
  }
}

/** A loop that runs only while it is heard, and starts anywhere in its length. */
export class Bed {
  #out: GainNode; #level: Glide; #source: AudioBufferSourceNode | null = null; #rate: Glide | null = null; #until = 0;
  constructor(readonly deck: Deck, readonly name: string, to: AudioNode, readonly tau: number) {
    this.#out = deck.gain(0, to);
    this.#level = new Glide(deck, this.#out.gain, tau);
  }
  to(level: number, rate = 1): void {
    const { deck } = this, heard = level > 4e-4;
    if (heard) this.#until = deck.now + this.tau * 8;
    if (heard && !this.#source) {
      this.#source = deck.source(this.name, this.#out, rate, true);
      this.#source.start(0, deck.random() * this.#source.buffer!.duration);
      this.#rate = new Glide(deck, this.#source.playbackRate, 0.12);
    } else if (this.#source && deck.now > this.#until) {
      this.#source.stop();
      this.#source.disconnect();
      this.#source = null;
    }
    this.#rate?.to(rate);
    this.#level.to(heard ? level : 0);
  }
}

/** A slow wandering between -1 and 1 that does not repeat within an hour. */
export const wander = (t: number, seed: number): number =>
  0.5 * Math.sin(t * 0.73 + seed) + 0.3 * Math.sin(t * 0.311 + seed * 2.3) + 0.2 * Math.sin(t * 1.93 + seed * 5.1);
