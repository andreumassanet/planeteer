import { InstancedBufferAttribute, InstancedBufferGeometry, LinearFilter, Mesh, OrthographicCamera, PlaneGeometry, RedFormat, ShaderMaterial, type WebGLRenderer, WebGLRenderTarget } from 'three';
import { shared } from '../render/glsl.ts';
import { across } from './chart.ts';

/** What throws a shadow: a cloud's place in the drawn frame, its half length and the way it lies. */
export interface Blot { x: number; y: number; z: number; size: number; angle: number; shown: number }
export interface Shade { update(blots: readonly Blot[], x: number, z: number, scale: number): void }

const SPAN = 9000, SIZE = 384, MOST = 648;

/** The clouds' shadows, laid along the light on a sheet at the level of the sea; every surface reads it at its own height. */
export function createShade(renderer: WebGLRenderer): Shade {
  const target = new WebGLRenderTarget(SIZE, SIZE, { depthBuffer: false, format: RedFormat, minFilter: LinearFilter, magFilter: LinearFilter });
  const geometry = new InstancedBufferGeometry(), square = new PlaneGeometry(2, 2), at = new InstancedBufferAttribute(new Float32Array(MOST * 4), 4), angle = new InstancedBufferAttribute(new Float32Array(MOST * 2), 2);
  geometry.setAttribute('position', square.getAttribute('position')); geometry.setIndex(square.index); geometry.setAttribute('iAt', at); geometry.setAttribute('iAngle', angle);
  const mesh = new Mesh(geometry, new ShaderMaterial({
    uniforms: { uGrain: shared.uGrain }, depthTest: false, transparent: true,
    vertexShader: 'attribute vec4 iAt; attribute vec2 iAngle; varying vec2 vAt; varying vec2 vInk; varying float vShown; void main(){ vAt = position.xy; vShown = iAt.w; float c = cos(iAngle.x), s = sin(iAngle.x); vec2 q = position.xy * vec2(1.1, .66); vInk = q * 5. + iAngle.y; gl_Position = vec4(iAt.xy + vec2(c * q.x - s * q.y, s * q.x + c * q.y) * iAt.z, 0., 1.); }',
    // Ragged as the cloud is, and soft as a shadow from so high.
    fragmentShader: 'uniform sampler2D uGrain; varying vec2 vAt, vInk; varying float vShown; float noise(vec2 p){ vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return textureLod(uGrain, (i + f + .5) / 256., 0.).r; } void main(){ float d = length(vAt) + (noise(vInk) - .5) * .45 + (noise(vInk * 2.7) - .5) * .2; gl_FragColor = vec4(vec3(1.), smoothstep(.86, .7, d) * vShown); }',
  }));
  mesh.frustumCulled = false;
  const flat = new OrthographicCamera(); let beat = 0, atX = 0, atZ = 0;
  return {
    update(blots, x, z, scale) {
      const sun = shared.uSun.value, steep = Math.max(sun.y, 0.34), sx = sun.x / steep, sz = sun.z / steep;
      shared.uSlant.value.set(sx, sz);
      if (beat++ % 2) { shared.uOverAt.value.x = across(atX, x) * scale; shared.uOverAt.value.y = (atZ - z) * scale; return; }
      atX = x; atZ = z;
      let n = 0;
      for (const b of blots) {
        if (b.shown < 0.05 || n >= MOST) continue;
        const px = (b.x - sx * b.y) / (SPAN / 2), pz = (b.z - sz * b.y) / (SPAN / 2), s = b.size / (SPAN / 2);
        if (Math.abs(px) > 1 + s || Math.abs(pz) > 1 + s) continue;
        at.setXYZW(n, px, pz, s, Math.min(b.shown * 1.5, 1)); angle.setXY(n++, b.angle, b.size);
      }
      geometry.instanceCount = n; at.needsUpdate = angle.needsUpdate = true;
      const was = renderer.getRenderTarget();
      renderer.setRenderTarget(target); renderer.clear(); renderer.render(mesh, flat); renderer.setRenderTarget(was);
      shared.uOvercast.value = target.texture;
      shared.uOverAt.value.set(0, 0, 1 / SPAN, 0.62 * (1 - shared.uNight.value * 0.55) * Math.min(Math.max((sun.y - 0.1) / 0.25, 0.35), 1));
    },
  };
}
