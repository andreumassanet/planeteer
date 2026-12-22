import { BufferAttribute, Frustum, Group, InstancedBufferAttribute, InstancedBufferGeometry, Matrix4, Mesh, PerspectiveCamera, ShaderMaterial, Sphere, Vector3 } from 'three';
import { FRAGMENT, shared, VERTEX } from '../render/glsl.ts';
import type { Region } from './region.ts';

const CELLS = 64;
const STRIDES = [1, 2, 4, 8];
const REACH = [900, 2400, 5200, Infinity];

/** A square of `CELLS / stride` quads in texels, with a skirt that hides the seam between levels. */
function patch(stride: number): InstancedBufferGeometry {
  const n = CELLS / stride, side = n + 3, points: number[] = [], index: number[] = [];
  for (let j = 0; j < side; j++) for (let i = 0; i < side; i++) {
    const a = Math.min(Math.max(i - 1, 0), n), b = Math.min(Math.max(j - 1, 0), n);
    points.push(a * stride, i === 0 || j === 0 || i === side - 1 || j === side - 1 ? -1 : 0, b * stride);
  }
  for (let j = 0; j < side - 1; j++) for (let i = 0; i < side - 1; i++) {
    const a = j * side + i;
    index.push(a, a + side, a + 1, a + 1, a + side, a + side + 1);
  }
  const geometry = new InstancedBufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(points), 3));
  geometry.setIndex(index);
  return geometry;
}

const material = (): ShaderMaterial => new ShaderMaterial({
  uniforms: { ...shared },
  vertexShader: /* glsl */ `
    uniform sampler2D uRelief; uniform vec2 uWorld; attribute vec2 iCorner;
    ${VERTEX}
    void main(){
      vec2 size = vec2(textureSize(uRelief, 0));
      vec2 uv = (min(iCorner + position.xz, size - 1.) + .5) / size;
      float y = texture2D(uRelief, uv).r + position.y * 24.;
      vNormalW = vec3(0, 1, 0);
      gl_Position = place(vec3((uv.x - .5) * uWorld.x, y, (uv.y - .5) * uWorld.y));
    }`,
  fragmentShader: /* glsl */ `
    ${FRAGMENT}
    vec3 fieldColour(vec2 p, float bare){
      float turn = floor(noise(p * .0011) * 5.) * .63;
      p = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * p;
      float row = floor(p.y / 46.); p.x += hash(vec2(row, 3.)) * 90.;
      vec2 cell = vec2(floor(p.x / 78.), row), f = vec2(fract(p.x / 78.) * 78., fract(p.y / 46.) * 46.);
      if (hash(cell + 9.) > .55) { float cut = step(39., f.x); cell += vec2(cut * .5, 0.); f.x = mod(f.x, 39.); }
      float pick = hash(cell);
      vec3 c = pick < .24 ? vec3(.93, .76, .42) : pick < .42 ? vec3(.86, .60, .36) : pick < .60 ? vec3(.62, .68, .34)
             : pick < .76 ? vec3(.95, .84, .58) : pick < .9 ? vec3(.44, .58, .34) : vec3(.80, .46, .32);
      float near = 1. - smoothstep(700., 1900., distance(uEye, vWorld));
      float along = hash(cell + 4.) > .5 ? f.x : f.y;
      c *= 1. - .13 * near * step(.5, fract(along / 4.2)) * step(.3, hash(cell + 2.));
      float hedge = step(min(f.x, f.y), 2.);
      return mix(c, vec3(.33, .43, .30), hedge * .75 * bare);
    }
    void main(){
      vec2 uv = mapUv(vWorld.xz);
      vec4 baked = texture2D(uBaked, uv);
      vec3 n = vec3(baked.r, 0., baked.g); n.y = sqrt(max(1. - dot(n.xz, n.xz), .02));
      float a = noise(vWorld.xz * .11), b = noise(vWorld.xz * .023), brush = a * .6 + b * .4 - .5;
      vec3 cover = texture2D(uCover, uv + (vec2(a, noise(vWorld.zx * .11 + 40.)) - .5) * 9. / uWorld).rgb;
      float coast = texture2D(uRelief, uv).g;
      float steep = 1. - n.y;

      vec3 c = mix(vec3(.74, .69, .41), vec3(.60, .63, .38), smoothstep(.42, .5, b));
      c = mix(c, vec3(.86, .74, .47), smoothstep(.62, .66, a * .5 + b * .5));
      c = mix(c, fieldColour(vWorld.xz, 1.), smoothstep(.42, .5, cover.b) * step(steep, .2));
      vec3 wood = mix(vec3(.17, .37, .28), vec3(.27, .47, .29), smoothstep(.48, .54, noise(vWorld.xz * .05)));
      c = mix(c, wood, smoothstep(.4, .5, cover.r));
      c = mix(c, vec3(.90, .80, .64), smoothstep(.4, .55, cover.g));
      float strata = noise(vec2(vWorld.y * .13 + b * 3., b * 4.));
      vec3 rock = mix(vec3(.93, .70, .50), vec3(.98, .86, .69), smoothstep(.45, .55, strata));
      rock = mix(rock, vec3(.93, .86, .80), smoothstep(150., 250., vWorld.y + brush * 60.));
      float cliff = smoothstep(.30, .34, steep + brush * .22 + smoothstep(190., 330., vWorld.y) * .12);
      c = mix(c, rock, cliff);
      float beach = (1. - smoothstep(4., 6., coast + brush * 5.)) * step(vWorld.y, 9.) * (1. - cliff);
      c = mix(c, vec3(1., .91, .70), beach);

      float open = baked.b * castShade(vWorld);
      vec3 lit = paint(c, n, open, brush * .22);
      lit *= mix(.82, 1., smoothstep(.55, .85, baked.a + brush * .1));
      lit = mix(lit, vec3(.97, .93, .80), (1. - smoothstep(.0, .9, vWorld.y)) * .5);
      gl_FragColor = vec4(haze(lit, vWorld), 1.);
    }`,
});

export interface Land { group: Group; update(camera: PerspectiveCamera, eye: Vector3): void }

export function createLand(region: Region): Land {
  const group = new Group(), shader = material();
  const across = Math.ceil((region.columns - 1) / CELLS), down = Math.ceil((region.rows - 1) / CELLS);
  const patches: { i: number; j: number; ball: Sphere }[] = [];
  for (let j = 0; j < down; j++) for (let i = 0; i < across; i++) {
    let low = Infinity, high = -Infinity;
    for (let v = 0; v <= CELLS; v += 2) for (let u = 0; u <= CELLS; u += 2) {
      const h = region.heights[Math.min(j * CELLS + v, region.rows - 1) * region.columns + Math.min(i * CELLS + u, region.columns - 1)]!;
      low = Math.min(low, h); high = Math.max(high, h);
    }
    if (high <= 0) continue;
    const half = (CELLS * region.texel) / 2;
    patches.push({ i, j, ball: new Sphere(new Vector3((i * CELLS + CELLS / 2) * region.texel - region.width / 2, (low + high) / 2, (j * CELLS + CELLS / 2) * region.texel - region.depth / 2), Math.hypot(half, half, (high - low) / 2) + 10) });
  }
  const levels = STRIDES.map(stride => {
    const geometry = patch(stride), corners = new InstancedBufferAttribute(new Float32Array(patches.length * 2), 2);
    geometry.setAttribute('iCorner', corners);
    geometry.instanceCount = 0;
    const mesh = new Mesh(geometry, shader);
    mesh.frustumCulled = false;
    group.add(mesh);
    return { geometry, corners };
  });
  const frustum = new Frustum(), matrix = new Matrix4(), ball = new Sphere();
  return {
    group,
    update(camera, eye) {
      frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      for (const level of levels) level.geometry.instanceCount = 0;
      for (const { i, j, ball: at } of patches) {
        const d = Math.hypot(at.center.x - eye.x, at.center.z - eye.z);
        ball.copy(at).center.y -= (d * d) / 130000;
        ball.radius += 40;
        if (!frustum.intersectsSphere(ball)) continue;
        const { geometry, corners } = levels[REACH.findIndex(reach => d < reach)]!;
        corners.setXY(geometry.instanceCount++, i * CELLS, j * CELLS);
      }
      for (const { corners } of levels) corners.needsUpdate = true;
    },
  };
}
