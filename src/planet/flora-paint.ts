/** How a tree is read out of the texture, set on the ground and painted. */
import { FRAGMENT } from '../render/glsl.ts';
import { GUST } from './ground.ts';
import { FRESH, LEAVING, WOODED } from './planting.ts';

export const REACH = 4300, NEAR = 195, MIDDLE = 660;
/** Trees are thinned by rank with distance, and the rest grow: none is left at 1.15 times this. */
export const THIN = REACH / 1.15;
/** The texture, four numbers a tree, and the units its heights span. */
export const WIDE = 512, ROWS = 2048, HIGH = 2048;

export const PLACE = /* glsl */ `
precision highp usampler2D;
uniform usampler2D uPlants; uniform float uSide; uniform vec2 uBand;
attribute vec4 iPack; attribute float leaf, lane;
varying float vLeaf, vUp, vTone, vSnow, vFar, vWood; uniform sampler2D uGrain;
float noise(vec2 p){ vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return textureLod(uGrain, (i + f + .5) / 256., 0.).r; }
${GUST}
void main(){
  int at = int(iPack.z + lane);
  uvec4 t = texelFetch(uPlants, ivec2(at % ${WIDE}, at / ${WIDE}), 0);
  // A root at the level of the sea has the sea over it.
  float size = (t.g & 65535u) < 6u ? 0. : float((t.g >> 16) & 255u) * .125;
  // Squares of another size stand among these while a side gives way to the next.
  float side = iPack.w < 1.5 ? uSide : iPack.w < 3.5 ? uSide * 2. : uSide * .5, age = mod(iPack.w, 2.);
  vec3 root = vec3(iPack.x + float(t.r & 65535u) / 65535. * side, float(t.g & 65535u) / 65535. * ${HIGH.toFixed(1)}, iPack.y + float(t.r >> 16) / 65535. * side);
  float turn = float(t.g >> 24), rank = float((t.b >> 8) & 255u) / 256.; uint flags = t.b >> 24;
  // Far off the land is drawn between points ever farther apart, and what stands on it goes down with it.
  float spread = max(abs(root.x), abs(root.z)) / uScale / 8., under = 0.;
  for (int k = 0; k < 4 && spread > 83.; k++, spread *= .5) { float drop = float((t.a >> (8 * k)) & 255u) * .5 - 64.; under = mix(under, drop, smoothstep(83., 95., spread)); }
  root.y += under;
  float r = distance(uEye, root), edge = r * (.93 + .14 * fract(turn * .37));
  float keep = clamp(1.15 - r / ${THIN.toFixed(1)}, 0., 1.); keep *= keep;
  float grow = smoothstep(0., .14, keep - rank) * (1. + .75 * (1. - keep)), born = smoothstep(rank * .6, rank * .6 + .4, age);
  if ((flags & ${FRESH}u) > 0u) grow *= born;
  if ((flags & ${LEAVING}u) > 0u) grow *= 1. - born;
  // A crown never closes over the lens.
  if (uCasting < .5) grow *= smoothstep(3., 17., distance(uEye, root + vec3(0., size * .75, 0.)) - size * .5);
  if (size * grow < .05 || edge < uBand.x * (1. - uCasting) || edge >= uBand.y) { gl_Position = vec4(2., 2., 2., 1.); return; }
  float a = turn / 255. * 6.28319, c = cos(a), s = sin(a);
  mat3 m = mat3(c, 0., -s, 0., 1., 0., s, 0., c);
  vNormalW = m * normal; vLeaf = min(leaf, 1.); vUp = leaf - 1.; vTone = float(t.b & 255u) / 255.; vSnow = float((t.b >> 16) & 255u) / 255.;
  vFar = smoothstep(1100., ${(REACH * 0.8).toFixed(1)}, r); vWood = float(flags & ${WOODED}u);
  vec3 p = m * position; p.y *= .86 + .28 * fract(turn * .618);
  float blow = gust((uFocusHigh + uFocusLow + root.xz / uScale) * uInk), up = max(position.y, 0.);
  p.xz += vec2(.95, .32) * (blow * .05 + .016 * sin(uTime * 1.3 + turn) + .01 * sin(uTime * .47 + turn * .1)) * up * up / (.5 + up);
  // At hand the leaves are never still.
  if (r < 200.) p += sin(uTime * (2.6 + 2. * blow) + position.yzx * vec3(11., 7., 13.) + turn) * (.008 + .016 * blow) * step(.5, leaf) * smoothstep(200., 120., r);
  // Out there a wood sinks into its ground.
  p.y *= 1. - .45 * vFar;
  root.y += min(r * .0006, 6.) - .4;
  gl_Position = place(p * size * grow + root);
}`;

/** Far crowns take the light of the ground they stand on, and its colour, until nothing tells them apart. */
export const paintOf = (far: boolean): string => /* glsl */ `
${FRAGMENT}
varying float vLeaf, vUp, vTone, vSnow, vFar, vWood;
uniform vec3 uLeaf[3], uBark, uWood, uWoodDeep, uSnow; uniform float uLocal, uWhite;
void main(){
  if (uCasting > .5) { gl_FragColor = vec4(1.); return; }
  vec3 n = normalize(vNormalW);
  float brush = noise(vInk * .5 + vWorld.y * .4) - .5;
  vec3 own = vTone < .5 ? mix(uLeaf[0], uLeaf[1], vTone * 2.) : mix(uLeaf[1], uLeaf[2], vTone * 2. - 1.);
  own = mix(own, mix(uWoodDeep, uWood, vTone * 1.5), uLocal);
  vec3 c = mix(uBark, own, step(.5, vLeaf));
  c = mix(c, uSnow, step(.5, vLeaf) * max(vSnow, uWhite) * smoothstep(.1, .4, n.y + brush * .5));
  n = normalize(n + vec3(0., .25, 0.));
  // The foot of a crown is in the shade of its neighbours.
  float wobble = brush * .35 - (1. - smoothstep(0., .55, vUp)) * .34 * vLeaf + (vTone - .56) * .42 * vLeaf;
  ${far ? /* glsl */ `
  vec4 baked = uPlanet < .5 ? vec4(0., 0., 1., 1.) : spotOf(uBaked, spotAt(vMap));
  vec3 g = vec3(baked.r, sqrt(max(1. - dot(baked.rg, baked.rg), .02)), baked.g);
  float brushed = noise(vInk * (112. / 1024.)) * .6 + noise(vInk * (24. / 1024.)) * .4 - .5, sink = vFar * vWood;
  c = mix(c, mix(uWoodDeep, uWood, smoothstep(.48, .54, noise(vInk * (52. / 1024.)))), sink);
  n = normalize(mix(n, g, sink)); wobble = mix(wobble, brushed * .22, sink);
  vec3 lit = paint(c, n, baked.b, wobble) * mix(1., mix(.82, 1., smoothstep(.55, .85, baked.a + brushed * .1)), sink);`
  : /* glsl */ `
  float open = landShade(vMap) * mix(castShade(vWorld + n * 1.4 + uSun * 1.2), 1., .25);
  vec3 lit = paint(c, n, open, wobble), look = normalize(vWorld - uEye);
  // Against a low sun the light comes through the leaves.
  float through = pow(max(dot(look, uSun), 0.), 5.) * (1. - abs(dot(n, look))) * vLeaf * (.35 + .65 * open) * smoothstep(.6, .2, uSun.y) * (1. - uNight);
  lit += (own * .5 + .12) * uSunTint * uSunTint * through * 1.1;`}
  gl_FragColor = vec4(haze(lit, vWorld), 1.);
}`;
