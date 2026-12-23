/** What boats do to the water: the furrow they draw, and their lamps lying on it at night. */
import { BufferAttribute, DoubleSide, DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, ShaderMaterial } from 'three';
import { SWELL } from '../planet/swell.ts';
import { FRAGMENT, LAYERS_GLSL, shared, VERTEX } from '../render/glsl.ts';

/** A flat grid of `n` by `m` cells from (-1, 0) to (1, 1), drawn many times. */
function sheet(n: number, m: number, names: string[], most: number): { geometry: InstancedBufferGeometry; rows: InstancedBufferAttribute[] } {
  const geometry = new InstancedBufferGeometry(), points: number[] = [], index: number[] = [];
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) points.push((i / n) * 2 - 1, (j / m) ** 1.5, 0);
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; index.push(a, a + 1, a + n + 2, a, a + n + 2, a + n + 1); }
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(points), 3)); geometry.setIndex(index);
  const rows = names.map(name => { const row = new InstancedBufferAttribute(new Float32Array(most * 4), 4); row.setUsage(DynamicDrawUsage); geometry.setAttribute(name, row); return row; });
  return { geometry, rows };
}

/** Rows of numbers for a sheet, filled anew every frame. */
export class Rows {
  readonly mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>;
  private readonly rows: InstancedBufferAttribute[];
  private count = 0;
  constructor(n: number, m: number, private readonly most: number, names: string[], material: ShaderMaterial, order: number) {
    const { geometry, rows } = sheet(n, m, names, most);
    this.rows = rows; this.mesh = new Mesh(geometry, material); this.mesh.frustumCulled = false; this.mesh.renderOrder = order;
  }
  begin(): void { this.count = 0; }
  put(...values: number[]): void {
    if (this.count >= this.most) return;
    const i = this.count++;
    this.rows.forEach((row, k) => row.setXYZW(i, values[k * 4]!, values[k * 4 + 1]!, values[k * 4 + 2]!, values[k * 4 + 3]!));
  }
  end(): void {
    this.mesh.visible = this.count > 0; this.mesh.geometry.instanceCount = this.count;
    if (this.count) for (const row of this.rows) { row.clearUpdateRanges(); row.addUpdateRange(0, this.count * 4); row.needsUpdate = true; }
  }
}

/** `x, y, z, length` · `yaw, half the beam, strength, bend` · `half the boat, on a lake, shown, -`. */
export const createFurrows = (): Rows => new Rows(8, 26, 160, ['iPlace', 'iWay', 'iMore'], new ShaderMaterial({
  uniforms: { ...shared }, transparent: true, depthWrite: false, side: DoubleSide,
  vertexShader: /* glsl */ `
    ${VERTEX} ${LAYERS_GLSL} ${SWELL}
    attribute vec4 iPlace, iWay, iMore; varying vec4 vRun; varying vec4 vBoat;
    void main(){
      float d = position.y * iPlace.w, back = d - iMore.x, wide = iWay.y * 1.15 + d * .15 * step(.2, iWay.z) + .7;
      vec2 q = vec2(position.x * wide - iWay.w * back * abs(back) * .5, back);
      float s = sin(iWay.x), k = cos(iWay.x);
      vec3 w = iPlace.xyz + vec3(q.x * k + q.y * s, 0., -q.x * s + q.y * k); float r = distance(w.xz, uEye.xz);
      vec2 map = uFocusHigh + (uFocusLow + w.xz / uScale);
      if (iMore.y < .5 && r < 1000.) w.y += swellOf(map * uInk, calmOf(-coastOf(spotAt(map), map, uScale)), r).x;
      w.y += .1 + r * .0018;
      vRun = vec4(position.x, d, wide, r); vBoat = vec4(iWay.y, iWay.z, iMore.x * 2., iMore.z); vNormalW = vec3(0, 1, 0);
      gl_Position = place(w);
    }`,
  fragmentShader: /* glsl */ `
    ${FRAGMENT} varying vec4 vRun; varying vec4 vBoat;
    void main(){
      float a = abs(vRun.x), d = vRun.y, w = a * vRun.z, beam = vBoat.x, force = vBoat.y, body = vBoat.z, end = 1. - smoothstep(.35, 1., (d - body) / (body * 5. + 30.) );
      vec2 q = vec2(vRun.x * vRun.z, d - uTime * force * 3.); float n = noise(q * .9), fine = noise(q * 2.3 + 11.), slow = noise(q * .22 + 5.);
      float thin = max(.32, vRun.w * .0016), edge = vRun.z - w;
      // Two arms that spread from the bow, broken into strokes.
      float far = clamp(d / (body * 5. + 30.), 0., 1.), arm = smoothstep(thin * .62 + .1, thin * .62, abs(edge - thin * 1.1 - .25 + (fine - .5) * .5) + far * thin * .5) * smoothstep(.34, .4, slow * .6 + fine * .4 + .16 - far * .24) * step(1., force * 4.);
      // The boil behind the stern, wide and white, then lace.
      float core = beam * (.4 + force * .4 + smoothstep(body, body * 3., d) * .5) + (n - .5) * .7, behind = smoothstep(body * .9, body, d);
      float boil = behind * smoothstep(core, core - .16, w + (fine - .5) * .3) * smoothstep(.0, .12, fine * .5 + n * .5 - .1 - smoothstep(body, body * 4.5 + 20., d) * (.72 - force * .2) - (.2 - force * .12) * smoothstep(body, body * 1.6 + 4., d));
      // White along the water line, a moustache at the bow.
      float hull = beam * smoothstep(-.02, .5, d / body) * (1. - step(body, d) * .3), curl = smoothstep(body * .5, 0., d) * force;
      float line = (1. - behind) * smoothstep(hull - .5, hull - .1, w) * (1. - smoothstep(.18 + curl * 1.5 + thin * .4, .45 + curl * 1.9 + thin * .4, w - hull + (fine - .5) * .8));
      float ripple = smoothstep(.62, .7, sin(d * 1.1 - a * 2.) * .5 + n * .6) * behind * .3 * smoothstep(.2, .5, force);
      float alpha = max(max(arm * .85, boil), max(line * .95, ripple)) * (d > body ? end : 1.) * vBoat.w;
      if (alpha < .02) discard;
      float churn = smoothstep(.5, .56, noise(vec2(q.x * 2.4, q.y * .3 + 3.)) * .6 + fine * .4) * behind * (1. - smoothstep(body, body * 3. + 14., d)) * step(arm, boil);
      vec3 c = vec3(1., .985, .93) * mix(uShadeTint, uSunTint, mix(.55 + .3 * castShade(vWorld), .3, churn)) * (1. - uNight * .15);
      gl_FragColor = vec4(haze(c, vWorld), alpha * .9);
    }`,
}), 1);

/** Lamps by night: `x, y, z, height over the water` · `red, green, blue, size`. Each is a round dab of light and a broken streak towards the eye. */
export const createLamps = (): Rows => new Rows(1, 9, 320, ['iPlace', 'iLight'], new ShaderMaterial({
  uniforms: { ...shared }, transparent: true, depthWrite: false, side: DoubleSide,
  vertexShader: /* glsl */ `
    ${VERTEX} attribute vec4 iPlace, iLight; varying vec3 vSpot; varying vec4 vGlow;
    void main(){
      vec2 to = uEye.xz - iPlace.xz; float r = length(to), high = max(uEye.y - iPlace.y + iPlace.w, 1.); to /= max(r, .01);
      vec3 w; float size = max(iLight.w, r * .0034);
      // The first two rows of the sheet are the lamp itself, turned to the eye; the rest lies on the water.
      if (position.y < .1) {
        vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]); float e = position.y > .01 ? 1. : -1.;
        w = iPlace.xyz + (right * position.x + up * e) * size; vSpot = vec3(position.x, e, 0.);
      } else {
        float t = (position.y - .1) / .9, from = r * iPlace.w / high, away = from * (.35 + t * 1.5);
        w = vec3(iPlace.x, iPlace.y - iPlace.w + .16 + r * .0018, iPlace.z) + vec3(to.x, 0., to.y) * min(away, r * .9) + vec3(-to.y, 0., to.x) * position.x * size * (.9 + t * .5); vSpot = vec3(position.x, t, 1.);
      }
      vGlow = vec4(iLight.rgb, r); vNormalW = vec3(0, 1, 0); gl_Position = place(w);
    }`,
  fragmentShader: /* glsl */ `
    ${FRAGMENT} varying vec3 vSpot; varying vec4 vGlow;
    void main(){
      if (vSpot.z > .01 && vSpot.z < .99) discard;
      float a;
      if (vSpot.z < .5) { float d = length(vSpot.xy); a = (1. - smoothstep(.42, .5, d)) + .26 * (1. - smoothstep(.92, 1., d)); }
      else { float bars = noise(vec2(vWorld.x * .3 + vWorld.z * .2, vSpot.y * 22. - uTime * 1.3)); a = smoothstep(.42, .55, bars) * smoothstep(0., .12, vSpot.y) * (1. - vSpot.y) * (1. - smoothstep(.55, 1., abs(vSpot.x) + (bars - .5) * .6)) * .85; }
      a *= uNight * (1. - smoothstep(3800., 6500., vGlow.a));
      if (a < .02) discard;
      gl_FragColor = vec4(haze(vGlow.rgb, vWorld), a);
    }`,
}), 2);
export type Furrows = ReturnType<typeof createFurrows>;
