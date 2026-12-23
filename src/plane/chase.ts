import { Euler, MathUtils, PerspectiveCamera, Vector3 } from 'three';
import type { Controls } from './controls.ts';
import type { Flight } from './flight.ts';

const { clamp, damp, smoothstep } = MathUtils;
const TAU = Math.PI * 2, FAR = 28, HIGH = 5.6, CLOSE = 2.4;
/** Seconds the eye stays where the hand has left it before it goes back behind the plane. */
const PATIENCE = 2.4;
const near = (angle: number): number => angle - Math.round(angle / TAU) * TAU;

/** The eye that follows the plane; it lives in the drawn frame, where the plane is over the origin. */
export class Chase {
  readonly camera = new PerspectiveCamera(50, 1, 1.2, 42000);
  inside = false;
  /** Where the eye looks when no hand turns it, and how far it leans with the plane. */
  private yaw = 0;
  private climb = 0;
  private roll = 0;
  /** What the ground under the eye asks of its height, as an angle over the plane. */
  private lift = -Math.PI / 2;
  private readonly at = new Vector3();
  private readonly euler = new Euler(0, 0, 0, 'YXZ');

  snap(flight: Flight): void { this.yaw = flight.yaw; this.climb = 0; this.roll = 0; this.lift = -Math.PI / 2; }

  /** `ground` answers with the height of the land under a point of the drawn frame. */
  update(flight: Flight, controls: Controls, seat: Vector3, ground: (x: number, z: number) => number, dt: number): void {
    const { camera, at, euler } = this, { look } = controls;
    look.pitch = clamp(look.pitch, this.inside ? -1 : -1.35, this.inside ? 0.9 : 0.75);
    if (this.inside) look.yaw = clamp(near(look.yaw), -2.5, 2.5);
    // Afloat and still, one may look round for as long as one likes.
    const back = flight.speed < 14 ? 0 : 2.2 * smoothstep(controls.still, PATIENCE, PATIENCE + 1.4);
    look.yaw = damp(near(look.yaw), 0, back, dt); look.pitch = damp(look.pitch, 0, back, dt);
    camera.fov = damp(camera.fov, (this.inside ? 62 : 50) + flight.boost * 12, 3, dt);
    camera.updateProjectionMatrix();
    if (this.inside) {
      camera.position.copy(seat).applyQuaternion(flight.turn); camera.position.y += flight.y;
      camera.quaternion.setFromEuler(euler.set(look.pitch, look.yaw, 0)).premultiply(flight.turn);
      camera.updateMatrixWorld();
      return;
    }
    // In a loop the eye keeps its heading and lets the plane go round in front of it.
    if (Math.cos(flight.bank) > 0) this.yaw += near(flight.yaw - this.yaw) * (1 - Math.exp(-3.2 * dt));
    this.climb = damp(this.climb, flight.pitch * 0.58, 3.2, dt);
    const { zoom } = controls, far = (FAR + flight.boost * 5) * zoom, turned = smoothstep(Math.abs(look.yaw) + Math.abs(look.pitch), 0, 1);
    // At rest the plane sits low and the picture is the world's; once the hand turns the eye, the plane is its centre.
    const high = MathUtils.lerp(HIGH, CLOSE, turned) * zoom, yaw = this.yaw + look.yaw;
    const sin = Math.sin(yaw), cos = Math.cos(yaw);
    let need = -Math.PI / 2;
    for (const share of [0.45, 0.75, 1]) need = Math.max(need, Math.atan2(Math.max(ground(sin * far * share, cos * far * share), 0) + 2.6 - flight.y - high, far * share));
    this.lift = need > this.lift ? damp(this.lift, need, 14, dt) : damp(this.lift, need, 2, dt);
    // Down is positive here: the eye goes over the plane as it looks down on it.
    const down = Math.min(Math.max(0.02 - this.climb - look.pitch, this.lift), 1.4);
    this.roll = damp(this.roll, -Math.sin(flight.bank) * 0.26 * (1 - turned), 6, dt);
    camera.quaternion.setFromEuler(euler.set(-down, yaw, 0));
    // The plane hangs from the same point of the picture whichever way the eye turns.
    camera.position.copy(at.set(0, high, far).applyQuaternion(camera.quaternion)); camera.position.y += flight.y;
    camera.position.y = Math.max(camera.position.y, Math.max(ground(camera.position.x, camera.position.z), 0) + 1.8);
    camera.quaternion.setFromEuler(euler.set(-down, yaw, this.roll));
    camera.updateMatrixWorld();
  }
}
