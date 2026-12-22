import { IcosahedronGeometry, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, ShaderMaterial } from 'three';
import { FRAGMENT, shared, VERTEX } from '../render/glsl.ts';
import { colours, type Light } from '../render/light.ts';
import { stream } from './random.ts';
import type { Region } from './region.ts';

/** Cumulus as heaps of balls on a flat base, in three tones. */
export function createClouds(region: Region): { mesh: Mesh; use(light: Light): void } {
  const next = stream(11), puffs: number[] = [], bases: number[] = [];
  for (let k = 0; k < 90; k++) {
    const x = (next() - 0.5) * region.width * 1.7, z = (next() - 0.5) * region.depth * 1.7;
    const base = 430 + next() * 160, size = 60 + next() ** 2 * 150, turn = next() * Math.PI, n = 9 + Math.floor(next() * 9);
    for (let i = 0; i < n; i++) {
      const along = (next() * 2 - 1), side = (next() * 2 - 1) * 0.42, high = (1 - along * along) * next();
      const r = size * (0.3 + 0.42 * (1 - Math.abs(along)) * (0.5 + next() * 0.6));
      const a = along * size * 1.7, b = side * size;
      puffs.push(x + Math.cos(turn) * a - Math.sin(turn) * b, base + high * size * 0.62 + r * 0.25, z + Math.sin(turn) * a + Math.cos(turn) * b, r);
      bases.push(base, size);
    }
  }
  const ball = new IcosahedronGeometry(1, 4), geometry = new InstancedBufferGeometry();
  geometry.setAttribute('position', ball.getAttribute('position'));
  geometry.setAttribute('iPuff', new InstancedBufferAttribute(new Float32Array(puffs), 4));
  geometry.setAttribute('iBase', new InstancedBufferAttribute(new Float32Array(bases), 2));
  const paint = colours({ uLight: '#000', uMiddle: '#000', uShade: '#000' });
  const mesh = new Mesh(geometry, new ShaderMaterial({
    uniforms: { ...shared, ...paint },
    vertexShader: /* glsl */ `
      attribute vec4 iPuff; attribute vec2 iBase; varying float vUp; ${VERTEX}
      float bump(vec3 p){ return sin(p.x * 5. + iPuff.x) * sin(p.y * 4.3 + iPuff.z) * sin(p.z * 4.7) * .09; }
      void main(){
        vec3 w = position * (1. + bump(position)) * iPuff.w + iPuff.xyz;
        vNormalW = position;
        if (w.y < iBase.x) { w.y = iBase.x + (w.y - iBase.x) * .12; vNormalW = normalize(vec3(position.x * .4, -1., position.z * .4)); }
        vUp = (w.y - iBase.x) / iBase.y;
        gl_Position = place(w);
      }`,
    fragmentShader: /* glsl */ `
      ${FRAGMENT}
      uniform vec3 uLight, uMiddle, uShade; varying float vUp;
      void main(){
        vec3 n = normalize(vNormalW);
        float brush = (noise(vWorld.xz * .05 + vWorld.y * .04) - .5) * .5 + (noise(vWorld.xy * .13 + vWorld.z * .1) - .5) * .25;
        float l = dot(n, normalize(uSun + vec3(0, .55, 0))) * .7 + vUp * .5 + brush * .55;
        vec3 c = mix(uShade, uMiddle, smoothstep(.12, .2, l));
        c = mix(c, uLight, smoothstep(.46, .54, l));
        float near = smoothstep(30., 130., distance(uEye, vWorld));
        if (hash(gl_FragCoord.xy) > near) discard;
        gl_FragColor = vec4(mix(c, haze(c, vWorld), .75), 1.);
      }`,
  }));
  mesh.frustumCulled = false;
  return {
    mesh,
    use({ cloud }) {
      paint['uLight']!.value.set(cloud.light); paint['uMiddle']!.value.set(cloud.middle); paint['uShade']!.value.set(cloud.shade);
    },
  };
}
