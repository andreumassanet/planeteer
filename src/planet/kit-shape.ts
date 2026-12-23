/** How the pieces of a town take their shape: the vertex half of its coats. */
import { VERTEX } from '../render/glsl.ts';
import { FLAT, GABLE, HIP, LATHE, MANSARD, OUTLINE, PEAK, POINTS, RINGS, SWEPT, VAULT } from './kit.ts';

const f = (v: number): string => v.toFixed(3);

const MASS = /* glsl */ `
// How far out, how high and how far in from the end a ring of a roof lies.
vec3 ringOf(int kind, int r, float wide, float hip){
  if (kind == ${FLAT}) return r == 0 ? vec3(1., 0., 0.) : r == 2 ? vec3(0., 1., 0.) : vec3(1., 1., 0.);
  if (kind == ${MANSARD}) return r == 0 ? vec3(1., 0., 0.) : r == 1 ? vec3(.74, .82, .23 * hip) : r == 2 ? vec3(0., 1., .9 * hip) : vec3(.56, .9, .4 * hip);
  if (kind == ${VAULT}) return r == 0 ? vec3(1., 0., 0.) : r == 1 ? vec3(.7, .7, 0.) : r == 2 ? vec3(0., 1., 0.) : vec3(.4, .9, 0.);
  if (kind >= ${SWEPT}) { vec3 q = r == 0 ? vec3(1., .1, 0.) : r == 1 ? vec3(.52, .36, .48) : vec3(0., 1., .92); return kind == ${SWEPT} ? vec3(q.xy, 0.) : vec3(q.xy, q.z * hip); }
  float z = r == 0 ? 1. : r == 1 ? .5 : 0.;
  return vec3(z, 1. - z, kind == ${HIP} ? (1. - z) * hip : kind == ${PEAK} ? (1. - z) * wide : 0.);
}
float eaves(int kind){ return kind == ${FLAT} ? .28 : kind == ${PEAK} ? .35 : kind == ${VAULT} ? .12 : kind == ${MANSARD} ? .5 : kind >= ${SWEPT} ? 1.5 : .8; }
vec3 form(vec3 p){
  float w = iSize.x, h = iSize.y, d = iSize.z, rise = abs(iSize.w), foot = iMore.z; int kind = int(iTop.a * 255. + .5) & 7;
  if (part < 1.5) {
    p *= iSize.xyz;
    vSpan = part < .5 ? vec4(p.x * sign(p.z), p.y - foot, w, p.z > 0. ? 2. : 1.) : vec4(-p.z * sign(p.x), p.y - foot, d, 0.);
    return p;
  }
  bool turned = iSize.w < 0., gabled = kind == ${GABLE} || kind == ${SWEPT} || kind == ${VAULT};
  vec2 plan = (turned ? iSize.zx : iSize.xz) * .5; float over = eaves(kind); vec2 e = plan + over; float hip = min(e.x, e.y);
  int code = int(p.y + .5), r = code == 9 ? 9 : code == 3 ? 0 : code > 3 ? code - 4 : code; bool hangs = code > 2 && code < 9;
  vec3 a = ringOf(kind, 0, e.x, hip), m = ringOf(kind, 1, e.x, hip), t = ringOf(kind, 2, e.x, hip), q = r == 0 ? a : r == 1 ? m : r == 2 ? t : ringOf(kind, 9, e.x, hip);
  // The slope meets the top of the wall, not the end of the eaves.
  float sink = kind == ${FLAT} ? 0. : kind < ${MANSARD} ? min(rise * over / e.y, .9) : .25, corner = kind >= ${SWEPT} && r == 0 && abs(p.x) > .9 && abs(p.z) > .9 ? .16 * min(rise, 5.) : 0.;
  vec2 way = p.xz;
  p = vec3(way.x * (e.x - q.z), h - sink + q.y * rise + corner, way.y * e.y * q.x);
  float first = length(vec2((a.x - m.x) * e.y, (m.y - a.y) * rise)), last = length(vec2((m.x - t.x) * e.y, (t.y - m.y) * rise)), up = r == 0 ? 0. : r == 1 ? first : first + last;
  vSpan = vec4(p.x, up, e.x - abs(p.x), first + last - up);
  if (part > 2.5 && part < 3.5) {
    if (gabled) {
      p.x = sign(way.x) * plan.x;
      if (r == 0) { p.z = sign(way.y) * min(abs(way.y), 1.) * plan.y; p.y = h; }
      vSpan = vec4(-p.z * sign(way.x), p.y - h, plan.y * 2., rise);
    } else vSpan = vec4(p.z, kind == ${FLAT} ? 0. : up, e.y - abs(p.z), first + last - up);
  }
  float board = kind == ${FLAT} ? 0. : kind >= ${SWEPT} ? .55 : .42;
  if (part > 3.5) {
    if (hangs) p.y -= board;
    if (part > 4.5 && part < 5.5 && gabled || part > 5.5 && part < 6.5 && !gabled) p = vec3(0., h, 0.);
    if (part > 6.5) { p.y = h - sink - board * .5; if (gabled) p.x = sign(way.x) * plan.x; if (kind == ${FLAT}) p.y = h - .05; }
  }
  return turned ? vec3(p.z, p.y, -p.x) : p;
}`;

const BIT = /* glsl */ `
vec3 form(vec3 p){
  vec3 u = p; p *= iSize.xyz;
  vSpan = part < .5 ? vec4(p.x * sign(p.z), p.y, iSize.xy) : part < 1.5 ? vec4(-p.z * sign(p.x), p.y, iSize.zy) : vec4(p.xz, iSize.xz);
  int look = int(iWall.a * 255. + .5);
  // Washing hangs from its line, and a flag flies from its mast.
  if (look == 11) p.z += iSize.w > .5 ? sin(uTime * 5. - p.x * 1.6 + iMore.y * 40.) * .4 * (u.x + .5) : sin(uTime * 2.2 + iMore.y * 60. + p.x) * .22 * (1. - u.y);
  else p.y -= iSize.w * u.z;
  return p;
}`;

const ROUND = /* glsl */ `
const vec2 LATHE[${LATHE.length * RINGS}] = vec2[](${LATHE.flatMap(l => Array.from({ length: RINGS }, (_, r) => `vec2(${f(l[r * 2]!)}, ${f(l[r * 2 + 1]!)})`)).join(', ')});
vec3 form(vec3 p){
  int ring = int(p.y + .5); vec2 r = LATHE[(int(iTop.a * 255. + .5) & 15) * ${RINGS} + ring]; float a = p.x * 6.2831853;
  vec2 way = vec2(cos(a), sin(a));
  vWay = way; vSpan = vec4((p.x - .5) * 3.14159 * iSize.x, r.y * iSize.y - iMore.z, iSize.x * 3.14159, float(ring));
  return vec3(way.x * r.x * iSize.x * .5, r.y * iSize.y, way.y * r.x * iSize.z * .5);
}`;

const PLATE = /* glsl */ `
const vec3 OUTLINE[${OUTLINE.length * POINTS}] = vec3[](${OUTLINE.flatMap(l => Array.from({ length: POINTS }, (_, i) => `vec3(${f(l[i * 3]!)}, ${f(l[i * 3 + 1]!)}, ${f(l[i * 3 + 2]!)})`)).join(', ')});
vec3 form(vec3 p){
  bool left = p.x < -50.; int i = int(abs(left ? p.x + 100. : p.x) + .5);
  vec3 o = OUTLINE[(int(iTop.a * 255. + .5) & 15) * ${POINTS} + i];
  p = vec3((left ? -o.x : o.x) * iSize.x * .5, (p.y > .5 ? o.y : o.z) * iSize.y, p.z * iSize.z);
  vSpan = vec4(p.x, p.y, o.y * iSize.y, o.z * iSize.y);
  return p;
}`;

const tail = (sinks: boolean): string => /* glsl */ `
void main(){
  vec3 p = form(position);
  float c = cos(iAt.w), s = sin(iAt.w), k = modelMatrix[0][0];
  vec3 at = modelMatrix[3].xyz + vec3(iAt.x * k, iAt.y, iAt.z * k);
  // Far off it sinks into the painted ground, the small before the large.
  float r = distance(at.xz, uEye.xz), up = (1. - smoothstep(iMore.x * .8, iMore.x, r)) * modelMatrix[1][1];
  ${sinks ? 'p.y *= up; p.xz *= smoothstep(0., .3, up);' : 'p *= up;'}
  vec3 q = vec3(c * p.x + s * p.z, p.y, c * p.z - s * p.x) + at;
  q.y += min(length(at.xz) * .0006, 6.);
  vWall = iWall; vTop = iTop; vTrim = iTrim; vHow = vec4(part, iSize.y - iMore.z, iMore.z, iMore.y); vTurn = vec4(c, s, iSize.xz);
  vNormalW = vec3(0., 1., 0.);
  #ifdef ROUND
    vWay = vec2(c * vWay.x + s * vWay.y, c * vWay.y - s * vWay.x);
  #endif
  gl_Position = place(q);
}`;

/** The vertex half for each kind of piece, in the order of the kit. */
export const SHAPES: readonly string[] = [MASS, BIT, ROUND, PLATE].map((own, i) => /* glsl */ `
  ${VERTEX}
  // Laid down in depth first and painted after: both must come to the same place.
  invariant gl_Position;
  attribute vec4 iAt, iSize, iWall, iTop, iTrim; attribute vec3 iMore; attribute float part;
  flat varying vec4 vWall, vTop, vTrim, vHow, vTurn; varying vec4 vSpan;
  ${i === 2 ? '#define ROUND\n  varying vec2 vWay;' : ''}
  ${own}
  ${tail(i === 0)}`);
