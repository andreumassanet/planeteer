/** The whole sound of the game. `createSound()` waits for a gesture; given a context it builds at once, live or offline. */
import { Deck } from './deck.ts';
import { Engine } from './engine.ts';
import { Music, type Played } from './music.ts';
import { clamp, type Random, type Take } from './synth.ts';
import { World } from './world.ts';

/** What the game tells the sound every frame. Amounts run 0 to 1; altitude and height are in units. */
export interface SoundState {
  flying: boolean; inside: boolean; afloat: boolean; menu: boolean;
  throttle: number; speed: number; boost: number; load: number; altitude: number; height: number;
  sea: number; woods: number; town: number; night: number; rain: number;
  /** How near a thunderclap is, for the one frame it arrives in. */
  thunder: number;
  touch: 'none' | 'splash' | 'leave';
  others: readonly { distance: number; pan: number; speed: number }[];
}
export type Touch = 'move' | 'press' | 'open' | 'close' | 'shutter';
export type Channel = 'master' | 'engine' | 'world' | 'music';
const TOUCH: Record<Touch, number> = { move: 0.1, press: 0.18, open: 0.2, close: 0.18, shutter: 0.3 };
const loudness = (volume: number): number => clamp(volume) ** 1.6;
/** Straight up to two thirds, then bending to a ceiling of -1.2 dBFS. */
const CEILING = new Float32Array(4097).map((_, i) => {
  const x = i / 2048 - 1, over = Math.max(0, Math.abs(x) - 0.66);
  return Math.sign(x) * (Math.min(Math.abs(x), 0.66) + 0.21 * Math.tanh(over / 0.21));
});

export function createSound({ context: given, random = Math.random, heard }: { context?: BaseAudioContext; random?: Random; heard?: (note: Played) => void } = {}) {
  const levels: Record<Channel, number> = { master: 0.8, engine: 0.8, world: 0.8, music: 0.8 }, faders: Partial<Record<Channel, GainNode[]>> = {};
  const baker = new Worker(new URL('./baker.ts', import.meta.url), { type: 'module' });
  /** Zero bakes the samples; a sample rate bakes the room for a context of that rate. */
  const bake = (rate: number): Promise<Record<string, Take>> => new Promise((resolve, reject) => {
    baker.addEventListener('message', ({ data }) => { if ('room' in data === rate > 0) resolve(data); });
    baker.addEventListener('error', reject);
    baker.postMessage(rate);
  });
  const samples = bake(0);
  let context: BaseAudioContext | undefined, parts: { deck: Deck; engine: Engine; world: World; music: Music; touch: GainNode } | undefined, since = 0;
  const ramp = (channel: Channel, value: number, tau = 0.06): void => {
    for (const { gain } of faders[channel] ?? []) gain.setTargetAtTime(value, context!.currentTime, tau);
  };
  async function build(into: BaseAudioContext): Promise<void> {
    context = into;
    const deck = new Deck(into, random), [takes, room] = await Promise.all([samples, bake(into.sampleRate)]);
    baker.terminate();
    deck.add(takes);
    deck.add(room, into.sampleRate);
    const shaper = new WaveShaperNode(into, { curve: CEILING }), limiter = new DynamicsCompressorNode(into, { threshold: -9, knee: 6, ratio: 14, attack: 0.004, release: 0.25 });
    shaper.connect(into.destination);
    // The compressor lifts its own output; this takes the lift back.
    limiter.connect(deck.gain(0.66, shaper));
    const master = deck.gain(0, limiter), hall = new ConvolverNode(into, { buffer: deck.source('room', master).buffer });
    hall.connect(master);
    faders.master = [master];
    /** The dry and the wet way out of a channel. */
    const fader = (channel: Channel): [GainNode, GainNode] => (faders[channel] = [master, hall].map(to => deck.gain(loudness(levels[channel]), to))) as [GainNode, GainNode];
    parts = { deck, engine: new Engine(deck, fader('engine')[0]), world: new World(deck, ...fader('world')), music: new Music(deck, ...fader('music'), heard), touch: deck.gain(1, master) };
    ramp('master', loudness(levels.master), 0.4);
  }
  const volumes = Object.defineProperties({}, Object.fromEntries((Object.keys(levels) as Channel[]).map(channel => [channel, {
    enumerable: true,
    get: () => levels[channel],
    set: (value: number) => { levels[channel] = clamp(value); ramp(channel, loudness(value)); },
  }]))) as Record<Channel, number>;
  document.addEventListener('visibilitychange', () => {
    const live = context;
    if (!(live instanceof AudioContext)) return;
    ramp('master', document.hidden ? 0 : loudness(levels.master), document.hidden ? 0.05 : 0.4);
    if (document.hidden) setTimeout(() => { if (document.hidden) void live.suspend(); }, 300);
    else void live.resume();
  });
  return {
    volumes,
    /** For a sound that was given its context: when it can be heard. */
    ready: given ? build(given) : Promise.resolve(),
    /** Call on any gesture: the first one starts the sound, later ones wake it if the browser put it to sleep. */
    unlock(): void {
      // Without its baker the game is silent, not broken.
      if (!context) build(new AudioContext({ latencyHint: 'balanced' })).catch(error => console.warn('No sound', error));
      if (context instanceof AudioContext && context.state !== 'running' && !document.hidden) void context.resume();
    },
    update(state: SoundState, dt: number): void {
      if (!parts) return;
      if (state.touch !== 'none') parts.world.touch(state.touch, state.speed);
      if (state.thunder > 0) parts.world.thunder(state.thunder);
      if ((since += dt) < 0.04) return;
      const step = Math.min(since, 0.25);
      since = 0;
      parts.engine.update(state, step);
      parts.world.update(state, step);
      parts.music.update(state.menu, state.night);
    },
    ui(kind: Touch): void { if (context?.state === 'running') parts?.deck.shot(kind, parts.touch, TOUCH[kind], 0.98 + random() * 0.04); },
  };
}
export type Sound = ReturnType<typeof createSound>;
