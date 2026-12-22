import { BufferAttribute, BufferGeometry, CylinderGeometry, Group, InstancedMesh, Matrix4, Quaternion, ShaderMaterial, TorusGeometry, Vector3 } from 'three';
import { Model, place } from './model.ts';
import { stream } from './random.ts';
import type { Region } from './region.ts';

const GOLD = '#f0c281', PALE = '#fbdca4', DARK = '#c98f5c', GLASS = '#3b4468', TILE = '#cf6a40';

/** La Seu: a high nave on a comb of buttresses, its front to -x. */
function cathedral(): BufferGeometry {
  const m = new Model();
  m.box('#e6bd86', 112, 9, 62, 4, -4, 0).box('#f6dcae', 114, 1.2, 64, 4, 5, 0);
  m.box(GOLD, 66, 21, 34, 0, 6, 0).box(PALE, 68, 1.3, 35, 0, 26.4, 0);
  m.box(GOLD, 64, 38, 14, 0, 6, 0).gable(DARK, 65, 3.5, 15, 0, 44, 0);
  m.box(GOLD, 12, 30, 24, 37, 6, 0).box(GOLD, 9, 20, 13, 46, 6, 0).gable(DARK, 12, 3, 25, 37, 36, 0);
  for (const side of [-1, 1]) for (let i = 0; i < 12; i++) {
    const x = -30 + i * 5.45, z = side * 18.5;
    m.box(PALE, 1.7, 25, 5, x, 6, z).box(GOLD, 2.1, 1, 5.6, x, 31, z).spire(PALE, 1.3, 7, x, 32, side * 19.6, 4, { y: Math.PI / 4 });
    m.box(PALE, 1, 1.4, 13.5, x, 33.5, side * 12.4, { x: side * 0.5 });
    if (i < 11) m.box(GLASS, 1.6, 9, 0.5, x + 2.7, 32, side * 7).box(GLASS, 1.8, 12, 0.5, x + 2.7, 10, side * 17);
  }
  m.box(PALE, 4, 40, 20, -34, 6, 0).gable(PALE, 4, 8, 20, -34, 46, 0);
  m.add(new CylinderGeometry(4.6, 4.6, 1, 28), DARK, -36, 35, 0, { z: Math.PI / 2 }).add(new CylinderGeometry(3.9, 3.9, 1.4, 28), GLASS, -36, 35, 0, { z: Math.PI / 2 });
  m.box(GLASS, 1, 12, 5, -36, 6, 0);
  for (const side of [-1, 1]) {
    m.box(GOLD, 5.5, 46, 5.5, -34, 6, side * 11.5).spire(PALE, 3.4, 13, -34, 52, side * 11.5, 8);
    for (const a of [-1, 1]) for (const b of [-1, 1]) m.spire(PALE, 0.8, 5, -34 + a * 2.3, 52, side * 11.5 + b * 2.3, 4);
  }
  m.box(GOLD, 11, 48, 11, -14, 6, -24).box(PALE, 12, 1.4, 12, -14, 54, -24).box(GOLD, 7, 5, 7, -14, 55, -24);
  for (const a of [-1, 1]) m.box(GLASS, 2, 9, 11.4, -14 + a * 2.4, 40, -24);
  return m.build();
}

/** Bellver: a round castle, and the keep that stands apart from it. */
function bellver(): BufferGeometry {
  const m = new Model(), ring = (r: number, h: number, y: number, c: string): void => {
    m.add(new CylinderGeometry(r, r * 1.04, h, 40, 1, true).translate(0, h / 2, 0), c, 0, y, 0);
  };
  ring(24, 5, -3, DARK); ring(19, 15, 0, GOLD); ring(19.6, 1.6, 14, PALE); ring(11, 14, 0, DARK);
  m.add(new TorusGeometry(15, 4.1, 4, 40).rotateX(Math.PI / 2).scale(1, 0.18, 1), PALE, 0, 14.4, 0);
  for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; m.box(GLASS, 1.6, 4, 0.8, Math.cos(a) * 11, 8, Math.sin(a) * 11, { y: -a + Math.PI / 2 }); }
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 2.6; m.post(GOLD, 5, 4.4, 18, Math.cos(a) * 19, -1, Math.sin(a) * 19, 20).post(PALE, 4.9, 4.9, 1.5, Math.cos(a) * 19, 17, Math.sin(a) * 19, 20); }
  m.post(GOLD, 6, 5, 30, 28, -2, -8, 24).post(PALE, 5.8, 5.8, 2, 28, 28, -8, 24).box(PALE, 10, 1.4, 2.6, 21, 14, -6, { y: 0.3 });
  return m.build();
}

const lighthouse = (): BufferGeometry => new Model()
  .box('#f7ecd6', 16, 5, 12, 3, 0, 0).gable(TILE, 17, 2.6, 13, 3, 5, 0)
  .post('#fff6e2', 3.4, 2.5, 21, -4, 0, 0, 20).post('#e2553c', 3.0, 2.8, 4, -4, 9, 0, 20).post('#3d4a63', 3.6, 3.6, 0.9, -4, 21, 0, 20)
  .post('#ffe9a0', 1.8, 1.8, 3.2, -4, 21.9, 0, 12).spire('#e2553c', 2.7, 2.6, -4, 25, 0, 16).build();

function windmill(): BufferGeometry {
  const m = new Model().post('#fbeed3', 3.4, 2.7, 12, 0, 0, 0, 14).spire(TILE, 3.4, 3.4, 0, 12, 0, 14).box('#f3d9ac', 9, 4, 7, 5, 0, 0).gable(TILE, 10, 2, 8, 5, 4, 0);
  for (let i = 0; i < 6; i++) m.box(i % 2 ? '#fff6e2' : '#e8674a', 1.7, 7.4, 0.25, 0, 11.5, -3.6, { z: (i / 6) * Math.PI * 2 + 0.2 });
  return m.build();
}

function sailboat(): BufferGeometry {
  const sail = (points: number[][]): BufferGeometry => {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(points.flat()), 3));
    g.computeVertexNormals();
    return g;
  };
  return new Model().ball('#fff8e6', 1, 0, 0.5, 0, [4.2, 0.9, 1.3]).box('#c9744a', 5.6, 0.25, 1.5, -0.2, 1.1, 0).post('#6d4a3d', 0.12, 0.09, 11, 0.4, 1, 0, 5)
    .add(sail([[0.2, 2, 0], [-3.7, 2.1, 0.7], [0.3, 11.4, 0]]), '#fffaf0').add(sail([[0.7, 10.2, 0], [4, 1.6, 0], [0.8, 2, 0.6]]), '#f7b05f').build();
}

export function createLandmarks(region: Region, material: ShaderMaterial): { group: Group; taken(x: number, z: number): boolean; top(x: number, z: number): number } {
  const group = new Group(), kept: [number, number, number][] = [], tops: [number, number, number, number][] = [];
  const stand = (geometry: BufferGeometry, lat: number, lon: number, turn: number, keep: number, lift = 0): Vector3 => {
    let [x, z] = region.toXZ(lat, lon);
    for (let k = 0; region.coastAt(x, z) < keep * 0.25 && k < 60; k++) {
      const a = region.coastAt(x + 6, z) - region.coastAt(x - 6, z), b = region.coastAt(x, z + 6) - region.coastAt(x, z - 6), n = Math.hypot(a, b) || 1;
      x += (a / n) * 3; z += (b / n) * 3;
    }
    const y = Math.max(region.heightAt(x, z), 1) + lift;
    group.add(place(geometry, material, x, y, z, turn));
    kept.push([x, z, keep]);
    geometry.computeBoundingBox();
    tops.push([x, z, keep * 0.8, geometry.boundingBox!.max.y + lift]);
    return new Vector3(x, y, z);
  };
  stand(cathedral(), 39.5672, 2.6483, 0.22, 74, 2);
  stand(bellver(), 39.5638, 2.6194, 0.6, 46, 1);
  stand(lighthouse(), 39.9615, 3.2127, 0.5, 16);
  stand(lighthouse(), 39.7977, 2.683, 2.2, 14);

  const next = stream(41), spin = new Quaternion(), up = new Vector3(0, 1, 0), matrix = new Matrix4(), one = new Vector3(1, 1, 1);
  const [mx, mz] = region.toXZ(39.548, 2.775), mills: Matrix4[] = [];
  for (let k = 0; k < 400 && mills.length < 34; k++) {
    const x = mx + (next() - 0.5) * 760, z = mz + (next() - 0.5) * 560;
    if (region.coastAt(x, z) < 20 || region.built(x, z) > 0.3 || kept.some(t => Math.hypot(t[0] - x, t[1] - z) < 60)) continue;
    mills.push(new Matrix4().compose(new Vector3(x, region.heightAt(x, z), z), new Quaternion().setFromAxisAngle(up, 2.5 + next() * 0.7), one));
    kept.push([x, z, 15]);
  }
  const boats: Matrix4[] = [], scale = new Vector3();
  for (let k = 0; k < 30000 && boats.length < 260; k++) {
    const x = (next() - 0.5) * region.width, z = (next() - 0.5) * region.depth, off = -region.coastAt(x, z);
    if (off < 14 || off > 130) continue;
    scale.setScalar(0.9 + next() * 0.7);
    boats.push(matrix.clone().compose(new Vector3(x, 0, z), spin.setFromAxisAngle(up, 0.8 + next() * 1.2).clone(), scale.clone()));
  }
  for (const [geometry, list] of [[windmill(), mills], [sailboat(), boats]] as const) {
    const mesh = new InstancedMesh(geometry, material, list.length);
    list.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.frustumCulled = false;
    group.add(mesh);
  }
  return {
    group,
    // Domed, so a plane is lifted over a spire and not stopped at a wall.
    top: (x, z) => tops.reduce((high, [a, b, r, h]) => Math.max(high, h * Math.min(1.6 * (1 - ((a - x) ** 2 + (b - z) ** 2) / (r * r * 1.7)), 1)), 0),
    taken: (x, z) => kept.some(([a, b, r]) => (a - x) ** 2 + (b - z) ** 2 < r * r),
  };
}
