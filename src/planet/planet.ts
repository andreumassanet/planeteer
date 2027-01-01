import { Group, type Object3D, type PerspectiveCamera, type WebGLRenderer } from 'three';
import { LANDMARKS } from '../landmarks/index.ts';
import { Stand } from '../landmarks/stand.ts';
import { createLife } from '../life/life.ts';
import { MOODS, Weather } from '../moods/index.ts';
import type { Atlas } from './atlas.ts';
import { latOf, scaleAt } from './chart.ts';
import { createClouds } from './clouds.ts';
import { createShade } from './overcast.ts';
import { createFalls } from './falls.ts';
import { createFlora, type Flora } from './flora.ts';
import { createGrass, type Grass } from './grass.ts';
import { useGround } from './ground.ts';
import { createFog } from './fog.ts';
import { createLand } from './land.ts';
import { Layers } from './layers.ts';
import { type Mould, mouldsOf } from './mould.ts';
import { createMotes } from './motes.ts';
import { createSea } from './sea.ts';
import type { Showers } from './showers.ts';
import { createSky } from './sky.ts';
import { swellAt } from './swell.ts';
import { createTowns, type Towns } from './towns.ts';

/** Everything that is not a plane. */
export interface Planet {
  group: Group;
  /** What casts no shadow. */
  hidden: Object3D[];
  layers: Layers;
  stand: Stand;
  flora: Flora;
  grass: Grass;
  towns: Towns;
  /** The rain: how much falls on the eye, and the thunder as it arrives. */
  showers: Showers;
  /** Before the camera is placed: the ground and the light. `fresh` jumps to the place's colours; `spare` builds with all the time there is, behind a curtain. */
  prepare(x: number, z: number, clock: number, dt: number, fresh: boolean, spare: boolean): void;
  /** Once it is: what is in its sight. */
  show(x: number, z: number, camera: PerspectiveCamera, dt: number, spare: boolean): void;
  /** Units round the eye within which all that stands on the ground is there. */
  stands(): number;
  /** Units that stand on the ground there. */
  top(x: number, z: number): number;
  /** Units the sea stands over its mean there, as it rolls. */
  swell(x: number, z: number): number;
  /** Height of the land under a point of the drawn frame, over the sea. */
  under(x: number, z: number, at: { x: number; z: number }): number;
}

export function createPlanet(renderer: WebGLRenderer, atlas: Atlas, base: string, moulds: Mould[]): Planet {
  const layers = new Layers(renderer, base, [...[...LANDMARKS.values()].flatMap(mouldsOf), ...moulds]), weather = new Weather(), stand = new Stand(layers);
  const sky = createSky(renderer), land = createLand(), sea = createSea(), clouds = createClouds((x, z) => layers.height(x, z), createShade(renderer)), fog = createFog(sky.sheet, (x, z) => layers.height(x, z)), group = new Group(), taken = (x: number, z: number): boolean => stand.taken(x, z), towns = createTowns(layers, atlas, taken), flora = createFlora(renderer, layers, atlas, MOODS, taken, towns.verge), grass = createGrass(renderer, layers), motes = createMotes(), falls = createFalls(layers, (x, z, units) => stand.reserve(x, z, units)), shares = new Float32Array(MOODS.length), life = createLife(layers, atlas, (x, z) => !taken(x, z) && !towns.built(x, z));
  group.add(sky.mesh, land.mesh, stand.group, flora.group, grass.group, sea.mesh, clouds.group, fog.mesh);
  group.add(towns.group, life.group, motes.mesh, falls.group);
  sky.mesh.name = 'sky'; sea.mesh.name = 'sea'; clouds.group.name = 'clouds'; fog.mesh.name = 'fog'; life.group.name = 'life';
  let jumped = true, hour = 12;
  return {
    group, layers, stand, flora, grass, towns, showers: clouds.showers, hidden: [flora.plain, grass.group, motes.mesh, falls.group, sky.mesh, land.mesh, sea.mesh, clouds.group, fog.mesh, ...life.hidden],
    prepare(x, z, clock, dt, fresh, spare) {
      // A plane at full boost may outrun its ground, which then has to hurry too.
      layers.update(x, z, dt, spare || layers.settled() < 0.9);
      atlas.moods(x, z, shares);
      weather.drift(shares, fresh ? Infinity : dt);
      hour = clock;
      const seen = weather.set(clock, latOf(z), x, z);
      useGround(seen.land, x, z, fresh ? Infinity : dt);
      flora.use(seen.land);
      sea.use(seen.light, seen.land);
      sky.use(seen.light, seen.air); clouds.use(seen.light, seen.air); fog.use(seen.light, seen.air);
      jumped ||= fresh;
    },
    stands: () => Math.min(towns.stands(), flora.stands(), stand.missing),
    show(x, z, camera: PerspectiveCamera, dt, spare) {
      land.update(camera, x, z);
      sea.update(-layers.coast(x, z));
      sky.update(x, z, dt);
      stand.update(x, z, jumped ? Infinity : dt);
      clouds.update(x, z, camera, dt, jumped); fog.update(x, z, camera.position.y, dt, jumped); jumped = false;
      flora.update(x, z, camera, dt, spare);
      grass.update(x, z, camera, stand.rounds(x, z), dt);
      falls.update(x, z, dt);
      motes.update(x, z, scaleAt(z), latOf(z), shares, layers, camera, dt);
      towns.update(x, z, camera, dt, spare);
      life.update(x, z, camera, hour, dt);
    },
    top: (x, z) => Math.max(stand.top(x, z), flora.top(x, z), towns.top(x, z)),
    swell: (x, z) => swellAt(x, z, -layers.coast(x, z)),
    under: (x, z, at) => { const s = scaleAt(at.z); return Math.max(layers.height(at.x + x / s, at.z + z / s), 0); },
  };
}
export const landmarks = [...LANDMARKS.values()];
