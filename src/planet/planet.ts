import { Group, type Object3D, type PerspectiveCamera, type WebGLRenderer } from 'three';
import { LANDMARKS } from '../landmarks/index.ts';
import { Stand } from '../landmarks/stand.ts';
import { MOODS, Weather } from '../moods/index.ts';
import type { Atlas } from './atlas.ts';
import { latOf, scaleAt } from './chart.ts';
import { createClouds } from './clouds.ts';
import { createFlora, type Flora } from './flora.ts';
import { createLand } from './land.ts';
import { Layers } from './layers.ts';
import { createSea } from './sea.ts';
import { createSky } from './sky.ts';
import { createTowns, type Towns } from './towns.ts';

/** Everything that is not a plane. */
export interface Planet {
  group: Group;
  /** What casts no shadow. */
  hidden: Object3D[];
  layers: Layers;
  stand: Stand;
  flora: Flora;
  towns: Towns;
  /** Before the camera is placed: the ground and the light. `fresh` jumps to the place's colours. */
  prepare(x: number, z: number, clock: number, dt: number, fresh: boolean): void;
  /** Once it is: what is in its sight. */
  show(x: number, z: number, camera: PerspectiveCamera, dt: number): void;
  /** Units that stand on the ground there. */
  top(x: number, z: number): number;
  /** Height of the land under a point of the drawn frame, over the sea. */
  under(x: number, z: number, at: { x: number; z: number }): number;
}

export function createPlanet(renderer: WebGLRenderer, atlas: Atlas, base: string): Planet {
  const layers = new Layers(renderer, base), weather = new Weather(), stand = new Stand(layers);
  const sky = createSky(), land = createLand(), sea = createSea(), clouds = createClouds(), group = new Group(), taken = (x: number, z: number): boolean => stand.taken(x, z), towns = createTowns(layers, atlas, taken), flora = createFlora(renderer, layers, atlas, MOODS, taken, towns.verge), shares = new Float32Array(MOODS.length);
  group.add(sky.mesh, land.mesh, stand.group, flora.group, sea.mesh, clouds.mesh);
  group.add(towns.group);
  let amount = 0;
  return {
    group, layers, stand, flora, towns, hidden: [flora.plain, sky.mesh, land.mesh, sea.mesh, clouds.mesh],
    prepare(x, z, clock, dt, fresh) {
      layers.update(x, z, dt, fresh || layers.settled() < 0.9);
      atlas.moods(x, z, shares);
      weather.drift(shares, fresh ? Infinity : dt);
      const seen = weather.set(clock, latOf(z));
      land.use(seen.land);
      flora.use(seen.land);
      for (const part of [sea, sky, clouds]) part.use(seen.light);
      amount = seen.clouds;
    },
    show(x, z, camera: PerspectiveCamera, dt) {
      land.update(camera, x, z);
      clouds.update(x, z, amount, dt);
      stand.update(x, z, dt);
      flora.update(x, z, camera, dt);
      towns.update(x, z, camera, dt);
    },
    top: (x, z) => Math.max(stand.top(x, z), flora.top(x, z), towns.top(x, z)),
    under: (x, z, at) => { const s = scaleAt(at.z); return Math.max(layers.height(at.x + x / s, at.z + z / s), 0); },
  };
}
export const landmarks = [...LANDMARKS.values()];
