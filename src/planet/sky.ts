import { BackSide, type Color, Mesh, ShaderMaterial, SphereGeometry } from 'three';
import { NOISE, shared } from '../render/glsl.ts';
import { colours } from '../render/colours.ts';
import type { LightPaint } from '../moods/mood.ts';

export function createSky(): { mesh: Mesh; use(light: LightPaint): void } {
  const paint = colours({ uTop: '#000', uMid: '#000', uLow: '#000', uStreak: '#000', uDisc: '#000', uCloud: '#000', uCloudShade: '#000' });
  const mesh = new Mesh(new SphereGeometry(1, 48, 32), new ShaderMaterial({
    uniforms: { ...shared, ...paint }, side: BackSide, depthWrite: false,
    vertexShader: 'varying vec3 vWay; uniform vec3 uEye; void main(){ vWay = position; gl_Position = (projectionMatrix * viewMatrix * vec4(position * 1000. + uEye, 1.)).xyww; }',
    fragmentShader: /* glsl */ `
      ${NOISE}
      uniform vec3 uTop, uMid, uLow, uStreak, uDisc, uCloud, uCloudShade, uSun, uHazeFar, uHazeSun; uniform float uNight, uTime; uniform vec3 uEye; varying vec3 vWay;
      void main(){
        vec3 v = normalize(vWay);
        // The higher the eye, the lower the horizon.
        v.y += 2. * sqrt(max(uEye.y, 0.) / 130000.); v = normalize(v);
        float y = v.y + .02, a = atan(v.z, v.x);
        float toSun = max(dot(v, uSun), 0.);
        float wave = (noise(normalize(v.xz + 1e-4) * 3.4 + y * vec2(9., 5.) + 20.) - .5) * .05 * smoothstep(0., .2, y);
        float h = clamp((y + wave) / .62, 0., 1.);
        float band = h * 9.; band = (floor(band) + smoothstep(.3, .7, fract(band))) / 9.;
        h = mix(h, band, .6);
        vec3 low = mix(uHazeFar, uHazeSun, pow(max(dot(normalize(v.xz), normalize(uSun.xz)), 0.), 4.) * .7);
        vec3 c = mix(low, uLow, smoothstep(0., .1, h));
        c = mix(c, uMid, smoothstep(.06, .42, h));
        c = mix(c, uTop, smoothstep(.36, 1., h));
        float halo = acos(clamp(dot(v, uSun), -1., 1.));
        c = mix(c, uDisc, .30 * (1. - smoothstep(.20, .215, halo)) + .28 * (1. - smoothstep(.115, .125, halo)));
        // Stars, a few of them bright, each a small round dab.
        if (uNight > .01 && v.y > .02) {
          vec3 w = v / max(abs(v.x), max(abs(v.y), abs(v.z))); vec2 g = (abs(v.y) > .7 ? w.xz : abs(v.x) > abs(v.z) ? w.yz + 3. : w.xy + 7.) * 46.;
          vec2 cell = floor(g); float seed = hash(cell), size = .05 + .16 * pow(hash(cell + 77.), 6.);
          vec2 off = fract(g) - .5 - (vec2(hash(cell + 13.), hash(cell + 29.)) - .5) * .6;
          c = mix(c, uDisc, step(.62, seed) * (1. - smoothstep(size * .6, size, length(off))) * uNight * smoothstep(.02, .25, v.y) * (.55 + .45 * sin(uTime * (.6 + seed) + seed * 40.)));
        }
        // Long brushed cirrus, thinning at the seam behind the eye.
        // They lie across the view wherever it turns; two half circles hide each other's seam.
        if (v.y > .05) {
        float rise = 1. / max(v.y + .14, .06), turn = v.x > 0. ? atan(v.z, v.x) : atan(-v.z, -v.x) + 40.;
        float st = fbm(vec2(turn * 1.7 + rise * .22, rise * 1.5 + turn * .55) + 3.);
        st -= .12 * (1. - smoothstep(.0, .16, abs(v.x) / max(length(v.xz), .01)));
        c = mix(c, uStreak, smoothstep(.56, .6, st) * smoothstep(.06, .2, v.y) * .55);
        }
        c = mix(c, uDisc, 1. - smoothstep(.05, .053, halo));
        // The far bank: heaps of round heads on a flat base, painted low on the horizon.
        if (v.y > 0. && v.y < .24) for (int i = 0; i < 2; i++) {
          float f = float(i), count = 44. + f * 22., u = (a / 6.28319 + .5) * count, base = .026 - f * .016, rough = (noise(vec2(a * 60., v.y * 260.) + f * 9.) - .5) * .09;
          float inside = 0., lit = 0.;
          for (int k = -2; k <= 2; k++) {
            float cell = mod(floor(u) + float(k), count), seed = hash(vec2(cell + f * 60., 5.));
            float heap = smoothstep(.5, .72, noise(vec2(cos(cell / count * 6.28319), sin(cell / count * 6.28319)) * 3.2 + f * 5.));
            vec2 q = vec2(fract(u) - float(k) - .5 - (seed - .5) * .5, (v.y - base) * count / 6.28319);
            float r = heap * (.4 + .6 * seed), keep = step(.3, r), way = dot(normalize(v.xz), normalize(vec2(-uSun.z, uSun.x))) > 0. ? -1. : 1.;
            r *= .8 + .2 * abs(sin(atan(q.x, max(q.y, .001)) * (2.5 + floor(seed * 3.)) + seed * 9.));
            inside = max(inside, smoothstep(0., .015, r - length(q) + rough * .4) * keep);
            // Lit from the sun's side and from above, one flat tone over another.
            lit = max(lit, smoothstep(.0, .03, r * .92 - length(q - vec2(way * .16, .14) * r * 1.6) + rough) * keep);
          }
          float up = smoothstep(base, base + .055, v.y);
          c = mix(c, mix(low, mix(mix(uCloudShade, low, .35), mix(uCloud, low, .12), lit), .25 + .75 * up), inside * smoothstep(base - .004, base + .012, v.y) * (.94 - f * .2));
        }
        c = mix(c, low, 1. - smoothstep(-.03, .012, v.y));
        gl_FragColor = vec4(c, 1.);
      }`,
  }));
  mesh.frustumCulled = false;
  // Last of what is solid, so it is only painted where it is seen.
  mesh.renderOrder = 10;
  return {
    mesh,
    use({ sky, sun, cloud }) {
      const set = (k: string, c: Color): void => void paint[k]!.value.copy(c);
      set('uTop', sky.top); set('uMid', sky.middle); set('uLow', sky.low); set('uStreak', sky.streak); set('uDisc', sun.disc); set('uCloud', cloud.light); set('uCloudShade', cloud.shade);
    },
  };
}
