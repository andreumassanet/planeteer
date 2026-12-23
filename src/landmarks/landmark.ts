import type { BufferGeometry } from 'three';

/** A building worth crossing a country for. Its model stands on y = 0, facing -z (north) before `turn`. */
export interface Landmark {
  name: string;
  /** The town or region the label says under the name. */
  place: string;
  lat: number;
  lon: number;
  /** Compass degrees, clockwise. */
  turn: number;
  /** Units round it that houses and trees keep clear of. */
  keep: number;
  /** More rounds kept clear, along what runs out of the first: x and z in the model, and units. */
  clear?: readonly (readonly [x: number, z: number, units: number])[];
  /** Units it is raised over the ground; negative sinks it. */
  lift?: number;
  /** Stands in water: on the sea, or on a lake's surface. */
  afloat?: boolean;
  build(): BufferGeometry;
}
