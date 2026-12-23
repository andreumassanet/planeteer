import { LinearFilter, LinearMipmapLinearFilter, Mesh, OrthographicCamera, PlaneGeometry, RepeatWrapping, ShaderMaterial, type Texture, type WebGLRenderer, WebGLRenderTarget } from 'three';

const SIZE = 1024;

/**
 * The clouds too high to reach, painted once on a sheet that repeats. What is kept is how
 * thick they lie, not a colour: the sky cuts its own edge through it, so a cover can grow,
 * shrink and change hour without another stroke.
 *
 *   r  mares' tails: long hooked strands, along x
 *   g  fleece: small round heads in ripples, everywhere alike
 *   b  broken sheets with billowed edges
 *   a  weather: large and slow, where any of them thickens
 */
export function paintSheet(renderer: WebGLRenderer): Texture {
  const target = new WebGLRenderTarget(SIZE, SIZE, { depthBuffer: false, wrapS: RepeatWrapping, wrapT: RepeatWrapping, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, generateMipmaps: true, anisotropy: 4 });
  const quad = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
    depthTest: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      vec2 hash2(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
      // Everything repeats after a whole number of cells.
      float wave(vec2 p, vec2 per){
        vec2 i = floor(p), f = p - i, u = f * f * f * (f * (f * 6. - 15.) + 10.);
        #define G(o) dot(hash2(mod(i + o, per) + per * .37) * 2. - 1., f - o)
        return mix(mix(G(vec2(0, 0)), G(vec2(1, 0)), u.x), mix(G(vec2(0, 1)), G(vec2(1, 1)), u.x), u.y) * .85 + .5;
      }
      float heap(vec2 uv, vec2 per, float seed){
        float s = 0., a = .5;
        for (int i = 0; i < 5; i++) { s += a * wave(uv * per + seed, per); per *= 2.; a *= .5; seed += 3.; }
        return s / .97;
      }
      float heads(vec2 uv, vec2 per){
        vec2 p = uv * per, i = floor(p), f = p - i; float d = 9.;
        for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(float(x), float(y)), r = o + .5 + (hash2(mod(i + o, per) + 11.) - .5) * .8 - f; d = min(d, dot(r, r)); }
        return 1. - sqrt(d);
      }
      float full(float a, float b, float v){ return clamp((v - a) / (b - a), 0., 1.); }
      void main(){
        vec2 uv = vUv;
        // Long strands, one hook to a tail: they bend at the windward end and fray at the other.
        vec2 w = uv + vec2(0., .034 * (heap(uv, vec2(2, 2), 2.) - .5) + .006 * (wave(uv * vec2(4, 6), vec2(4, 6)) - .5));
        float strand = wave(w * vec2(1, 17), vec2(1, 17)) * .40 + wave(w * vec2(2, 43) + 5., vec2(2, 43)) * .30 + wave(w * vec2(3, 109) + 9., vec2(3, 109)) * .18 + wave(w * vec2(5, 263), vec2(5, 263)) * .12;
        float tails = strand + (heap(uv, vec2(2, 5), 40.) - .5) * .22;

        vec2 r = uv + .012 * vec2(heap(uv, vec2(6, 6), 8.), heap(uv, vec2(6, 6), 21.));
        float ripple = .5 + .5 * sin((r.x * 26. + r.y * 7. + heap(uv, vec2(4, 4), 60.) * 1.6) * 6.28319);
        float fleece = max(heads(r, vec2(46, 38)), heads(r + .37, vec2(64, 50)) * .92) * .62 + ripple * .22;

        vec2 q = uv + .02 * vec2(heap(uv, vec2(5, 5), 9.) - .5, heap(uv, vec2(5, 5), 14.) - .5);
        float sheet = heap(q, vec2(3, 7), 30.) * .8 + heads(q, vec2(13, 26)) * .13 + heads(q + .2, vec2(31, 60)) * .07;

        gl_FragColor = vec4(full(.2, .8, tails), full(.05, .8, fleece), full(.22, .82, sheet), full(.25, .75, heap(uv, vec2(3, 3), 50.)));
      }`,
  }));
  renderer.setRenderTarget(target); renderer.render(quad, new OrthographicCamera()); renderer.setRenderTarget(null);
  quad.geometry.dispose(); quad.material.dispose();
  return target.texture;
}
