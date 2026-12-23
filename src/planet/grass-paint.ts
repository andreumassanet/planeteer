/** The two halves of the grass: the pass that sows a square round the eye every frame, and the blades it is drawn with. */
import { FRAGMENT } from '../render/glsl.ts';
import { GROUND, GUST } from './ground.ts';
import { numberOf as n } from './grass-kinds.ts';

/** Tufts along a square, and squares one in another, each twice as wide. */
export const SIDE = 128, SQUARES = 4;
/** Cells from the eye where a square starts to give way to the wider one, and where it has. */
export const FADE = [66, 90] as const;
/** Pattern units a tuft may stand from its cell. */
const REACH = 5;

const COMMON = /* glsl */ `
uniform vec4 uGrid[${SQUARES}]; uniform vec2 uFirst[${SQUARES}];
`;

/**
 * One texel a tuft: its height as the land is drawn, and packed with it three colours already lit and hazed, its
 * kind, its size, and where in its cell it stands.
 */
export const SOW = /* glsl */ `
layout(location = 0) out uvec4 made;
${FRAGMENT}
${GROUND}
${COMMON}
uniform vec4 uOwn[KINDS], uTop[KINDS]; uniform vec3 uKeep[4]; uniform vec2 uSlid, uFocusHigh, uFocusLow;
uint packed(vec3 c){ uvec3 v = uvec3(clamp(c, 0., 1.) * 255. + .5); return v.r | (v.g << 8) | (v.b << 16); }
// The land is drawn as triangles between points 8 map units apart: what stands on it stands on those.
float drawn(vec2 map, Spot s){
  vec2 q = map / 8., i = floor(q), f = q - i; vec4 h; Spot t;
  for (int k = 0; k < 4; k++) { vec2 d = i * 8. + vec2(float(k & 1), float(k >> 1)) * 8. - map; t = s; t.fine.xy += d * uLayer[int(s.fine.z)].z; t.coarse.xy += d * uLayer[int(s.coarse.z)].z; h[k] = spotOf(uHeights, t).r; }
  if (mod(i.x + i.y, 2.) > .5) return f.x + f.y < 1. ? h.x + (h.y - h.x) * f.x + (h.z - h.x) * f.y : h.w + (h.z - h.w) * (1. - f.x) + (h.y - h.w) * (1. - f.y);
  return f.y > f.x ? h.x + (h.z - h.x) * f.y + (h.w - h.z) * f.x : h.x + (h.y - h.x) * f.x + (h.w - h.y) * f.y;
}
void main(){
  made = uvec4(0u);
  ivec2 at = ivec2(gl_FragCoord.xy); int ring = at.x / ${SIDE}; at.x -= ring * ${SIDE};
  vec4 grid = uGrid[ring]; vec2 id = mod(uFirst[ring] + vec2(at), 256.) + float(ring) * 57.;
  float h1 = hash(id), h2 = hash(id + 101.), h3 = hash(id.yx + 53.), h4 = hash(id.yx + 177.);
  vec2 cell = grid.xy + vec2(at) * grid.z, w = cell + vec2(h1, h2) * grid.z;
  float d = distance(w, uEye.xz);
  float out1 = d / grid.z, size = (1. - smoothstep(${FADE[0]}., ${FADE[1]}., out1)) * (ring == 0 ? 1. : smoothstep(${FADE[0]}., ${FADE[1]}., out1 * 2.));
  // The rim of the carpet is torn, not cut.
  size = clamp(size * 1.5 - h4 * .5, 0., 1.);
  if (size < .06) return;
  for (int k = 0; k < 4; k++) if (distance(w, uKeep[k].xy) < uKeep[k].z) return;
  vec2 map = uFocusHigh + (uFocusLow + w / uScale), p = map * uInk; Spot s = spotAt(map);
  if (s.fine.z > 1.5) return;
  vec4 baked = spotOf(uBaked, s); vec3 up = vec3(baked.r, 0., baked.g); up.y = sqrt(max(1. - dot(up.xz, up.xz), .02));
  float y = drawn(map, s), steep = 1. - up.y;
  if (y < .35) return;
  Soil g = soilOf(s, map, p, y, up, baked.a, d);
  if (g.ice > .5 || g.beach > .5 && g.coast < 8.) return;

  float kind = 0., many = grid.w * grid.w; vec2 shift = vec2(0.); vec3 root = g.c, head = vec3(-1.); float angle = h3 * 3.14159;
  float lump = noise(p * (34. / 1024.) + 60.), open = 1.;
  if (g.lake > .5) { if (g.a.a < .8 && lump > .42) { kind = ${n('reed')}; size *= .8; } }
  else if (g.cliff > .5 || steep > .34) { if (steep < .5 && h3 < lump - .25) kind = ${n('stone')}; size *= .3 + h4 * h4; root = mix(g.c, u_rock, .4); }
  else if (g.a.a > .16 && lump > .4 && steep < .04) kind = ${n('reed')};
  else if (g.coast < 24. && y < 16. && g.a.r < .5 && g.a.b < .4 && g.a.g < .35) { if (lump > .4) kind = ${n('dune')}; size *= .7 + .6 * lump; }
  else if (g.crop >= 0.) {
    vec2 across = g.side ? vec2(1., 0.) : vec2(0., 1.), way; float wide = g.edge > 3.5 ? 3.4 : 2.;
    if (g.border < 3.4 && g.edge > 0. && (g.edge < 2.5 || g.border < wide)) {
      if (g.edge < 2.5 && g.border < 2.6) { kind = g.edge < 1.5 ? ${n('hedge')} : ${n('wall')}; way = across * (.9 - g.border); size *= g.edge < 1.5 ? .8 + .45 * lump : 1.; root = g.edge < 1.5 ? u_hedge : mix(u_rockPale, u_rock, h4 * .7); }
    } else {
      kind = g.crop; vec4 sow = uSow[int(kind)]; size *= uGrown;
      if (g.field.kind == 2. || g.field.kind < 2. && hash(g.field.cell + 4.) < .5) across = vec2(0., 1.); else across = vec2(1., 0.);
      float along = dot(across, g.field.at);
      // Rows are kept: a tuft stands on the nearest one.
      if (sow.y > 0. && g.field.kind != 3. && steep < .05) way = across * ((floor(along / sow.y) + .5) * sow.y - along);
      size *= .82 + .3 * lump;
      if (kind == ${n('bloom')} || kind == ${n('tulip')}) head = root * 1.05;
      if (kind == ${n('meadow')}) { size *= .45 + .5 * lump; }
    }
    shift = way * g.field.turn; vec2 row = vec2(-across.y, across.x) * g.field.turn; angle = atan(row.y, row.x);
  } else if (g.a.g > .3) { if (g.a.g < .45 || g.lawn > .5) kind = h3 < .08 && lump > .5 ? ${n('flower')} : ${n('meadow')}; size *= .45; if (kind > ${n('meadow')} + .5) { head = uFlowers[int(h4 * 2.99)]; size *= 1.5; } }
  else if (g.a.r > .45) { if (h3 < .7) kind = ${n('fern')}; size *= .7 + .5 * lump; }
  else if (g.b.r > .45) { if (h3 > .55 + lump * .5) kind = h4 < .3 ? ${n('stone')} : ${n('brush')}; if (kind > ${n('brush')} + .5) root = mix(g.c, u_rock, .35); size *= .45 + .6 * h4; }
  else {
    bool shrub = g.b.b > .4 && noise(p * (58. / 1024.) + 19.) > .42; kind = shrub ? uWild[1] : uWild[0];
    if (kind == ${n('heather')} || kind == ${n('brush')}) { if (h4 > .55 + lump * .5) kind = uWild[0]; }
    // Long here, grazed there.
    size *= kind == ${n('savanna')} ? .55 + .75 * lump : .5 + 1.05 * smoothstep(.2, .85, lump); size *= uGrown;
    vec2 bloom = drifts(p);
    if (!shrub && h3 < bloom.x * .5) { kind = ${n('flower')}; head = uFlowers[int(mod(bloom.y + step(.86, h4), 3.))]; size = max(size, .75); }
    if (h1 * h3 < .004) { kind = ${n('stone')}; root = mix(u_rock, u_rockPale, h4 * .6); size *= .5 + h4 * .8; }
  }
  if (kind < .5) return;
  int k = int(kind); vec4 own = uOwn[k], top = uTop[k];
  // So many to a stretch of ground; where the cells are wide each stands for several.
  if (hash(id + 29.) > uSow[k].x * many) return;
  if (uSow[k].x <= 0.) return;

  vec3 leaf = mix(root, own.rgb, own.a); if (head.r < 0.) head = mix(leaf, top.rgb, top.a);
  shift += (vec2(h1, h2) - .5) * (kind == ${n('hedge')} || kind == ${n('wall')} ? .15 : 0.); 
  vec3 base = vec3(w.x, y, w.y); base.xz += shift / uInk * uScale;
  float shade = baked.b * castShade(base + vec3(uSlid.x, .6, uSlid.y)), wobble = (h4 - .5) * .1 + (lump - .5) * .36, gone = smoothstep(${(FADE[1] * 0.35).toFixed(1)}, ${FADE[1]}., d / uGrid[${SQUARES - 1}].z);
  // With distance a tuft forgets what sets it off from its ground.
  leaf = mix(leaf, root, gone * .5); head = mix(head, root, gone * .35);
  vec3 low = haze(paint(root, up, shade, wobble - .34) * .9, base), mid = haze(paint(leaf, up, shade, wobble), base), high = haze(paint(head, up, shade, wobble + .16), base);
  // Steps from the corner of the cell reach ${REACH} pattern units either way.
  vec2 off = clamp((base.xz - cell) / uScale * uInk / ${(2 * REACH).toFixed(1)} + .5, 0., 1.) * 255. + .5;
  made = uvec4(uint(clamp(y * 32., 0., 65535.)) | (uint(off.x) << 16) | (uint(off.y) << 24), packed(low) | (uint(clamp(size, 0., 2.) * 127.) << 24), packed(mid) | (uint(k) << 24), packed(high) | (uint(mod(angle, 3.14159) * 81.) << 24));
}`;

export const BLADES = /* glsl */ `
precision highp usampler2D;
uniform usampler2D uSown; uniform sampler2D uGrain;
uniform vec3 uEye, uSun; uniform vec4 uCraft; uniform vec2 uHeading; uniform float uTime, uScale, uInk; uniform vec2 uFocusHigh, uFocusLow;
uniform vec4 uStand[KINDS], uHead[KINDS], uHabit[KINDS], uSow[KINDS];
${COMMON}
attribute vec2 tuft; attribute vec3 blade; attribute vec3 iBlock;
varying vec3 vLow, vMid, vHigh; varying vec4 vPart; varying vec2 vFace;
float hash(vec2 cell){ return texelFetch(uGrain, ivec2(cell) & 255, 0).r; }
float noise(vec2 p){ vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return textureLod(uGrain, (i + f + .5) / 256., 0.).r; }
${GUST}
vec3 paintAt(uint v){ return vec3(float(v & 255u), float((v >> 8) & 255u), float((v >> 16) & 255u)) / 255.; }
void main(){
  int ring = int(iBlock.z); ivec2 at = ivec2(iBlock.xy + tuft);
  uvec4 t = texelFetch(uSown, ivec2(at.x + ring * ${SIDE}, at.y), 0);
  int kind = int(t.b >> 24);
  if (kind == 0) { gl_Position = vec4(2., 2., 2., 1.); return; }
  vec4 grid = uGrid[ring], stand = uStand[kind], tip = uHead[kind], habit = uHabit[kind];
  vec2 off = (vec2(float((t.r >> 16) & 255u), float(t.r >> 24)) / 255. - .5) * ${(2 * REACH).toFixed(1)} / uInk * uScale;
  vec3 root = vec3(grid.x, float(t.r & 65535u) / 32., grid.y); root.xz += vec2(at) * grid.z + off;
  float size = float(t.g >> 24) / 127., wide = max(1., grid.w * sqrt(uSow[kind].x) * .8), turn = float(t.a >> 24) / 81.;
  // Every blade has its own numbers.
  vec2 id = mod(uFirst[ring] + vec2(at), 256.); float b = blade.x, r1 = hash(id + b * 23. + 7.), r2 = hash(id.yx + b * 31. + 3.);
  vec3 to = root - uEye; float d = length(to); to /= d;
  // Nothing grows into the lens.
  size *= smoothstep(4., 11., d);
  root.y += min(d * .0006, 6.);
  float up = blade.z / 3., side = blade.y; vec3 p;
  vLow = paintAt(t.g); vMid = paintAt(t.b); vHigh = paintAt(t.a); vFace = vec2(0.);
  // The plane's own wind: it lies the grass down and away behind it.
  vec2 rel = root.xz; float behind = -dot(rel, uHeading), aside = dot(rel, vec2(-uHeading.y, uHeading.x)), low = clamp(1. - (uCraft.x - root.y) / 34., 0., 1.);
  float wash = low * low * uCraft.y * smoothstep(-9., 3., behind) * exp(-max(behind, 0.) * .012) * exp(-pow(abs(aside) / (7. + max(behind, 0.) * .16), 2.));
  vec2 ink = (uFocusHigh + uFocusLow + root.xz / uScale) * uInk; float blow = gust(ink);
  vec2 wind = vec2(.95, .32) * (.12 + .75 * blow) + (vec2(-uHeading.y, uHeading.x) * sign(aside) * (.7 + .3 * sin(uTime * 17. + r1 * 9.)) - uHeading * .8) * wash * 1.5;
  if (habit.w > .5) {
    // A mound: five faces leaning together, each in one tone of the light.
    float sides = 5., a = b / sides * 6.28319 + hash(id) * 6., rho = blade.z < .5 ? 1. : blade.z < 1.5 ? .96 : blade.z < 2.5 ? .66 : .16, high = blade.z < .5 ? 0. : blade.z < 1.5 ? .46 : blade.z < 2.5 ? .84 : 1.;
    if (b > 4.5) { gl_Position = vec4(2., 2., 2., 1.); return; }
    vec2 dir = vec2(cos(a), sin(a)), edge = vec2(-dir.y, dir.x); float half1 = 3.14159 / sides;
    vec2 q = vec2(cos(a + side * half1), sin(a + side * half1)) * rho * (.86 + .28 * hash(id + b + (side > 0. ? 1. : 0.) + 11.));
    if (b > 3.5 && side > 0.) q = vec2(cos(a + half1), sin(a + half1)) * rho * (.86 + .28 * hash(id + 11.));
    // Drawn out along its row.
    float s = stand.z * mix(1., size, .6), cs = cos(turn), sn = sin(turn);
    vec2 body = vec2(q.x * s * (kind == ${parseInt(n('stone'))} ? 1. : 1.35) * wide, q.y * s * mix(1., wide, .35));
    p = vec3(cs * body.x - sn * body.y, high * stand.x * size, sn * body.x + cs * body.y);
    p.xz += wind * habit.y * up * up * stand.x * size;
    float light = dot(normalize(vec3(cs * dir.x - sn * dir.y, .35 + up * 1.1, sn * dir.x + cs * dir.y)), uSun);
    vPart = vec4(light + (r1 - .5) * .3 + up * .16, .42, .86, 0.);
  } else {
    float heads = step(b + .5, tip.x), a = (b + r1) * 1.2566 + turn * 2.;
    vec2 dir = vec2(cos(a), sin(a));
    float tall = stand.x * size * mix(habit.x, 1., heads) * (.72 + .5 * r2), at1 = heads > .5 ? (blade.z < .5 ? 0. : blade.z < 1.5 ? tip.z : blade.z < 2.5 ? mix(tip.z, 1., .5) : 1.) : (blade.z < .5 ? 0. : blade.z < 1.5 ? .38 : blade.z < 2.5 ? .72 : 1.);
    float broad = heads > .5 ? (blade.z < 1.5 ? stand.y * .42 : blade.z < 2.5 ? tip.y : tip.y * tip.w) : stand.y * (blade.z < .5 ? .8 : blade.z < 1.5 ? 1. : blade.z < 2.5 ? .72 : .08);
    // Never thinner than a stroke.
    broad = max(broad * min(wide, 2.6), d * .0021 * (blade.z > 2.5 && heads < .5 ? .3 : 1.));
    float bend = at1 * at1;
    vec2 lay = dir * stand.w * (.4 + .8 * r1) + wind * habit.y; lay *= 1. + .25 * sin(uTime * (2.2 + r2) + r1 * 6.3 + blow * 5.) * habit.y * .5;
    float lies = min(length(lay), 1.7);
    p = vec3(dir.x * stand.z * r2 * wide, at1 * tall * (1. - .28 * lies * bend), dir.y * stand.z * r2 * wide);
    p.xz += lay * bend * tall * .62;
    // Seen from above a blade leans back, so it still shows its length.
    p.xz += normalize(to.xz) * bend * tall * smoothstep(.25, .9, -to.y) * .75;
    vec2 flat1 = normalize(vec2(-to.z, to.x)); flat1 = normalize(flat1 + dir * .5 * (1. - heads));
    p.xz += flat1 * side * broad * .5;
    vPart = vec4(at1, .26, heads > .5 ? tip.z + .02 : uSow[kind].w + .55 * step(.4, r1), heads * habit.z); vFace = vec2(side * broad * .5, (at1 - mix(tip.z, 1., .56)) * tall) / max(tip.y, .01);
    vMid *= .97 + .06 * r2; vMid *= 1. + (blow - .3) * .16 * habit.y + wash * .22; vHigh *= 1. + (blow - .3) * .12 * habit.y + wash * .22;
  }
  vec3 w = root + p; vec2 e = w.xz - uEye.xz; w.y -= dot(e, e) / 130000.;
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.);
}`;

export const STROKE = /* glsl */ `
varying vec3 vLow, vMid, vHigh; varying vec4 vPart; varying vec2 vFace;
void main(){
  vec3 c = vPart.x < vPart.y ? vLow : vPart.x < vPart.z ? vMid : vHigh;
  if (vPart.w > 0. && vPart.x > vPart.z && dot(vFace, vFace) < vPart.w * vPart.w * .3) c = vLow * vec3(.8, .55, .4) + vec3(.12, .05, 0.);
  gl_FragColor = vec4(c, 1.);
}`;
