import { HalfFloatType, LinearFilter, Mesh, OrthographicCamera, PlaneGeometry, RGBAFormat, Scene, ShaderMaterial, Vector2, WebGLRenderer, WebGLRenderTarget } from 'three';
import type { Region } from '../world/region.ts';
import { shared } from './glsl.ts';

/** The land's normal (rg), what the sun reaches (b) and how open it lies (a), once a light. */
export function createBake(renderer: WebGLRenderer, region: Region): () => void {
  const target = new WebGLRenderTarget(region.columns, region.rows, {
    type: HalfFloatType, format: RGBAFormat, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false,
  });
  const material = new ShaderMaterial({
    uniforms: { uRelief: shared.uRelief, uSun: shared.uSun, uWorld: shared.uWorld, uSize: { value: new Vector2(region.columns, region.rows) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: /* glsl */ `
      uniform sampler2D uRelief; uniform vec3 uSun; uniform vec2 uWorld, uSize; varying vec2 vUv;
      float h(vec2 uv){ return max(texture2D(uRelief, uv).r, 0.); }
      void main(){
        vec2 t = 1. / uSize; float unit = uWorld.x / uSize.x;
        vec2 g = vec2(0.);
        for (int j = -1; j <= 1; j++) {
          float w = j == 0 ? .5 : .25;
          g.x += w * (h(vUv + vec2(t.x, float(j) * t.y)) - h(vUv + vec2(-t.x, float(j) * t.y)));
          g.y += w * (h(vUv + vec2(float(j) * t.x, t.y)) - h(vUv + vec2(float(j) * t.x, -t.y)));
        }
        vec3 n = normalize(vec3(-g.x, 2. * unit, -g.y));
        float here = h(vUv), open = 1.;
        vec2 way = normalize(uSun.xz) / uWorld; float climb = uSun.y / length(uSun.xz);
        for (int i = 1; i <= 160; i++) {
          float d = float(i) * unit * 1.1;
          float over = h(vUv + way * d) - (here + d * climb + .8);
          open = min(open, 1. - smoothstep(0., .6 + d * .012, over));
        }
        float sky = 0.;
        for (int i = 0; i < 12; i++) {
          float a = float(i) * .5236; vec2 o = vec2(cos(a), sin(a)); float top = 0.;
          for (int k = 1; k <= 5; k++) { float d = float(k * k) * 7.; top = max(top, (h(vUv + o * d / uWorld) - here) / d); }
          sky += 1. / (1. + top * top * 3.);
        }
        gl_FragColor = vec4(n.x, n.z, open, sky / 12.);
      }`,
    depthTest: false, depthWrite: false,
  });
  const scene = new Scene().add(new Mesh(new PlaneGeometry(2, 2), material));
  const camera = new OrthographicCamera();
  return () => {
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    shared.uBaked.value = target.texture;
  };
}
