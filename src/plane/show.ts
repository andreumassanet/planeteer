import type { Object3D } from 'three';
import { airframe, createPlane, type Plane } from './body.ts';
import { COLOURS, decodeLook, FRAMES, LIVERIES } from './look.ts';

/** A plane alone for the review sheet, its controls moving slowly. */
export function showPlane(code: string): { object: Object3D; size: number; name: string; plane: Plane; dress(code: string): void; tick(dt: number): void } {
  const started = performance.now(), look = decodeLook(code);
  airframe(look.frame);
  const built = performance.now(), plane = createPlane(look), dressed = performance.now(), still = new URLSearchParams(location.search).has('still');
  plane.setLook(look);
  console.log(`frame ${(built - started).toFixed(0)} ms, plane ${(dressed - built).toFixed(0)} ms, look ${(performance.now() - dressed).toFixed(1)} ms`);
  let t = 0;
  return {
    object: plane.group, size: 14, plane, name: `${FRAMES[look.frame]} · ${LIVERIES[look.livery]} · ${look.colours.map(c => COLOURS[c]!.name).join(', ')}`,
    dress: next => plane.setLook(decodeLook(next)),
    tick(dt) {
      t += dt;
      const aileron = Math.sin(t * 0.9), elevator = Math.sin(t * 0.7 + 1), rudder = Math.sin(t * 0.6 + 2);
      plane.animate(still ? { aileron: 0, elevator: 0, rudder: 0, throttle: -1 } : { aileron, elevator, rudder, throttle: 0.7 }, dt);
      plane.gauges(0.55 + 0.1 * Math.sin(t * 0.3), 0.32 + 0.05 * Math.sin(t * 0.2), 0.4 + t * 0.05, elevator * 0.12, aileron * 0.2);
    },
  };
}
