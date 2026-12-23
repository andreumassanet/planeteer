/** Which notes of a chord are played, and where, so that every voice moves as little as it can. */
import { pitch, type Chord, type Piece } from './scores.ts';

const apart = (a: number, b: number): number => { const d = (((a - b) % 12) + 12) % 12; return Math.min(d, 12 - d); };
/** The upper notes of a chord, best first, without any that would rub a semitone against the tune. */
function tones(piece: Piece, tonic: number, chord: Chord, tune: number[], count: number): number[] {
  const root = pitch(piece, tonic, chord, chord.root), chosen: number[] = [];
  for (const above of [2, 6, 4, 0, 8]) {
    const note = pitch(piece, tonic, chord, chord.root + above);
    const rubs = tune.some(n => apart(n, note) === 1) || chosen.some(n => apart(n, note) === 1) || (above === 8 && apart(root, note) === 1);
    if (!rubs && chosen.length < count) chosen.push(note);
  }
  return chosen;
}
/** The way to lay a chord out that is nearest the last one, open, and under the tune. */
export function voicing(piece: Piece, tonic: number, chord: Chord, tune: number[], last: number[], count: number): number[] {
  const low = 51, high = 72, roof = Math.min(high, ...tune.map(n => n - 1));
  let ways: number[][] = [[]];
  for (const tone of tones(piece, tonic, chord, tune, count)) {
    const places: number[] = [];
    for (let n = low + ((((tone - low) % 12) + 12) % 12); n <= high; n += 12) places.push(n);
    ways = ways.flatMap(way => places.map(n => [...way, n]));
  }
  let best: number[] = [], least = Infinity;
  for (const way of ways) {
    way.sort((a, b) => a - b);
    let cost = last.length ? 0 : Math.abs(way[0] - 55);
    for (const n of last) cost += Math.min(...way.map(m => Math.abs(m - n)));
    for (const n of way) if (last.length) cost += Math.min(...last.map(m => Math.abs(m - n)));
    way.forEach((n, i) => {
      const gap = i ? n - way[i - 1] : 5;
      cost += (gap < 3 ? 5 : gap > 9 ? 2 : 0) + Math.max(0, n - roof) * 2;
    });
    if (cost < least) [best, least] = [way, cost];
  }
  return best;
}
/** The root of a chord in the octave of the bass. */
export const bassNote = (piece: Piece, tonic: number, chord: Chord): number => 38 + ((pitch(piece, tonic, chord, chord.root) - 38) % 12 + 12) % 12;
