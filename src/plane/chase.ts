import { MathUtils, PerspectiveCamera, Quaternion, Vector3 } from 'three';
import type { Controls } from './controls.ts';
import type { Flight } from './flight.ts';

const { damp } = MathUtils;

/** The eye that follows the plane; it lives in the drawn frame, where the plane is over the origin. */
export class Chase {
  readonly camera = new PerspectiveCamera(50, 1, 1.2, 42000);
  inside = false;
  private readonly look = new Quaternion();
  private readonly offset = new Vector3();
  private readonly target = new Vector3();
  private readonly turn = new Quaternion();
  private idle = 0;

  snap(flight: Flight): void { this.look.copy(flight.turn); }

  /** `ground` answers with the height of the land under a point of the drawn frame. */
  update(flight: Flight, controls: Controls, eye: Vector3, ground: (x: number, z: number) => number, dt: number): void {
    const { camera } = this, { look } = controls;
    this.idle = look.held ? 0 : this.idle + dt;
    if (this.idle > 1.6) { look.yaw = damp(look.yaw, Math.round(look.yaw / (Math.PI * 2)) * Math.PI * 2, 1.6, dt); look.pitch = damp(look.pitch, 0, 1.6, dt); }
    camera.fov = damp(camera.fov, (this.inside ? 62 : 50) + flight.boost * 12, 3, dt);
    camera.updateProjectionMatrix();
    if (this.inside) {
      camera.position.copy(eye).applyQuaternion(flight.turn); camera.position.y += flight.y;
      camera.quaternion.copy(flight.turn).multiply(this.turn.setFromAxisAngle(this.offset.set(0, 1, 0), look.yaw)).multiply(this.turn.setFromAxisAngle(this.offset.set(1, 0, 0), look.pitch));
    } else {
      const zoom = controls.zoom, far = (28 + flight.boost * 5) * zoom;
      this.look.slerp(flight.turn, 1 - Math.exp(-3.2 * dt));
      this.offset.set(0, 5.2 * zoom, far).applyQuaternion(this.look);
      // A share of the climb and the bank only: the horizon tips, the world does not roll.
      const flat = Math.max(Math.hypot(this.offset.x, this.offset.z), far * 0.35), turn = Math.atan2(this.offset.x, this.offset.z) + look.yaw;
      const high = MathUtils.clamp(this.offset.y * 0.62 + 2.3 * zoom, -far * 0.75, far * 0.85) + Math.sin(-look.pitch) * far;
      const near = flat * Math.max(Math.cos(look.pitch), 0.35);
      camera.position.set(Math.sin(turn) * near, flight.y + high, Math.cos(turn) * near);
      camera.position.y = Math.max(camera.position.y, Math.max(ground(camera.position.x, camera.position.z), 0) + 2.2);
      flight.forward(this.target).multiplyScalar(26 * Math.max(Math.cos(look.yaw), 0) * Math.cos(look.pitch));
      // In a climb the plane stays in the picture, and so does some of the horizon.
      this.target.y = this.target.y * 0.55 + flight.y + 4.6;
      camera.up.set(0, 1, 0);
      camera.lookAt(this.target);
      camera.rotateZ(-Math.sin(flight.bank) * 0.26 * Math.max(Math.cos(look.yaw), 0));
    }
    camera.updateMatrixWorld();
  }
}
