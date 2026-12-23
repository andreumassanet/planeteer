/** What the ground is at any place: read by the land that is seen and by the pass that sows what stands on it. */
import { Color, Vector3 } from 'three';
import type { LandPaint } from '../moods/mood.ts';
import { latOf, lift, lonOf } from './chart.ts';
import { sowKnown } from './crops.ts';
import { type Growth, NAMES as GROWTHS, numberOf, shapes } from './grass-kinds.ts';

const NAMES = ['grass', 'grassDeep', 'dry', 'wood', 'woodDeep', 'rock', 'rockPale', 'high', 'sand', 'town', 'snow', 'scrub', 'hedge', 'lake', 'soil'] as const;

/** The region's paints for the ground, shared by whatever is drawn on it. */
export const ground = {
  ...Object.fromEntries(NAMES.map(n => [`u_${n}`, { value: new Color() }])) as Record<`u_${(typeof NAMES)[number]}`, { value: Color }>,
  uFields: { value: Array.from({ length: 6 }, () => new Color()) }, uFlowers: { value: Array.from({ length: 3 }, () => new Color()) },
  uFieldKind: { value: [1, 0, 0, 0] }, uEdges: { value: new Vector3() }, uSnowline: { value: 1e4 },
  uCrops: { value: [0, 0, 0, 0, 0, 0] }, uWild: { value: [0, 0] },
  /** Falls to 0 and comes back while one region's crops give way to another's. */
  uGrown: { value: 1 },
  ...shapes,
};

let sown = '';
export function useGround(paint: LandPaint, x: number, z: number, dt: number): void {
  sowKnown(paint, latOf(z), lonOf(x));
  for (const n of NAMES) ground[`u_${n}`].value.copy(paint[n]);
  paint.fields.forEach((c, i) => ground.uFields.value[i]!.copy(c));
  paint.flowers.forEach((c, i) => ground.uFlowers.value[i]!.copy(c));
  ground.uFieldKind.value = [...paint.fieldKind];
  ground.uEdges.value.fromArray(paint.edges);
  ground.uSnowline.value = lift(paint.snowline);
  const now = [...paint.crops, ...paint.wild], number = (g: Growth): number => GROWTHS.indexOf(g);
  if (now.join() !== sown) {
    if (!sown || dt === Infinity) ground.uGrown.value = 1;
    else if ((ground.uGrown.value = Math.max(ground.uGrown.value - dt / 0.6, 0)) > 0) return;
    sown = now.join(); ground.uCrops.value = paint.crops.map(number); ground.uWild.value = paint.wild.map(number);
  } else ground.uGrown.value = Math.min(ground.uGrown.value + dt / 1.2, 1);
}

/** Bands of wind that travel over whatever bends, 0 to 1; `p` in pattern units. */
export const GUST = /* glsl */ `
float gust(vec2 p){
  vec2 q = vec2(3. * p.x + p.y, 3. * p.y - p.x);
  return smoothstep(.36, .7, noise(vec2(q.x * (9. / 1024.) - uTime * .42, q.y * (3. / 1024.) + uTime * .03)) * .62 + noise(vec2(q.x * (31. / 1024.) - uTime * 1.3, q.y * (13. / 1024.))) * .38);
}`;

const is = (value: string, ...kinds: Growth[]): string => kinds.map(k => `${value} == ${numberOf(k)}`).join(' || ');

/** `soilOf` needs the shared fragment half before it. */
export const GROUND = /* glsl */ `
${NAMES.map(n => `uniform vec3 u_${n};`).join(' ')}
uniform vec3 uFields[6], uFlowers[3], uEdges; uniform vec4 uFieldKind, uSow[${GROWTHS.length}]; uniform float uSnowline, uGrown; uniform float uCrops[6], uWild[2];
${GUST}
// Where a place falls in a field: whose, how far in from its low corner, and how the field lies.
struct Field { vec2 cell, at; mat2 turn; float kind; };
Field fieldAt(vec2 p, float y, float steep){
  float region = smoothstep(.22, .78, noise(p * (3. / 1024.) + 77.));
  Field f; f.turn = mat2(1.);
  if (region < uFieldKind.x) {
    // Small plots, turned every which way.
    float turn = floor(noise(p * (1. / 1024.)) * 5.);
    f.kind = 0.; f.turn = turn < 1. ? f.turn : turn < 2. ? mat2(2, 1, -1, 2) * .4472 : turn < 3. ? mat2(1, 1, -1, 1) * .7071 : turn < 4. ? mat2(1, 2, -2, 1) * .4472 : mat2(3, 1, -1, 3) * .3162;
    vec2 q = f.turn * p; float row = floor(q.y / 46.); q.x += hash(vec2(row, 3.)) * 90.;
    f.cell = vec2(floor(q.x / 78.), row); f.at = vec2(fract(q.x / 78.) * 78., fract(q.y / 46.) * 46.);
    if (hash(f.cell + 9.) > .55) { f.cell.x += step(39., f.at.x) * 128.; f.at.x = mod(f.at.x, 39.); }
  } else if (region < uFieldKind.x + uFieldKind.y) {
    // The surveyor's square sections, halved and quartered.
    f.kind = 1.; f.cell = floor(p / 128.); f.at = fract(p / 128.) * 128.; float h = hash(f.cell + 21.);
    if (h > .35) { f.cell.x += step(64., f.at.x) * 64.; f.at.x = mod(f.at.x, 64.); }
    if (h > .7) { f.cell.y += step(64., f.at.y) * 64.; f.at.y = mod(f.at.y, 64.); }
  } else if (region < 1. - uFieldKind.w) {
    f.kind = 2.;
    vec2 q = p + (vec2(noise(p * (12. / 1024.)), noise(p.yx * (12. / 1024.) + 31.)) - .5) * 56.;
    if (steep > .012) {
      // On a hillside the paddies are terraces, each a step up.
      float climb = y / 3.4 + (noise(p * (20. / 1024.)) - .5) * .5, step1 = floor(climb), along = (noise(p * (5. / 1024.)) * 900. + q.x) / 46. + hash(vec2(step1, 5.));
      f.cell = vec2(floor(along), step1); f.at = vec2(fract(along) * 46., fract(climb) * min(3.4 / sqrt(steep * 2.), 34.));
    } else {
      f.cell.y = floor(q.y / 18.); q.x += hash(vec2(f.cell.y, 5.)) * 34.; f.cell.x = floor(q.x / 34.); f.at = fract(q / vec2(34., 18.)) * vec2(34., 18.);
    }
  } else { f.kind = 3.; f.cell = floor(p / 96.); f.at = fract(p / 96.) * 96. - 48.; }
  return f;
}
// How thick the wild flowers stand, and which: they keep company.
vec2 drifts(vec2 p){ return vec2(smoothstep(.5, .72, noise(p * (22. / 1024.) + 140.) * .7 + noise(p * (86. / 1024.) + 11.) * .3), floor(smoothstep(.25, .75, noise(p * (15. / 1024.) + 211.)) * 2.99)); }
// Cobbles and boulders, lit on the side of the sun: how much of one lies here, and its tone.
vec2 cobbles(vec2 p, float many){
  vec2 i = floor(p), f = p - i - .5; float h = hash(i + 33.);
  if (h > many) return vec2(0.);
  f -= (vec2(hash(i + 5.), hash(i + 71.)) - .5) * .4; f += (noise(p * 2.) - .5) * .22;
  float r = .16 + .3 * h / many, l = length(f);
  return vec2(1. - smoothstep(r * .86, r, l), .5 + .5 * smoothstep(-.1, .1, dot(f, normalize(uSun.xz + 1e-4)) + r * .1));
}

// A plane cut into a rock face: which way it is turned.
vec2 facet(vec2 q){ vec2 i = floor(q); i = i * 2. + step(1., q.x - i.x + q.y - i.y); return vec2(hash(i + 13.), hash(i.yx + 57.)) - .5; }

struct Soil {
  vec3 c; vec4 a, b;
  float ice, cliff, beach, lake, brush, grit, coast, lawn;
  /** What is sown here, how far in from the border of its field it is, what runs along that border, and which way. */
  float crop, border, edge; bool side; Field field;
  /** How the rock is turned from the lie of the land. */
  vec2 cut; float sunk, lee;
};
// The far eye sees one shape where the near one sees a hundred.
Soil soilOf(Spot s, vec2 map, vec2 p, float y, vec3 n, float sky, float r){
  Soil g; g.cut = vec2(0.); g.sunk = 0.; g.lee = 0.; g.lawn = 0.; g.crop = -1.; g.border = 99.; g.edge = 0.; g.side = false;
  float near = 1. - smoothstep(700., 1900., r), close = 1. - smoothstep(90., 330., r), steep = 1. - n.y;
  float a = noise(p * (112. / 1024.)), b = noise(p * (24. / 1024.));
  // At hand every edge is torn again, finer.
  float grit = close > 0. ? (noise(p * .75) * .55 + noise(p * 2.25 + 9.) * .45 - .5) * close : 0.;
  float brush = a * .6 + b * .4 - .5 + grit * .34; a += grit * .5; b += grit * .16;
  g.brush = brush; g.grit = grit;
  vec2 tear = (vec2(a, noise(p.yx * (112. / 1024.) + 40.) + grit * .5) - .5) * 11.;
  Spot t = s; t.fine.xy += tear * uLayer[int(s.fine.z)].z; t.coarse.xy += tear * 2. * uLayer[int(s.coarse.z)].z;
  vec4 A = spotOf(uCoverA, t), B = spotOf(uCoverB, t);
  // From afar a wood or a town is one shape, not the sum of its clearings.
  float afar = smoothstep(1100., 3000., r) * .8;
  if (afar > 0.) { vec3 wide = layerUv(map + tear * 3., min(int(s.fine.z) + 2, 5)); A.rgb = mix(A.rgb, textureLod(uCoverA, wide, 0.).rgb, afar); B.rgb = mix(B.rgb, textureLod(uCoverB, wide, 0.).rgb, afar); }
  g.a = A; g.b = B; g.coast = coastOf(s, map, uScale);

  vec3 c = u_grass; float bushy = smoothstep(.4, .5, B.b);
  // What a wood or a town hides is not asked for.
  if (A.r < .5 && A.g < .55 - .24 * afar) {
    c = mix(u_grass, u_grassDeep, smoothstep(.45, .5, b * .55 + noise(p * (7. / 1024.) + 23.) * .45));
    c = mix(c, u_dry, smoothstep(.59, .62, a * .22 + b * .3 + noise(p * (9. / 1024.) + 3.) * .48));
    if (bushy > 0.) {
      c = mix(c, mix(u_scrub, mix(u_scrub, u_grassDeep, .5), smoothstep(.5, .55, a * .3 + noise(p * (13. / 1024.) + 17.) * .7)), bushy);
      c = mix(c, mix(u_dry, u_grass, .35), smoothstep(.56, .585, noise(p * (6. / 1024.) + 61.) * .72 + a * .28) * bushy);
    }
    if (B.r > .4) {
      vec3 bare = mix(u_sand, u_dry, smoothstep(.44, .52, b) * .55);
      bare = mix(bare, u_rock, smoothstep(.6, .64, noise(p * (9. / 1024.) + 11.)) * .4);
      c = mix(c, bare, smoothstep(.4, .5, B.r));
    }
    // Flowers tell from the air as a blush.
    if (near > 0. && B.r + A.b < .3) { vec2 bloom = drifts(p); c = mix(c, uFlowers[int(bloom.y)], bloom.x * near * (.12 + .3 * smoothstep(.56, .6, a)) * (1. - bushy * .6) * smoothstep(.3, .1, B.r + A.b)); }
  }

  if (A.b > .35 && A.r < .5) {
    Field f = fieldAt(p, y, steep); float tilled = smoothstep(.42, .5, A.b) * step(steep, f.kind == 2. ? .42 : .24);
    float h = hash(f.cell); int slot = h < .24 ? 0 : h < .42 ? 1 : h < .6 ? 2 : h < .76 ? 3 : h < .9 ? 4 : 5;
    vec3 d = uFields[slot]; float crop = uCrops[slot];
    if (f.kind == 3.) {
      // Wheels of green drawn on the desert by a well and an arm.
      float wheel = length(f.at), turn = atan(f.at.y, f.at.x);
      if (hash(f.cell + 6.) > .6 && turn > hash(f.cell + 5.) * 5. - 1.5) { slot = int(fract(h + .37) * 5.99); d = uFields[slot]; crop = uCrops[slot]; }
      d *= 1. - .1 * near * step(.5, fract(wheel / 4.));
      if (wheel > 44. || h < .12) { d = u_sand; crop = -1.; }
      g.border = 44. - wheel;
    } else {
      f.at += grit * 1.6;
      g.side = f.at.x < f.at.y; g.border = min(f.at.x, f.at.y);
      float across = f.kind == 2. || hash(f.cell + 4.) < .5 ? f.at.y : f.at.x;
      if (f.kind != 2. && hash(f.cell + 2.) > .3) d *= 1. - .13 * near * step(.5, fract(across / 4.));
      vec4 sow = uSow[int(crop)];
      // Tulips change colour every few rows.
      if (${is('crop', 'tulip')}) d = mix(d, hash(vec2(floor(across / 8.), 90.)) > .45 ? uFields[int(hash(vec2(floor(across / 8.), 91.)) * 5.99)] : d, .85 * near);
      if (f.kind == 2. && hash(f.cell + 40.) < .3) { d = mix(u_lake, uHazeNear, .35); }
      // Earth shows between the rows of whoever comes down to look.
      else if (sow.y > 0. && close > 0.) d = mix(d, u_soil * (.9 + .2 * step(.5, a)), sow.z * close * uGrown * smoothstep(.2, .3, abs(fract(across / sow.y) - .5)) * .9);
      if (${is('crop', 'plough')}) d = mix(d, u_soil, .35 * near);
      // A lane, a hedge, a wall or a path keeps one field from the next.
      float pick1 = g.side ? hash(f.cell + 60.) : hash(vec2(f.cell.y, 70.)), lane = f.kind == 2. ? 0. : f.kind == 1. ? 1. : step(hash(vec2(f.cell.y, 71.)), .2) * (g.side ? 0. : 1.);
      g.edge = lane > .5 ? 4. : pick1 < uEdges.x ? 1. : pick1 < uEdges.x + uEdges.y ? 2. : pick1 < uEdges.x + uEdges.y + uEdges.z ? 3. : 0.;
      float wide = g.edge == 4. ? 3.4 : g.edge == 2. ? 1.3 : 2.; vec3 rim = g.edge == 1. ? u_hedge : g.edge == 2. ? mix(u_rockPale, u_rock, .3) : g.edge == 4. ? mix(u_soil, u_sand, .55) : g.edge == 3. ? mix(u_soil, u_sand, .25) : mix(u_grassDeep, u_hedge, f.kind == 2. ? .5 : .3);
      if (g.edge > 2.5 && close > 0.) rim = mix(rim, mix(rim, u_grassDeep, .55), close * step(abs(g.border - wide * .5), wide * .1)) * (1. - .12 * close * step(abs(abs(g.border - wide * .5) - wide * .24), wide * .09));
      d = mix(d, rim, step(g.border, wide) * .85 * tilled);
    }
    if (tilled > .5) { g.crop = crop; g.field = f; } else g.edge = 0.;
    c = mix(c, d, tilled);
  }
  // What bends shows its pale side where the wind goes over it.
  if (near > 0. && A.r < .5) c *= 1. + (gust(p) - .3) * (${is('g.crop', 'wheat', 'rice')} ? .24 : .13) * near * (1. - smoothstep(.3, .5, B.r));
  if (A.r > .4) c = mix(c, mix(u_woodDeep, mix(u_wood, u_woodDeep, afar * .6), smoothstep(.48, .54, noise(p * (52. / 1024.)) * .55 + noise(p * (11. / 1024.) + 5.) * .45 + grit * .2)), smoothstep(.4, .5, A.r));
  if (A.g > .15) {
    g.lawn = smoothstep(.57, .6, noise(p * (30. / 1024.) + 51.) * .8 + a * .2);
    // Setts underfoot, worn pale here and there.
    vec3 paved = u_town; if (close > 0.) { float row = floor(p.y * .75); paved *= 1. - close * .1 * step(.6, hash(vec2(floor(p.x * .75 + hash(vec2(row, 8.))), row))) - close * .07 * smoothstep(.5, .54, a); }
    vec3 streets = mix(paved, mix(u_grass, u_grassDeep, step(.5, a)), g.lawn * .85 * (1. - afar));
    // From up there a city is its roofs: a warm shape with violet daubs, which wins over its gardens.
    streets = mix(streets, mix(u_town, mix(u_town, vec3(.42, .34, .56), .42), smoothstep(.5, .54, noise(p * (40. / 1024.) + 9.) * .6 + a * .4)), afar);
    c = mix(c, streets, smoothstep(.4 - .2 * afar, .55 - .24 * afar, A.g));
  }

  g.cliff = smoothstep(.30, .34, steep + brush * .22 + smoothstep(230., 460., y) * .12);
  g.cliff *= 1. - smoothstep(.45, .6, A.r) * (1. - smoothstep(.42, .5, steep));
  float stony = max(smoothstep(.45, .6, B.r) * .5, max(smoothstep(.17, .3, steep) * (1. - g.cliff) * (1. - smoothstep(.4, .5, A.r)), smoothstep(.62, .7, noise(p * (14. / 1024.) + 87.)) * .4 * step(A.b + A.g, .3)));
  if (g.cliff > 0.) {
    float strata = noise(vec2(y * .13 + b * 3., b * 4.));
    vec3 rock = mix(u_rock, u_rockPale, smoothstep(.45, .55, strata));
    rock = mix(rock, u_high, smoothstep(170., 330., y + brush * 70.));
    // Rock is cut in planes, each to its own light: great ones to the horizon, small ones at hand.
    vec2 face = vec2((p.x + p.y * .6) * .011 + b * .9, y * .016 + (p.y - p.x) * .004 + b * .5), cut = facet(face); g.cut = cut * .8; rock *= 1. + cut.y * .16;
    if (near > 0.) { cut = facet(face * 4. + a * .35 + 9.) * near; g.cut += cut * .7; rock *= 1. + cut.x * .2; }
    if (close > 0.) { cut = facet(face * 15. + grit * .5 + 31.) * close; g.cut += cut * .5; rock *= 1. + cut.y * .16; }
    // Ledges draw a line at hand.
    if (close > 0.) rock *= 1. - .2 * close * smoothstep(.62, .65, noise(vec2(p.x * .06 + p.y * .05, y * .55 + b * 4.)) + grit * .3);
    g.cut *= g.cliff; c = mix(c, rock, g.cliff);
  }
  g.ice = smoothstep(.42, .5, B.g) * (1. - smoothstep(.36, .44, steep + brush * .3));
  // Over the snowline the ledges hold white and the walls shed it; tongues of it run down the gullies.
  float white = y - uSnowline + brush * 90. + (b - .5) * 110. - steep * 150. + (.82 - sky) * 260.;
  if (white > 0.) g.ice = max(g.ice, smoothstep(0., 14., white) * (1. - smoothstep(.0, .07, steep + brush * .2 - .4 - clamp(white / 1400., 0., .25))));
  c = mix(c, u_snow, g.ice);
  if (close > 0. && stony > .05) { vec2 cob = cobbles(p * .5, stony * .5); vec2 small = cobbles(p * 1.5 + 40., stony * .55); float over = max(cob.x, small.x) * close * (1. - g.ice * .8); c = mix(c, mix(u_rock, u_rockPale, .4) * mix(.78, 1.1, cob.x > 0. ? cob.y : small.y), over * .8); }
  g.sunk = (.9 - sky) * g.cliff;
  // Wind-drawn dunes and drifts, only where nothing else is; the wind's own writing on them at hand.
  float open1 = max(g.ice, smoothstep(.45, .55, B.r) * (1. - g.cliff)), drift = noise(vec2(p.x * (8. / 1024.) + p.y * (3. / 1024.), p.y * (56. / 1024.)));
  c *= 1. - .07 * smoothstep(.52, .56, drift) * open1;
  // Seas of sand: the wind climbs a long slope and drops over an edge like a blade's.
  float erg = smoothstep(.55, .75, B.r) * (1. - g.cliff) * smoothstep(.3, .4, u_sand.r - u_sand.b) * smoothstep(.42, .56, noise(p * (3. / 1024.) + 131.)) * smoothstep(60., 200., g.coast) * smoothstep(.2, .1, steep);
  if (erg > 0.) {
    float wave = (p.x * 13. + p.y * 5.) / 1024. + noise(p * (6. / 1024.) + 7.) * 2.6 + noise(p * (17. / 1024.) + 3.) * .7, f = fract(wave), high = erg * smoothstep(.3, .62, noise(vec2(p.y, p.x) * (13. / 1024.) + 19.) * .8 + b * .2), foot = .68 + .3 * high;
    // The lee is in its own shade: sharp along the crest, which comes and goes, and loose at the foot.
    g.lee = high * step(.68, f) * (1. - smoothstep(foot - .09, foot, f + brush * .1)); g.cut -= vec2(.93, .36) * high * .3 * smoothstep(.0, .5, f) * step(f, .68);
    c = mix(c, u_sand * (1. + .05 * f), erg * .7); c *= 1. + .1 * high * smoothstep(.52, .66, f + brush * .1) * step(f, .68);
  }
  if (close > 0. && open1 > 0.) c *= 1. - .07 * close * open1 * smoothstep(.52, .6, noise(vec2(p.x * .125 + b * 3., p.y * .75 + a * 1.5)));
  g.beach = (1. - smoothstep(4., 6., g.coast + brush * 5.)) * step(y, 9.) * (1. - g.cliff) * (1. - g.ice);
  // Water lies flat: what the survey pours down a slope is wet rock.
  g.lake = smoothstep(.46, .5, A.a + brush * .06) * (1. - smoothstep(.05, .1, steep));
  g.c = c;
  return g;
}`;
