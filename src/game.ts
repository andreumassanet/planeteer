/** What the interface may ask of the game; `main.ts` answers. */
import type { Landmark } from './landmarks/landmark.ts';
import type { Peers } from './net/peers.ts';
import type { Atlas } from './planet/atlas.ts';
import type { Controls } from './plane/controls.ts';
import type { Flight } from './plane/flight.ts';
import type { Store } from './settings.ts';
import type { Sound } from './sound/sound.ts';

export type Scene = 'loading' | 'hangar' | 'leaving' | 'flying' | 'travelling';

export interface Game {
  readonly scene: Scene;
  /** Seen from the seat, where the plane has dials of its own. */
  readonly inside: boolean;
  /** How much of the ground wanted now is there, 0 to 1. */
  readonly progress: number;
  readonly flight: Flight;
  readonly controls: Controls;
  readonly atlas: Atlas;
  readonly landmarks: readonly Landmark[];
  readonly peers: Peers;
  readonly settings: Store;
  readonly sound: Sound;
  /** Hours of the day here, 0 to 24. */
  readonly clock: number;
  /** The pilots in sight, on the screen from 0 to 1. */
  labels(): readonly { id: number; name: string; x: number; y: number; distance: number }[];
  /** Above the plane in the hangar, a little to the right, on the screen from 0 to 1; nothing while there is no plane to name. */
  tag(): { x: number; y: number } | null;
  /** Out of the hangar and onto the water. */
  fly(): void;
  /** Back to the hangar. */
  home(): void;
  /** Behind a cloud, to another place of the world. Does nothing while a journey is under way. */
  travel(lat: number, lon: number, options?: { altitude?: number; heading?: number }): Promise<void>;
  /** The view without the interface, painted at this size. */
  picture(width: number, height: number): Promise<ImageBitmap>;
}
