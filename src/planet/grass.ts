/**
 * The carpet round the eye. Every frame a small pass asks the ground what stands in each cell of four nested squares
 * and keeps the answer in a texture; the blades are the same few thousand every time, and read there what they are.
 */
import { BufferAttribute, type Camera, DynamicDrawUsage, Frustum, GLSL3, Group, InstancedBufferAttribute, InstancedBufferGeometry, Matrix4, Mesh, NearestFilter, NoBlending, OrthographicCamera, type PerspectiveCamera, PlaneGeometry, RGBAIntegerFormat, Scene, ShaderMaterial, Sphere, UnsignedIntType, Vector2, Vector3, Vector4, type WebGLRenderer, WebGLRenderTarget, DoubleSide } from 'three';
import { shared } from '../render/glsl.ts';
import { across, scaleAt, wrap } from './chart.ts';
import { ground } from './ground.ts';
import { NAMES } from './grass-kinds.ts';
import { BLADES, FADE, SIDE, SOW, SQUARES, STROKE } from './grass-paint.ts';
import type { Layers } from './layers.ts';

/** Tufts along a block, blades to a tuft in each square, and units over the ground from where none is seen. */
const BLOCK = 8, STROKES = [6, 5, 4, 4] as const, CEILING = 260;
const BLOCKS = SIDE / BLOCK;

function block(strokes: number): InstancedBufferGeometry {
  const tufts: number[] = [], blades: number[] = [], index: number[] = [];
  for (let j = 0; j < BLOCK; j++) for (let i = 0; i < BLOCK; i++) for (let b = 0; b < strokes; b++) for (let row = 0; row < 4; row++) for (const side of [-1, 1]) {
    const v = tufts.length / 2;
    tufts.push(i, j); blades.push(b, side, row);
    if (row < 3 && side < 0) index.push(v, v + 1, v + 2, v + 1, v + 3, v + 2);
  }
  const geometry = new InstancedBufferGeometry();
  geometry.setAttribute('tuft', new BufferAttribute(new Uint8Array(tufts), 2));
  geometry.setAttribute('blade', new BufferAttribute(new Int8Array(blades), 3));
  geometry.setAttribute('iBlock', new InstancedBufferAttribute(new Uint8Array(BLOCKS * BLOCKS * 4), 4).setUsage(DynamicDrawUsage));
  geometry.setIndex(index);
  return geometry;
}

export interface Grass {
  group: Group;
  /** Left out by hand, to know what it costs. */
  off: boolean;
  /** `keep` holds rounds of ground nothing grows on: a place of the chart and map units, up to four. */
  update(x: number, z: number, camera: PerspectiveCamera, keep: readonly (readonly [number, number, number])[], dt: number): void;
}

export function createGrass(renderer: WebGLRenderer, layers: Layers): Grass {
  const target = new WebGLRenderTarget(SIDE * SQUARES, SIDE, { type: UnsignedIntType, format: RGBAIntegerFormat, internalFormat: 'RGBA32UI', minFilter: NearestFilter, magFilter: NearestFilter, depthBuffer: false });
  const uniforms = {
    ...shared, ...ground, uSown: { value: target.texture },
    /** Corner in the drawn frame, a cell in units and in pattern units; and the cell the corner is. */
    uGrid: { value: Array.from({ length: SQUARES }, () => new Vector4()) }, uFirst: { value: Array.from({ length: SQUARES }, () => new Vector2()) },
    uKeep: { value: Array.from({ length: 4 }, () => new Vector3()) },
    /** How far the drawn frame has gone since the shadows were cast. */
    uSlid: { value: new Vector2() },
    /** The plane's height, and how hard it beats the air; and which way it goes. */
    uCraft: { value: new Vector4() }, uHeading: { value: new Vector2(0, -1) },
  };
  const defines = { KINDS: NAMES.length }, sowing = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({ uniforms, defines, glslVersion: GLSL3, blending: NoBlending, depthTest: false, depthWrite: false, vertexShader: 'out vec3 vWorld, vNormalW; out vec2 vMap, vInk; void main(){ vWorld = vNormalW = vec3(0.); vMap = vInk = vec2(0.); gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: SOW }));
  sowing.frustumCulled = false;
  const bed = new Scene().add(sowing), flat: Camera = new OrthographicCamera(), group = new Group();
  const material = new ShaderMaterial({ uniforms, defines, vertexShader: BLADES, fragmentShader: STROKE, side: DoubleSide });
  const meshes = STROKES.map(strokes => { const mesh = new Mesh(block(strokes), material); mesh.frustumCulled = false; mesh.renderOrder = -4; group.add(mesh); return mesh; });
  const frustum = new Frustum(), matrix = new Matrix4(), ball = new Sphere(), ahead = new Vector3();
  const dx = new Float32Array(BLOCKS * BLOCKS), dz = new Float32Array(BLOCKS * BLOCKS), high = new Float32Array(BLOCKS * BLOCKS);
  let lastX = 0, lastZ = 0;

  return {
    group, off: false,
    update(x, z, camera, keep, dt) {
      const eye = camera.position, scale = scaleAt(z), ink = shared.uInk.value, moved = { x: across(x, lastX) * scale, z: (z - lastZ) * scale };
      lastX = x; lastZ = z;
      const speed = dt > 0 ? Math.hypot(moved.x, moved.z) / dt : 0, craft = uniforms.uCraft.value;
      uniforms.uSlid.value.set(speed < 900 ? moved.x : 0, speed < 900 ? moved.z : 0);
      if (speed > 4 && speed < 900) uniforms.uHeading.value.set(moved.x, moved.z).normalize();
      craft.y += (Math.min(speed / 60, 1) * (speed < 900 ? 1 : 0) - craft.y) * Math.min(dt * 3, 1);
      const under = Math.max(layers.height(x + eye.x / scale, z + eye.z / scale), 0);
      group.visible = !this.off && eye.y - under < CEILING && layers.grade(x, z) < 2;
      if (!group.visible) return;
      uniforms.uKeep.value.forEach((v, i) => { const k = keep[i]; if (k) v.set(across(k[0], x) * scale, (k[1] - z) * scale, k[2] * scale); else v.set(0, 0, -1); });
      camera.getWorldDirection(ahead).setY(0).normalize();
      frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      meshes.forEach((mesh, ring) => {
        // Each square lies ahead of the eye, on cells that never move.
        const cell = 2 ** (ring - 1), wide = (cell / ink) * scale, half = (SIDE / 2) * wide, mu = cell / ink, lead = half * 0.72;
        const i0 = Math.floor((wrap(x) + (eye.x + ahead.x * lead - half) / scale) / mu), j0 = Math.floor((z + (eye.z + ahead.z * lead - half) / scale) / mu);
        const left = (i0 * mu - wrap(x)) * scale, top = (j0 * mu - z) * scale, step = BLOCK * wide, far = FADE[1] * wide + step, near = ring ? (FADE[0] * wide) / 2 - step : -1;
        uniforms.uGrid.value[ring]!.set(left, top, wide, cell);
        uniforms.uFirst.value[ring]!.set(((i0 % 256) + 256) % 256, ((j0 % 256) + 256) % 256);
        for (let k = 0; k < BLOCKS * BLOCKS; k++) { dx[k] = ((k % BLOCKS) + 0.5) * step / scale; dz[k] = (Math.floor(k / BLOCKS) + 0.5) * step / scale; }
        layers.heightsFrom(x + left / scale, z + top / scale, (half * 2) / scale, dx, dz, BLOCKS * BLOCKS, high);
        const at = mesh.geometry.getAttribute('iBlock') as InstancedBufferAttribute, list = at.array;
        let count = 0;
        for (let k = 0; k < BLOCKS * BLOCKS; k++) {
          const u = k % BLOCKS, v = Math.floor(k / BLOCKS), bx = left + (u + 0.5) * step, bz = top + (v + 0.5) * step, away = Math.hypot(bx - eye.x, bz - eye.z);
          if (away > far || away < near || high[k]! < -3) continue;
          ball.center.set(bx, Math.max(high[k]!, 0), bz); ball.radius = step * 0.8 + 3;
          if (!frustum.intersectsSphere(ball)) continue;
          list[count * 4] = u * BLOCK; list[count * 4 + 1] = v * BLOCK; list[count * 4 + 2] = ring; count++;
        }
        mesh.geometry.instanceCount = count; mesh.visible = count > 0;
        at.clearUpdateRanges(); at.addUpdateRange(0, count * 4); at.needsUpdate = true;
      });
      craft.x = eye.y - Math.min(Math.hypot(eye.x, eye.z), 30) * 0.17;
      renderer.setRenderTarget(target); renderer.render(bed, flat); renderer.setRenderTarget(null);
    },
  };
}
