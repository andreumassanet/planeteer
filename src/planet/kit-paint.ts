/** What a town is painted with: the fragment half of its coats, and the lamps of its streets. */
import { CustomBlending, MaxEquation, DoubleSide, FrontSide, ShaderMaterial } from 'three';
import { FRAGMENT, shared, VERTEX } from '../render/glsl.ts';
import { SHAPES } from './kit-shape.ts';
import {
  ARCADE, ARCHES, BARE, BLANK, BLOOM, BOWL, CHALET, CLAY, CLOTH, DARK, DECK, DRUM, FLAT, FLOWERS, FRENCH, GABLE, GATES, GLASS, GLAZED, GRAVEL, LAMP, LANCETS, LATTICE, LAWN, LEAF, LEAVES, LIT, LOGGIA,
  PANE, PANELS, PANES, PAVED, PIERS, PLANKS, POINTED, POOL, QUOINS, RAIL, RIBBON, RUBBLE, SASH, SHAKES, SHOPS, SHUTTERS, SLATE, SLITS, SMALL, SMOOTH, STONE_FOOT, STRIPES, SWEPT, THATCH, THATCHED, TILED, TIN, TURF, VAULT, ZINC, COURSES,
} from './kit.ts';

/** Cut plates are mirrored halves, so they are seen from both sides. */
const PLATES = 3;
const COMMON = /* glsl */ `
${FRAGMENT}
flat varying vec4 vWall, vTop, vTrim, vHow, vTurn; varying vec4 vSpan;
float dice(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
// From a distance to an edge, positive inside, to a paint edge a pixel wide.
float ink(float s, float wide){ return clamp(s / wide + .5, 0., 1.); }
// Share of a repeating stroke, from its middle; it greys out before it is finer than the brush.
float line(float v, float each, float half_, float wide){ return ink(half_ - abs(fract(v / each + .5) - .5) * each, wide) * (1. - smoothstep(.25, .6, wide / each)); }
const vec3 INK = vec3(.2, .25, .4);
vec3 skyward(vec3 c){ return mix(c, uHazeFar, .3); }
vec3 lampOf(float d){ return uLamp * (d < .6 ? vec3(1., .82, .62) : d < .85 ? vec3(1.02, .98, .85) : vec3(.72, .92, 1.15)); }

// The stuff walls are made of.
vec3 stuffOf(vec3 c, vec2 at, int stuff, float px, float seed){
  float wash = noise(at * vec2(.22, .13) + seed * 40.);
  c *= mix(1., .93, smoothstep(.56, .62, wash));
  if (px > .4) return c;
  if (stuff == 1) { float row = floor(at.y / .55); c *= mix(1., .88, line(at.y, .55, .07, px)) * (1. - .16 * step(.8, dice(vec2(floor(at.x / 1.1 + row * .5), row) + seed * 7.)) * (1. - smoothstep(.1, .3, px))); }
  else if (stuff == 2) c *= (1. - .16 * line(at.y, .72, .08, px)) * (.95 + .1 * dice(vec2(floor(at.y / .72 + .5), seed * 90.)));
  else if (stuff == 5) c *= (1. - .16 * line(at.x, .9, .08, px)) * (.94 + .12 * dice(vec2(floor(at.x / .9 + .5), seed * 90.)));
  else if (stuff == 3) { float row = floor(at.y / 1.05); vec2 b = vec2(at.x / 1.9 + row * .5, row); c *= (.93 + .14 * dice(floor(b) + seed * 11.)) * (1. - .12 * line(at.y, 1.05, .05, px)); }
  else if (stuff == 6) c *= mix(1., .9, smoothstep(.5, .7, noise(at * vec2(.5, 1.4) + seed * 9.)));
  return c;
}
// Roofing, by what it is laid with: along the ridge, and up the slope.
vec3 roofing(vec3 c, vec2 at, int cover, float px, float seed, inout vec3 glow){
  float rows = 1. - smoothstep(.12, .42, px), patch_ = noise(at * .16 + seed * 30.);
  c *= mix(1., .92, smoothstep(.55, .63, patch_));
  if (cover == ${ZINC}) return c * (1. - .2 * line(at.x, 1.5, .1, px)) * (1. + .1 * line(at.x + .22, 1.5, .08, px)) * (1. - .1 * line(at.y, 4.4, .08, px));
  if (cover == ${TIN}) { float sheet = dice(floor(vec2(at.x / 1.3, at.y / 2.2) + seed * 50.)); return mix(c, vec3(.74, .42, .3), .3 * step(.9, sheet) * step(.5, fract(seed * 19.)) * rows) * (.95 + .08 * sheet * rows) * (1. - .14 * line(at.x, .65, .16, px)); }
  if (cover == ${THATCH}) return c * (1. - .2 * smoothstep(.4, .75, noise(vec2(at.x * 2.4, at.y * .5) + seed * 60.)) * rows) * (1. - .2 * line(at.y + noise(at.xx * .9) * .7, 2.3, .16, px));
  if (cover == ${TURF}) return mix(c, vec3(.96, .85, .45), step(.86, noise(at * 1.7 + seed * 9.)) * rows) * (1. - .16 * step(.55, noise(at * .5)));
  if (cover == ${LEAVES}) return c * (1. - .28 * step(.5, noise(at * .8 + seed * 9.)));
  if (cover == ${PANES}) { vec2 g = vec2(line(at.x, 1.7, .13, px), line(at.y, 2.2, .1, px)); glow += uLamp * uNight * .55 * (1. - max(g.x, g.y)); return mix(mix(INK * 1.5, uHazeFar, .4 + .3 * step(.5, noise(at * .12 + 3.))), c, max(g.x, g.y)); }
  if (cover == ${GLAZED}) return c * (1. - .24 * line(at.x, .95, .2, px)) * (1. + .16 * line(at.x + .32, .95, .1, px)) * (1. - .1 * line(at.y, 1.1, .08, px) * rows);
  if (cover == ${SLATE} || cover == ${SHAKES}) { float row = floor(at.y / .85); return c * (.9 + .2 * mix(.5, dice(vec2(floor(at.x / 1.15 + row * .5), row) + seed * 5.), rows)) * (1. - .18 * line(at.y, .85, .07, px)); }
  // Clay: ribs down the slope, and tiles that were never all fired alike.
  float rib = floor(at.x / .9), own = dice(vec2(rib, floor(at.y / 1.15)) + seed * 5.);
  return c * (.91 + .18 * mix(.5, own, rows)) * (1. - .2 * line(at.x, .9, .2, px)) * (1. - .16 * line(at.y + .12 * cos(at.x * 6.98), 1.15, .1, px));
}
`;

const FACADE = /* glsl */ `
// How far inside an opening a point is: square, round, pointed or keyhole above.
float hole(vec2 q, vec2 e, int head){
  float a = abs(q.x), top = e.y - e.x;
  if (head == 1 && q.y > top) return e.x - length(vec2(a, q.y - top));
  if (head == 2 && q.y > e.y - 1.732 * e.x) return min(e.x - a, 2. * e.x - length(vec2(a + e.x, q.y - e.y + 1.732 * e.x)));
  if (head == 3 && q.y > top - .1) return e.x * 1.12 - length(vec2(a, q.y - top));
  return min(e.x - a, e.y - abs(q.y));
}
float slab(vec2 q, vec2 e){ return min(e.x - abs(q.x), e.y - abs(q.y)); }

// A whole wall. at: across from the middle and up from the footing; span: how wide and how high; face: 2 the street, 1 the back, 0 a side.
void facade(inout vec3 c, inout float open, inout vec3 glow, vec2 at, vec2 span, float face, vec3 n, int look, int marks, float px, float seed){
  vec3 wall = c, trim = vTrim.rgb; bool dark = (marks & ${DARK}) != 0;
  vec3 pale = dark ? vec3(.4, .27, .22) : mix(wall, vec3(1., .985, .94), .74);
  int glaze = look & 31, ground = look & 224, stuff = (marks >> 1) & 7; float mid = 1. - smoothstep(.42, .85, px), fine = 1. - smoothstep(.14, .34, px);
  vec2 k = vec2(dot(uSun, vec3(n.z, 0., -n.x)), max(uSun.y, .05)) / max(dot(uSun, n), .24); k = clamp(k, vec2(-3.), vec2(3.));
  c = stuffOf(c, at, stuff, px, seed);
  if (at.y < 0.) { c = stuffOf(mix(wall, vec3(.62, .56, .54), .55), at, 3, px, seed); return; }
  float G = ground == 0 ? 0. : min(3.8, span.y); bool low = at.y < G;
  vec2 cell = vec2(2.8, 3.), e = vec2(.52, .84); float frame = .17, wing = 0., lift = 0.; int head = 0; vec3 glass = INK;
  if (glaze == ${SHUTTERS}) { cell.x = 3.; wing = .5; }
  else if (glaze == ${SASH}) { e = vec2(.62, .86); frame = .2; }
  else if (glaze == ${RIBBON}) { cell.x = 4.4; e = vec2(9., .82); frame = 0.; }
  else if (glaze == ${PIERS}) { cell = vec2(2.7, 4.); e = vec2(.66, 1.4); frame = 0.; }
  else if (glaze == ${GLASS}) { cell = vec2(3., 3.8); e = vec2(9.); frame = 0.; glass = mix(vec3(.2, .36, .5), trim, .5); }
  else if (glaze == ${PANELS}) { cell = vec2(3.7, 3.); e = vec2(1.02, .74); frame = .13; }
  else if (glaze == ${LATTICE}) { cell = vec2(3.3, 3.1); e = vec2(1.22, .95); lift = -.15; frame = .14; glass = vec3(.93, .88, .74); }
  else if (glaze == ${SMALL}) { cell = vec2(3.7, 3.); e = vec2(.5, .52); }
  else if (glaze == ${SLITS}) { cell = vec2(2.9, 3.1); e = vec2(.42, .72); head = 1; }
  else if (glaze == ${ARCADE}) { cell = vec2(3.4, 4.); e = vec2(.86, 1.3); head = 1; }
  else if (glaze == ${LANCETS}) { cell = vec2(3.9, max(span.y * .98, 5.)); e = vec2(.62, min(span.y * .3, 3.6)); head = 2; }
  else if (glaze == ${FRENCH}) { cell = vec2(2.7, 3.1); e = vec2(.52, 1.12); lift = -.18; }
  else if (glaze == ${CHALET}) { cell = vec2(3.1, 3.); e = vec2(.52, .64); wing = .42; }
  else if (glaze == ${POINTED}) { cell = vec2(2.8, 3.3); e = vec2(.55, 1.); head = 2; frame = .24; }
  else if (glaze == ${LOGGIA}) { cell = vec2(3.7, 3.2); e = vec2(1.3, 1.3); head = 1; frame = .16; glass = wall * vec3(.5, .4, .5); }
  // Walls on a neighbour's side: some keep one window to a stair, some a faded sign.
  bool party = face < .5 && glaze != ${GLASS} && glaze != ${PIERS} && glaze != ${RIBBON} && glaze != ${BLANK} && fract(seed * 5.1) < .36, sign_ = party && span.y > 9. && span.x > 6. && fract(seed * 11.3) < .45;
  if (party) { cell.x = span.x * .8; e = vec2(.42, .55); wing = 0.; head = 0; }
  float rise = span.y - G, floors = max(floor(rise / cell.y + .35), 1.), tall = rise / floors, row = floor((at.y - G) / tall), cols = max(floor(span.x / cell.x), 1.), wide = span.x / cols;
  float g = (at.x / span.x + .5) * cols, col = floor(g); vec2 q = vec2((g - col - .5) * wide, (fract((at.y - G) / tall) - .5) * tall - lift);
  e.x = min(e.x, wide * .5 - (glaze == ${GLASS} ? .14 : 0.)); if (glaze == ${GLASS}) e.y = tall * .5 - .22;
  float own = dice(vec2(col, row) + floor(seed * 971.) + face * 17.), other = fract(own * 17.3);
  // The timber frame: posts, rails, and braces here and there.
  if (stuff == 4 && !low && mid > 0.) {
    vec2 b = vec2(wide * .5 - abs(q.x), tall * .5 - abs(q.y + lift)); float beam = max(ink(.2 - b.x, px), ink(.2 - b.y, px));
    float lean_ = other < .5 ? 1. : -1., brace = abs(q.x * lean_ + (q.y + lift) * (wide / tall)) * .7;
    if (own > .52 && glaze != ${BLANK}) beam = max(beam, ink(.17 - brace, px));
    c = mix(c, vec3(.36, .235, .2), beam * mid);
  }
  if ((marks & ${QUOINS}) != 0 && fine > 0. && !low) c = mix(c, pale, fine * ink(abs(at.x) - span.x * .5 + .62 + .34 * step(.5, fract(at.y / 1.9)), px));
  if ((marks & ${COURSES}) != 0 && mid > 0.) { float b = tall * .5 - abs(q.y + lift); c = mix(c, pale, mid * ink(.13 - b, px)); }

  bool street = face > 1.5, shut = false; float share = 0.; vec3 mean = wall;
  if (px > .85 && !(low && street) && glaze != ${RIBBON} && glaze != ${GLASS}) {
    // From here windows are finer than the brush: only what they come to.
    if (glaze == ${BLANK} || sign_) return;
    share = glaze == ${PIERS} ? .4 : clamp(e.x * e.y * 4. / (wide * tall), 0., .6);
    c = glaze == ${PANELS} ? mix(wall, trim, .14) : glaze == ${LATTICE} ? mix(wall, glass, .35) : wing > 0. && !low ? mix(wall, trim, .16) : mix(wall, glass, share * .62);
    glow += uLamp * share * step(fract(seed * 23. + row * .37), .5) * 1.5 * smoothstep(.25, .7, uNight); return;
  }
  if (low && street) {
    // The street floor of the front, in bays of its own.
    float each = ground == ${SHOPS} ? 3.9 : ground == ${ARCHES} ? 3.7 : 3.3, n_ = max(floor(span.x / each), 1.), w = span.x / n_, u = (at.x / span.x + .5) * n_, bay = floor(u);
    float mine = dice(vec2(bay, 77.) + floor(seed * 971.)); vec2 v = vec2((u - bay - .5) * w, at.y);
    if (ground == ${SHOPS}) {
      vec3 sign_ = mix(trim, mine < .33 ? vec3(.76, .3, .24) : mine < .66 ? vec3(.2, .42, .45) : vec3(.93, .72, .36), .7);
      float s = slab(v - vec2(0., 1.45), vec2(w * .5 - .36, 1.2)), door = slab(v - vec2(w * .28, 1.2), vec2(.42, 1.1));
      c = mix(mix(wall, sign_, .5), sign_, ink(.42 - abs(at.y - 3.15), px));
      vec3 shop = mix(skyward(INK), vec3(.95, .8, .6), .22 * step(at.y, 1.2 + .5 * sin(at.x * 2.3 + seed * 9.)));
      c = mix(c, mix(shop, pale, line(v.x, w * .33, .07, px) * fine), ink(s, px));
      c = mix(c, INK * .8, ink(door, px));
      glow += uLamp * smoothstep(.2, .5, uNight) * step(mine, .8) * ink(s, px) * 1.05;
      share = .6; mean = mix(sign_, INK, .4);
      open *= ink(2.72 - at.y - .5 * k.y + step(3.6, at.y) * 9., px) * .6 + .4;
    } else if (ground == ${ARCHES}) {
      vec2 a = vec2(w * .5 - .5, 1.6); float s = hole(v - vec2(0., 1.5), a, 1), inner = hole(v - vec2(0., 1.5) + k * vec2(.9, .9), a, 1);
      c = mix(c, pale, ink(s + .24, px) * mid);
      vec3 deep = mix(wall * vec3(.46, .38, .5), wall * vec3(.86, .74, .62), ink(inner, px) * step(.02, dot(n, uSun)));
      deep = mix(deep, INK, ink(slab(v - vec2(0., 1.15), vec2(.55, 1.15)), px) * .75);
      c = mix(c, deep, ink(s, px)); glow += uLamp * .5 * uNight * ink(s, px);
      share = .55; mean = wall * vec3(.55, .46, .54);
    } else if (ground == ${GATES}) {
      float s = slab(vec2(at.x, at.y - 1.6), vec2(min(1.9, span.x * .3), 1.6)); vec2 a = vec2(abs(at.x) - min(1.9, span.x * .3) * .5, at.y - 1.6);
      c = mix(c, pale, ink(s + .22, px)); c = mix(c, mix(trim, pale, fine * max(ink(.1 - abs(abs(a.x) - abs(a.y) * .55), px), ink(.08 - abs(at.x), px))), ink(s, px));
      share = .3; mean = mix(wall, trim, .3);
    } else {
      if (ground == ${STONE_FOOT}) c = stuffOf(mix(pale, vec3(.86, .82, .76), .5), at, 3, px, seed);
      float door = floor(n_ * (.25 + .5 * fract(seed * 13.7)));
      if (bay == door) {
        float s = hole(v - vec2(0., 1.38), vec2(.66, 1.38), fract(seed * 7.7) < .4 ? 1 : 0);
        c = mix(c, pale, ink(s + .24, px)); c = mix(c, trim * (.8 - .2 * fine * max(line(v.x, .66, .06, px), line(v.y, 1.1, .06, px))), ink(s, px));
        c = mix(c, pale, ink(slab(v - vec2(0., .1), vec2(1.1, .14)), px));
      } else {
        float s = hole(v - vec2(0., 1.75), e.x > 2. ? vec2(1., .8) : vec2(e.x, min(e.y, .9)), head == 3 ? 0 : head);
        c = mix(c, pale, ink(s + .18, px)); float hole_ = ink(s, px); c = mix(c, mix(skyward(INK), pale, fine * ink(.07 - abs(v.x), px)), hole_); glow += lampOf(mine) * hole_ * step(mine, uNight * .7) * step(.3, uNight);
      }
      share = .3; mean = mix(wall, INK, .16);
    }
    if (ground != ${GATES}) c = mix(c, pale, ink(.14 - abs(at.y - G + .1), px) * mid);
    c = mix(mean, c, mid);
    return;
  }
  if (sign_) {
    vec2 m = at - vec2(0., G + rise * .52), b = vec2(span.x * .36, rise * .34); float s = slab(m, b), sun = length(m - b * vec2(.3, .25)) - b.x * .38;
    vec3 paint_ = m.y < -b.y * .35 + .18 * m.x ? mix(trim, wall, .25) : mix(vec3(.95, .74, .42), wall, .3);
    paint_ = mix(paint_, vec3(.86, .4, .28), ink(-sun, px) * step(-b.y * .35 + .18 * m.x, m.y)); paint_ = mix(paint_, pale, ink(.32 - s, px));
    c = mix(c, mix(paint_, wall, .22 + .3 * step(.6, noise(at * vec2(.5, .3) + seed * 9.))), ink(s, px)); return;
  }
  if (glaze == ${BLANK}) return;
  float s = hole(q, e, head), pane = ink(s, px); vec3 sill = pale;
  if (glaze == ${SLITS}) pane *= step(own, .6);
  if (glaze == ${RIBBON} || glaze == ${GLASS}) {
    // Sheets of glass: the sky lies on them in slanted bands, a tower at a time.
    float gleam = step(.55, noise(vec2(at.x * .05 + at.y * .035, at.y * .012 - at.x * .02) + seed * 20.));
    vec3 g_ = mix(glass, uHazeFar, .16 + .3 * gleam);
    if (glaze == ${GLASS}) { g_ *= .92 + .16 * step(.6, own); c = mix(mix(wall, trim, .3), g_, pane * mid + (1. - mid) * .82); }
    else {
      // Bands of windows, their frames and blinds, over sills in the second colour.
      g_ = mix(g_, vec3(.95, .9, .8), .6 * step(.62, own) * ink(q.y - e.y + .5 + other, px)); g_ *= mix(.7, 1., ink(e.y - .3 * k.y - q.y, px));
      c = mix(c, mix(wall * .8, trim, .3), .8 * mid * step(fract(seed * 41.), .55) * ink(.34 - abs(q.y + tall * .5 - .02), px)); c = mix(c, mix(g_, pale, max(line(at.x, wide, .1, px), fine * line(at.x, wide * .5, .06, px))), pane * mid + (1. - mid) * .5); c = mix(c, pale, .8 * mid * ink(.1 - abs(q.y + e.y + .1), px));
    }
    share = .55; mean = c;
  } else {
    share = clamp(e.x * e.y * 4. / (wide * tall), 0., .6);
    if (glaze == ${PIERS}) { c = mix(c, wall * vec3(.8, .75, .84), ink(e.x + .1 - abs(q.x), px) * mid); share = .4; }
    if (glaze == ${PANELS}) { float lodge = step(.5, fract(col * .5 + .25 * step(4., cols))); vec3 rail = mix(trim, wall, .12);
      c = mix(c, wall * .78, lodge * mid * ink(slab(q, vec2(wide * .5 - .15, tall * .5 - .2)), px));
      c = mix(c, rail, lodge * mid * ink(slab(q + vec2(0., tall * .5 - .62), vec2(wide * .5 - .1, .55)), px)); if (lodge > .5) pane *= step(-.42, q.y); mean = mix(wall, trim, .14); }
    if (wing > 0. && !low) {
      shut = other < .16 && glaze != ${CHALET}; bool bare = other > .93; float x = abs(q.x) - (shut ? wing * .5 : e.x + wing * .5 + .06), half_ = shut ? wing * .52 : wing * .5;
      float leaf_ = bare ? 0. : ink(min(half_ - abs(x), e.y + .08 - abs(q.y)), px);
      c = mix(c, trim * (1. - .2 * fine * line(q.y, .34, .08, px)), leaf_ * mid); if (shut) pane = 0.;
      open *= 1. - .7 * mid * (bare || shut ? 0. : (1. - leaf_) * (1. - pane) * ink(min(half_ - abs(abs(q.x + k.x * .18) - e.x - wing * .5 - .06), e.y + .08 - abs(q.y + k.y * .18)), px));
      mean = mix(wall, trim, .16);
    }
    if (!shut) {
      if (frame > 0.) c = mix(c, glaze == ${POINTED} || glaze == ${SLITS} ? mix(pale, trim, .55) : pale, ink(s + frame, px) * mid * (glaze == ${SLITS} ? step(own, .6) : 1.));
      // The glass lies back in the wall: the sun reaches it past the reveal, and the sky slides over it.
      vec3 g_ = glaze == ${LATTICE} || glaze == ${LOGGIA} ? glass : mix(skyward(glass), uHazeFar, .3 * step(.15, q.x * .8 + q.y - other * .4));
      if (glaze != ${LATTICE} && glaze != ${LOGGIA} && other > .55) g_ = mix(g_, vec3(.96, .9, .8), .55 * ink(abs(q.x) - e.x * .5, px));
      g_ *= mix(.68, 1., ink(hole(q + k * .26, e, head), px));
      if (glaze == ${LANCETS}) g_ = mix(g_, trim, .4 * step(.5, dice(floor(q * 1.6) + seed * 9.)));
      float bars = glaze == ${LATTICE} ? max(line(q.x, .62, .07, px), line(q.y, .64, .07, px)) : max(ink(.075 - abs(q.x), px), head > 0 || glaze == ${PIERS} ? 0. : ink(.07 - abs(q.y - e.y * .25), px));
      if (glaze == ${ARCADE} || glaze == ${LOGGIA}) bars = 0.;
      c = mix(c, mix(g_, glaze == ${LATTICE} ? vec3(.36, .25, .21) : pale, bars * fine), pane * mid);
    }
    if (fine > 0. && (glaze == ${SHUTTERS} || glaze == ${SASH} || glaze == ${CHALET} || glaze == ${SMALL})) {
      vec2 o = q + vec2(0., e.y + .2); float ledge = slab(o, vec2(e.x + .24, .11));
      open *= 1. - .8 * fine * ink(slab(o + k * .2, vec2(e.x + .24, .11)), px) * (1. - ink(ledge, px));
      c = mix(c, pale, ink(ledge, px) * fine);
      if ((marks & ${FLOWERS}) != 0 && own > (glaze == ${CHALET} ? .12 : .6)) {
        float box_ = ink(slab(o - vec2(0., .16), vec2(e.x + .2, .2)), px), tuft = noise(at * 3.1 + seed * 30.);
        c = mix(c, tuft > .52 ? mix(vec3(.88, .24, .28), vec3(.98, .72, .76), step(.6, tuft)) : vec3(.3, .5, .28), box_ * fine);
      }
    }
    if (glaze == ${FRENCH}) {
      // Iron along the noble floors, a low rail elsewhere.
      bool noble = row == 1. || row == floors - 1. && floors > 3.; float foot_ = tall * .5 + q.y + lift, iron = ink((noble ? wide : e.x + .22) - abs(q.x), px) * ink(.95 - foot_, px);
      float bars = max(max(line(at.x, .5, .075, px), ink(.08 - abs(foot_ - .92), px)), noble ? ink(.12 - foot_, px) : 0.);
      c = mix(c, mix(INK * .8, wall, .1), iron * bars * mid * .9);
      if (noble) open *= 1. - .8 * mid * ink(min(.42 * k.y - (tall - foot_), tall), px);
    }
    if (mean == wall) mean = mix(wall, glass, share * .62);
    if (glaze == ${LATTICE}) mean = mix(wall, glass, .35);
  }
  // Some are at home: a window at a time near by, and from afar a dab here and there.
  float lit = step(own, uNight * (glaze == ${LATTICE} ? .62 : .5)) * step(.3, uNight), far_ = share * step(fract(seed * 23. + row * .37), .5) * 1.5;
  vec3 warm = lampOf(other) * (.82 + .3 * step(q.y, -.1));
  c = mix(mean, c, mid);
  glow += mix(uLamp * far_ * smoothstep(.25, .7, uNight), warm * pane * lit * (shut ? 0. : 1.), mid);
}
`;

const FINISH = /* glsl */ `
  if ((marks & ${LIT}) != 0) glow += c * uLamp * uNight * .6;
  float l = dot(n, uSun), shade = l > 0. ? min(open, 1.) : 0.;
  if (shade > 0.) shade *= castShade(vWorld + n * .6) * landShade(vMap);
  vec3 lit = paint(c, n, shade, (noise(vSpan.xy * .3 + seed * 40.) - .5) * .06) + glow;
  // The street throws some of its light back up the walls.
  lit += c * uSunTint * vec3(.16, .11, .05) * bounce * (1. - uNight);
  gl_FragColor = vec4(haze(lit, vWorld), 1.);
}`;
// Every pattern is measured on its own piece: the drawn frame slides along with the plane.
const START = /* glsl */ `
void main(){
  vec3 n = normalize(cross(dFdx(vWorld), dFdy(vWorld))), glow = vec3(0.);
  if (dot(n, vWorld - uEye) > 0.) n = -n;
  int look = int(vWall.a * 255. + .5), cover = int(vTop.a * 255. + .5), marks = int(vTrim.a * 255. + .5);
  float part = vHow.x, high = vHow.y, seed = vHow.w, open = 1., bounce = 0.; vec2 fw = fwidth(vSpan.xy) + 1e-4; float px = max(fw.x, fw.y);
  vec3 c = vWall.rgb;`;

const MASS = /* glsl */ `
  int kind = cover & 7; cover = cover >> 3; bool gabled = kind == ${GABLE} || kind == ${SWEPT} || kind == ${VAULT};
  c *= .95 + .09 * fract(seed * 17.);
  vec3 top = vTop.rgb * (.93 + .13 * fract(seed * 7.));
  float over = kind == ${FLAT} ? .28 : kind >= ${SWEPT} && kind != ${VAULT} ? 1.5 : .8;
  if (part < 1.5) {
    vec2 at = vSpan.xy, span = vec2(vSpan.z, high); float face = vSpan.w;
    facade(c, open, glow, at, span, face, n, look, marks, px, seed);
    // The eaves throw a straight edge of shade down the wall, and the street some warmth up it.
    float drop = over * .8 * max(uSun.y, .05) / max(dot(uSun, n), .24);
    open *= 1. - ink(min(drop, high * .4) - (high - at.y), px);
    bounce = exp(-max(at.y, 0.) * .42); c *= 1. - .16 * exp(-max(at.y, 0.) * 2.2) * step(px, .8);
  } else if (part > 2.5 && part < 3.5 && gabled) {
    // The wall under a gable, with a window where there is room for one.
    vec3 wall = c, pale = (marks & ${DARK}) != 0 ? vec3(.4, .27, .22) : mix(wall, vec3(1., .985, .94), .74); int stuff = (marks >> 1) & 7;
    c = stuffOf(c, vSpan.xy + vec2(0., high), stuff, px, seed);
    if (stuff == 4) c = mix(c, vec3(.36, .235, .2), (1. - smoothstep(.4, .8, px)) * max(max(ink(.18 - vSpan.y, px), ink(.16 - abs(vSpan.x), px)), max(line(vSpan.x, 2.6, .15, px), ink(.15 - abs(vSpan.y - vSpan.w * .5), px))));
    if (vSpan.w > 3.2 && kind != ${VAULT} || vSpan.w > 5.) {
      float s = hole(vSpan.xy - vec2(0., vSpan.w * .36), vec2(.52, .78), fract(seed * 3.) < .5 ? 1 : 0), m = 1. - smoothstep(.4, .8, px);
      c = mix(c, pale, ink(s + .18, px) * m); c = mix(c, mix(skyward(INK), pale, ink(.07 - abs(vSpan.x), px)), ink(s, px) * m); glow += lampOf(.3) * ink(s, px) * m * step(fract(seed * 31.), .4) * step(.3, uNight);
    }
    open *= .75 + .25 * ink(vSpan.w * (1. - abs(vSpan.x) / (vSpan.z * .5)) - vSpan.y - .7, px);
  } else if (part > 3.5) c = part > 6.5 ? c * .62 : kind == ${FLAT} ? c : cover == ${THATCH} || cover == ${TURF} ? top * .8 : (marks & ${DARK}) != 0 ? mix(vec3(.4, .27, .22), top, .3) : kind == ${SWEPT} || cover == ${GLAZED} ? mix(top, vTrim.rgb, .55) : mix(top, vec3(1., .97, .9), .35);
  else if (kind == ${FLAT}) {
    vec3 rim = mix(c, vec3(1., .98, .93), .22);
    if (n.y < .5) c = rim;
    else {
      // The deck lies below its parapet: the eye looks down past the rim, and so does the sun.
      vec2 at = vSpan.xy, in_ = vTurn.zw * .5 - .3, on = abs(at); vec3 v = vWorld - uEye;
      vec2 run = vec2(vTurn.x * v.x - vTurn.y * v.z, vTurn.y * v.x + vTurn.x * v.z) / max(-v.y, .1), sun = vec2(vTurn.x * uSun.x - vTurn.y * uSun.z, vTurn.y * uSun.x + vTurn.x * uSun.z) / max(uSun.y, .12);
      float deep = min(abs(vTurn.w) * .1, .85), inside = min(in_.x - on.x, in_.y - on.y); vec2 at_ = at + clamp(run, -3., 3.) * deep;
      float floor_ = min(in_.x - abs(at_.x), in_.y - abs(at_.y)); vec2 up = at_ + clamp(sun, -3., 3.) * deep;
      vec3 deck = top;
      if (cover == ${DECK}) deck *= (1. - .1 * max(line(at_.x, 1.4, .05, px), line(at_.y, 1.4, .05, px))) * (.95 + .1 * dice(floor(at_ / 1.4) + seed * 9.));
      else if (cover == ${GRAVEL}) deck *= .94 + .1 * step(.5, noise(at_ * .5 + seed * 20.));
      else if (cover == ${TURF} || cover == ${LEAVES}) deck = roofing(vec3(.5, .66, .36), at_, cover, px, seed, glow);
      else if (cover == ${PANES}) deck = roofing(top, at_, cover, px, seed, glow);
      c = mix(rim, mix(rim * .82, deck, ink(floor_, px)), ink(inside, px));
      open *= mix(1., mix(.55, 1., ink(min(in_.x - abs(up.x), in_.y - abs(up.y)), px)), ink(inside, px));
    }
  } else {
    c = roofing(top, vSpan.xy, cover, px, seed, glow);
    float lid = 1. - smoothstep(.2, .5, px);
    c = mix(c, cover == ${GLAZED} ? mix(top, vec3(1., .97, .88), .6) : mix(top, vec3(1., .95, .86), .22), lid * ink(.3 - (gabled || part < 2.5 ? vSpan.w : 9.), px));
    if (!gabled && kind != ${VAULT}) c = mix(c, mix(top, vec3(1., .95, .86), .2), lid * ink(.24 - vSpan.z * .7, px) * step(.4, vSpan.y));
  }`;

const BIT = /* glsl */ `
  vec3 other = vTop.rgb; vec2 at = vSpan.xy, span = vSpan.zw; float up = part < 1.5 ? at.y : 9., mid = 1. - smoothstep(.3, .7, px); bool lid = part > 1.5 && part < 2.5;
  if (part > 2.5) c *= .7;
  else if (look == ${RAIL}) { if (lid) c = mix(other * .8, c, ink(.2 - min(span.x * .5 - abs(at.x), span.y * .5 - abs(at.y)), px)); else { float bars = max(line(at.x, .62, .11, px), max(ink(.13 - abs(at.y - span.y + .12), px), ink(.14 - at.y, px))); c = mix(mix(other * .62, mix(other, c, .5), 1. - mid), c, bars * mid); } }
  else if (look == ${STRIPES}) c = mix(c, other, step(.5, fract((part > .5 && part < 1.5 ? 0. : at.x) / 1.3 + .25)));
  else if (look == ${PLANKS}) c *= (1. - .2 * line(lid ? at.x : at.y, .8, .07, px)) * (.95 + .1 * dice(vec2(floor((lid ? at.x : at.y) / .8 + .5), seed * 70.)));
  else if (look == ${LEAF} || look == ${BLOOM}) {
    float tuft = noise(at * 1.1 + part * 7. + seed * 60.); c *= lid ? 1.08 : 1.; c = mix(c, c * vec3(.66, .78, .76), smoothstep(.46, .54, tuft));
    if (look == ${BLOOM}) c = mix(c, other, mid * step(.58, noise(at * 2.3 + part * 5. + seed * 90.)));
  } else if (look == ${PANE}) {
    if (part < .5) { float s = slab(vec2(at.x, at.y - span.y * .5), span * .5 - .26), k = ink(s, px); c = mix(c, mix(mix(skyward(INK), uHazeFar, .3 * step(span.y * .55, at.y + at.x * .7)), c, mid * ink(.07 - abs(at.x), px)), k); glow += lampOf(fract(seed * 9.)) * k * step(fract(seed * 77.), .55) * step(.3, uNight); }
  } else if (look == ${PAVED}) {
    if (lid) { vec2 g = at / 2.; float rim = min(span.x * .5 - abs(at.x), span.y * .5 - abs(at.y)); c *= (.95 + .09 * mix(.5, dice(floor(g) + seed * 40.), mid)) * (1. - .1 * max(line(at.x, 2., .05, px), line(at.y, 2., .05, px))); c = mix(c, other, ink(.34 - rim, px)); } else c = other * .86;
  } else if (look == ${LAWN}) {
    if (lid) { c = mix(c, c * vec3(1.12, 1.06, .86), step(.5, noise(at * .22 + seed * 60.))); float walk = ink(.75 - abs(at.x - span.x * (fract(seed * 3.7) - .5) * .3 - .3 * sin(at.y * .7)), px) * step(0., at.y); c = mix(c, other, walk); }
    else c = stuffOf(mix(other, vec3(.7, .63, .57), .5), at, 3, px, seed);
  } else if (look == ${RUBBLE}) { c = stuffOf(c, at, 3, px, seed); if (lid) c = mix(c, vec3(1., .97, .9), .25); }
  else if (look == ${POOL}) { float rim = min(span.x * .5 - abs(at.x), span.y * .5 - abs(at.y)); c = lid ? mix(other, mix(c, vec3(.86, .97, .94), .5 * step(.62, noise(at * .9 + uTime * .25))), ink(rim - .4, px)) : other; }
  else if (look == ${CLOTH}) c = mix(c, other, step(.72, noise(at * .8 + seed * 90.)));
  else if (look == ${TILED}) { if (lid) c = roofing(c, vec2(at.x, span.y * .5 - at.y), 0, px, seed, glow); else c = mix(c, other, .6); }
  else if (look == ${THATCHED}) c = roofing(c, vec2(at.x, lid ? at.y : at.y * 2.), ${THATCH}, px, seed, glow);
  else if (look == ${CLAY}) c = stuffOf(c, at, 1, px, seed);
  else if (look == ${LAMP}) glow += uLamp * uNight * 1.2;
  if (look != ${BARE} || !lid) c *= 1. - .14 * exp(-up * 1.8);
  bounce = part < 1.5 ? .25 : 0.;`;

const ROUND = /* glsl */ `
  // Smooth round about, faceted up and down.
  vec2 way = normalize(vWay); way *= length(n.xz) * (dot(way, n.xz) < 0. ? -1. : 1.); n = normalize(vec3(way.x, n.y, way.y));
  int body = cover & 15; cover = cover >> 4; vec3 trim = vTrim.rgb; float turn_ = vSpan.x / vSpan.z, ring = vSpan.w;
  if (body == ${BOWL}) {
    vec2 at = vec2(cos((turn_ + .5) * 6.2832), sin((turn_ + .5) * 6.2832));
    if (ring > 5.) { vec2 g = at * (6. - ring); c = mix(vec3(.45, .66, .32), vec3(.55, .74, .37), step(.5, fract(g.x * 5.))); c = mix(c, vec3(1.), .8 * step(px, .4) * max(ink(.012 - abs(g.x), .01), ink(.012 - abs(max(abs(g.x) - .8, abs(g.y) - .62)), .01))); glow += c * uNight * .5; }
    else if (ring > 3.) { c = mix(trim, vec3(.96, .93, .86), step(.5, fract(ring * 3.)) * .6 + .3 * step(.7, dice(floor(vec2(turn_ * 90., ring * 14.)) + seed))); c = mix(c, vec3(.95, .9, .8), line(turn_, .0625, .0035, fwidth(turn_))); }
    else facade(c, open, glow, vSpan.xy, vec2(vSpan.z, high), 1., n, look, marks, px, seed);
  } else if (body == ${DRUM}) {
    // A smooth top is water in a basin, or the lid of a tank.
    if (n.y > .5) c = cover == ${SMOOTH} ? vTop.rgb * (1. + .16 * step(.6, noise(normalize(vWay) * (6. - ring) * vSpan.z * .16 * vec2(.45, .8) + uTime * .15 + seed * 60.))) : roofing(vTop.rgb, vSpan.xy, cover, px, seed, glow);
    else { facade(c, open, glow, vSpan.xy, vec2(vSpan.z, high), 1., n, look, marks, px, seed); bounce = exp(-max(vSpan.y, 0.) * .42); }
  } else {
    c = vTop.rgb;
    if (cover == ${LEAVES}) { float tuft = noise(vSpan.xy * 1.1 + seed * 60.); c = mix(c, c * vec3(.66, .78, .76), smoothstep(.46, .54, tuft)); if ((marks & ${FLOWERS}) != 0) c = mix(c, trim, step(.68, noise(vSpan.xy * 3.1 + seed * 90.)) * (1. - smoothstep(.2, .45, px))); }
    else if (cover == ${ZINC}) c *= 1. - .14 * line(turn_, .0625, .006, fwidth(turn_));
    else if (cover != ${SMOOTH}) c = roofing(c, vSpan.xy, cover, px, seed, glow);
  }`;

const PLATE = /* glsl */ `
  vec3 wall = c, pale = mix(wall, vec3(1., .985, .94), .74); vec2 at = vSpan.xy; float mid = 1. - smoothstep(.4, .8, px); int shape_ = cover & 15;
  if (part > .5) c = part < 1.5 ? mix(pale, vTrim.rgb, .35) : c * .8;
  else {
    c = stuffOf(c, at, (marks >> 1) & 7, px, seed);
    c = mix(c, mix(pale, vTrim.rgb, .35), mid * ink(.4 - (vSpan.z - at.y), px));
    if (vSpan.w > .1) c = mix(c, pale, mid * ink(.34 - (at.y - vSpan.w), px));
    if (look == 3) {
      // The front of a church: a rose over a portal.
      vec2 o = at - vec2(0., high * .56); float r = length(o), leaf = abs(fract(atan(o.y, o.x) * 1.27324) - .5) * r * .78, pane = ink(2. - r, px) * mid, spokes = max(max(ink(.09 - leaf, px), ink(.12 - abs(r - 1.), px)), ink(.4 - r, px));
      float s = hole(at - vec2(0., 2.5), vec2(1.5, 2.5), 1);
      c = mix(c, pale, max(ink(2.45 - r, px), ink(s + .55, px)) * mid); c = mix(c, mix(mix(vec3(.24, .42, .6), vec3(.8, .36, .32), step(.5, fract(atan(o.y, o.x) * .63662)) * step(1., r)), pale, spokes), pane); glow += uLamp * .7 * uNight * pane * (1. - spokes);
      c = mix(c, vec3(.36, .235, .2) * (1. + .5 * ink(.1 - abs(at.x), px)), ink(s, px) * mid);
    } else if (look > 0) {
      float s = hole(at - vec2(0., high * .46), vec2(.55, .8), 1), m = ink(s, px) * mid; c = mix(c, pale, ink(s + .2, px) * mid); c = mix(c, mix(skyward(INK), pale, ink(.07 - abs(at.x), px)), m); glow += uLamp * m * step(fract(seed * 31.), .5) * step(.3, uNight);
      if (look > 1) { s = hole(at - vec2(0., high * .8), vec2(.42, .5), 1); c = mix(c, INK * .8, ink(s, px) * mid); }
    }
  }`;

/** A coat for each kind of piece, in the order of the kit. */
export const coats = (): ShaderMaterial[] => [FACADE + START + MASS, 'float slab(vec2 q, vec2 e){ return min(e.x - abs(q.x), e.y - abs(q.y)); }' + START + BIT, 'varying vec2 vWay;' + FACADE + START + ROUND, FACADE + START + PLATE].map((own, i) => new ShaderMaterial({
  uniforms: { ...shared }, side: i === PLATES ? DoubleSide : FrontSide, vertexShader: SHAPES[i]!, fragmentShader: COMMON + own + FINISH,
}));
/** The same pieces as they cast: only their depth is ever read. */
export const shades = (): ShaderMaterial[] => SHAPES.map((vertexShader, i) => new ShaderMaterial({ uniforms: { ...shared }, side: i === PLATES ? DoubleSide : FrontSide, vertexShader, fragmentShader: 'void main(){ gl_FragColor = vec4(1.); }', colorWrite: false }));

/** Street lamps: dabs of warm light, there only at night. The brightest wins, or a far town burns to a white line. */
export const lampMaterial = (): ShaderMaterial => new ShaderMaterial({
  uniforms: { ...shared, uTall: { value: 720 } }, transparent: true, depthWrite: false, blending: CustomBlending, blendEquation: MaxEquation,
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
      gl_FragColor = vec4(haze(uLamp * 1.1, vWorld) * min(dab * vFaint, 1.) * smoothstep(.25, .8, uNight), 1.);
    }`,
});
