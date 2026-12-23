import { BufferGeometry, Color, Float32BufferAttribute, Mesh, ShaderMaterial } from 'three';
import type { LandPaint, LightPaint } from '../moods/mood.ts';
import { colours } from '../render/colours.ts';
import { FRAGMENT, LAYERS_GLSL, NOISE, shared, VERTEX } from '../render/glsl.ts';
import { SWELL } from './swell.ts';

const RINGS = 116, SPOKES = 150, REACH = 26000;

export interface Sea {
  mesh: Mesh;
  use(light: LightPaint, land: LandPaint): void;
  /** `off` units from the focus to the shore: whichever is seen more, land or water, is painted first and hides the other. */
  update(off: number): void;
}

/** Rings close together under the eye, where the swell lifts them, and wide apart at the horizon. */
function disc(): BufferGeometry {
  const geometry = new BufferGeometry(), points: number[] = [], index: number[] = [], near = 82, grow = Math.log(REACH / near + 1) / RINGS;
  for (let r = 0; r <= RINGS; r++) for (let s = 0; s < SPOKES; s++) {
    const a = ((s + (r % 2) / 2) / SPOKES) * Math.PI * 2, d = near * (Math.exp(grow * r) - 1);
    points.push(Math.cos(a) * d, 0, Math.sin(a) * d);
    if (r === RINGS) continue;
    const p = r * SPOKES + s, q = r * SPOKES + ((s + 1) % SPOKES);
    if (r % 2) index.push(p, q, q + SPOKES, p, q + SPOKES, p + SPOKES); else index.push(p, q, p + SPOKES, q, q + SPOKES, p + SPOKES);
  }
  geometry.setIndex(index);
  geometry.setAttribute('position', new Float32BufferAttribute(points, 3));
  return geometry;
}

const VERTEX_SEA = /* glsl */ `
  ${VERTEX} ${NOISE} ${LAYERS_GLSL} ${SWELL}
  varying vec3 vSwell; varying vec2 vNear, vSea;
  void main(){
    vec3 w = position + vec3(uEye.x, 0., uEye.z); vec2 rel = uFocusLow + w.xz / uScale, map = uFocusHigh + rel;
    Spot s = spotAt(map); float r = length(position.xz), off = -coastOf(s, map, uScale);
    vSea = vec2(off, max(-textureLod(uHeights, layerUv(map, max(int(s.fine.z), 2)), 0.).r - .5, 0.) * 4.2);
    vSwell = swellOf(map * uInk, calmOf(off), r); w.y = vSwell.x;
    // Beside the land the water stands a little higher, so that the drawn shore and not the survey's steps cut it.
    w.y += (.62 + r * .0012) * (1. - smoothstep(3., 26., off)) * (1. - smoothstep(900., 1700., r));
    vNormalW = vec3(0, 1, 0); vNear = rel * uInk;
    gl_Position = place(w);
  }`;

const FRAGMENT_SEA = /* glsl */ `
  ${FRAGMENT}
  uniform vec3 uDeep, uMiddle, uShallow, uShore, uFoam, uGlint, uSand, uSky, uCloud; uniform vec2 uFocusHigh;
  varying vec3 vSwell; varying vec2 vNear, vSea;
  // A pattern finer than the chart's floats can tell: cells of a power of two of units, counted from a corner close by.
  vec2 cells(float size){ return vNear / size + mod(uFocusHigh * uInk / size, 256.); }
  // A brushed edge that is as sharp at hand as far off.
  float over(float edge, float x){ float w = clamp(fwidth(x) * 1.2, .002, .03); return smoothstep(edge - w, edge + w, x); }
  // The little waves tilt the water this way and that; where one of them shows the sun, it flashes.
  float flash(float size, vec3 look, float rough){
    // They lie across the sun's road.
    vec2 q = cells(size), road = normalize(uSun.xz + 1e-4), t = uTime * vec2(.35, .9); q = vec2(dot(q, vec2(-road.y, road.x)) * .4, dot(q, road)); q += (vec2(noise(q * .7 + 17.), noise(q * .7 + 71.)) - .5) * 1.7;
    vec2 tilt = vec2(noise(q + t) + noise(mat2(1.2, .9, -.9, 1.2) * q - t.yx), noise(q + 91. - t) + noise(mat2(1.2, -.9, .9, 1.2) * q + 47. + t.yx)) - 1.;
    vec3 up = normalize(vec3(-vSwell.y * 1.5 + tilt.x * rough, 1., -vSwell.z * 1.5 + tilt.y * rough));
    return dot(reflect(look, up), uSun);
  }
  void main(){
    vec2 p = vInk; float r = distance(uEye, vWorld);
    // Far from every shore what the points of the sea know is enough.
    bool wide = vSea.x > 420. + r * .09; Spot s; float off = vSea.x, open = 1.;
    if (!wide) { s = spotAt(vMap); off = -coastOf(s, vMap, uScale); open = spotOf(uBaked, s).b; }
    float raw = off, close = 1. - smoothstep(900., 1700., r);
    if (off < -16.) discard;
    vec2 away = vec2(0.); float bare = 0., channel = 0.;
    if (off < 130. && r < 5200.) {
      // The shore's own direction, and the shore without the steps of the survey.
      float t = uLayer[int(s.fine.z)].z * exp2(3. + s.fine.z);
      vec4 round = vec4(shoreOf(s.fine + vec3(t, 0, 0), uScale), shoreOf(s.fine - vec3(t, 0, 0), uScale), shoreOf(s.fine + vec3(0, t, 0), uScale), shoreOf(s.fine - vec3(0, t, 0), uScale));
      if (off < 40.) off = mix(off, mix(off, -dot(round, vec4(.25)), .85), close);
      away = normalize(vec2(round.y - round.x, round.w - round.z) + 1e-5);
      // Open water in front makes surf; a channel, a harbour or a lagoon does not.
      vec2 step1 = away / uScale; int fine = max(int(s.fine.z), 1);
      float front = -shoreOf(layerUv(vMap + step1 * 120., fine), uScale), sea = -shoreOf(layerUv(vMap + step1 * 330., max(fine, 2)), uScale), ocean = -shoreOf(layerUv(vMap + step1 * 900., max(fine, 3)), uScale);
      channel = 1. - smoothstep(34., 80., front);
      bare = smoothstep(80., 118., front) * smoothstep(90., 250., sea) * mix(.12, 1., smoothstep(280., 640., ocean));
    }
    float town = off < 14. ? smoothstep(.15, .4, textureLod(uCoverA, s.fine - vec3(away, 0.) * 10. * uLayer[int(s.fine.z)].z, 0.).g) : 0.;
    float broad = noise(p * (13. / 1024.)), fine = noise(p * (61. / 1024.) + uTime * .05), frayed = noise(p * (173. / 1024.));
    // Coves and tongues of sand that no survey has.
    float edge = off + ((noise(p * (31. / 1024.)) - .5) * 7. + (frayed - .5) * 2.2) * close * (1. - town * .8) * (1. - smoothstep(12., 40., off));

    // An islet the smoothing would drown keeps its heart dry.
    edge = min(edge, raw + 3.5);

    // One wave after another: when its foot reaches the beach, the water runs up and slides back.
    float beat = uTime * .135 + broad * 1.6 + noise(p * (5. / 1024.)) * 3., f = fract(beat);
    float rush = smoothstep(0., .26, f) * (1. - smoothstep(.34, .98, f)), most = (1.6 + 5.4 * bare) * close * (1. - town), run = most * (.18 + .82 * rush);
    float wet = edge + run;
    if (edge + most < 0.) discard;
    vec3 c;
    open *= r < 900. ? castShade(vWorld) : cloudShade(vWorld);
    if (wet < 0.) {
      // Sand the last wave has left dark, with some of the sky still on it.
      c = mix(uSand * vec3(.74, .70, .74), uSky, .34 * smoothstep(-most * .75, 0., wet) * (1. - uNight * .6));
      c = c * mix(uShadeTint, uSunTint, .3 + .55 * open);
      gl_FragColor = vec4(haze(c, vWorld), 1.); return;
    }
    vec3 look = normalize(vWorld - uEye); float slant = pow(1. + look.y, 5.);

    // The water by its depth: the way to the shore, and the banks and shelves of the sea bed.
    float bed = wide ? vSea.y : max(-textureLod(uHeights, layerUv(vMap, max(int(s.fine.z), 2)), 0.).r - .5, 0.) * 4.2, narrow = channel * 30. * smoothstep(0., 7., off);
    float d = off + (broad - .5) * min(off * .9 + 3., 70.) + (fine - .5) * min(off * .35, 10.) + narrow;
    d = mix(d, min(d, 34. + bed * 7. + (broad - .5) * 60. + (fine - .5) * 14.), smoothstep(60., 160., off) * (1. - smoothstep(24., 40., bed)));
    c = mix(mix(uShore, uShallow, .3), mix(uShore, uShallow, .8), smoothstep(5., 7.5, d));
    c = mix(c, uShallow, smoothstep(13., 17., d));
    c = mix(c, mix(uShallow, uMiddle, .5), smoothstep(42., 50., d));
    c = mix(c, uMiddle, smoothstep(95., 108., d));
    c = mix(c, mix(uMiddle, uDeep, .5), smoothstep(190., 212., d));
    c = mix(c, uDeep, smoothstep(330., 372., d + (broad - .5) * 90.));
    if (d > 12. && d < 140.) {
      float weed = smoothstep(.56, .6, fbm(p * (31. / 1024.) + 9.)) * smoothstep(14., 24., d) * (1. - smoothstep(90., 130., d));
      c = mix(c, uMiddle * .72, weed * .5 * (1. - channel));
      // The sun draws a net on a pale bed.
      float net = noise(cells(2.) * .75 + uTime * vec2(.22, .1)) + noise(cells(4.) + 31. - uTime * vec2(.09, .16)) - 1.;
      c = mix(c, mix(uShore, vec3(1.), .25), (1. - smoothstep(.025, .06, abs(net))) * .34 * (1. - smoothstep(18., 60., d)) * smoothstep(3., 9., d) * (1. - smoothstep(110., 300., r)) * (1. - channel) * open * (1. - uNight * .8));
    }

    // Swell: the side turned from the sun is one tone down, the shoulder one up.
    float calm = smoothstep(60., 340., off);
    float face = dot(vSwell.yz, normalize(uSun.xz + 1e-4)) * 26. + (fine - .5) * .5 + (frayed - .5) * .2;
    float roll = noise(vec2(p.x * (5. / 1024.) + p.y * (3. / 1024.), p.y * (17. / 1024.) - p.x * (6. / 1024.) - uTime * .02)) * .6 + noise(vec2(p.x * (11. / 1024.) - p.y * (4. / 1024.), p.y * (41. / 1024.) + uTime * .03)) * .4;
    float far = smoothstep(120., 520., r);
    if (r < 160.) face += (noise(cells(1.) * .8) - .5) * .16 * (1. - smoothstep(60., 160., r)); 
    c = mix(c, c * .83, max(over(.19, face) * (1. - far), over(.545, roll) * far * calm));
    c = mix(c, mix(c, uShallow, .34), max(over(.23, -face) * (1. - far), over(.615, 1. - roll) * far * calm * .8));
    // What the water holds of the sky: a pale sheet at a slant, and the clouds in long broken shapes.
    float heap = noise(vec2(p.x * (3. / 1024.) - uTime * .006, p.y * (7. / 1024.))) * .7 + fine * .1 + frayed * .03 + noise(vec2(p.x * (9. / 1024.), p.y * (71. / 1024.) + uTime * .05)) * .22;
    c = mix(c, uSky, slant * .5);
    c = mix(c, mix(c, mix(uCloud, uSky, .5), .55), over(.617, heap) * smoothstep(.02, .4, slant) * smoothstep(30., 200., off + channel * 200.));
    c = mix(shadeOf(c) * 1.15, c, mix(open, 1., .42));

    if (channel > .02) {
      // A river draws its current along the banks.
      vec2 way = vec2(-away.y, away.x); way *= sign(way.x * .8 + way.y * .6 + 1e-4);
      float thread = 0.; for (int k = 0; k < 4; k++) thread += noise((p - way * (float(k) * 7. + uTime * 3.)) * (150. / 1024.));
      c = mix(c, mix(c, uSky, .4), smoothstep(2.32, 2.4, thread) * channel * smoothstep(3., 8., off) * (1. - smoothstep(700., 1500., r)));
    }

    // Surf: a line that rises out of the swell, whitens, rolls in and leaves lace behind.
    float white = 0.;
    if (bare > .01 && off < 90.) {
      float along = off / 27. + beat, id = floor(along), w = 1. - fract(along), thin = max(r * .0022, 0.);
      float piece = noise(p * (15. / 1024.) + id * 17.), breaks = smoothstep(56. + piece * 24., 30. + piece * 24., off), rises = smoothstep(88., 60., off);
      c = mix(c, c * .78, smoothstep(.72, .80, 1. - w) * rises * bare);
      c = mix(c, mix(c, uShore, .55), (1. - smoothstep(.10 + thin * .04, .16 + thin * .04, w)) * rises * bare);
      float crest = 1. - smoothstep(.09, .13, w * (1.4 - breaks * .5) + (frayed - .5) * .1 - thin * .03 + (1. - breaks) * .12);
      float lace = smoothstep(.0, .05, noise(cells(2.) * .7 + uTime * .06) * .55 + noise(cells(8.) * .9) * .45 - .47 - w * .32 + breaks * .06) * (1. - smoothstep(.4, .75, w));
      white = max(crest * smoothstep(.2, .45, piece + breaks * .4), lace * breaks) * bare * smoothstep(-1., 3., wet);
    }
    // The hem of the water, white and torn.
    float hem = max(.55, r * .0021) * (1. + bare * 1.3 + rush * bare), torn = (noise(cells(1.) * .8) - .5) * .9 + (fine - .5) * 1.4;
    white = max(white, 1. - smoothstep(hem, hem + max(.35, r * .0012), wet + torn * hem));
    white = max(white, bare * (1. - smoothstep(.0, .05, noise(cells(2.) * .9 + 5.) * .6 + noise(cells(4.) + 50.) * .4 - .40 + wet * .035)) * (.4 + .6 * (1. - f)));
    c = mix(c, uFoam, white * mix(.9, .62, smoothstep(2500., 5200., r)) * mix(.8, 1., open));

    // White horses where the wind has room, as many far out as near by.
    if (calm > .05) {
      float size = log2(max(r, 26.) / 90.), whole = floor(size), wind = noise(p * (3. / 1024.) + vec2(uTime * -.01, 4.)) * .7 + broad * .3, horses = 0.;
      for (int k = 0; k < 2; k++) {
        float big = exp2(whole + float(k)), share = smoothstep(.3, .7, k == 0 ? 1. - fract(size) : fract(size));
        if (share <= 0.) continue;
        // A crest breaks for a moment, runs before the wind and is gone.
        vec2 q = cells(big * 2.) - vec2(uTime * .22 / big, 0.); q += (noise(q * .9 + 9.) - .5) * vec2(2.2, .4);
        float body = noise(q * vec2(1.5, .42)) + (wind - .52) * .75 + vSwell.x * .2;
        if (body < .52) continue;
        horses = max(horses, smoothstep(.93, .96, body + (noise(q * vec2(.31, .17) + vec2(uTime * .09, 60.)) - .5) * .55 - (noise(cells(big * .5)) - .5) * .3) * share);
      }
      c = mix(c, uFoam, horses * calm * .72 * (1. - smoothstep(4200., 8000., r)) * mix(.75, 1., open));
    }

    // The sun's road: flashes the size of what the eye can tell at every distance.
    vec2 flat_ = normalize(look.xz + 1e-4), road = normalize(uSun.xz + 1e-4);
    if (dot(reflect(look, vec3(0., 1., 0.)), uSun) > .6 && dot(flat_, road) > .3) {
      float size = log2(max(r * .009, .25)), whole = floor(size), rough = mix(.17, .3, calm);
      float level = mix(flash(exp2(whole), look, rough), flash(exp2(whole + 1.), look, rough), smoothstep(.3, .7, fract(size)));
      float sheen = dot(reflect(look, normalize(vec3(-vSwell.y, 1., -vSwell.z) + vec3(road.x, 0., road.y) * .09)), uSun) + (fine - .5) * .05 + (frayed - .5) * .03;
      float held = open * smoothstep(-2., 6., off) * smoothstep(-.02, .08, uSun.y);
      c = mix(c, uGlint, over(.96, sheen) * .22 * held);
      c = mix(c, uGlint, smoothstep(.978, .984, level) * held);
    }
    c = haze(c, vWorld);
    gl_FragColor = vec4(c, 1.);
  }`;

export function createSea(): Sea {
  const paint = colours({ uDeep: '#000', uMiddle: '#000', uShallow: '#000', uShore: '#000', uFoam: '#000', uGlint: '#000', uSand: '#000', uSky: '#000', uCloud: '#000' });
  const mesh = new Mesh(disc(), new ShaderMaterial({ uniforms: { ...shared, ...paint }, vertexShader: VERTEX_SEA, fragmentShader: FRAGMENT_SEA }));
  mesh.frustumCulled = false;
  const set = (k: string, c: Color): void => void paint[k]!.value.copy(c);
  return {
    mesh,
    use({ sea, sky, cloud }, land) {
      set('uDeep', sea.deep); set('uMiddle', sea.middle); set('uShallow', sea.shallow); set('uShore', sea.shore); set('uFoam', sea.foam); set('uGlint', sea.glint);
      set('uSand', land.sand); set('uSky', sky.middle); set('uCloud', cloud.light);
    },
    update(off) { mesh.renderOrder = off > -40 ? -1 : 0; },
  };
}
