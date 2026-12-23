import { Color, DoubleSide, ShaderMaterial, Texture, Vector2, Vector3, Vector4 } from 'three';
import { FRAGMENT, shared, VERTEX } from '../render/glsl.ts';
import { COLOURS, type PlaneLook } from './look.ts';
import { createMark, MARK_SHAPE } from './look-glyphs.ts';

/** Where a frame's panels are, for the patterns that cross them. */
export interface Plan {
  /** z of the nose and the tail. */
  hull: [number, number];
  span: number; tailSpan: number;
  /** z of the leading edge and the chord, at the wing's root. */
  wing: [number, number];
  /** Middle and height of the letters: z, y, height on the hull; x, z, height on the wing. */
  markHull: Point3; markWing: Point3;
  /** The wings that shade what is under them: y at the root, first and last z, half span. */
  eaves: [Point4, Point4];
  /** How much a wing climbs a unit of span. */
  dihedral: number;
}
type Point3 = [number, number, number];
type Point4 = [number, number, number, number];

const PATTERNS = /* glsl */ `
uniform vec3 uBody, uWing, uAccent, uBlade; uniform int uLivery;
uniform vec2 uHullRun, uWingRoot; uniform float uSpan, uTailSpan;
float edge(float d){ return clamp(.5 + d / max(fwidth(d), 1e-5), 0., 1.); }
float band(float d, float at, float wide){ return edge(wide * .5 - abs(d - at)); }
float checks(vec2 p){ return edge(sin(p.x * PI) * sin(p.y * PI)); }

vec3 hullPaint(vec3 p){
  float n = (p.x - uHullRun.x) / (uHullRun.y - uHullRun.x), v = p.y; vec3 c = uBody;
  if (uLivery == 1) {
    float at = mix(-.34, .16, smoothstep(.3, 1., n)) - .5 * exp(-n * 9.);
    c = mix(c, uAccent, band(v, at, .3)); c = mix(c, uAccent, band(v, at - .27, .07));
  } else if (uLivery == 2) c = mix(c, uWing, edge(-.62 - v));
  else if (uLivery == 3) c = mix(c, uAccent, max(band(n, .745, .014), band(n, .775, .006)));
  else if (uLivery == 4) {
    float at = -.42 + 1.5 * smoothstep(.62, .96, n) - .25 * smoothstep(.3, 0., n);
    c = mix(mix(uWing, uAccent, edge(v - at + .13)), uBody, edge(v - at));
  } else if (uLivery == 5) for (int i = 0; i < 3; i++) c = mix(c, i == 1 ? uWing : uAccent, band(n, .715 + float(i) * .062, .034));
  else if (uLivery == 6) for (int i = 0; i < 3; i++) c = mix(c, i == 1 ? uWing : uAccent, band(n - abs(v) * .055, .7 + float(i) * .06, .036));
  else if (uLivery == 7) {
    float f = abs(fract(asin(clamp(v, -1., 1.)) / PI * 4. + .5) * 2. - 1.);
    c = mix(c, uAccent, edge(.36 - .26 * pow(f, .7) - n));
  }
  return c;
}
/** x along the span from the middle, z, and the chord fraction. */
vec3 wingPaint(vec3 p, float span, vec2 root){
  float x = abs(p.x), s = x / span; vec3 c = uWing;
  if (uLivery == 0) c = mix(c, uAccent, edge(s - .9));
  else if (uLivery == 1) { c = mix(c, uAccent, edge(s - .87)); c = mix(c, uAccent, band(s, .83, .018)); }
  else if (uLivery == 2) {
    float ray = atan((p.y - root.x - root.y * .5) / root.y, x / span * 2.4 + .16) / PI;
    c = mix(uAccent, c, edge(cos(ray * PI * 26.)));
  }
  else if (uLivery == 3) c = mix(c, mix(uBody, uAccent, checks(vec2((x - span * .74) / (span * .052), p.z * 4.))), edge(s - .74) );
  else if (uLivery == 4) { float d = s - .74 + p.z * .16; c = mix(c, uAccent, edge(d)); c = mix(c, uBody, edge(d - .035)); }
  else if (uLivery == 5) for (int i = 0; i < 3; i++) c = mix(c, i == 1 ? uBody : uAccent, band(s, .7 + float(i) * .075, .042));
  else if (uLivery == 6) for (int i = 0; i < 3; i++) c = mix(c, i == 1 ? uBody : uAccent, band(s + abs(p.z - .5) * .16, .74 + float(i) * .085, .05));
  else if (uLivery == 7) { float f = abs(fract(s * 7. + .5) * 2. - 1.); c = mix(c, uAccent, edge(.62 - .52 * pow(1. - f, .75) - p.z)); }
  return c;
}
/** z, the height from 0 to 1, and the chord fraction. */
vec3 finPaint(vec3 p){
  vec3 c = uBody; float h = p.y, k = p.z;
  if (uLivery == 0) c = uWing;
  else if (uLivery == 1) { c = uAccent; c = mix(c, uBody, band(h, .74, .07)); }
  else if (uLivery == 2) c = mix(uAccent, uWing, edge(cos(atan(h + .02, k + .12) * 14.)));
  else if (uLivery == 3) c = mix(uBody, uAccent, checks(vec2(k * 4., h * 4.)));
  else if (uLivery == 4) { c = uWing; c = mix(c, uAccent, edge(h - .8)); }
  else if (uLivery == 5) for (int i = 0; i < 3; i++) c = mix(c, i == 1 ? uWing : uAccent, band(h, .34 + float(i) * .2, .115));
  else if (uLivery == 6) for (int i = 0; i < 3; i++) c = mix(c, i == 1 ? uWing : uAccent, band(h - abs(k - .5) * .4, .22 + float(i) * .22, .12));
  else if (uLivery == 7) { float f = abs(fract(h * 3.) * 2. - 1.); c = mix(uBody, uAccent, edge(.75 - .55 * pow(f, .75) - k)); }
  return c;
}
vec3 floatPaint(vec3 p){
  vec3 c = uLivery == 4 ? uWing : uBody;
  if (uLivery == 1) c = mix(c, uAccent, band(p.y, .34, .2));
  if (uLivery == 5) for (int i = 0; i < 2; i++) c = mix(c, uAccent, band(p.x, -2.5 + float(i) * .5, .26));
  return mix(c, uAccent, edge(-.12 - p.y));
}
vec3 cowlPaint(vec3 p){
  if (uLivery == 3) return mix(uBody, uAccent, checks(vec2(p.y * 24., (p.x - uHullRun.x) * 3.2 + .5)));
  if (uLivery == 4) return uWing;
  if (uLivery == 5) return mix(uAccent, uBody, band(p.x - uHullRun.x, .62, .2));
  return uAccent;
}
`;

/** The paint of a plane: the poster's three tones over a livery that is worked out at every pixel. */
export interface Paintwork { material: ShaderMaterial; glass: ShaderMaterial; plan(plan: Plan): void; dress(look: PlaneLook): void; dispose(): void }

const hex = (i: number): Color => new Color((COLOURS[i] ?? COLOURS[0]).hex);
const luminance = (c: Color): number => c.r * 0.3 + c.g * 0.59 + c.b * 0.11;
const BLADES = ['#8a4a2c', '#5b6178', ''];

export function createPaintwork(dials: Texture): Paintwork {
  const mark = createMark(), plan = {
    uHullRun: { value: new Vector2() }, uWingRoot: { value: new Vector2() }, uSpan: { value: 7 }, uTailSpan: { value: 2.4 }, uDihedral: { value: 0 },
    uMarkHull: { value: new Vector3() }, uMarkWing: { value: new Vector3() }, uEaves: { value: [new Vector4(), new Vector4()] },
  };
  const look = {
    uBody: { value: new Color() }, uWing: { value: new Color() }, uAccent: { value: new Color() }, uBlade: { value: new Color() }, uLivery: { value: 0 },
    uInkHull: { value: new Color() }, uInkWing: { value: new Color() }, uMark: { value: mark.texture }, uDials: { value: dials },
  };
  const material = new ShaderMaterial({
    uniforms: { ...shared, ...plan, ...look, uLamps: { value: 0 } }, side: DoubleSide,
    vertexShader: /* glsl */ `
      ${VERTEX} attribute vec4 tint, skin; varying vec4 vTint; varying vec3 vOwn, vSpot, vNormalO; flat varying float vSlot; flat varying vec3 vSun; uniform vec3 uSun;
      void main(){
        vTint = tint; vOwn = position; vSpot = skin.xyz; vSlot = skin.w; vNormalO = normal;
        vec3 p = position;
        if (vSlot == 10.) p += vec3(sin(uTime * 13. - vSpot.x * 7.), cos(uTime * 11. - vSpot.x * 6.) * .8, 0.) * .11 * vSpot.x;
        mat3 turn = mat3(modelMatrix);
        vNormalW = normalize(turn * normal); vSun = normalize(uSun * turn);
        gl_Position = place((modelMatrix * vec4(p, 1.)).xyz);
      }`,
    fragmentShader: /* glsl */ `
      #define PI 3.14159265
      ${FRAGMENT} ${PATTERNS}
      varying vec4 vTint; varying vec3 vOwn, vSpot, vNormalO; flat varying float vSlot; flat varying vec3 vSun;
      uniform sampler2D uMark, uDials; uniform vec3 uMarkHull, uMarkWing, uInkHull, uInkWing; uniform vec4 uEaves[2]; uniform float uDihedral, uLamps;
      float written(vec2 p, float tall){
        vec2 uv = p / vec2(tall * ${MARK_SHAPE.toFixed(2)}, tall) + .5; vec2 in01 = step(vec2(0.), uv) * step(uv, vec2(1.));
        float a = texture2D(uMark, uv).r; return clamp((a - .5) / max(fwidth(a), .08) + .5, 0., 1.) * in01.x * in01.y;
      }
      /** The shade a wing throws on what is under it. */
      float eaves(vec3 p){
        float open = 1.;
        for (int i = 0; i < 2; i++) {
          vec4 e = uEaves[i]; if (e.w < .1 || vSun.y < .05) continue;
          float t = (e.x + uDihedral * abs(p.x) - .16 - p.y) / vSun.y; if (t < 0.) continue;
          vec2 q = (p + vSun * t).xz;
          open *= 1. - edge(min(min(q.y - e.y, e.z - q.y), e.w - abs(q.x)));
        }
        return open;
      }
      void main(){
        if (uCasting > .5) { gl_FragColor = vec4(1.); return; }
        int slot = int(vSlot + .5); vec3 c = vTint.rgb, n = normalize(vNormalW); float glow = vTint.a, line = 1.;
        if (slot == 1) {
          c = hullPaint(vSpot);
          c = mix(c, uInkHull, written(vec2((vOwn.z - uMarkHull.x) * -sign(vOwn.x), vOwn.y - uMarkHull.y), uMarkHull.z) * step(.35, abs(vNormalO.x)));
        } else if (slot == 2) {
          c = wingPaint(vSpot, uSpan, uWingRoot);
          float up = sign(vNormalO.y);
          // Port wing above, starboard wing below, read from behind.
          // A biplane is marked over its upper wing and under its lower.
          bool shown = uEaves[1].w < .1 || (vOwn.y > (uEaves[0].x + uEaves[1].x) * .5) == (up > 0.);
          if (shown && vOwn.x * up < 0.) c = mix(c, uInkWing, written(vec2((vOwn.x + uMarkWing.x * up) * up, uMarkWing.y - vOwn.z), uMarkWing.z));
          float rib = abs(fract(vOwn.x / .58) - .5) * .58, soft = fwidth(vOwn.x);
          line = 1. - .07 * (1. - smoothstep(.012, .03 + soft, rib)) * smoothstep(.09, .02, soft);
        } else if (slot == 3) c = finPaint(vSpot);
        else if (slot == 4) c = floatPaint(vSpot);
        else if (slot == 5) c = cowlPaint(vSpot);
        else if (slot == 6) c = wingPaint(vSpot, uTailSpan, vec2(uHullRun.y - 1.6, 1.1));
        else if (slot == 7 || slot == 10) c = uAccent;
        else if (slot == 8) c = uBody;
        else if (slot == 9) c = uWing;
        else if (slot == 11) { vec4 d = texture2D(uDials, vSpot.xy); c = d.rgb; glow = .8 * smoothstep(.35, .75, dot(d.rgb, vec3(.33))); }
        else if (slot == 12) {
          vec2 q = vOwn.xy * vec2(1., 7.) + vec2(0., vOwn.z * 3.); float g = noise(q * 3.) * .6 + noise(q * vec2(5., 11.)) * .4;
          c *= .84 + .3 * smoothstep(.3, .7, g);
        } else if (slot == 13) {
          vec2 q = vOwn.xy * 12.; q.x += .5 * mod(floor(q.y), 2.); vec2 f = fract(q) - .5;
          c *= .95 + .1 * sin(atan(f.y, f.x) * 2. + 1.) * smoothstep(0., .3, length(f));
        } else if (slot == 14) c = mix(uBlade, vec3(.98, .77, .3), edge(length(vOwn.xy) - vSpot.x));
        // The inside of a skin is bare varnished ply.
        if (!gl_FrontFacing) { n = -n; if (slot >= 1 && slot <= 6) { c = vec3(.72, .5, .32); line = 1.; } }
        vec2 stroke = vOwn.xz * 1.1 + vOwn.y * .9;
        float brush = noise(stroke) * .7 + noise(stroke * 3.1 + 5.) * .3 - .5;
        float open = landShade(vMap) * castShade(vWorld + uSun * 9.) * eaves(vOwn);
        vec3 lit = paint(c * line, n, open, brush * .07);
        // Light off the sky and the water, so that a warm colour's shade goes to violet and never to mud.
        float dim = 1. - smoothstep(.0, .12, dot(n, uSun)) * open;
        lit += (vec3(.045, .0, .1) + c * vec3(.04, .05, .06) * smoothstep(.15, .8, -n.y)) * dim * (1. - uNight * .7);
        // Under the hangar's lamps: warm from above, in two steps.
        float lamp = n.y * .6 + dot(n, normalize(vec3(uEye.x, uEye.y + 9., uEye.z) - vWorld)) * .5 + brush * .1;
        lit += c * uLamp * uLamps * uNight * (.16 + .3 * smoothstep(.12, .18, lamp) + .3 * smoothstep(.62, .68, lamp));
        // By day a big white sheet beside the eye throws the light back, so a colour is seen as it will fly.
        lit = mix(lit, c * mix(vec3(.93, .87, .95), vec3(1.04, 1., .94), smoothstep(.5, .56, lamp)), uLamps * smoothstep(.12, .18, lamp) * (1. - uNight) * .82);
        lit = mix(lit, c * 1.12, glow * uNight);
        gl_FragColor = vec4(haze(lit, vWorld), 1.);
      }`,
  });
  const glass = new ShaderMaterial({
    uniforms: { ...shared, uClear: { value: 1 } }, side: DoubleSide, transparent: true, depthWrite: false,
    vertexShader: `${VERTEX} varying vec3 vOwn; void main(){ vOwn = position; vNormalW = normalize(mat3(modelMatrix) * normal); gl_Position = place((modelMatrix * vec4(position, 1.)).xyz); }`,
    fragmentShader: /* glsl */ `
      ${FRAGMENT} varying vec3 vOwn; uniform float uClear;
      void main(){
        if (uCasting > .5) discard;
        vec3 n = normalize(vNormalW), v = normalize(uEye - vWorld); if (dot(n, v) < 0.) n = -n;
        float s = vOwn.z * 1.5 + vOwn.y * 1.1 + vOwn.x * .5, w = fwidth(s) + .004;
        float streak = smoothstep(.0, w, fract(s) - .52) * smoothstep(.0, w, .78 - fract(s)) + smoothstep(.0, w, fract(s) - .84) * smoothstep(.0, w, .9 - fract(s));
        float rim = 1. - abs(dot(n, v)), glint = smoothstep(.93, .95, dot(reflect(-v, n), uSun));
        vec3 c = mix(vec3(.5, .77, .83), vec3(1., .98, .9), max(streak * .8, glint)) * mix(uShadeTint, uSunTint, .75);
        gl_FragColor = vec4(haze(c, vWorld), max(max(.2 + .25 * rim, streak * .42), glint * .85) * uClear);
      }`,
  });
  return {
    material, glass,
    plan(p) {
      plan.uHullRun.value.set(...p.hull); plan.uWingRoot.value.set(...p.wing); plan.uSpan.value = p.span; plan.uTailSpan.value = p.tailSpan; plan.uDihedral.value = p.dihedral;
      plan.uMarkHull.value.set(...p.markHull); plan.uMarkWing.value.set(...p.markWing);
      p.eaves.forEach((e, i) => plan.uEaves.value[i]!.set(...e));
    },
    dress(l) {
      const [body, wing, accent] = l.colours.map(hex) as [Color, Color, Color], ink = (c: Color): Color => new Color(luminance(c) > 0.56 ? '#2a3a66' : '#fff3d6');
      look.uBody.value.copy(body); look.uWing.value.copy(wing); look.uAccent.value.copy(accent);
      look.uLivery.value = l.livery; look.uInkHull.value.copy(ink(body)); look.uInkWing.value.copy(ink(wing));
      look.uBlade.value.set(BLADES[l.prop] || '#2a3a66'); if (l.prop === 2) look.uBlade.value.copy(accent);
      mark.write(l.mark);
    },
    dispose() { material.dispose(); glass.dispose(); mark.texture.dispose(); },
  };
}
