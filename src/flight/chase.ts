import { MathUtils, PerspectiveCamera, Quaternion, Vector3 } from 'three';
import type { Region } from '../world/region.ts';
import type { Flight } from './flight.ts';

const { damp } = MathUtils;

export class Chase {
  readonly camera = new PerspectiveCamera(52, 1, 1, 40000);
  inside = false;
  private readonly look = new Quaternion();
  private readonly offset = new Vector3();
  private readonly target = new Vector3();

  snap(flight: Flight): void { this.look.copy(flight.turn); }

  update(flight: Flight, region: Region, zoom: number, dt: number): void {
    const { camera } = this;
    camera.fov = damp(camera.fov, (this.inside ? 66 : 52) + Math.max(flight.speed - 105, 0) * 0.13, 3, dt);
    camera.updateProjectionMatrix();
    if (this.inside) {
      camera.position.copy(this.offset.set(0, 1.72, -2.05).applyQuaternion(flight.turn)).add(flight.at);
      camera.quaternion.copy(flight.turn);
    } else {
      this.look.slerp(flight.turn, 1 - Math.exp(-3.4 * dt));
      this.offset.set(0, 5.4 * zoom, 23 * zoom).applyQuaternion(this.look);
      // A share of the bank only: the horizon tips, the world does not roll.
      this.offset.y = Math.max(this.offset.y, this.offset.y * 0.4 + 3.2 * zoom);
      camera.position.copy(flight.at).add(this.offset);
      camera.position.y = Math.max(camera.position.y, Math.max(region.heightAt(camera.position.x, camera.position.z), 0) + 2.5);
      camera.up.set(0, 1, 0);
      flight.forward(this.target).multiplyScalar(26).add(flight.at).y += 2.6;
      camera.lookAt(this.target);
      camera.rotateZ(-flight.bank * 0.28);
    }
    camera.updateMatrixWorld();
  }
}
