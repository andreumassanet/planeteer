/** What the air carries near the ground: maple leaves, petals, seeds, snow; and at night, in the warm countries, fireflies. */
import { Color, DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, type PerspectiveCamera, PlaneGeometry, ShaderMaterial, Vector3 } from 'three';
import { MOODS } from '../moods/index.ts';
import type { Tree } from '../moods/mood.ts';
import { shared } from '../render/glsl.ts';
import type { Cover, Layers } from './layers.ts';
import { across } from './chart.ts';

const COUNT = 640, ROOM = new Vector3(120, 46, 120);
const POLAR = MOODS.findIndex(m => m.name === 'polar');

export interface Motes { mesh: Mesh; update(x: number, z: number, scale: number, latitude: number, shares: ArrayLike<number>, layers: Layers, camera: PerspectiveCamera, dt: number): void }

export function createMotes(): Motes {
  const plane = new PlaneGeometry(1, 1), geometry = new InstancedBufferGeometry(), seeds = new Float32Array(COUNT * 4);
  geometry.setIndex(plane.index); geometry.setAttribute('position', plane.getAttribute('position'));
  for (let i = 0; i < seeds.length; i++) { const h = Math.sin(i * 127.1 + 3.7) * 43758.5453; seeds[i] = h - Math.floor(h); }
  geometry.setAttribute('iSeed', new InstancedBufferAttribute(seeds, 4));
  geometry.instanceCount = COUNT;
  const uniforms = {
    ...shared, uRoom: { value: ROOM }, uGone: { value: new Vector3() }, uFloor: { value: 0 },
    /** Colours of what flies, its size, how fast it falls, how much of it there is, and how much of that glows. */
    uOne: { value: new Color() }, uTwo: { value: new Color() }, uSize: { value: 0.3 }, uFall: { value: 1 }, uMany: { value: 0 }, uGlow: { value: 0 },
  };
  const mesh = new Mesh(geometry, new ShaderMaterial({
    uniforms, side: DoubleSide, transparent: true, depthWrite: false,
    vertexShader: /* glsl */ `
      attribute vec4 iSeed; uniform vec3 uRoom, uGone, uEye, uOne, uTwo, uSunTint, uShadeTint; uniform float uTime, uSize, uFall, uMany, uGlow, uFloor, uNight;
      varying vec3 vTint; varying vec2 vAt; varying float vGlow, vShown;
      void main(){
        vec4 s = iSeed; float t = uTime * (.7 + .6 * s.w);
        vGlow = step(fract(s.x * 57.3), uGlow);
        vec3 wind = mix(vec3(9., -1.6 * uFall, 3.) * (.6 + .8 * s.w), vec3(.4, .0, .3), vGlow);
        vec3 p = s.xyz * uRoom + uTime * wind - uGone + vec3(sin(t * 1.7 + s.z * 40.), sin(t * 1.1 + s.x * 50.) * .7, cos(t * 1.3 + s.y * 60.)) * mix(1.6, 3.5, vGlow);
        p = mod(p, uRoom) - uRoom * .5;
        vShown = step(fract(s.y * 91.7), uMany) * smoothstep(.5, .4, max(abs(p.x) / uRoom.x, abs(p.z) / uRoom.z)) * smoothstep(3., 9., length(p));
        p += uEye; if (vGlow > .5) p.y = uFloor + 1. + s.y * 7. + sin(t + s.z * 30.) * 1.2;
        vec4 at = viewMatrix * vec4(p, 1.);
        // They tumble as they go.
        float a = t * 2.3 + s.x * 40., c = cos(a), d = sin(a);
        vec2 q = position.xy * uSize * (.7 + .7 * s.z) * mix(vec2(1., .55 + .45 * sin(t * 3.1 + s.y * 20.)), vec2(3.2), vGlow);
        at.xy += vGlow > .5 ? q : vec2(q.x * c - q.y * d, q.x * d + q.y * c);
        vAt = position.xy * 2.; vTint = mix(uOne, uTwo, step(.5, s.w)) * mix(uShadeTint, uSunTint, .75);
        if (vGlow > .5) { vTint = vec3(1., .93, .45); vShown *= smoothstep(.2, .9, sin(t * 1.6 + s.x * 90.)); }
        gl_Position = vShown < .02 ? vec4(2., 2., 2., 1.) : projectionMatrix * at;
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vTint; varying vec2 vAt; varying float vGlow, vShown;
      void main(){
        float r = length(vAt), leaf = 1. - smoothstep(.8, .95, abs(vAt.x) + pow(abs(vAt.y), 1.6)), spark = (1. - smoothstep(.16, .24, r)) + .3 * pow(max(1. - r, 0.), 2.);
        float a = mix(leaf, spark, vGlow) * vShown; if (a < .02) discard;
        gl_FragColor = vec4(vTint, a);
      }`,
  }));
  mesh.frustumCulled = false; mesh.renderOrder = 12;
  let lastX = 0, lastZ = 0, wait = 0, cover: Cover | null = null, many = 0;
  return {
    mesh,
    update(x, z, scale, latitude, shares, layers, camera, dt) {
      // The room goes along with the eye; what flies in it stays where it was.
      const { uGone, uOne, uTwo, uSize, uFall, uMany, uGlow, uFloor } = uniforms, eye = camera.position, step = Math.hypot(across(x, lastX), z - lastZ) * scale;
      if (step < 100) { uGone.value.x += across(x, lastX) * scale; uGone.value.z += (z - lastZ) * scale; }
      lastX = x; lastZ = z;
      const gone = uGone.value; gone.x %= ROOM.x; gone.z %= ROOM.z;
      if ((wait -= dt) < 0) { wait = 0.4; cover = layers.cover(x, z); }
      if (!cover) return;
      const share = (tree: Tree): number => MOODS.reduce((sum, m, i) => sum + shares[i]! * (m.woods[tree] ?? 0), 0);
      const maple = share('maple'), petals = share('blossom') * 3, cold = shares[POLAR] ?? 0, ground = Math.max(layers.height(x, z), 0), low = 1 - Math.min(Math.max((eye.y - ground - 60) / 60, 0), 1);
      const green = 1 - Math.min(cover.bare + cover.snow + cover.built * 0.6, 1), land = layers.coast(x, z) > 6 ? 1 : 0.15, night = shared.uNight.value;
      let wish = 0.14 * green;
      uOne.value.set('#fff8e2'); uTwo.value.set('#f6eec4'); uSize.value = 0.16; uFall.value = -0.2;
      if (cold > 0.4) { wish = 0.7; uTwo.value.set('#e4ecff'); uSize.value = 0.13; uFall.value = 2; }
      else if (maple > 0.2) { wish = 0.25 + 0.65 * cover.woods; uOne.value.set('#e2572c'); uTwo.value.set('#f4b13a'); uSize.value = 0.5; uFall.value = 1.8; }
      else if (petals > 0.2) { wish = 0.35 + 0.6 * cover.woods; uOne.value.set('#ffc4d2'); uTwo.value.set('#fff0ee'); uSize.value = 0.34; uFall.value = 1.1; }
      const warm = Math.min(Math.max((52 - Math.abs(latitude)) / 8, 0), 1) * green * (1 - cold);
      uGlow.value = night * warm > 0.5 ? 0.85 : 0;
      if (uGlow.value) wish = Math.max(wish, 0.5 * warm);
      many += (wish * low * land - many) * Math.min(dt * 0.8, 1);
      uMany.value = many; uFloor.value = ground; mesh.visible = many > 0.01;
    },
  };
}
