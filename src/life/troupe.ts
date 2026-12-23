import { BufferAttribute, Color, DoubleSide, DynamicDrawUsage, Group, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, ShaderMaterial } from 'three';
import { FRAGMENT, shared, VERTEX } from '../render/glsl.ts';
import { HUB } from './flyers.ts';
import type { Shaped } from './models.worker.ts';

/** Where one copy stands and how: units of the drawn frame and radians, nose at -z. */
export interface Pose { x: number; y: number; z: number; size: number; yaw: number; pitch: number; roll: number; /** 0 is not there yet, 1 is all there. */ shown: number }
/** What tells one copy from the next: two colours, the side its sails swing to, and which pattern it wears. */
export interface Dress { a: Color; b: Color; pattern: number }

const ROOM = 24;
interface Cast { mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>; rows: InstancedBufferAttribute[]; count: number }

const paintOf = (): ShaderMaterial => new ShaderMaterial({
  uniforms: { ...shared }, side: DoubleSide,
  vertexShader: /* glsl */ `
    ${VERTEX} attribute vec4 tint, iPlace, iPose, iA, iB;
    varying vec4 vTint; varying vec3 vOwn, vA, vB; varying vec3 vMore;
    void main(){
      vec3 q = position, n = normal, c = tint.rgb; float mark = tint.a, turned = 1.;
      if (mark < -1.5 && mark > -2.5) {
        float a = uTime * .55 + iPlace.x * 0. + iB.w, k = cos(a), s = sin(a);
        q.xy = mat2(k, s, -s, k) * q.xy; n.xy = mat2(k, s, -s, k) * n.xy; q.yz += vec2(${HUB[0].toFixed(2)}, ${HUB[1].toFixed(2)});
      } else if (mark < -.5 && mark > -1.5) { q.x *= iA.w; n.x *= iA.w; turned = iA.w < 0. ? -1. : 1.; }
      // Two colours of the model stand for the copy's own.
      if (c.g < .004 && abs(c.r - c.b) < .004) c = iA.rgb * c.r; else if (max(c.r, c.b) < .004) c = iB.rgb * c.g;
      vec3 s = sin(iPose.xyz), k = cos(iPose.xyz);
      mat3 turn = mat3(k.x, 0., -s.x, 0., 1., 0., s.x, 0., k.x) * mat3(1., 0., 0., 0., k.y, s.y, 0., -s.y, k.y) * mat3(k.z, s.z, 0., -s.z, k.z, 0., 0., 0., 1.);
      vTint = vec4(c, mark); vOwn = position; vA = iA.rgb; vB = iB.rgb; vMore = vec3(iPose.w, turned, iB.w); vNormalW = turn * normalize(n);
      gl_Position = place(turn * q * iPlace.w + iPlace.xyz);
    }`,
  fragmentShader: /* glsl */ `
    ${FRAGMENT} varying vec4 vTint; varying vec3 vOwn, vA, vB; varying vec3 vMore;
    vec3 cloth(vec3 p, float kind){
      float u = atan(p.x, p.z) / 6.28319 + .5, h = (p.y - 4.2) / 23.3, w = fwidth(h) * 1.5 + .004; vec3 pale = vec3(1., .95, .83), c = vA;
      if (kind < 1.) c = mix(vA, vB, step(.5, fract(u * 6.)));
      else if (kind < 2.) { float b = fract(h * 5.5); c = mix(mix(vA, pale, smoothstep(.36, .36 + w, b)), vB, smoothstep(.72, .72 + w, b)); }
      else if (kind < 3.) { float b = fract(h * 5. + abs(fract(u * 8.) - .5) * 1.1); c = mix(mix(vA, vB, smoothstep(.34, .34 + w * 4., b)), pale, smoothstep(.76, .76 + w * 4., b)); }
      else if (kind < 4.) { float b = fract(u * 5. + h * 1.3); c = mix(mix(vA, pale, step(.42, b)), vB, step(.62, b)); }
      else if (kind < 5.) { vec2 d = vec2(u * 12., h * 8.); c = mix(vA, vB, step(.5, fract((floor(d.x + d.y) + floor(d.x - d.y)) * .5))); }
      else if (kind < 6.) { float ray = step(abs(fract(u * 10.) - .5), .32 * smoothstep(.95, .3, h)); c = mix(vA, pale, ray * step(.24, h)); c = mix(c, vB, step(h, .24)); }
      else if (kind < 7.) { vec2 d = vec2((fract(u * 6.) - .5) * 1.5, (h - .58) * 3.2); c = mix(vA, pale, step(abs(h - .58), .2)); c = mix(c, vB, step(length(d), .42)); c = mix(c, vA, step(length(d), .2)); }
      else { float b = h * 7. + sin(u * 37.7) * .28; c = mix(vA, vB, step(.5, fract(b * .5))); c = mix(c, pale, step(.86, fract(b))); }
      // Seams between the gores.
      return c * (1. - .1 * step(.93, fract(u * 24.)));
    }
    void main(){
      if (hash(gl_FragCoord.xy) > vMore.x) discard;
      if (uCasting > .5) { gl_FragColor = vec4(1.); return; }
      vec3 n = normalize(vNormalW), c = vTint.rgb; if (gl_FrontFacing != vMore.y > 0.) n = -n;
      float brush = noise(vOwn.xz * .35 + vOwn.y * .3) - .5, open = landShade(vMap) * castShade(vWorld + n * .5), lit = clamp(vTint.a, 0., 1.);
      if (vTint.a < -2.5) c = cloth(vOwn, vMore.z);
      c = paint(c, n, vTint.a < -2.5 ? max(open, .4) : open, brush * .08);
      if (vTint.a < -2.5) {
        // The burner fills the cloth with light, now and then.
        float fire = smoothstep(.62, .8, noise(vec2(uTime * .7 + vMore.z * 31., vMore.z * 7.)));
        c = mix(c, cloth(vOwn, vMore.z) * vec3(1.5, 1.12, .72), uNight * (.18 + .62 * fire) * smoothstep(30., 6., vOwn.y));
      }
      c = mix(c, uLamp, lit * uNight);
      // The haze lies low: what crosses the sky high up keeps its colours.
      gl_FragColor = vec4(mix(c, haze(c, vWorld), mix(1., .3, smoothstep(250., 900., vWorld.y))), 1.);
    }`,
});

/** Angles from the clock are too long for a shader. */
const TAU = Math.PI * 2;
/** Many copies of a few models, a draw call a model. */
export class Troupe {
  readonly group = new Group();
  private readonly casts = new Map<string, Cast>();
  private readonly paint = paintOf();

  constructor() {
    const worker = new Worker(new URL('./models.worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }: MessageEvent<Shaped>) => this.add(data);
    worker.postMessage(0);
  }

  private add({ kind, position, normal, tint }: Shaped): void {
    const g = new InstancedBufferGeometry();
    g.setAttribute('position', new BufferAttribute(position, 3)); g.setAttribute('normal', new BufferAttribute(normal, 3)); g.setAttribute('tint', new BufferAttribute(tint, 4));
    const mesh = new Mesh(g, this.paint), cast: Cast = { mesh, rows: [], count: 0 };
    this.room(cast, ROOM); mesh.frustumCulled = false; mesh.visible = false;
    this.casts.set(kind, cast); this.group.add(mesh);
  }
  private room(cast: Cast, room: number): void {
    const old = cast.rows;
    cast.rows = ['iPlace', 'iPose', 'iA', 'iB'].map((name, i) => {
      const row = new InstancedBufferAttribute(new Float32Array(room * 4), 4); row.setUsage(DynamicDrawUsage);
      if (old[i]) (row.array as Float32Array).set(old[i].array as Float32Array);
      cast.mesh.geometry.setAttribute(name, row); return row;
    });
    // What the graphics card holds of the short rows goes with them.
    if (old.length) cast.mesh.geometry.dispose();
  }

  begin(): void { for (const c of this.casts.values()) c.count = 0; }
  put(kind: string, p: Pose, d: Dress, swing = 1): void {
    const cast = this.casts.get(kind);
    if (!cast || p.shown <= 0.01) return;
    const i = cast.count++;
    if (i >= cast.rows[0]!.count) this.room(cast, i * 2);
    const [place, pose, a, b] = cast.rows as [InstancedBufferAttribute, InstancedBufferAttribute, InstancedBufferAttribute, InstancedBufferAttribute];
    place.setXYZW(i, p.x, p.y, p.z, p.size); pose.setXYZW(i, p.yaw % TAU, p.pitch, p.roll, p.shown);
    a.setXYZW(i, d.a.r, d.a.g, d.a.b, swing); b.setXYZW(i, d.b.r, d.b.g, d.b.b, d.pattern);
  }
  end(): void {
    for (const { mesh, rows, count } of this.casts.values()) {
      mesh.visible = count > 0; mesh.geometry.instanceCount = count;
      if (count) for (const row of rows) { row.clearUpdateRanges(); row.addUpdateRange(0, count * 4); row.needsUpdate = true; }
    }
  }
}
