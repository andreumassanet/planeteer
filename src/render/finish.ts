import { Camera, Color, DataTexture, DepthTexture, FloatType, LinearFilter, Mesh, NearestFilter, OrthographicCamera, PlaneGeometry, RGBAFormat, Scene, ShaderMaterial, UnsignedByteType, Vector2, WebGLRenderer, WebGLRenderTarget } from 'three';
import type { Light } from './light.ts';

export type FinishKind = 'paint' | 'pixel';
const PIXEL_ROWS = 300;
const TONES = 128;

const QUAD = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';

/** What the world is made of, before light: the pixel finish prints with these and nothing else. */
const INKS = ['#bcb068', '#99a161', '#dbbd78', '#edc26b', '#db995c', '#9ead57', '#70945a', '#cc7552', '#2b5e47', '#45784a', '#e6cca3', '#edb380', '#fadbb0', '#fff0c8', '#d46942', '#336e4a', '#6b994f', '#f0c281', '#e4472f', '#fff0cf'];

function palette(light: Light): DataTexture {
  const list: Color[] = [], hex = (h: string): Color => new Color(h);
  const { sun, sky, sea, haze, cloud } = light;
  const tint = (c: Color, t: readonly number[]): Color => new Color(Math.min(c.r * t[0]!, 1), Math.min(c.g * t[1]!, 1), Math.min(c.b * t[2]!, 1));
  for (const ink of INKS) { const c = hex(ink); list.push(tint(c, sun.tint), tint(c, sun.tint.map((v, i) => v * 0.66 + sun.shade[i]! * 0.34)), tint(c, sun.shade)); }
  const flats = [...Object.values(sky), ...Object.values(sea), haze.near, haze.far, haze.sun, ...Object.values(cloud), sun.disc].map(hex);
  list.push(...flats);
  const ramp = (a: string, b: string, n: number): void => { for (let i = 1; i <= n; i++) list.push(hex(a).lerp(hex(b), i / (n + 1))); };
  ramp(sky.top, sky.middle, 4); ramp(sky.middle, sky.low, 5); ramp(sea.deep, sea.middle, 2); ramp(sea.middle, sea.shallow, 2); ramp(haze.near, haze.far, 4);
  ramp('#2b5e47', haze.near, 3); ramp(cloud.shade, cloud.light, 3);
  for (const c of [sea.deep, sea.middle, sea.shallow]) list.push(tint(hex(c), sun.shade));
  while (list.length < TONES) list.push(list[list.length % flats.length]!.clone());
  const data = new Uint8Array(TONES * 4);
  list.slice(0, TONES).forEach((c, i) => data.set([c.r * 255, c.g * 255, c.b * 255, 255], i * 4));
  const texture = new DataTexture(data, TONES, 1, RGBAFormat, UnsignedByteType);
  texture.minFilter = texture.magFilter = NearestFilter;
  texture.needsUpdate = true;
  return texture;
}

export interface Finish { kind: FinishKind; use(light: Light): void; resize(w: number, h: number): void; render(scene: Scene, camera: Camera, time: number): void }

export function createFinish(renderer: WebGLRenderer): Finish {
  const target = (samples: number): WebGLRenderTarget => new WebGLRenderTarget(4, 4, { samples, minFilter: LinearFilter, magFilter: LinearFilter, depthTexture: new DepthTexture(4, 4, FloatType) });
  const full = target(4), low = target(0);
  low.texture.minFilter = low.texture.magFilter = NearestFilter;
  const inks = new WebGLRenderTarget(4, 4, { depthBuffer: false, minFilter: NearestFilter, magFilter: NearestFilter });
  const size = new Vector2();

  const paint = new ShaderMaterial({
    uniforms: { uImage: { value: full.texture }, uSize: { value: size }, uTime: { value: 0 } }, vertexShader: QUAD, depthTest: false,
    fragmentShader: /* glsl */ `
      uniform sampler2D uImage; uniform vec2 uSize; uniform float uTime; varying vec2 vUv;
      float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+1.), f.x), f.y); }
      // Kuwahara: of four quarters round the pixel, the calmest one's mean. It lays the colour down in dabs.
      vec3 dab(vec2 uv){
        vec2 px = max(uSize.y / 1000., .8) / uSize; vec3 best = vec3(0.), sum = vec3(0.); float total = 0.;
        for (int q = 0; q < 4; q++) {
          vec2 s = vec2(q % 2 == 0 ? -1. : 1., q < 2 ? -1. : 1.); vec3 m = vec3(0.), v = vec3(0.);
          for (int i = 0; i < 4; i++) for (int j = 0; j < 4; j++) { vec3 c = texture2D(uImage, uv + s * vec2(float(i), float(j)) * px).rgb; m += c; v += c * c; }
          m /= 16.; v = abs(v / 16. - m * m); float w = 1. / pow(.0004 + v.r + v.g + v.b, 4.);
          sum += m * w; total += w;
        }
        return sum / total;
      }
      void main(){
        vec3 c = dab(vUv);
        float g = dot(c, vec3(.3, .59, .11));
        c = mix(vec3(g), c, 1.1);
        vec2 p = gl_FragCoord.xy / max(uSize.y / 1000., .8);
        float tooth = noise(p * .55) * .5 + noise(p * 1.3 + 7.) * .5 - .5;
        c += tooth * .055 * (1.1 - g) + (hash(p) - .5) * .022;
        c = mix(c, vec3(.99, .95, .85), .035);
        vec2 e = vUv - .5; c *= 1. - dot(e, e) * .22;
        gl_FragColor = vec4(c, 1.);
      }`,
  });

  const print = new ShaderMaterial({
    uniforms: { uImage: { value: low.texture }, uDepth: { value: low.depthTexture }, uInks: { value: null as DataTexture | null }, uSize: { value: new Vector2() } }, vertexShader: QUAD, depthTest: false,
    fragmentShader: /* glsl */ `
      uniform sampler2D uImage, uDepth, uInks; uniform vec2 uSize; varying vec2 vUv;
      float far(vec2 o){ float z = texture2D(uDepth, vUv + o / uSize).r * 2. - 1.; return 2. * 40000. / (40000. + 1. - z * 39999.); }
      vec3 lab(vec3 c){ c = pow(max(c, 0.), vec3(2.2));
        vec3 l = pow(mat3(.4122, .2119, .0883, .5363, .6807, .2817, .0514, .1074, .63) * c, vec3(1. / 3.));
        return mat3(.2105, 1.978, .0259, .7936, -2.4286, .7828, -.0041, .4506, -.8087) * l; }
      float bayer(vec2 p){ ivec2 i = ivec2(p) & 3; int m[16] = int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5); return (float(m[i.y * 4 + i.x]) + .5) / 16.; }
      void main(){
        vec3 c = texture2D(uImage, vUv).rgb;
        float z = far(vec2(0.)), n = max(max(far(vec2(1, 0)), far(vec2(-1, 0))), max(far(vec2(0, 1)), far(vec2(0, -1))));
        c *= 1. - .3 * step(z * 1.25 + 4., n) * (1. - smoothstep(400., 1100., z));
        vec3 want = lab(c); float a = 9., b = 9.; vec3 ca = c, cb = c;
        for (int i = 0; i < ${TONES}; i++) {
          vec3 ink = texelFetch(uInks, ivec2(i, 0), 0).rgb; vec3 d = (lab(ink) - want) * vec3(1., 1.5, 1.5); float e = dot(d, d);
          if (e < a) { b = a; cb = ca; a = e; ca = ink; } else if (e < b) { b = e; cb = ink; }
        }
        float share = sqrt(a) / (sqrt(a) + sqrt(b) + 1e-5);
        gl_FragColor = vec4(share > .22 + .5 * bayer(gl_FragCoord.xy) && b < .006 ? cb : ca, 1.);
      }`,
  });
  const copy = new ShaderMaterial({ uniforms: { uImage: { value: inks.texture } }, vertexShader: QUAD, depthTest: false, fragmentShader: 'uniform sampler2D uImage; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(uImage, vUv).rgb, 1.); }' });

  const quad = new Mesh(new PlaneGeometry(2, 2), paint), stage = new Scene().add(quad), flat = new OrthographicCamera();
  quad.frustumCulled = false;
  const pass = (material: ShaderMaterial, to: WebGLRenderTarget | null): void => { quad.material = material; renderer.setRenderTarget(to); renderer.render(stage, flat); };
  return {
    kind: 'paint',
    use(light) { print.uniforms['uInks']!.value?.dispose(); print.uniforms['uInks']!.value = palette(light); },
    resize(w, h) {
      size.set(w, h); full.setSize(w, h);
      const k = Math.max(Math.round(h / PIXEL_ROWS), 1), a = Math.ceil(w / k), b = Math.ceil(h / k);
      low.setSize(a, b); inks.setSize(a, b); print.uniforms['uSize']!.value.set(a, b);
    },
    render(scene, camera, time) {
      paint.uniforms['uTime']!.value = time;
      renderer.setRenderTarget(this.kind === 'paint' ? full : low);
      renderer.clear();
      renderer.render(scene, camera);
      if (this.kind === 'paint') pass(paint, null);
      else { pass(print, inks); pass(copy, null); }
    },
  };
}
