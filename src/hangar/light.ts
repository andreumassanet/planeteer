import { AdditiveBlending, DoubleSide, Matrix4, ShaderMaterial, Vector4, type Texture } from 'three';
import { FRAGMENT, shared, VERTEX } from '../render/glsl.ts';
import { BACK, BACK_PANE, BACK_PANES, BAY, BLIND, DOOR, EAVE, FAN, FLOOR, FRONT, HALF, HEAD, LAMPS, LIGHT_FROM, LIGHT_LONG, LIGHT_TO, PANE, RIBS, RISE, SILL } from './plan.ts';

const f = (n: number): string => n.toFixed(3);

/** Where the sun comes in: the ray goes back to the wall or the roof it crossed, and asks whether there was a pane there. */
const SUNLIGHT = /* glsl */ `
uniform vec4 uCraft, uWingAt, uFloatAt;
float within(float v, float a, float b){ return smoothstep(a - .05, a + .05, v) * smoothstep(b + .05, b - .05, v); }
float bar(float v, float at){ return smoothstep(.04, .11, abs(v - at)); }
float bayOf(float z){ return mod(z - ${f(FRONT)}, ${f(BAY)}) - ${f(BAY / 2)}; }
bool indoors(vec3 p){ return abs(p.x) < ${f(HALF - 0.02)} && p.z > ${f(FRONT + 0.02)} && p.z < ${f(BACK - 0.02)} && p.y > ${f(FLOOR - 0.3)} && p.y < ${f(EAVE + RISE)} - ${f(RISE)} * p.x * p.x / ${f(HALF * HALF)} + .02; }
float sunIn(vec3 p, vec3 s){
  if (s.y < .02) return 0.;
  float tx = ((s.x > 0. ? ${f(HALF)} : ${f(-HALF)}) - p.x) / (abs(s.x) < 1e-4 ? 1e-4 : s.x), tz = ((s.z > 0. ? ${f(BACK)} : ${f(FRONT)}) - p.z) / (abs(s.z) < 1e-4 ? 1e-4 : s.z);
  const float k = ${f(RISE / (HALF * HALF))};
  float a = k * s.x * s.x, b = s.y + 2. * k * p.x * s.x, c = p.y - ${f(EAVE + RISE)} + k * p.x * p.x, tr = 2. * c / (-b - sqrt(max(b * b - 4. * a * c, 0.)));
  float t = min(tr, min(tx, tz)); vec3 q = p + s * t; float z = bayOf(q.z), bay = floor((q.z - ${f(FRONT)}) / ${f(BAY)});
  if (t == tr) return within(abs(q.x), ${f(LIGHT_FROM)}, ${f(LIGHT_TO)}) * within(z, ${f(-LIGHT_LONG)}, ${f(LIGHT_LONG)}) * bar(z, -.68) * bar(z, .68) * bar(abs(q.x), ${f((LIGHT_FROM + LIGHT_TO) / 2)});
  if (t == tx) return abs(bay - ${f(BLIND)}) < .5 ? 0. : within(z, ${f(-PANE)}, ${f(PANE)}) * within(q.y, ${f(SILL)}, ${f(HEAD)}) * bar(z, 0.) * bar(q.y, ${f((SILL + HEAD) / 2)});
  if (s.z < 0.) {
    float under = ${f(EAVE + RISE)} - k * q.x * q.x - q.y, ray = mod(q.x + ${f(DOOR)}, ${f((DOOR * 2) / RIBS)}); ray = min(ray, ${f((DOOR * 2) / RIBS)} - ray);
    return within(abs(q.x), -1., ${f(DOOR)}) * step(.3, under) * bar(under, ${f(FAN)}) * (under > ${f(FAN)} ? 1. : smoothstep(.03, .09, ray));
  }
  float x = mod(q.x + ${f(-BACK_PANES[0]! + 2.5)}, 5.) - 2.5;
  return within(x, ${f(-BACK_PANE)}, ${f(BACK_PANE)}) * within(q.y, ${f(SILL)}, ${f(HEAD)}) * bar(x, 0.) * bar(q.y, ${f((SILL + HEAD) / 2)}) * step(abs(q.x), 12.);
}
/** The aircraft's own shadow, from the plan of its wing, its hull and its floats. */
float craftShade(vec3 p, vec3 s){
  float c = cos(uCraft.z), n = sin(uCraft.z);
  vec3 q = p - vec3(uCraft.x, uCraft.w, uCraft.y); q = vec3(c * q.x - n * q.z, q.y, n * q.x + c * q.z); s = vec3(c * s.x - n * s.z, s.y, n * s.x + c * s.z);
  if (s.y < .05) return 1.;
  vec2 w = q.xz + s.xz * max(uWingAt.x - q.y, 0.) / s.y, h = q.xz + s.xz * max(-q.y, 0.) / s.y, l = q.xz + s.xz * max(uFloatAt.y - q.y, 0.) / s.y;
  float mid = (uWingAt.y + uWingAt.z) * .5, deep = (uWingAt.z - uWingAt.y) * .5;
  float d = step(q.y, uWingAt.x - .1) * smoothstep(.06, -.06, pow(pow(abs(w.x) / uWingAt.w, 6.) + pow(abs(w.y - mid) / deep, 4.), .2) - 1.);
  float under = step(q.y, uFloatAt.y);
  d = max(d, under * smoothstep(.06, -.06, length(vec2(h.x / mix(.95, .3, smoothstep(0., 5.4, h.y)), max(abs(h.y - .8) - 3.6, 0.) / 1.2)) - 1.));
  d = max(d, under * smoothstep(.06, -.06, length(vec2(h.x / 2.4, (h.y - 4.7) / .7)) - 1.));
  d = max(d, under * step(.1, uFloatAt.x) * smoothstep(.06, -.06, length(vec2((abs(l.x) - uFloatAt.x) / .5, max(abs(l.y + .7) - 2.8, 0.) / 1.1)) - 1.));
  return 1. - d;
}
/** Three warm lamps under the trusses, in two steps of light. */
float lamplight(vec3 p, vec3 n){
  vec3 at[${LAMPS.length}] = vec3[](${LAMPS.map(l => `vec3(${l.map(f).join(',')})`).join(', ')}); float sum = 0.;
  for (int i = 0; i < ${LAMPS.length}; i++) { vec3 d = at[i] - p; float r = length(d); sum += (.35 + .65 * max(dot(n, d / r), 0.)) * smoothstep(-.1, .3, d.y / r) / (1. + r * r * .012); }
  return sum;
}
`;

export interface HallLight { material: ShaderMaterial; shafts: ShaderMaterial; uniforms: { uCraft: { value: Vector4 }; uWingAt: { value: Vector4 }; uFloatAt: { value: Vector4 }; uSeen: { value: number }; uHall: { value: Matrix4 } } }

/** The hangar's paint: outdoors the world's own three tones; indoors slabs of sun, warm bounce, and lamps at night. */
export function createHallLight(prints: Texture): HallLight {
  const uniforms = { uCraft: { value: new Vector4() }, uWingAt: { value: new Vector4(1.8, -1.4, 0.7, 7) }, uFloatAt: { value: new Vector4(1.6, -2.4, 0, 0) }, uSeen: { value: 0 }, uHall: { value: new Matrix4() } };
  const material = new ShaderMaterial({
    uniforms: { ...shared, ...uniforms, uPrints: { value: prints } }, side: DoubleSide,
    vertexShader: /* glsl */ `
      ${VERTEX} attribute vec4 tint, skin; uniform vec3 uSun; varying vec4 vTint; varying vec3 vOwn, vNormalO, vSpot; flat varying float vSlot; flat varying vec3 vSunO; varying vec3 vHall; uniform mat4 uHall;
      void main(){
        vec4 w = modelMatrix * vec4(position, 1.); vTint = tint; vSpot = skin.xyz; vSlot = skin.w; vOwn = position;
        vNormalW = normalize(mat3(modelMatrix) * normal);
        vHall = (uHall * w).xyz; vNormalO = mat3(uHall) * vNormalW; vSunO = mat3(uHall) * uSun;
        gl_Position = place(w.xyz);
      }`,
    fragmentShader: /* glsl */ `
      ${FRAGMENT} ${SUNLIGHT} varying vec4 vTint; varying vec3 vOwn, vNormalO, vSpot, vHall; flat varying float vSlot; flat varying vec3 vSunO; uniform sampler2D uPrints; uniform float uSeen;
      void main(){
        // From inside, the roof must not put out the light of what stands under it.
        if (uCasting > .5) { if (uSeen > .5) discard; gl_FragColor = vec4(1.); return; }
        vec3 c = vTint.rgb, n = normalize(vNormalW), m = normalize(vNormalO); if (!gl_FrontFacing) { n = -n; m = -m; }
        int slot = int(vSlot + .5); float glow = vTint.a;
        if (slot == 11) c = texture2D(uPrints, vSpot.xy).rgb;
        else if (slot == 12) { float g = noise(vOwn.xz * vec2(1.1, 6.) + vOwn.y * 5.); c *= .92 + .14 * smoothstep(.35, .65, g); }
        else if (slot == 13) {
          // Floor boards, worn paler where the trolleys run.
          float row = floor(vHall.x / .9), at = fract(vHall.x / .9), seam = smoothstep(0., .035, at) * smoothstep(1., .965, at), end = fract(vHall.z / 7. + hash(vec2(row, 3.)));
          c *= (.94 + .09 * hash(vec2(row, floor(vHall.z / 7. + hash(vec2(row, 3.)))))) * mix(.86, 1., seam * smoothstep(0., .006, end));
          c = mix(c, c * vec3(1.08, 1.06, 1.02), smoothstep(3.4, 1.2, abs(vHall.x)));
        }
        float brush = noise(vOwn.xz * .9 + vOwn.y * .8) - .5; vec3 lit;
        if (indoors(vHall)) {
          float facing = dot(m, vSunO) + brush * .06, sun = sunIn(vHall + m * .03, vSunO) * smoothstep(.02, .08, facing) * craftShade(vHall, vSunO);
          // The open doors light what looks at them; the boards send it up warm.
          float deep = (vHall.z - ${f(FRONT)}) / ${f(BACK - FRONT)}, sea = (1. - deep) * .55 + max(-m.z, 0.) * .4 + max(m.y, 0.) * .16 - max(m.y * -1., 0.) * .1 + brush * .16;
          vec3 bounce = mix(uShadeTint, uSunTint, .36) * vec3(1.03, .92, .93);
          lit = c * bounce * mix(mix(.8, 1.02, smoothstep(.27, .33, sea)), 1.2, smoothstep(.62, .68, sea));
          lit = mix(lit, c * mix(uShadeTint, uSunTint, facing > .5 ? 1.06 : .84) * 1.05, sun);
          float lamp = lamplight(vHall, m) + brush * .08;
          lit += c * uLamp * uNight * (.16 + .3 * smoothstep(.28, .34, lamp) + .26 * smoothstep(.66, .72, lamp));
        } else lit = paint(c, n, landShade(vMap) * castShade(vWorld + n * .5), brush * .08);
        lit = mix(lit, c * mix(1., 1.15, uNight), glow * max(uNight, slot == 11 ? 0. : .25));
        gl_FragColor = vec4(haze(lit, vWorld), 1.);
      }`,
  });
  const shafts = new ShaderMaterial({
    uniforms: { ...shared, ...uniforms }, side: DoubleSide, transparent: true, depthWrite: false, blending: AdditiveBlending, 
    vertexShader: /* glsl */ `
      ${VERTEX} uniform vec3 uSun; uniform mat4 uHall; attribute vec3 pane; varying vec3 vP; varying float vIn;
      void main(){
        vec3 s = mat3(uHall) * uSun; float falls = pane.x;
        // A pane whose slope looks away from the sun throws nothing.
        vIn = smoothstep(.12, .3, s.y + pane.y * s.x) * step(.08, s.y);
        vec3 p = position - s / max(s.y, .08) * (position.y - ${f(FLOOR)}) * falls; vP = vec3(pane.z, falls, position.z);
        vNormalW = vec3(0.); gl_Position = place((modelMatrix * vec4(p, 1.)).xyz);
      }`,
    fragmentShader: /* glsl */ `
      ${FRAGMENT} varying vec3 vP; varying float vIn; uniform float uSeen;
      void main(){
        if (uCasting > .5 || uSeen < .5 || vIn < .01) discard;
        float dust = .75 + .5 * noise(vec2(vP.x * 5. + vP.z * 7., vP.y * 3. - uTime * .05)), soft = smoothstep(0., .12, vP.x) * smoothstep(1., .88, vP.x) * smoothstep(1., .55, vP.y);
        gl_FragColor = vec4(min(uSunTint, 1.) * vec3(1., .9, .68), .014 * dust * soft * vIn * (1. - uNight * .5));
      }`,
  });
  return { material, shafts, uniforms };
}
