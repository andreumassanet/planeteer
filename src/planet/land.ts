import { BufferAttribute, Frustum, InstancedBufferAttribute, InstancedBufferGeometry, Matrix4, Mesh, PerspectiveCamera, ShaderMaterial, Sphere } from 'three';
import { FRAGMENT, LAYERS_GLSL, shared, VERTEX } from '../render/glsl.ts';
import { scaleAt } from './chart.ts';
import { GROUND, ground } from './ground.ts';
import { LAKE } from './lake.ts';

/** Quads along a block, blocks along half a ring, and map units between the points of the first ring. */
const QUADS = 32, HALF = 4, SPACING = 8, RINGS = 7;
const MOST = (HALF * 2) ** 2 * RINGS;

function block(): InstancedBufferGeometry {
  const side = QUADS + 1, points = new Float32Array(side * side * 3), index: number[] = [];
  for (let j = 0; j < side; j++) for (let i = 0; i < side; i++) points.set([i, 0, j], (j * side + i) * 3);
  for (let j = 0; j < QUADS; j++) for (let i = 0; i < QUADS; i++) {
    const a = j * side + i;
    // Diagonals alternate, so no ridge is combed one way.
    if ((i + j) % 2) index.push(a, a + side, a + 1, a + 1, a + side, a + side + 1); else index.push(a, a + side, a + side + 1, a, a + side + 1, a + 1);
  }
  const geometry = new InstancedBufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(points, 3));
  geometry.setIndex(index);
  return geometry;
}

export interface Land { mesh: Mesh; update(camera: PerspectiveCamera, x: number, z: number): void }

export function createLand(): Land {
  const geometry = block(), corners = new InstancedBufferAttribute(new Float32Array(MOST * 3), 3);
  geometry.setAttribute('iBlock', corners);
  const mesh = new Mesh(geometry, new ShaderMaterial({
    uniforms: { ...shared, ...ground },
    vertexShader: /* glsl */ `
      ${VERTEX}
      ${LAYERS_GLSL}
      attribute vec3 iBlock;
      void main(){
        // Points near the rim of a ring slide onto the coarser one that goes round it.
        vec2 rel = iBlock.xy + position.xz * iBlock.z, far = abs(rel);
        float morph = smoothstep(83., 95., max(far.x, far.y) / iBlock.z);
        rel -= mod(position.xz, 2.) * iBlock.z * morph;
        vec2 map = uFocusHigh + (uFocusLow + rel);
        float y = spotOf(uHeights, spotAt(map)).r, r = length(rel) * uScale;
        // Lifted off the sea, or drowned, by a hair more the farther it is: depth runs out of steps out there.
        y += y > 0. ? min(r * .0006, 6.) : -r * .001 + min(y + .4, 0.) * 12.;
        vNormalW = vec3(0, 1, 0);
        gl_Position = place(vec3(rel.x * uScale, y, rel.y * uScale));
      }`,
    fragmentShader: /* glsl */ `
      ${FRAGMENT}
      ${GROUND}
      ${LAKE}
      float lamps(vec2 p, float cell){
        vec2 i = floor(p / cell);
        return step(.62, hash(i)) * (1. - smoothstep(.1, .19, length(fract(p / cell) - .3 - .4 * vec2(hash(i + 7.), hash(i + 19.)))));
      }
      void main(){
        Spot s = spotAt(vMap);
        vec4 baked = spotOf(uBaked, s);
        vec3 n = vec3(baked.r, 0., baked.g); n.y = sqrt(max(1. - dot(n.xz, n.xz), .02));
        vec2 p = vInk; float r = distance(uEye, vWorld);
        Soil g = soilOf(s, vMap, p, vWorld.y, n, baked.a, r);
        vec3 c = g.c; float brush = g.brush, coast = g.coast, close = 1. - smoothstep(90., 330., r);
        if (g.beach > 0.) {
          // A town meets the water with a quay, not a beach.
          float quay = g.a.g, step1 = 16. * uLayer[int(s.fine.z)].z;
          for (int i = 0; i < 4; i++) { Spot q = s; q.fine.xy += (i < 2 ? vec2(float(i * 2 - 1), 0.) : vec2(0., float(i * 2 - 5))) * step1; quay = max(quay, textureLod(uCoverA, q.fine, 0.).g); }
          quay = smoothstep(.18, .34, quay); c = mix(c, mix(u_rock, u_town, .35) * .9, quay * g.beach * (1. - smoothstep(4., 6., coast)));
          // The tide leaves the sand dark, and a line of what it brought.
          float wave = noise(p * (40. / 1024.) + uTime * .03) * 1.6, line = coast + brush * 2.4 - wave;
          vec3 sand = u_sand * (1. - .2 * close * smoothstep(.62, .66, noise(p * .5 + 3.) * .5 + noise(p * 1.75) * .5) * .4);
          sand = mix(sand, mix(u_sand, u_soil, .32) * .9, (1. - smoothstep(1.5, 2., line)) * .8); sand = mix(sand, u_soil, close * .5 * step(abs(line - 3.4 + brush * 2.), .16));
          c = mix(c, sand, g.beach * (1. - quay));
        }
        float bank = smoothstep(.3, .36, g.a.a + brush * .1) - g.lake;
        c = mix(c, mix(u_sand, u_soil, .3), bank * .6 * (1. - g.ice));
        // Hummocks no survey knows, for the light to find.
        if (close > 0.) { vec2 bump = vec2(noise(p * .25 + 50.) + noise(p * .75) * .5, noise(p.yx * .25 + 90.) + noise(p.yx * .75 + 20.) * .5) - .75; n = normalize(n + vec3(bump.x, 0., bump.y) * .42 * close * (1. - g.lake) * (g.crop < 0. ? 1. : .35)); }
        n = normalize(n + vec3(g.cut.x, 0., g.cut.y) * (1. - g.ice * .6));
        float open = baked.b * castShade(vWorld) * (1. - g.lee);
        // Snow is so bright that it takes the light sooner.
        vec3 lit = paint(c, n, open, brush * .22 + g.grit * .3 + g.ice * .17 - clamp(g.sunk, 0., .4) * .4);
        lit *= mix(.82, 1., smoothstep(.55, .85, baked.a + brush * .1));
        if (g.lake > 0.) lit = mix(lit, lakeOf(u_lake, smoothstep(.5, .95, g.a.a), open, r), g.lake);
        lit = mix(lit, vec3(.97, .93, .80) * mix(uSunTint, uShadeTint, .4), (1. - smoothstep(.0, .9, vWorld.y)) * .5 * step(coast, 12.));
        // Far towns are a scatter of lamps at night, coarser with distance; near by, the towns hang their own.
        if (uNight > .01 && g.a.g > .3) {
          float lamp = mix(lamps(p, 20.) * smoothstep(900., 1900., r), lamps(p, 48.), smoothstep(2200., 3400., r));
          lit += uLamp * uNight * smoothstep(.4, .6, g.a.g) * (mix(.3, .16, smoothstep(1200., 3600., r)) + lamp * 1.5);
        }
        gl_FragColor = vec4(haze(lit, vWorld), 1.);
      }`,
  }));
  mesh.frustumCulled = false;
  const frustum = new Frustum(), matrix = new Matrix4(), ball = new Sphere();
  return {
    mesh,
    update(camera, x, z) {
      frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      const scale = scaleAt(z), eye = camera.position;
      let count = 0, inner: [number, number, number] | null = null;
      for (let ring = 0; ring < RINGS; ring++) {
        const s = SPACING * 2 ** ring, size = QUADS * s, cx = Math.round(x / (size * 2)) * size * 2, cz = Math.round(z / (size * 2)) * size * 2;
        for (let j = -HALF; j < HALF; j++) for (let i = -HALF; i < HALF; i++) {
          const left = cx + i * size, top = cz + j * size;
          if (inner && left >= inner[0] - inner[2] && left < inner[0] + inner[2] && top >= inner[1] - inner[2] && top < inner[1] + inner[2]) continue;
          const mx = (left + size / 2 - x) * scale, mz = (top + size / 2 - z) * scale, d2 = (mx - eye.x) ** 2 + (mz - eye.z) ** 2;
          ball.center.set(mx, 350 - d2 / 130000, mz); ball.radius = size * scale * 0.72 + 900;
          if (!frustum.intersectsSphere(ball)) continue;
          corners.setXYZ(count++, left - x, top - z, s);
        }
        inner = [cx, cz, size * HALF];
      }
      geometry.instanceCount = count;
      corners.needsUpdate = true;
    },
  };
}
