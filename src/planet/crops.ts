/** Places known for what grows there: it takes some of the fields of its region. */
import type { LandPaint } from '../moods/mood.ts';
import { Color } from 'three';
import { kilometres } from './chart.ts';
import type { Growth } from './grass-kinds.ts';

type Sown = [slot: number, kind: Growth, colour: string];
const vines: Sown[] = [[0, 'vine', '#93a94e'], [2, 'vine', '#7f9c48'], [3, 'vine', '#a8b45a'], [5, 'vine', '#8aa24a']];
const lavender: Sown[] = [[0, 'lavender', '#a58fd6'], [1, 'lavender', '#9079c8'], [3, 'lavender', '#b39fdf'], [4, 'wheat', '#f0cf74'], [5, 'lavender', '#8a74c4']];
const suns: Sown[] = [[0, 'sunflower', '#f3bb2c'], [3, 'sunflower', '#f7c93e']];
const tea: Sown[] = [[0, 'tea', '#6fae52'], [1, 'tea', '#5a9f4b'], [3, 'tea', '#82b95a'], [4, 'tea', '#4c9148']];
const tulips: Sown[] = [[0, 'tulip', '#e8503f'], [2, 'tulip', '#f7c93a'], [3, 'tulip', '#ef86b4'], [5, 'tulip', '#f39a3c']];
const canola: Sown[] = [[0, 'bloom', '#ffd92e'], [2, 'bloom', '#fbe04a'], [3, 'bloom', '#f6d02c']];
const roses: Sown[] = [[0, 'bloom', '#f08ab0'], [3, 'bloom', '#f7b4cc']];

/** Latitude, longitude, how far it reaches in kilometres, and what is sown. */
const PLACES: [number, number, number, Sown[]][] = [
  [52.3, 4.6, 45, tulips], [52.75, 4.85, 35, tulips], [48.4, -122.36, 25, tulips],
  [43.85, 6.0, 55, lavender], [44.15, 5.4, 45, lavender], [43.35, 142.4, 40, lavender],
  [43.35, 11.3, 75, [suns[0]!, vines[1]!, [3, 'vine', '#a8b45a']]], [37.45, -5.2, 100, suns], [48.8, 33, 380, suns], [44.3, 27, 160, suns], [39, -99.5, 220, [suns[0]!]],
  [49.05, 3.95, 40, vines], [44.9, -0.4, 55, vines], [47.1, 4.85, 45, vines], [49.9, 7.1, 45, vines], [48.2, 7.35, 35, vines], [42.45, -2.5, 50, vines], [41.17, -7.6, 45, vines], [38.45, -122.45, 50, vines],
  [-33, -68.8, 55, vines], [-33.9, 18.95, 45, vines], [-34.5, 138.95, 45, vines], [-41.5, 173.85, 40, vines], [44.7, 8.05, 40, vines],
  [27, 88.25, 45, tea], [26.9, 94.4, 130, tea], [10.1, 77.05, 45, tea], [6.95, 80.7, 45, tea], [34.85, 138.2, 45, tea], [30.2, 120.1, 40, tea],
  [24.9, 104.3, 60, canola], [51.4, 0.6, 90, [[2, 'bloom', '#f7dc3c']]], [54, 11.5, 130, [[1, 'bloom', '#ffe03a']]], [52.5, -112, 260, [[0, 'bloom', '#f7dd40']]],
  [42.62, 25.1, 40, roses],
];

const colour = new Color();
/** Changes what the fields of a region bear where a place is known for something else. */
export function sowKnown(paint: LandPaint, lat: number, lon: number): void {
  for (const [a, b, reach, sown] of PLACES) {
    if (Math.abs(a - lat) > 6) continue;
    const far = kilometres(a, b, lat, lon) / reach;
    if (far > 1.25) continue;
    const share = Math.min((1.25 - far) * 4, 1);
    paint.crops = [...paint.crops];
    for (const [slot, kind, hex] of sown) { paint.fields[slot]!.lerp(colour.set(hex), share); if (share > 0.5) paint.crops[slot] = kind; }
    return;
  }
}
