import { type Camera, DepthTexture, LinearFilter, Mesh, type Object3D, OrthographicCamera, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, UnsignedIntType, Vector2, WebGLRenderer, WebGLRenderTarget } from 'three';

const QUAD = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';

export interface Finish {
  /** The size the world is painted at; the canvas enlarges it. */
  resize(width: number, height: number): void;
  /** `over` is painted last and from close up: the cockpit, too near the eye for the world's lens. */
  render(scene: Scene, camera: Camera, over?: Object3D | null): void;
}

/** The painter's hand: dabs of flat colour, then the tooth of the paper. */
export function createFinish(renderer: WebGLRenderer): Finish {
  const full = new WebGLRenderTarget(4, 4, { samples: 4, minFilter: LinearFilter, magFilter: LinearFilter, depthTexture: new DepthTexture(4, 4, UnsignedIntType) });
  const size = new Vector2();
  const paint = new ShaderMaterial({
    uniforms: { uImage: { value: full.texture }, uSize: { value: size } }, vertexShader: QUAD, depthTest: false,
    fragmentShader: /* glsl */ `
      uniform sampler2D uImage; uniform vec2 uSize; varying vec2 vUv;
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

  const quad = new Mesh(new PlaneGeometry(2, 2), paint), stage = new Scene().add(quad), flat = new OrthographicCamera(), close = new PerspectiveCamera();
  quad.frustumCulled = false;
  return {
    resize(width, height) { size.set(width, height); full.setSize(width, height); },
    render(scene, camera, over = null) {
      renderer.setRenderTarget(full);
      renderer.clear();
      if (over) over.visible = false;
      renderer.render(scene, camera);
      if (over && camera instanceof PerspectiveCamera) {
        over.visible = true;
        close.copy(camera, false); close.near = 0.08; close.far = 60; close.updateProjectionMatrix();
        renderer.clearDepth(); renderer.render(over, close);
      }
      renderer.setRenderTarget(null);
      renderer.render(stage, flat);
    },
  };
}
