import { DepthTexture, FloatType, LessEqualCompare, LinearFilter, Matrix4, NearestFilter, OrthographicCamera, Scene, Vector3, WebGLRenderer, WebGLRenderTarget } from 'three';
import { handheld } from '../plane/touch.ts';
import { NO_CAST, shared } from './glsl.ts';

const REACH = 620;
const SIZE = handheld ? 1024 : 2048;

/** The shadows of what stands on the land and flies over it, in a square round the plane. */
export function createCast(renderer: WebGLRenderer): (scene: Scene, hidden: { visible: boolean }[], centre: Vector3) => void {
  const target = new WebGLRenderTarget(SIZE, SIZE, { depthTexture: new DepthTexture(SIZE, SIZE, FloatType), minFilter: NearestFilter, magFilter: NearestFilter });
  Object.assign(target.depthTexture!, { compareFunction: LessEqualCompare, minFilter: LinearFilter, magFilter: LinearFilter });
  const camera = new OrthographicCamera(-REACH, REACH, REACH, -REACH, 10, 4000);
  // Layer 2 is what only casts: simpler stand-ins for what is seen.
  camera.layers.enable(2);
  const toUv = new Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1), at = new Vector3(), right = new Vector3(), up = new Vector3();
  return (scene, hidden, centre) => {
    camera.position.copy(shared.uSun.value).multiplyScalar(2000);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    right.setFromMatrixColumn(camera.matrixWorld, 0); up.setFromMatrixColumn(camera.matrixWorld, 1);
    // Stepped a texel at a time, or every edge crawls as the plane moves.
    const texel = (REACH * 2) / SIZE, a = Math.round(centre.dot(right) / texel) * texel, b = Math.round(centre.dot(up) / texel) * texel;
    at.copy(shared.uSun.value).multiplyScalar(centre.dot(shared.uSun.value)).addScaledVector(right, a).addScaledVector(up, b);
    camera.position.add(at);
    camera.updateMatrixWorld();
    shared.uCastMatrix.value.copy(toUv).multiply(camera.projectionMatrix).multiply(camera.matrixWorldInverse);
    const was = hidden.map(o => o.visible);
    hidden.forEach(o => (o.visible = false));
    shared.uCastMap.value = NO_CAST; shared.uCasting.value = 1;
    renderer.setRenderTarget(target); renderer.clear(); renderer.render(scene, camera); renderer.setRenderTarget(null);
    shared.uCastMap.value = target.depthTexture!; shared.uCasting.value = 0;
    hidden.forEach((o, i) => (o.visible = was[i]!));
  };
}
