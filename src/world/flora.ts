import { BufferAttribute, BufferGeometry, ConeGeometry, CylinderGeometry, Frustum, Group, IcosahedronGeometry, InstancedBufferAttribute, InstancedBufferGeometry, Matrix4, Mesh, PerspectiveCamera, PlaneGeometry, ShaderMaterial, Sphere, Vector3 } from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { FRAGMENT, shared, VERTEX } from '../render/glsl.ts';
import { stream } from './random.ts';
import type { Region } from './region.ts';

const CELL = 420;
const FAR = 4200;
type Kind = 'pine' | 'oak' | 'olive' | 'cypress' | 'palm';

/** `leaf` is 1 on a crown and 0 on wood. */
function piece(g: BufferGeometry, leaf: number, x = 0, y = 0, z = 0): BufferGeometry {
  let out = g.index ? g : mergeVertices(g.deleteAttribute('normal').deleteAttribute('uv'));
  if (out.hasAttribute('uv')) out.deleteAttribute('uv');
  out.computeVertexNormals();
  out = out.translate(x, y, z);
  out.setAttribute('leaf', new BufferAttribute(new Float32Array(out.getAttribute('position').count).fill(leaf), 1));
  return out;
}
const blob = (r: number, x: number, y: number, z: number, flat: number, detail: number): BufferGeometry => {
  const g = new IcosahedronGeometry(1, detail), p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const a = p.getX(i), b = p.getY(i), c = p.getZ(i), k = 1 + 0.16 * Math.sin(a * 5 + x * 3) * Math.sin(b * 4 + 1) + 0.12 * Math.sin(c * 6 + z);
    p.setXYZ(i, a * k * r, b * k * r * flat, c * k * r);
  }
  return piece(g, 1, x, y, z);
};
const trunk = (r: number, h: number): BufferGeometry => piece(new CylinderGeometry(r * 0.7, r, h, 5, 1, true).translate(0, h / 2, 0), 0);

function shape(kind: Kind, detail: number): BufferGeometry {
  switch (kind) {
    case 'pine': return mergeGeometries([trunk(0.09, 0.85), blob(0.62, 0, 0.95, 0, 0.42, detail), blob(0.4, 0.42, 0.84, 0.16, 0.45, detail), blob(0.38, -0.36, 0.86, -0.25, 0.45, detail)])!;
    case 'oak': return mergeGeometries([blob(0.55, 0, 0.45, 0, 0.82, detail), blob(0.38, 0.38, 0.34, 0.2, 0.85, detail), blob(0.36, -0.3, 0.36, -0.3, 0.9, detail)])!;
    case 'olive': return mergeGeometries([trunk(0.09, 0.4), blob(0.42, 0, 0.55, 0, 0.75, detail)])!;
    case 'cypress': return piece(new ConeGeometry(0.2, 1.7, 7, 3).translate(0, 0.9, 0), 1);
    case 'palm': {
      const fronds = Array.from({ length: 8 }, (_, i) => {
        const g = new PlaneGeometry(0.62, 0.16, 4, 1).rotateX(-Math.PI / 2).translate(0.31, 0, 0), p = g.getAttribute('position');
        for (let k = 0; k < p.count; k++) p.setY(k, 0.18 * Math.sin(p.getX(k) * 4) - p.getX(k) ** 2 * 0.9);
        return piece(g.rotateY((i / 8) * Math.PI * 2 + (i % 2) * 0.2), 1, 0, 1.35, 0);
      });
      return mergeGeometries([trunk(0.05, 1.36), ...fronds])!;
    }
  }
}

const material = (kind: Kind): ShaderMaterial => new ShaderMaterial({
  uniforms: { ...shared }, side: kind === 'palm' ? 2 : 0,
  vertexShader: /* glsl */ `
    ${VERTEX} attribute vec4 iAt; attribute vec3 iLook; attribute float leaf; varying float vLeaf, vTone, vUp;
    void main(){
      float r = distance(uEye.xz, iAt.xz), keep = clamp(1.15 - r / ${FAR.toFixed(1)}, 0., 1.); keep *= keep;
      float grow = smoothstep(0., .12, keep - iLook.z) * (1. + .75 * (1. - min(keep, 1.)));
      float c = cos(iLook.x), s = sin(iLook.x);
      mat3 m = mat3(c, 0., -s, 0., 1., 0., s, 0., c);
      vNormalW = m * normal; vLeaf = leaf; vTone = iLook.y; vUp = position.y;
      vec3 p = m * position; p.x += sin(uTime * 1.3 + iAt.x) * .02 * position.y;
      gl_Position = place(p * iAt.w * grow + iAt.xyz);
    }`,
  fragmentShader: /* glsl */ `
    ${FRAGMENT} varying float vLeaf, vTone, vUp;
    void main(){
      if (uCasting > .5) { gl_FragColor = vec4(1.); return; }
      vec3 n = normalize(vNormalW);
      ${{
        pine: 'vec3 c = mix(vec3(.20, .43, .29), vec3(.42, .60, .31), vTone);',
        oak: 'vec3 c = mix(vec3(.17, .37, .29), vec3(.36, .51, .28), vTone);',
        olive: 'vec3 c = mix(vec3(.50, .59, .40), vec3(.68, .70, .45), vTone);',
        cypress: 'vec3 c = mix(vec3(.12, .30, .25), vec3(.20, .38, .26), vTone);',
        palm: 'vec3 c = mix(vec3(.28, .50, .28), vec3(.50, .62, .30), vTone);',
      }[kind]}
      c = mix(vec3(.55, .36, .27), c, vLeaf);
      float brush = noise(vWorld.xz * .9 + vWorld.y) - .5;
      float open = landShade(vWorld) * mix(castShade(vWorld + n * 1.4 + uSun * 1.2), 1., .25);
      gl_FragColor = vec4(haze(paint(c, normalize(n + vec3(0, .25, 0)), open, brush * .35), vWorld), 1.);
    }`,
});

export interface Flora { group: Group; count: number; update(camera: PerspectiveCamera, eye: Vector3): void }

export function createFlora(region: Region, taken: (x: number, z: number) => boolean): Flora {
  const next = stream(7), step = 11.5;
  const cells = new Map<string, { kind: Kind; i: number; j: number; at: number[][] }>();
  let count = 0;
  const put = (kind: Kind, x: number, z: number, size: number): void => {
    const y = region.heightAt(x, z);
    if (y < 1.2 || taken(x, z)) return;
    const i = Math.floor((x + region.width / 2) / CELL), j = Math.floor((z + region.depth / 2) / CELL), key = `${kind}:${i}:${j}`;
    let cell = cells.get(key);
    if (!cell) cells.set(key, (cell = { kind, i, j, at: [] }));
    cell.at.push([x, y - 0.4, z, size * (0.75 + next() * 0.6), next() * 6.283, next(), 0]);
    count++;
  };
  for (let z = -region.depth / 2; z < region.depth / 2; z += step) for (let x = -region.width / 2; x < region.width / 2; x += step) {
    const px = x + next() * step, pz = z + next() * step, dice = next(), pick = next();
    if (region.coastAt(px, pz) < 3) continue;
    const slope = Math.hypot(region.heightAt(px + 6, pz) - region.heightAt(px - 6, pz), region.heightAt(px, pz + 6) - region.heightAt(px, pz - 6)) / 12;
    if (slope > 1.15) continue;
    const woods = region.woods(px, pz), built = region.built(px, pz);
    if (built > 0.4) { if (dice < 0.05) put(region.coastAt(px, pz) < 60 ? 'palm' : pick < 0.4 ? 'cypress' : 'pine', px, pz, 8); }
    else if (woods > 0.45) { if (dice < 0.93) put(pick < 0.5 ? 'pine' : pick < 0.96 ? 'oak' : 'cypress', px, pz, region.coastAt(px, pz) < 50 ? 8 : 10); }
    else if (region.fields(px, pz) > 0.45) { if (noiseRow(px, pz) && dice < 0.6) put('olive', Math.round(px / 11) * 11, Math.round(pz / 11) * 11, 6.5); else if (dice < 0.012) put('cypress', px, pz, 8); }
    else if (dice < 0.16) put(pick < 0.6 ? 'olive' : 'oak', px, pz, 6);
  }
  const group = new Group();
  const shapes = new Map<Kind, [BufferGeometry, BufferGeometry, ShaderMaterial]>();
  const drawn = [...cells.values()].map(({ kind, i, j, at }) => {
    let made = shapes.get(kind);
    if (!made) shapes.set(kind, (made = [shape(kind, 2), shape(kind, 1), material(kind)]));
    const where = new Float32Array(at.length * 4), look = new Float32Array(at.length * 3);
    // Shuffled, then ranked: thinning a far cell is drawing fewer of them.
    for (let k = at.length - 1; k > 0; k--) { const r = Math.floor(next() * (k + 1)); [at[k], at[r]] = [at[r]!, at[k]!]; }
    let high = 0;
    at.forEach((t, k) => { where.set(t.slice(0, 4), k * 4); look.set([t[4]!, t[5]!, k / at.length], k * 3); high = Math.max(high, t[1]!); });
    const a = new InstancedBufferAttribute(where, 4), b = new InstancedBufferAttribute(look, 3);
    const geometries = [made[0], made[1]].map(base => {
      const g = new InstancedBufferGeometry();
      g.setIndex(base.index);
      for (const name of ['position', 'normal', 'leaf']) g.setAttribute(name, base.getAttribute(name));
      g.setAttribute('iAt', a); g.setAttribute('iLook', b);
      return g;
    });
    const mesh = new Mesh<InstancedBufferGeometry, ShaderMaterial>(geometries[0]!, made[2]);
    mesh.frustumCulled = false;
    group.add(mesh);
    const centre = new Vector3((i + 0.5) * CELL - region.width / 2, high / 2, (j + 0.5) * CELL - region.depth / 2);
    return { mesh, geometries, total: at.length, ball: new Sphere(centre, Math.hypot(CELL * 0.72, high / 2) + 30) };
  });
  const frustum = new Frustum(), matrix = new Matrix4(), ball = new Sphere();
  return {
    group, count,
    update(camera, eye) {
      frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      for (const cell of drawn) {
        const d = Math.hypot(cell.ball.center.x - eye.x, cell.ball.center.z - eye.z), near = Math.max(d - CELL * 0.72, 0);
        ball.copy(cell.ball).center.y -= (d * d) / 130000;
        const keep = Math.min(Math.max(1.15 - near / FAR, 0), 1) ** 2;
        cell.mesh.visible = keep > 0 && (near < 420 || frustum.intersectsSphere(ball));
        if (!cell.mesh.visible) continue;
        cell.mesh.geometry = cell.geometries[near < 260 ? 0 : 1]!;
        cell.mesh.geometry.instanceCount = Math.min(cell.total, Math.ceil(cell.total * keep) + 1);
      }
    },
  };
}

/** Which patches of farmland are groves. */
function noiseRow(x: number, z: number): boolean {
  return Math.sin(x * 0.011 + Math.sin(z * 0.007) * 2) * Math.sin(z * 0.013 + 1.3) > 0.42;
}
