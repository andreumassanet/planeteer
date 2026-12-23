/** Lakes and the rivers the land carries: still water with a pale shelf, the paws of the wind, and the sun's road. */
export const LAKE = /* glsl */ `
uniform vec2 uFocusHigh, uFocusLow;
vec2 lakeCells(float size){ return (uFocusLow + vWorld.xz / uScale) * uInk / size + mod(uFocusHigh * uInk / size, 256.); }
// \`rim\` runs from 0 at the shore to 1 where it is deep.
vec3 lakeOf(vec3 deep, float rim, float open, float r){
  vec3 look = normalize(vWorld - uEye); float slant = pow(1. + look.y, 5.), t = uTime;
  float broad = noise(vInk * (7. / 1024.) + t * .008), fine = noise(vInk * (61. / 1024.) + t * .05);
  // Low light: a lake holds the sky more than its own colour.
  vec3 c = mix(deep * min(uSunTint, vec3(1.)), uHazeNear, smoothstep(1., .75, uSunTint.g) * .4), pale = mix(c, uHazeNear, .5);
  c = mix(mix(c, pale, .55), c, smoothstep(.30, .34, rim + (fine - .5) * .22));
  float deeps = rim * .4 + broad * .55 + (fine - .5) * .16, soft = clamp(fwidth(deeps) * 1.5, .002, .03);
  c = mix(c, c * .86, smoothstep(.71 - soft, .71 + soft, deeps));
  deeps = noise(vInk * vec2(11., 29.) / 1024. + t * vec2(.012, -.01)) + (fine - .5) * .2; soft = clamp(fwidth(deeps) * 1.5, .002, .03);
  c = mix(c, mix(c, pale, .3), smoothstep(.62 - soft, .62 + soft, deeps));
  c = mix(c, uHazeNear, slant * .6);
  // Two sizes of ripple at a time, so that they are as large to the eye far off as at hand.
  float size = log2(max(r, 30.) / 70.), whole = floor(size), part = fract(size), paw = smoothstep(.50, .58, noise(vInk * (13. / 1024.) + vec2(t * -.03, 40.)) + (fine - .5) * .2), dash = 0., spark = 0.;
  vec2 road = normalize(uSun.xz + 1e-4); bool lit = dot(normalize(look.xz + 1e-4), road) > .4;
  for (int k = 0; k < 2; k++) {
    float big = exp2(whole + float(k)), share = smoothstep(.1, .5, k == 0 ? 1. - part : part); vec2 q = lakeCells(big * 2.) - vec2(t * .16 / big, 0.);
    q += (noise(q * .6 + 9.) - .5) * vec2(.5, 1.2);
    dash = max(dash, smoothstep(.64, .68, noise(q * vec2(1.7, .42)) * .8 + noise(q * vec2(3.1, 1.1) + 20.) * .2) * share);
    if (!lit) continue;
    vec2 tilt = vec2(noise(q * 1.9 + t * .6) + noise(q.yx * 2.3 + 60. - t * .5), noise(q * 1.9 + 91. - t * .55) + noise(q.yx * 2.3 + 17. + t * .45)) - 1.;
    spark = max(spark, smoothstep(.976, .982, dot(reflect(look, normalize(vec3(tilt.x * .24, 1., tilt.y * .24))), uSun)) * share);
  }
  c = mix(c, pale, dash * mix(.3, .8, paw) * (1. - smoothstep(3000., 6000., r)));
  c = mix(shadeOf(c) * 1.1, c, mix(open, 1., .4));
  return mix(c, mix(vec3(1.), uSunTint, .8), spark * open * smoothstep(-.02, .08, uSun.y) * .9);
}
`;
