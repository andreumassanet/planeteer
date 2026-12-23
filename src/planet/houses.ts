/** The shapes a town is built of, and the one material that paints them. */
import { AdditiveBlending, BufferAttribute, BufferGeometry, InstancedBufferAttribute, InstancedBufferGeometry, ShaderMaterial } from 'three';
import { FRAGMENT, shared, VERTEX } from '../render/glsl.ts';

/** Roofs of a block. The ridge runs along its width; a negative rise turns it along the depth. */
export const FLAT = 0, GABLE = 1, HIP = 2, PEAK = 3, MANSARD = 4, SWEPT = 5, SWEPT_HIP = 6;
/** Bodies turned on a lathe. */
export const DOME = 0, ONION = 1, CONE = 2, MINARET = 3, BELL = 4, SHIKHARA = 5, DRUM = 6;
/** What is painted on the walls. */
export const BLANK = 0, SHUTTERS = 1, SASH = 2, RIBBON = 3, PIERS = 4, GLASS = 5, PANELS = 6, SHOJI = 7, STILTS = 8, SLITS = 9, ARCADE = 10, LANCETS = 11, FRAMED = 12;
/** Small things added to a block; `LIT` added to one stands the block in floodlight. */
export const NOTHING = 0, CHIMNEY = 1, PORCH = 2, TERRACE = 3, PLANT = 4, DORMER = 5, DECK = 6, AWNING = 7, LIT = 8;

/** Radius and height at each ring, for each body. */
const LATHE: number[][] = [
  [1, 0, 0.98, 0.2, 0.9, 0.44, 0.74, 0.68, 0.5, 0.87, 0.25, 0.97, 0, 1],
  [0.7, 0, 0.98, 0.16, 1, 0.3, 0.76, 0.5, 0.34, 0.68, 0.09, 0.84, 0, 1],
  [1, 0, 0.84, 0.16, 0.67, 0.33, 0.5, 0.5, 0.33, 0.67, 0.16, 0.84, 0, 1],
  [0.76, 0, 0.66, 0.72, 1, 0.75, 1, 0.79, 0.52, 0.8, 0.5, 0.91, 0, 1],
  [1, 0, 1, 0.07, 0.78, 0.14, 0.62, 0.34, 0.22, 0.5, 0.1, 0.66, 0, 1],
  [1, 0, 0.98, 0.24, 0.88, 0.5, 0.66, 0.74, 0.42, 0.88, 0.5, 0.93, 0, 1],
  [1, 0, 1, 0.33, 1, 0.66, 1, 0.985, 0.94, 0.985, 0.94, 1, 0, 1],
];
const SIDES = 10, RINGS = 7;

type Corner = [number, number, number, number];
function shape(faces: Corner[][]): BufferGeometry {
  const data: number[] = [];
  for (const f of faces) for (let i = 1; i < f.length - 1; i++) data.push(...f[0]!, ...f[i]!, ...f[i + 1]!);
  const count = data.length / 4, position = new Float32Array(count * 3), part = new Float32Array(count);
  for (let i = 0; i < count; i++) { for (let k = 0; k < 3; k++) position[i * 3 + k] = data[i * 4 + k]!; part[i] = data[i * 4 + 3]!; }
  return new BufferGeometry().setAttribute('position', new BufferAttribute(position, 3)).setAttribute('part', new BufferAttribute(part, 1));
}

/** Four walls (parts 0 and 1), or a small box with a lid (`part` for all of it). */
function box(part: number, lid: boolean): Corner[][] {
  const h = 0.5, side = part || 1;
  const faces: Corner[][] = [
    [[-h, 0, h, part], [h, 0, h, part], [h, 1, h, part], [-h, 1, h, part]], [[h, 0, -h, part], [-h, 0, -h, part], [-h, 1, -h, part], [h, 1, -h, part]],
    [[h, 0, h, side], [h, 0, -h, side], [h, 1, -h, side], [h, 1, h, side]], [[-h, 0, -h, side], [-h, 0, h, side], [-h, 1, h, side], [-h, 1, -h, side]],
  ];
  if (lid) faces.push([[-h, 1, h, part], [h, 1, h, part], [h, 1, -h, part], [-h, 1, -h, part]]);
  return faces;
}
/** Roof corners are (side, ring, side): ring 0 the eaves, 1 half way, 2 the ridge. */
function roof(under: boolean): Corner[][] {
  const faces: Corner[][] = [];
  for (const s of [1, -1]) {
    for (let r = 0; r < 2; r++) faces.push([[-s, r, s, 2], [s, r, s, 2], [s, r + 1, s, 2], [-s, r + 1, s, 2]]);
    faces.push([[s, 0, s, 3], [s, 0, -s, 3], [s, 1, -s, 3], [s, 2, -s, 3], [s, 1, s, 3]]);
  }
  if (under) faces.push([[-1, 0, -1, 2], [1, 0, -1, 2], [1, 0, 1, 2], [-1, 0, 1, 2]]);
  return faces;
}
function lathe(): Corner[][] {
  const faces: Corner[][] = [];
  for (let i = 0; i < SIDES; i++) for (let r = 0; r < RINGS - 1; r++) {
    const f: Corner[] = [[i + 1, r, 0, 6], [i, r, 0, 6], [i, r + 1, 0, 6]];
    if (r < RINGS - 2) f.push([i + 1, r + 1, 0, 6]);
    faces.push(f);
  }
  return faces;
}
const blockNear = shape([...box(0, false), ...roof(true), ...box(4, true), ...box(5, true)]), blockFar = shape([...box(0, false), ...roof(false)]), round = shape(lathe());

export interface Heap { near: InstancedBufferGeometry; far: InstancedBufferGeometry | null; stays: Float32Array }
const STRIDE = 17, MOST = 4500, scratch = new Float32Array(MOST * 2 * STRIDE);

/** Instances of one square, collected in any order and handed over with the longest seen first. */
export class Pile {
  count = 0;
  constructor(private readonly from: number) {}

  /** Colours are 0xrrggbb. `stay` is how far off it is still seen, `foot` how much of the wall is footing. */
  add(x: number, y: number, z: number, turn: number, w: number, h: number, d: number, rise: number, wall: number, glaze: number, top: number, kind: number, trim: number, extra: number, stay: number, seed: number, foot: number): void {
    if (this.count >= MOST) return;
    let o = (this.from + this.count++) * STRIDE;
    const s = scratch;
    s[o++] = x; s[o++] = y; s[o++] = z; s[o++] = turn; s[o++] = w; s[o++] = h; s[o++] = d; s[o++] = rise;
    s[o++] = wall; s[o++] = glaze; s[o++] = top; s[o++] = kind; s[o++] = trim; s[o++] = extra; s[o++] = stay; s[o++] = seed; s[o] = foot;
  }

  finish(): Heap | null {
    const n = this.count, s = scratch;
    this.count = 0;
    if (!n) return null;
    // One number each: how long it stays seen, then its place in the scratch.
    const keys = new Float64Array(n), stays = new Float32Array(n);
    for (let i = 0; i < n; i++) keys[i] = (16383 - Math.floor(s[(this.from + i) * STRIDE + 14]!)) * 8192 + i;
    keys.sort();
    const at = new Float32Array(n * 4), size = new Float32Array(n * 4), wall = new Uint8Array(n * 4), top = new Uint8Array(n * 4), trim = new Uint8Array(n * 4), more = new Float32Array(n * 3);
    const colour = (to: Uint8Array, i: number, rgb: number, w: number): void => { to[i] = rgb >> 16; to[i + 1] = (rgb >> 8) & 255; to[i + 2] = rgb & 255; to[i + 3] = w; };
    for (let i = 0; i < n; i++) {
      const o = (this.from + (keys[i]! % 8192)) * STRIDE;
      for (let k = 0; k < 4; k++) { at[i * 4 + k] = s[o + k]!; size[i * 4 + k] = s[o + 4 + k]!; }
      colour(wall, i * 4, s[o + 8]!, s[o + 9]!); colour(top, i * 4, s[o + 10]!, s[o + 11]!); colour(trim, i * 4, s[o + 12]!, s[o + 13]!);
      more[i * 3] = stays[i] = s[o + 14]!; more[i * 3 + 1] = s[o + 15]!; more[i * 3 + 2] = s[o + 16]!;
    }
    const own = { iAt: new InstancedBufferAttribute(at, 4), iSize: new InstancedBufferAttribute(size, 4), iWall: new InstancedBufferAttribute(wall, 4, true), iTop: new InstancedBufferAttribute(top, 4, true), iTrim: new InstancedBufferAttribute(trim, 4, true), iMore: new InstancedBufferAttribute(more, 3) };
    const geometry = (base: BufferGeometry): InstancedBufferGeometry => {
      const g = new InstancedBufferGeometry();
      for (const name of ['position', 'part']) g.setAttribute(name, base.getAttribute(name));
      for (const [name, a] of Object.entries(own)) g.setAttribute(name, a);
      g.instanceCount = n;
      return g;
    };
    return this.from ? { near: geometry(round), far: null, stays } : { near: geometry(blockNear), far: geometry(blockFar), stays };
  }
}
export const blocks = new Pile(0), rounds = new Pile(MOST);

/** How many of a heap are still up when its nearest edge is `far` away. */
export function standing(stays: Float32Array, far: number): number {
  let a = 0, b = stays.length;
  while (a < b) { const m = (a + b) >> 1; if (stays[m]! > far) a = m + 1; else b = m; }
  return a;
}

const table = `const vec2 LATHE[${LATHE.length * RINGS}] = vec2[](${LATHE.flatMap(l => Array.from({ length: RINGS }, (_, r) => `vec2(${l[r * 2]!.toFixed(3)}, ${l[r * 2 + 1]!.toFixed(3)})`)).join(', ')});`;

export const houseMaterial = (): ShaderMaterial => new ShaderMaterial({
  uniforms: { ...shared },
  vertexShader: /* glsl */ `
    ${VERTEX} ${table}
    attribute vec4 iAt, iSize, iWall, iTop, iTrim; attribute vec3 iMore; attribute float part;
    flat varying vec4 vWall, vTop, vTrim, vHow; varying vec4 vSpan;
    void main(){
      vec3 p = position; float w = iSize.x, h = iSize.y, d = iSize.z, rise = abs(iSize.w), foot = iMore.z;
      int kind = int(iTop.a * 255. + .5), extra = int(iTrim.a * 255. + .5) % ${LIT};
      vSpan = vec4(0.);
      if (part < 1.5) {
        p *= iSize.xyz;
        vSpan = part < .5 ? vec4(p.x * sign(p.z), p.y, w, step(0., p.z)) : vec4(-p.z * sign(p.x), p.y, d, 0.);
      } else if (part < 3.5) {
        vec2 side = p.xz, plan = iSize.w < 0. ? iSize.zx : iSize.xz; int ring = int(p.y + .5);
        float over = kind == ${FLAT} ? .22 : kind == ${PEAK} ? .3 : kind >= ${SWEPT} ? 1.5 : .6;
        vec2 e = plan * .5 + over; float hip = min(e.x, e.y);
        float y = ring == 0 ? 0. : ring == 1 ? .5 : 1., z = ring == 0 ? 1. : ring == 1 ? .5 : 0., x = 0.;
        if (kind == ${FLAT}) { y = ring == 0 ? 0. : 1.; z = ring == 2 ? 0. : 1.; }
        else if (kind == ${HIP}) x = (1. - z) * hip;
        else if (kind == ${PEAK}) x = (1. - z) * e.x;
        else if (kind == ${MANSARD}) { z = ring == 0 ? 1. : ring == 1 ? .74 : 0.; y = ring == 0 ? 0. : ring == 1 ? .82 : 1.; x = (1. - z) * hip * .9; }
        else if (kind >= ${SWEPT}) { y = ring == 0 ? .13 : ring == 1 ? .34 : 1.; x = kind == ${SWEPT} ? (ring == 1 ? .12 : .06) * e.x : ring == 1 ? hip * .5 : hip * .92; }
        p = vec3(side.x * (e.x - x), h + y * rise - (kind == ${FLAT} ? 0. : .25), side.y * e.y * z);
        vSpan = vec4(p.x, z * e.y, e.x - abs(p.x), e.y - abs(p.z));
        if (iSize.w < 0.) p = vec3(p.z, p.y, -p.x);
      } else if (part < 5.5) {
        bool a = part < 4.5; vec3 o = vec3(0.), s = vec3(0.); float side = iMore.y > .5 ? 1. : -1.;
        if (extra == ${CHIMNEY}) { o = a ? vec3(w * .3 * side, h, d * .16) : vec3(-w * .34 * side, h, -d * .12); s = a || iMore.y > .72 ? vec3(1.5, rise + 1.3, 1.7) : s; }
        else if (extra == ${PORCH}) { o = a ? vec3(0., foot - .6, d * .5 + 1.2) : vec3(w * .3 * side, h, -d * .1); s = a ? vec3(w * .84, 3.1, 2.6) : vec3(1.4, rise + 1., 1.6); }
        else if (extra == ${TERRACE}) { o = a ? vec3(w * .2 * side, h, -d * .2) : vec3(-w * .28 * side, h, d * .2); s = a ? vec3(w * .42, 2.9, d * .42) : vec3(1.7, 2.1, 1.7); }
        else if (extra == ${PLANT}) { o = vec3(0., a ? h : h + 3., 0.); s = a ? vec3(w * .5, 3.6, d * .46) : iMore.y > .55 && h > 40. ? vec3(.7, w * .8, .7) : s; }
        else if (extra == ${DORMER}) { o = a ? vec3(w * .08 * side, h - .4, d * .26) : vec3(-w * .34 * side, h, -d * .12); s = a ? vec3(w * .3, rise * .72, d * .34) : vec3(1.4, rise + 1., 1.5); }
        else if (extra == ${DECK} && a) { o = vec3(0., foot + 1.7, d * .14); s = vec3(w + 1.6, .55, d + 3.4); }
        else if (extra == ${AWNING}) { o = a ? vec3(0., foot + 2.7, d * .5 + .9) : vec3(w * .2 * side, h, -d * .1); s = a ? vec3(w * .9, .5, 1.9) : vec3(1.4, rise + 1.2, 1.6); }
        p = p * s + o;
      } else {
        vec2 r = LATHE[kind * ${RINGS} + int(p.y + .5)]; float a = p.x * 6.2831853 / ${SIDES}.;
        p = vec3(cos(a) * r.x * w * .5, r.y * h, sin(a) * r.x * d * .5);
        vSpan = vec4((a - 3.14159) * w * .5, p.y, w * 3.14159, 0.);
      }
      float c = cos(iAt.w), s = sin(iAt.w), k = modelMatrix[0][0];
      vec3 at = modelMatrix[3].xyz + vec3(iAt.x * k, iAt.y, iAt.z * k);
      // Far off it sinks into the painted ground, the small before the large.
      float r = distance(at.xz, uEye.xz), up = (1. - smoothstep(iMore.x * .8, iMore.x, r)) * modelMatrix[1][1];
      p.y *= up; p.xz *= smoothstep(0., .3, up);
      vec3 q = vec3(c * p.x + s * p.z, p.y, c * p.z - s * p.x) + at;
      q.y += min(length(at.xz) * .0006, 6.);
      vWall = iWall; vTop = iTop; vTrim = iTrim; vHow = vec4(part, h, foot, iMore.y);
      vNormalW = vec3(0., 1., 0.);
      gl_Position = place(q);
    }`,
  fragmentShader: /* glsl */ `
    ${FRAGMENT}
    flat varying vec4 vWall, vTop, vTrim, vHow; varying vec4 vSpan;
    float dice(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    // Inside a half width, with an edge one pixel wide.
    float within(float x, float edge, float wide){ return clamp((edge - x) / max(wide, 1e-4) + .5, 0., 1.); }
    void main(){
      if (uCasting > .5) { gl_FragColor = vec4(1.); return; }
      vec3 n = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
      if (dot(n, vWorld - uEye) > 0.) n = -n;
      int glaze = int(vWall.a * 255. + .5), kind = int(vTop.a * 255. + .5), extra = int(vTrim.a * 255. + .5);
      bool flood = extra >= ${LIT}; extra = extra % ${LIT};
      float part = vHow.x, seed = vHow.w;
      vec3 wall = vWall.rgb * (.95 + .09 * fract(seed * 17.)), glass = vec3(.23, .29, .43), trim = vTrim.rgb, c = wall, glow = vec3(0.);
      if (part > 1.5 && part < 3.5) {
        c = vTop.rgb * (.93 + .12 * fract(seed * 7.));
        if (kind == ${FLAT}) c = mix(c, mix(wall, vec3(1.), .16), n.y < .5 ? 1. : within(min(vSpan.z, vSpan.w), .75, fwidth(vSpan.z) + fwidth(vSpan.w)));
        else if (part > 2.5 && kind == ${GABLE} && n.y < .3) c = wall * .97;
        else { float a = vSpan.x * .8, f = fwidth(a); c *= 1. - .11 * smoothstep(.3, .36, abs(fract(a) - .5)) * (1. - smoothstep(.15, .4, f)); }
      } else if (part > 3.5 && part < 5.5) {
        bool a = part < 4.5;
        if (extra == ${TERRACE}) c = a ? wall : trim;
        else if (extra == ${DORMER} && a) c = n.y > .5 ? vTop.rgb * .94 : wall;
        else if (extra == ${PORCH} && a) c = n.y > .5 ? vTop.rgb : mix(trim, glass, .45);
        else if (extra >= ${PLANT} && a) c = trim;
        else c = mix(wall, vTop.rgb, .55) * .92;
      } else if (part > 5.5 && kind != ${DRUM}) c = vTop.rgb;
      else if (glaze > 0) {
        // Windows: whole columns across the wall, storeys counted down from the eaves.
        vec2 cell = vec2(2.7, 3.), pane = vec2(.17, .27); float sides = 0., frame = 0., y = vSpan.y, h = vHow.y;
        if (glaze == ${SHUTTERS}) sides = .31;
        else if (glaze == ${SASH} || glaze == ${FRAMED}) { cell = vec2(3.); pane = vec2(.2, .27); frame = .06; }
        else if (glaze == ${RIBBON}) { cell = vec2(4.2, 3.); pane = vec2(.5, .26); }
        else if (glaze == ${PIERS}) { cell = vec2(2.6, 4.); pane = vec2(.23, .42); }
        else if (glaze == ${GLASS}) { cell = vec2(3., 4.4); pane = vec2(.45, .44); glass = mix(vec3(.22, .38, .52), trim, .45); }
        else if (glaze == ${PANELS}) { cell = vec2(3.4, 3.); pane = vec2(.27, .22); }
        else if (glaze == ${SHOJI}) { cell = vec2(3.1, 3.2); pane = vec2(.32, .26); glass = vec3(.86, .82, .68); }
        else if (glaze == ${STILTS}) { cell = vec2(3.4, 4.2); pane = vec2(.18, .2); y -= vHow.z + 2.3; h -= vHow.z + 2.3; }
        else if (glaze == ${SLITS}) { cell = vec2(2.8, 3.2); pane = vec2(.12, .19); }
        else if (glaze == ${ARCADE}) { cell = vec2(3.4, 4.); pane = vec2(.25, .33); }
        else if (glaze == ${LANCETS}) { cell = vec2(3.4, max(vHow.y * .8, 6.)); pane = vec2(.13, .3); }
        float cols = max(floor(vSpan.z / cell.x), 1.);
        vec2 g = vec2((vSpan.x / vSpan.z + .5) * cols, (h - y) / cell.y), w = max(fwidth(g), vec2(1e-4)), id = floor(g), f = fract(g) - .5, a = abs(f);
        // Round heads.
        if (glaze == ${ARCADE} || glaze == ${LANCETS}) a.y += (pane.x - sqrt(max(pane.x * pane.x - f.x * f.x, 0.))) * cell.x / cell.y * step(f.y, 0.);
        float open = within(a.x, pane.x, w.x) * within(a.y, pane.y, w.y);
        if (glaze == ${SLITS}) open *= step(dice(id + seed * 91.), .55);
        if (glaze == ${RIBBON}) open = within(a.y, pane.y, w.y) * (1. - .5 * within(.46, a.x, w.x));
        if (sides > 0.) c = mix(c, trim, within(a.x, sides, w.x) * within(a.y, pane.y + .02, w.y) * step(dice(id + seed * 37.), .85));
        if (frame > 0.) c = mix(c, trim, within(a.x, pane.x + frame, w.x) * within(a.y, pane.y + frame, w.y));
        if (glaze == ${PIERS}) c = mix(c, wall * .78, within(a.x, pane.x, w.x));
        if (glaze == ${PANELS}) c = mix(c, trim, step(.5, fract(id.x * .5)) * step(.12, f.y) * within(a.x, .42, w.x));
        if (glaze == ${FRAMED} || glaze == ${SHOJI}) c = mix(c, vec3(.33, .23, .2), max(within(.45, a.x, w.x), within(.44, a.y, w.y)) * .9);
        if (glaze == ${STILTS}) c *= 1. - .1 * step(.5, fract(g.y * 5.));
        c = mix(c, glass, open);
        float share = pane.x * pane.y * 4.;
        vec3 mean = glaze == ${SHOJI} ? wall * .95 : mix(wall, mix(glass, trim, sides > 0. ? .6 : 0.), min(share * 1.25, .55));
        // Lit a window at a time; from afar, a storey at a time.
        float lit = step(dice(id + seed * 53. + 11.), uNight * .46) * step(.3, uNight), away = smoothstep(.3, .75, max(w.x, w.y));
        glow = uLamp * mix(vec3(1., .8, .62), vec3(1.05, 1.08, 1.1), dice(id.yx + seed * 29.)) * open * lit;
        c = mix(c, mean, away);
        glow = mix(glow, uLamp * share * step(fract(seed * 23. + id.y * .37), .45) * uNight * 3.4, away);
        // The door, and the footing it stands on.
        float up = vSpan.y - vHow.z, fw = fwidth(vSpan.y) + 1e-4;
        if (glaze == ${STILTS}) c = mix(c, mix(glass * .8, vec3(.42, .28, .22), within(.38, abs(fract(vSpan.x / 3.) - .5), fwidth(vSpan.x) / 3.)), within(up, 2.3, fw));
        else if (vHow.y < 40. && kind != ${DRUM}) c = mix(c, trim * .72, vSpan.w * within(abs(vSpan.x - vSpan.z * .14), .8, fwidth(vSpan.x)) * within(up, 2.5, fw) * (1. - away));
        float base = within(up, .3, fw);
        c = mix(c, wall * .84, base); glow *= 1. - base;
      }
      // Great buildings stand in floodlight.
      if (flood) glow += c * uLamp * uNight * .6;
      float shade = castShade(vWorld + n * .6) * landShade(vMap);
      vec3 lit = paint(c, n, shade, (noise(vWorld.xz * .3 + vWorld.y * .2) - .5) * .06) + glow;
      gl_FragColor = vec4(haze(lit, vWorld), 1.);
    }`,
});

/** Street lamps: dabs of warm light, there only at night. */
export const lampMaterial = (): ShaderMaterial => new ShaderMaterial({
  uniforms: { ...shared, uTall: { value: 720 } }, transparent: true, depthWrite: false, blending: AdditiveBlending,
  vertexShader: /* glsl */ `
    ${VERTEX} uniform float uTall; varying float vFaint, vHeart;
    void main(){
      vec3 w = modelMatrix[3].xyz + vec3(position.x * modelMatrix[0][0], position.y, position.z * modelMatrix[0][0]);
      // Far lamps hang over the roofs, or a town seen from the air would hide them all.
      w.y += min(length(w.xz) * .0006, 6.) + smoothstep(250., 900., distance(w, uEye)) * 11.; vNormalW = vec3(0., 1., 0.);
      gl_Position = place(w);
      // From afar fewer are left, but none too small for the brush to pick up.
      float size = uTall * 7. / gl_Position.w, least = uTall / 170., some = fract(sin(float(gl_VertexID) * 12.99 ) * 43758.5);
      vFaint = smoothstep(0., .12, clamp(pow(size / least, 1.2) * 1.3, .2, 1.2) - some);
      vHeart = mix(.62, .26, smoothstep(least, least * 4., size));
      gl_PointSize = clamp(size, least, uTall * .05);
    }`,
  fragmentShader: /* glsl */ `
    ${FRAGMENT} varying float vFaint, vHeart;
    void main(){
      float r = length(gl_PointCoord - .5) * 2., dab = (1. - smoothstep(vHeart, vHeart + .15, r)) + (1. - smoothstep(.2, 1., r)) * .3;
      gl_FragColor = vec4((haze(uLamp, vWorld) - haze(vec3(0.), vWorld)) * dab * vFaint * 1.5 * smoothstep(.25, .8, uNight), 1.);
    }`,
});
