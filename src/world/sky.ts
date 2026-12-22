import { BackSide, Mesh, ShaderMaterial, SphereGeometry } from 'three';
import { NOISE, shared } from '../render/glsl.ts';
import { colours, type Light } from '../render/light.ts';

export function createSky(): { mesh: Mesh; use(light: Light): void } {
  const paint = colours({ uTop: '#000', uMid: '#000', uLow: '#000', uStreak: '#000', uDisc: '#000', uCloud: '#000', uCloudShade: '#000' });
  const mesh = new Mesh(new SphereGeometry(1, 48, 32), new ShaderMaterial({
    uniforms: { ...shared, ...paint }, side: BackSide, depthWrite: false, depthTest: false,
    vertexShader: 'varying vec3 vWay; uniform vec3 uEye; void main(){ vWay = position; gl_Position = projectionMatrix * viewMatrix * vec4(position * 1000. + uEye, 1.); }',
    fragmentShader: /* glsl */ `
      ${NOISE}
      uniform vec3 uTop, uMid, uLow, uStreak, uDisc, uCloud, uCloudShade, uSun, uHazeFar, uHazeSun; varying vec3 vWay;
      void main(){
        vec3 v = normalize(vWay); float y = v.y + .02, a = atan(v.z, v.x);
        float toSun = max(dot(v, uSun), 0.);
        float wave = (noise(vec2(a * 3.8197, y * 9.)) - .5) * .05 * smoothstep(0., .2, y);
        float h = clamp((y + wave) / .62, 0., 1.);
        float band = h * 9.; band = (floor(band) + smoothstep(.3, .7, fract(band))) / 9.;
        h = mix(h, band, .6);
        vec3 low = mix(uHazeFar, uHazeSun, pow(max(dot(normalize(v.xz), normalize(uSun.xz)), 0.), 4.) * .7);
        vec3 c = mix(low, uLow, smoothstep(0., .1, h));
        c = mix(c, uMid, smoothstep(.06, .42, h));
        c = mix(c, uTop, smoothstep(.36, 1., h));
        float halo = acos(clamp(dot(v, uSun), -1., 1.));
        c = mix(c, uDisc, .30 * (1. - smoothstep(.20, .215, halo)) + .28 * (1. - smoothstep(.115, .125, halo)));
        // Long brushed cirrus, thinning at the seam behind the eye.
        vec2 q = vec2(v.x, v.z) / max(v.y + .12, .05);
        float st = fbm(vec2(q.x * .35 + q.y * .5, q.y * 2.6 - q.x * 1.2) + 3.);
        c = mix(c, uStreak, smoothstep(.56, .6, st) * smoothstep(.06, .2, v.y) * .55);
        c = mix(c, uDisc, 1. - smoothstep(.05, .053, halo));
        // The far bank: heaps of round heads on a flat base, painted low on the horizon.
        for (int i = 0; i < 2; i++) {
          float f = float(i), count = 56. + f * 26., u = (a / 6.28319 + .5) * count, base = .034 - f * .016;
          float inside = 0., lit = 0.;
          for (int k = -2; k <= 2; k++) {
            float cell = mod(floor(u) + float(k), count), seed = hash(vec2(cell, 5. + f * 9.));
            float heap = smoothstep(.45, .7, noise(vec2(cos(cell / count * 6.28319), sin(cell / count * 6.28319)) * 3.2 + f * 5.));
            vec2 q = vec2(fract(u) - float(k) - .5 - (seed - .5) * .5, (v.y - base) * count / 6.28319);
            float r = heap * (.35 + .55 * seed), e = r - length(q) + (noise(q * 9. + cell) - .5) * .05;
            inside = max(inside, smoothstep(0., .02, e) * step(.05, r));
            lit = max(lit, smoothstep(.0, .06, r - length(q - vec2(0., .16 + .1 * seed))) * step(.05, r));
          }
          inside *= smoothstep(base, base + .002, v.y);
          c = mix(c, mix(mix(uCloudShade, low, .5), mix(uCloud, low, .3), lit), inside * .9);
        }
        c = mix(c, low, 1. - smoothstep(-.03, .012, v.y));
        gl_FragColor = vec4(c, 1.);
      }`,
  }));
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  return {
    mesh,
    use({ sky, sun, cloud }) {
      const set = (k: string, v: string): void => void paint[k]!.value.set(v);
      set('uTop', sky.top); set('uMid', sky.middle); set('uLow', sky.low); set('uStreak', sky.streak); set('uDisc', sun.disc); set('uCloud', cloud.light); set('uCloudShade', cloud.shade);
    },
  };
}
