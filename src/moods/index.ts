import { Vector3 } from 'three';
import { shared } from '../render/glsl.ts';
import { AIR, weigh, type Air } from './air.ts';
import { alpine } from './alpine.ts';
import { altiplano } from './altiplano.ts';
import { atlantic } from './atlantic.ts';
import { autumn } from './autumn.ts';
import { heartland } from './heartland.ts';
import { jade } from './jade.ts';
import { jungle } from './jungle.ts';
import { lagoon } from './lagoon.ts';
import { HOURS, Mixer, snowlineAt, type LandPaint, type LightPaint, type Mood } from './mood.ts';
import { nordic } from './nordic.ts';
import { polar } from './polar.ts';
import { redrock } from './redrock.ts';
import { riviera } from './riviera.ts';
import { saffron } from './saffron.ts';
import { sahara } from './sahara.ts';
import { savanna } from './savanna.ts';
import { steppe } from './steppe.ts';
import { taiga } from './taiga.ts';
import { ukiyo } from './ukiyo.ts';

/** In the order the baked map numbers them. */
export const MOODS: Mood[] = [
  riviera, atlantic, heartland, alpine, nordic, taiga, polar, steppe, sahara,
  redrock, savanna, jungle, lagoon, ukiyo, jade, saffron, altiplano, autumn,
];

/** When each light is at its fullest, by the clock. */
const FULL: [number, number][] = [[0, 0], [4.6, 0], [6.6, 1], [8.4, 2], [15.8, 2], [18.9, 3], [19.6, 3], [21.2, 0], [24, 0]];
const smooth = (a: number, b: number, v: number): number => { const t = Math.min(Math.max((v - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };

/** The sky over the plane: the region's colours at this hour, and where the sun stands. */
export class Weather {
  readonly mixer = new Mixer(MOODS);
  private readonly hours = new Float32Array(HOURS.length);
  private readonly shares = new Float32Array(MOODS.length);

  /** Slides towards a region; at once with `dt` Infinity. */
  drift(target: ArrayLike<number>, dt: number): void {
    const k = 1 - Math.exp(-dt / 6);
    for (let i = 0; i < this.shares.length; i++) this.shares[i]! += (target[i]! - this.shares[i]!) * k;
  }

  /** What hangs in the sky here and now. */
  readonly air = Object.fromEntries(AIR.map(k => [k, 0])) as unknown as Air;

  set(clock: number, lat: number, x = 0, z = 0): { land: LandPaint; light: LightPaint; air: Air } {
    const t = ((clock % 24) + 24) % 24;
    this.hours.fill(0);
    for (let i = 0; i < FULL.length - 1; i++) {
      const [a, from] = FULL[i]!, [b, to] = FULL[i + 1]!;
      if (t < a || t > b) continue;
      const k = smooth(a, b, t);
      this.hours[from]! += 1 - k; this.hours[to]! += k;
      break;
    }
    this.mixer.mix(this.shares, this.hours);
    const { light, land } = this.mixer;
    land.snowline = snowlineAt(land.snowline, lat);

    // The sun by day, the moon by night. While one hands over to the other the light is flat.
    const day = t > 5.2 && t < 20.4, along = day ? (t - 5.2) / 15.2 : (((t + 24 - 20.4) % 24) / 8.8);
    const flat = Math.min(smooth(5.2, 5.9, t) + smooth(5.2, 4.6, t), 1) * Math.min(smooth(20.4, 19.7, t) + smooth(20.4, 21, t), 1);
    const high = (day ? 7 + 44 * Math.sin(along * Math.PI) ** 0.9 : 16 + 26 * Math.sin(along * Math.PI)) * (1 - 0.35 * Math.min(Math.abs(lat) / 80, 1));
    // From the north it stands in the south; over the line it goes by overhead.
    const azimuth = ((90 + 180 * along) * Math.PI) / 180, south = Math.min(Math.max(lat / 5, -1), 1);
    const stand = (to: Vector3, degrees: number): Vector3 => { const h = (degrees * Math.PI) / 180; return to.set(Math.sin(azimuth) * Math.cos(h), Math.sin(h), -Math.cos(azimuth) * Math.cos(h) * south).normalize(); };
    stand(shared.uSun.value, high);
    // The disc sits on the horizon while its light still comes in over the hills.
    const up = day ? Math.min(t - 5.8, 20 - t) : Math.min((t + 24 - 20.6) % 24, (28.9 - t) % 24);
    shared.uMoon.value = day ? 0 : 1;
    stand(shared.uDiscAt.value, Math.min(high, day ? -1 + 6 * up + up * Math.abs(up) : -5 + 12 * up));
    const tint = light.tint, shade = light.shade;
    (shared.uSunTint.value as Vector3).set(shade.r + (tint.r - shade.r) * flat, shade.g + (tint.g - shade.g) * flat, shade.b + (tint.b - shade.b) * flat);
    shared.uShadeTint.value.set(shade.r, shade.g, shade.b);
    shared.uHazeNear.value.copy(light.haze.near); shared.uHazeFar.value.copy(light.haze.far); shared.uHazeSun.value.copy(light.haze.sun);
    shared.uHazeRange.value = light.range;
    shared.uNight.value = Math.max(smooth(18.6, 20.6, t), 1 - smooth(5, 6.6, t));
    weigh(this.mixer.air, this.hours, x, z, this.air);
    return { land, light, air: this.air };
  }
}
