/**
 * Things to look at that move by themselves. Each is a pure function of its place and the clock on the wall,
 * so every pilot sees the same ship at the same spot and nothing goes over the network.
 */
import { Frustum, Group, Matrix4, type Object3D, type PerspectiveCamera, Sphere } from 'three';
import type { Atlas } from '../planet/atlas.ts';
import { scaleAt } from '../planet/chart.ts';
import type { Layers } from '../planet/layers.ts';
import { shared } from '../render/glsl.ts';
import { Air } from './air.ts';
import { Birds } from './birds.ts';
import { Fleet, type Frame } from './fleet.ts';
import { Herds } from './herds.ts';
import { createPlumes, createSmoke, createTrails } from './smoke.ts';
import { Troupe } from './troupe.ts';
import { createFurrows, createLamps } from './water.ts';

export interface Life {
  group: Group;
  /** What casts no shadow. */
  hidden: Object3D[];
  /** `hour` is the clock of the sky, 0 to 24: balloons keep to it. */
  update(x: number, z: number, camera: PerspectiveCamera, hour: number, dt: number): void;
}

/** `free` says whether nothing is built at a place of the chart. */
export function createLife(layers: Layers, atlas: Atlas, free: (x: number, z: number) => boolean): Life {
  const group = new Group(), troupe = new Troupe(), furrows = createFurrows(), lamps = createLamps(), smoke = createSmoke(), plumes = createPlumes(), trails = createTrails(), sheets = [furrows, lamps, smoke, trails, plumes];
  const fleet = new Fleet(layers, atlas), air = new Air(layers), birds = new Birds(layers, atlas), herds = new Herds(layers, atlas, free);
  const hidden = [...sheets.map(s => s.mesh), birds.mesh], frustum = new Frustum(), matrix = new Matrix4(), ball = new Sphere();
  group.add(troupe.group, ...hidden);
  return {
    group, hidden,
    update(x, z, camera, hour, dt) {
      frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      const eye = camera.position, frame: Frame = {
        x, z, scale: scaleAt(z), eye, dt, now: Date.now() / 1000,
        seen(px, py, pz, radius) { ball.center.set(px, py - ((px - eye.x) ** 2 + (pz - eye.z) ** 2) / 130000, pz); ball.radius = radius; return frustum.intersectsSphere(ball); },
      };
      troupe.begin(); birds.begin(); for (const s of sheets) s.begin();
      fleet.update(frame, troupe, furrows, lamps, plumes, birds);
      air.update(frame, hour, troupe, trails, lamps);
      herds.update(frame, troupe, smoke, furrows);
      birds.update(frame, shared.uNight.value);
      troupe.end(); birds.end(); for (const s of sheets) s.end();
    },
  };
}
