/**
 * The pieces. Melodies are scale degrees with a length in quavers, `'` an octave up, `,` one down, `.` a rest,
 * a bar between strokes. Harmony is one degree a bar; `+4` or `-6` after it raises or lowers that degree of the
 * scale while the chord lasts, for the melody as well.
 */
import type { Voice } from './instruments.ts';

export type Texture = 'roll' | 'broken' | 'waltz';
interface Theme { chords: string; tune: string }
export interface Piece {
  name: string; tonic: number; scale: number[]; tempo: number; bar: 6 | 8; night: number;
  lead: Voice; answer: Voice; texture: Texture; a: Theme; b: Theme;
}

const IONIAN = [0, 2, 4, 5, 7, 9, 11], DORIAN = [0, 2, 3, 5, 7, 9, 10], LYDIAN = [0, 2, 4, 6, 7, 9, 11];
const MIXOLYDIAN = [0, 2, 4, 5, 7, 9, 10], AEOLIAN = [0, 2, 3, 5, 7, 8, 10];
/** The first is the theme of the hangar. `night` is how much the piece belongs to the dark. */
export const PIECES: Piece[] = [
  { name: 'Promenade', tonic: 65, scale: IONIAN, tempo: 86, bar: 6, night: 0.3, lead: 'piano', answer: 'accordion', texture: 'waltz',
    a: { chords: '1 1 3 3 4 4-6 1 1', tune: "5/4 6/2 | 5/2 3/4 | 7/4 1'/2 | 7/2 5/4 | 6/4 1'/2 | 1'/2 6/4 | 5/6 | ./6" },
    b: { chords: '6 6 2+4 2 5 5 1 1', tune: "1'/4 7/2 | 1'/2 3'/4 | 2'/4 1'/2 | 6/6 | 7/4 6/2 | 5/2 2'/4 | 1'/6 | ./6" } },
  { name: 'Islands in the Morning', tonic: 67, scale: LYDIAN, tempo: 68, bar: 8, night: 0.1, lead: 'piano', answer: 'mallet', texture: 'broken',
    a: { chords: '1 1 2 2 6 6 2 1', tune: "3/3 4/1 5/4 | ./4 7/2 5/2 | 6/3 5/1 4/4 | ./8 | 3/3 4/1 5/2 1'/2 | 6/4 5/2 3/2 | 4/3 3/1 2/4 | 3/8" },
    b: { chords: '3 3 6 6 5 5 2 2', tune: "7/4 5/2 7/2 | 2'/6 ./2 | 1'/4 5/2 6/2 | 3/6 ./2 | 5/3 6/1 7/4 | 2'/2 7/2 5/4 | 6/4 1'/4 | 6/4 ./4" } },
  { name: 'Slow River', tonic: 62, scale: DORIAN, tempo: 60, bar: 8, night: 0.8, lead: 'mallet', answer: 'horn', texture: 'roll',
    a: { chords: '1 1 4 4 3 7 1 1', tune: "5/6 4/1 3/1 | 5/4 ./4 | 6/4 1'/2 6/2 | 4/6 ./2 | 5/3 3/1 5/4 | 4/2 2/2 4/4 | 3/4 1/4 | ./8" },
    b: { chords: '3 3 7 7 4 4 5 5', tune: "7/4 1'/2 2'/2 | 7/6 ./2 | 6/4 7/2 6/2 | 4/6 ./2 | 1'/4 6/4 | 4/6 ./2 | 5/3 4/1 2/4 | 5/4 ./4" } },
  { name: 'Café on the Quay', tonic: 62, scale: AEOLIAN, tempo: 90, bar: 6, night: 0.5, lead: 'accordion', answer: 'piano', texture: 'waltz',
    a: { chords: '1 1 4 4 5+7 5+7 1 1', tune: "5/4 4/2 | 3/2 1/4 | 6/4 5/2 | 4/6 | 5/2 7/2 2'/2 | 4/4 2/2 | 3/6 | ./6" },
    b: { chords: '6 6 3 3 4 4 5+7 5+7', tune: "1'/4 7/2 | 6/2 3/4 | 7/4 6/2 | 5/6 | 6/2 4/2 1'/2 | 6/4 4/2 | 7/4 2'/2 | 5/4 ./2" } },
  { name: 'High Clouds', tonic: 63, scale: IONIAN, tempo: 52, bar: 8, night: 1, lead: 'piano', answer: 'horn', texture: 'roll',
    a: { chords: '1 1 4 4 6 6 4 5', tune: "5/4 3'/4 | 2'/6 ./2 | 1'/4 6/4 | 5/6 ./2 | 3/4 1'/4 | 5/6 ./2 | 6/4 4/4 | 5/6 ./2" },
    b: { chords: '2 2 3 3 4 4-6 1 1', tune: "4/4 6/4 | 1'/6 ./2 | 7/4 5/4 | 2'/6 ./2 | 1'/4 6/2 1'/2 | 1'/6 ./2 | 5/4 3/4 | ./8" } },
  { name: 'Southern Wind', tonic: 69, scale: MIXOLYDIAN, tempo: 78, bar: 6, night: 0.2, lead: 'mallet', answer: 'piano', texture: 'broken',
    a: { chords: '1 1 7 7 4 4 1 1', tune: "1'/3 7/1 5/2 | 3/6 | 4/3 5/1 2/2 | 2/4 ./2 | 6/3 5/1 4/2 | 1/6 | 3/2 5/4 | ./6" },
    b: { chords: '5 5 4 4 7 7 1 1', tune: "5/3 7/1 2'/2 | 7/6 | 1'/3 7/1 6/2 | 4/4 ./2 | 2'/3 1'/1 7/2 | 6/2 4/4 | 5/6 | ./6" } },
];

/** A melody note: a degree counted from the tonic (0), so 7 is the octave; `null` rests. */
export interface Step { degree: number | null; at: number; length: number }
export interface Chord { root: number; alter: Map<number, number> }

export const readTune = (tune: string): Step[][] => tune.split('|').map(bar => {
  let at = 0;
  return bar.trim().split(/\s+/).map(token => {
    const [, name, octave, length] = /^([1-7.])([',]?)\/(\d)$/.exec(token)!;
    const step = { degree: name === '.' ? null : Number(name) - 1 + (octave === "'" ? 7 : octave === ',' ? -7 : 0), at, length: Number(length) };
    at += step.length;
    return step;
  });
});

export const readChords = (chords: string): Chord[] => chords.split(' ').map(token => {
  const [, root, sign, degree] = /^(\d)(?:([+-])(\d))?$/.exec(token)!;
  return { root: Number(root) - 1, alter: new Map(sign ? [[Number(degree) - 1, sign === '+' ? 1 : -1]] : []) };
});

export function pitch(piece: Piece, tonic: number, chord: Chord, degree: number): number {
  const step = ((degree % 7) + 7) % 7;
  return tonic + piece.scale[step] + (chord.alter.get(step) ?? 0) + 12 * Math.floor(degree / 7);
}
