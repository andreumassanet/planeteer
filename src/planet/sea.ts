import { BufferGeometry, Float32BufferAttribute, Mesh, ShaderMaterial, type Color } from 'three';
import { FRAGMENT, shared, VERTEX } from '../render/glsl.ts';
import { colours } from '../render/colours.ts';
import type { LightPaint } from '../moods/mood.ts';

export function createSea(): { mesh: Mesh; use(light: LightPaint): void } {
  const geometry = new BufferGeometry();
  // Rings that tighten towards the eye, so the planet's bend stays smooth.
  const points: number[] = [], index: number[] = [], RINGS = 48, SPOKES = 96;
  for (let r = 0; r <= RINGS; r++) for (let s = 0; s < SPOKES; s++) {
    const a = (s / SPOKES) * Math.PI * 2, d = 26000 * (r / RINGS) ** 2.2;
    points.push(Math.cos(a) * d, 0, Math.sin(a) * d);
    if (r < RINGS) { const p = r * SPOKES + s, q = r * SPOKES + ((s + 1) % SPOKES); index.push(p, q, p + SPOKES, q, q + SPOKES, p + SPOKES); }
  }
  geometry.setIndex(index);
  geometry.setAttribute('position', new Float32BufferAttribute(points, 3));
  const paint = colours({ uDeep: '#000', uMiddle: '#000', uShallow: '#000', uShore: '#000', uFoam: '#000', uGlint: '#000' });
  const material = new ShaderMaterial({
    uniforms: { ...shared, ...paint },
    vertexShader: `${VERTEX} void main(){ vNormalW = vec3(0, 1, 0); gl_Position = place(position + vec3(uEye.x, 0., uEye.z)); }`,
    fragmentShader: /* glsl */ `
      ${FRAGMENT}
      uniform vec3 uDeep, uMiddle, uShallow, uShore, uFoam, uGlint;
      void main(){
        vec2 p = vInk; float r = distance(uEye, vWorld);
        Spot s = spotAt(vMap); float off = -coastOf(s, vMap, uScale);
        // A river or a canal is water from bank to bank, without the shallows of a beach.
        float narrow = s.fine.z > 2.5 ? 0. : smoothstep(60., 0., -shoreOf(layerUv(vMap, 3), uScale));
        float w = fbm(p * (12. / 1024.)) - .47, fine = noise(p * (61. / 1024.) + uTime * .05) - .5;
        float d = off + w * min(off * .9 + 4., 90.) + fine * min(off * .3, 9.) + narrow * 34. * smoothstep(0., 5., off);
        vec3 c = mix(uShore, uShallow, smoothstep(9., 12., d));
        c = mix(c, mix(uShallow, uMiddle, .5), smoothstep(42., 50., d));
        c = mix(c, uMiddle, smoothstep(95., 108., d));
        c = mix(c, uDeep, smoothstep(205., 235., d) * .85);
        float weed = smoothstep(.56, .6, fbm(p * (31. / 1024.) + 9.)) * smoothstep(14., 24., d) * (1. - smoothstep(90., 130., d));
        c = mix(c, uMiddle * .72, weed * .55);
        float swell = fbm(vec2(p.x * (4. / 1024.) + p.y * (2. / 1024.), p.y * (13. / 1024.) - uTime * .012));
        c = mix(c, c * .84, smoothstep(.5, .53, swell) * smoothstep(120., 300., d));
        float open = mix(spotOf(uBaked, s).b, 1., .45) * mix(castShade(vWorld), 1., .35);
        c = mix(shadeOf(c) * 1.15, c, open);

        float lap = fract(off * .055 + uTime * .06 + noise(p * (20. / 1024.)) * 1.4);
        float foam = smoothstep(.86, .9, lap) * (1. - smoothstep(6., 26., off)) * (1. - narrow) * step(.38, noise(p * (92. / 1024.) + 3.));
        foam = max(foam, 1. - smoothstep(1.2, 2.2, off + fine * 3. + narrow * .7));
        c = mix(c, uFoam, foam * .9 * (1. - smoothstep(2500., 6000., r)));

        float dash = noise(vec2(p.x * (51. / 1024.), p.y * (328. / 1024.)) + vec2(uTime * .12, 0.)), group = noise(p * (8. / 1024.) + 4.);
        float crest = smoothstep(.86, .88, dash + group * .12) * (1. - smoothstep(500., 1400., r)) * smoothstep(20., 60., off);
        c = mix(c, uFoam, crest * .4);
        vec3 look = normalize(vWorld - uEye);
        vec3 bounce = reflect(look, vec3(0, 1, 0));
        float path = pow(max(dot(normalize(bounce.xz), normalize(uSun.xz)), 0.), 60.) * smoothstep(.75, .1, abs(bounce.y - uSun.y));
        float cell = max(6., r * .02);
        float spark = noise(vec2(p.x + p.y * .2, p.y) / vec2(cell * 1.6, cell * .5) + uTime * vec2(.1, .5));
        c = mix(c, uGlint, smoothstep(.0, .06, path * .75 + spark - 1.) * open);
        c = haze(c, vWorld);
        // The last of the sea before the bend hides it goes pale.
        float edge = smoothstep(.45, 1., r / sqrt(130000. * max(uEye.y, 4.)));
        c = mix(c, mix(uHazeNear, uHazeFar, edge * .5), edge * .5);
        gl_FragColor = vec4(c, 1.);
      }`,
  });
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  return {
    mesh,
    use({ sea }) {
      const set = (k: string, c: Color): void => void paint[k]!.value.copy(c);
      set('uDeep', sea.deep); set('uMiddle', sea.middle); set('uShallow', sea.shallow); set('uShore', sea.shore); set('uFoam', sea.foam); set('uGlint', sea.glint);
    },
  };
}
