/** The Mercator chart the world is laid on; see "Space" in the notes. The only lat/lon converter. */
export const WORLD = 2 ** 22;
/** A zoom 11 web tile, in map units; layer `l` is zoom `11 - l`. */
export const TILE = 2048;
export const FINEST_ZOOM = 11;
/** Degrees the chart is flown to; the ice beyond is only seen. */
export const EDGE_LATITUDE = 82;

export const wrap = (x: number): number => ((x % WORLD) + WORLD) % WORLD;
/** The short way round from `b` to `a`. */
export const across = (a: number, b: number): number => {
  const d = wrap(a - b);
  return d > WORLD / 2 ? d - WORLD : d;
};

export const xOf = (lon: number): number => wrap(((lon + 180) / 360) * WORLD);
export const zOf = (lat: number): number => (1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2 * WORLD;
export const lonOf = (x: number): number => (wrap(x) / WORLD) * 360 - 180;
export const latOf = (z: number): number => (Math.atan(Math.sinh(Math.PI * (1 - (2 * z) / WORLD))) * 180) / Math.PI;
/** Units one map unit is drawn at. */
export const scaleAt = (z: number): number => 1 / Math.cosh(Math.PI * (1 - (2 * z) / WORLD));

export const METRES = 40075017 / WORLD;
const RISE = 0.24;
/** Real metres to drawn units, easing off so the great ranges stay walls and not needles. */
export const lift = (metres: number): number => metres < 0 ? metres * RISE : (metres * RISE) / (1 + metres / 30000);
export const metresOf = (units: number): number => units < 0 ? units / RISE : units / (RISE - units / 30000);

const HALF = Math.PI / 360;
export function kilometres(aLat: number, aLon: number, bLat: number, bLon: number): number {
  const u = Math.sin((bLat - aLat) * HALF), v = Math.sin((bLon - aLon) * HALF);
  return 12742 * Math.asin(Math.min(1, Math.sqrt(u * u + Math.cos(aLat * 2 * HALF) * Math.cos(bLat * 2 * HALF) * v * v)));
}
