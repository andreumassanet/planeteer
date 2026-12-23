/** Plays the pieces: each performance picks a key, a form and its own turns of phrase, then leaves a long silence. */
import type { Deck } from './deck.ts';
import { bassNote, voicing } from './harmony.ts';
import { RANGE, type Voice } from './instruments.ts';
import { PIECES, pitch, readChords, readTune, type Chord, type Piece, type Step, type Texture } from './scores.ts';
import { clamp, mix, type Random } from './synth.ts';

export interface Played { piece: string; voice: Voice; midi: number; at: number; length: number; gain: number; part: 'tune' | 'chord' | 'bass'; chord: number[]; strong: boolean }
interface Section { chords: Chord[]; tune: Step[][]; lead: Voice | null; double?: Voice; texture: Texture; pad: number; free: number; force: number }

/** Loudness, place and room of each instrument. */
const DESK: Record<Voice, { gain: number; pan: number; room: number }> = {
  piano: { gain: 1.2, pan: -0.08, room: 0.32 }, mallet: { gain: 0.9, pan: 0.28, room: 0.4 }, pad: { gain: 0.3, pan: 0, room: 0.35 },
  horn: { gain: 0.8, pan: -0.3, room: 0.6 }, accordion: { gain: 0.6, pan: 0.24, room: 0.4 },
};

class Performance {
  #sections: Section[]; #section = 0; #bar = 0; #last: number[] = []; #bass = 43;
  #tonic: number; #beat: number;
  constructor(readonly piece: Piece, readonly night: number, readonly full: boolean, readonly random: Random, readonly play: (note: Omit<Played, 'piece'>) => void) {
    this.#tonic = piece.tonic + (full ? 0 : Math.floor(random() * 5) - 2);
    this.#beat = 30 / (piece.tempo * mix(1, 0.88, night) * (0.97 + random() * 0.06));
    const [a, b] = [piece.a, piece.b].map(t => ({ chords: readChords(t.chords), tune: readTune(t.tune) }));
    const { lead, answer, texture } = piece, plain: Texture = texture === 'roll' ? 'broken' : 'roll', pad = full ? 1 : 0.8;
    const part = (theme: typeof a, options: Partial<Section>): Section => ({ ...theme, lead, texture, pad, free: 0, force: 1, ...options });
    this.#sections = [
      part({ chords: a.chords.slice(0, 4), tune: a.tune.slice(0, 4) }, { lead: null, texture: full ? texture : 'roll', force: 0.75 }),
      part(a, { pad: full ? pad : 0, force: 0.9 }),
      part(a, { free: 0.5, texture: random() < 0.5 ? texture : plain, double: full ? 'mallet' : undefined }),
      part(b, { lead: answer, pad: 1 }),
      ...(full || random() < 0.5 ? [part(b, { free: 0.6, lead, double: full ? 'accordion' : undefined, texture: plain, force: 0.95 })] : []),
      part(a, { free: 0.35, lead: random() < 0.5 && !full ? answer : lead, double: full ? 'horn' : undefined, force: 0.85 }),
      ...(random() < 0.4 || night > 0.6 ? [part(a, { free: 0.7, lead: lead === 'piano' ? 'mallet' : 'piano', texture: 'roll', pad: 0.6, force: 0.7 })] : []),
      // Home, and let it ring.
      part({ chords: a.chords.slice(0, 1), tune: [[{ degree: 7, at: 0, length: piece.bar }]] }, { lead: 'piano', texture: 'roll', force: 0.65 }),
    ];
  }
  /** Lets a phrase breathe: notes are dropped, lean on their upper neighbour, or arrive late. */
  #phrase(bar: Step[], free: number): Step[] {
    return bar.flatMap((step): Step[] => {
      const { degree, at, length } = step, dice = this.random();
      if (degree === null || dice > free) return [step];
      if (at > 0 && length <= 2 && dice < free * 0.3) return [];
      if (length >= 6 && dice < free * 0.6) return [{ ...step, length: length - 2 }, { degree: degree - 1, at: at + length - 2, length: 1 }, { degree, at: at + length - 1, length: 1 }];
      if (length === 4 && dice < free * 0.6) return [{ ...step, length: 2 }, { degree: degree + 1, at: at + 2, length: 1 }, { degree, at: at + 3, length: 1 }];
      return at > 0 && length > 2 ? [{ degree, at: at + 1, length: length - 1 }] : [step];
    });
  }
  /** Writes the next bar at time `at` and gives its length, or 0 when the piece is over. */
  next(at: number): number {
    const section = this.#sections[this.#section], { piece, random } = this;
    if (!section) return 0;
    const index = this.#bar, chord = section.chords[index], q = this.#beat, width = piece.bar * q, final = this.#section === this.#sections.length - 2;
    const same = (i: number): boolean => section.chords[i]?.root === chord.root && section.chords[i].alter.size === chord.alter.size;
    const fresh = index === 0 || !same(index - 1), tune = section.lead ? this.#phrase(section.tune[index], section.free) : [];
    let held = 1;
    while (fresh && same(index + held)) held++;
    const heard = section.lead ? section.tune.slice(index, index + held).flat().flatMap(s => (s.degree === null || s.length < 2 ? [] : [pitch(piece, this.#tonic, chord, s.degree)])) : [];
    if (fresh) {
      this.#last = voicing(piece, this.#tonic, chord, heard, this.#last, this.full || piece.texture === 'roll' ? 4 : 3);
      this.#bass = bassNote(piece, this.#tonic, chord);
    }
    const voices = this.#last, tones = [0, 2, 4, 6, 8].map(n => pitch(piece, this.#tonic, chord, chord.root + n) % 12);
    // The bar swells to the middle of the eight and the last bars broaden.
    const force = section.force * (0.86 + 0.2 * Math.sin((Math.PI * (index + 1)) / 9)) * mix(1, 0.8, this.night), slow = final && index > 5 ? 1 + 0.05 * (index - 5) : 1;
    const say = (part: Played['part'], voice: Voice, midi: number, when: number, length: number, gain: number, strong = false): void =>
      this.play({ part, voice, midi, at: at + when * q * slow + random() * 0.014, length: length * q * slow, gain: gain * force * (0.92 + random() * 0.16), chord: tones, strong });
    if (section.pad && fresh) {
      say('bass', 'pad', this.#bass + 12 > 52 ? this.#bass : this.#bass + 12, 0, held * piece.bar, 0.6 * section.pad);
      for (const n of voices) say('chord', 'pad', n, 0, held * piece.bar, 0.75 * section.pad);
    }
    if (fresh || section.texture === 'waltz' || random() < 0.4) say('bass', 'piano', this.#bass, 0, piece.bar, fresh ? 0.5 : 0.36);
    if (section.texture === 'waltz') {
      for (const beat of [2, 4]) if (random() < 0.86) for (const n of voices.slice(-3)) say('chord', 'piano', n, beat, 1.6, beat === 2 ? 0.2 : 0.16);
    } else if (section.texture === 'broken') {
      const climb = [0, 1, 2, 1, voices.length - 1, 1, 0, 1];
      for (let k = 1; k < piece.bar; k++) if (random() < (k % 2 ? 0.42 : 0.8)) say('chord', 'piano', voices[climb[k] % voices.length], k, piece.bar - k + 0.5, k % 2 ? 0.2 : 0.27);
    } else if (fresh || random() < 0.35) {
      voices.forEach((n, k) => say('chord', 'piano', n, (fresh ? 0 : piece.bar / 2) + k * 0.09, piece.bar * (fresh ? 1 : 0.5), fresh ? 0.27 : 0.18));
    }
    for (const { degree, at: when, length } of tune) {
      if (degree === null) continue;
      const midi = pitch(piece, this.#tonic, chord, degree), strong = when === 0 && length >= 2, gain = (strong ? 0.8 : 0.66) + 0.012 * (midi - 70);
      const sing = section.lead!, tail = sing === 'piano' || sing === 'mallet' ? length + 0.2 : length * 0.94;
      say('tune', sing, midi, when, tail, gain, strong);
      if (section.double) say('tune', section.double, section.double === 'mallet' ? midi + 12 : midi, when, length * 0.94, gain * 0.35, strong);
    }
    // In an empty bar a mallet remembers the chord from far away.
    if (section.lead && tune.every(s => s.degree === null) && random() < 0.6) {
      voices.slice(-2).forEach((n, k) => say('chord', 'mallet', n + 12, piece.bar / 2 - 1 + k * (1 + Math.floor(random() * 2)), 3, 0.32 - k * 0.06));
    }
    if (++this.#bar >= section.chords.length) [this.#bar, this.#section] = [0, this.#section + 1];
    return width * slow;
  }
}

export class Music {
  #out: GainNode; #wet: GainNode; #desk = {} as Record<Voice, GainNode>; #live = new Set<AudioBufferSourceNode>();
  #now: Performance | null = null; #due: number; #menu: boolean | null = null; #recent: string[] = []; #clear = 0;
  constructor(readonly deck: Deck, out: AudioNode, room: AudioNode, readonly heard?: (note: Played) => void) {
    this.#out = deck.gain(1, out);
    this.#wet = deck.gain(1, room);
    for (const voice of Object.keys(DESK) as Voice[]) {
      const { gain, pan, room: wet } = DESK[voice];
      this.#desk[voice] = deck.gain(gain, deck.pan(pan, this.#out, deck.gain(wet, this.#wet)));
    }
    this.#due = deck.now + 0.4;
  }
  update(menu: boolean, night: number): void {
    const { deck } = this, { now } = deck;
    if (this.#menu !== null && menu !== this.#menu) this.#leave(menu ? 1.5 : 14 + deck.random() * 12);
    this.#menu = menu;
    if (this.#clear && now > this.#clear) {
      for (const source of this.#live) source.stop();
      this.#clear = 0;
      for (const bus of [this.#out, this.#wet]) { bus.gain.cancelScheduledValues(now); bus.gain.setValueAtTime(1, now + 0.05); }
    }
    while (!this.#clear && this.#due < now + 0.4) {
      // After a stall the music goes on from where it was instead of catching up.
      const at = Math.max(this.#due, now + 0.06);
      this.#now ??= this.#choose(menu, night);
      const length = this.#now.next(at);
      if (!length) this.#now = null;
      this.#due = at + (length || (menu ? 7 : 45 + deck.random() * 55));
    }
  }
  #leave(pause: number): void {
    const { now } = this.deck;
    this.#now = null;
    this.#clear = now + 4;
    this.#due = now + 4.2 + pause;
    for (const bus of [this.#out, this.#wet]) bus.gain.setTargetAtTime(0, now, 0.8);
  }
  #choose(menu: boolean, night: number): Performance {
    const { random } = this.deck, fits = (p: Piece): number => 0.15 + (1 - Math.abs(p.night - night)) ** 2;
    const free = PIECES.filter(p => !this.#recent.includes(p.name));
    let dice = random() * free.reduce((sum, p) => sum + fits(p), 0);
    const piece = menu ? PIECES[0] : free.find(p => (dice -= fits(p)) <= 0) ?? free[0];
    this.#recent = [piece.name, ...this.#recent].slice(0, 3);
    return new Performance(piece, clamp(night), menu, random, note => this.#play(piece.name, note));
  }
  #play(piece: string, note: Omit<Played, 'piece'>): void {
    const { voice, midi, at, length, gain } = note, { deck } = this, { low, high, step } = RANGE[voice], pad = voice === 'pad';
    const root = Math.min(low + Math.round((Math.max(midi, low) - low) / step) * step, high), loop = pad || voice === 'horn' || voice === 'accordion';
    const level = deck.gain(loop ? 0 : gain, this.#desk[voice]), end = at + length, fall = pad ? 0.7 : loop ? 0.12 : 0.28;
    // Breath and bellows open the tone as the note swells.
    const tone = loop && !pad ? deck.filter('lowpass', 420, 0.3, level) : null;
    tone?.frequency.setTargetAtTime(voice === 'horn' ? 1500 : 2100, at, 0.14).setTargetAtTime(700, end, 0.15);
    if (loop) level.gain.setValueAtTime(0, at).linearRampToValueAtTime(gain, at + Math.min(pad ? 1.6 : 0.16, length / 2));
    level.gain.setTargetAtTime(0, end, fall);
    const source = deck.source(voice + root, tone ?? level, 2 ** ((midi - root) / 12), loop);
    source.start(at, loop ? deck.random() * source.buffer!.duration : 0);
    source.stop(end + fall * 8);
    this.#live.add(source);
    source.onended = () => { this.#live.delete(source); level.disconnect(); };
    this.heard?.({ ...note, piece });
  }
}
