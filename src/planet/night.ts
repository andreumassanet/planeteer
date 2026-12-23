/** Where a line of sight meets a deck of cloud `high` units over the sea; the decks lie flatter than the planet, so that they run far. */
export const SKY_WAY = /* glsl */ `
vec2 onDeck(vec3 way, float high){ const float R = 300000.; return way.xz * R * (sqrt(way.y * way.y + 2. * (high - uEye.y) / R) - way.y); }
`;

/** What the night sky adds: stars, the Milky Way, the northern lights, and the moon's face. Painted, so all in flat steps. */
export const NIGHT = /* glsl */ `
vec3 moon(vec3 v, vec3 side, vec3 over, float size){
  vec2 q = vec2(dot(v, side), dot(v, over)) / size; q += (vec2(noise(q * 3.), noise(q * 3. + 9.)) - .5) * .26;
  float seas = max(max(.36 - length(q - vec2(.30, .34)), .24 - length(q + vec2(.16, -.46))), max(max(.34 - length(q - vec2(-.46, .06)), .19 - length(q - vec2(.56, -.04))), max(.17 - length(q + vec2(.20, .42)), .07 - length(q - vec2(.16, -.62)))));
  return mix(uDisc, mix(uDisc, uMid, .30), smoothstep(.0, .05, seas));
}
vec2 stars(vec3 v, float count, float share){
  vec3 w = v / max(abs(v.x), max(abs(v.y), abs(v.z))); vec2 g = (abs(v.y) > .7 ? w.xz : abs(v.x) > abs(v.z) ? w.yz + 3. : w.xy + 7.) * count;
  vec2 cell = floor(g); float seed = hash(cell), size = .06 + .17 * pow(hash(cell + 77.), 7.);
  vec2 off = fract(g) - .5 - (vec2(hash(cell + 13.), hash(cell + 29.)) - .5) * .6;
  return vec2(step(1. - share, seed) * (1. - smoothstep(size * .6, size, length(off))) * (.6 + .4 * sin(uTime * (.6 + seed) + seed * 40.)), size);
}
vec3 night(vec3 c, vec3 v, float halo, vec2 round){
  float dark = uNight * smoothstep(.02, .22, v.y);
  // The Milky Way: a broad torn band over the sky, three tones deep, with its dark rift.
  const vec3 pole = vec3(.46, .30, -.836), along = vec3(.876, -.30, .374);
  float d = dot(v, pole), a = atan(dot(v, along), dot(v, cross(pole, along)));
  vec2 way = vec2(a / 6.283185, d * .42 + .2); float cloud = textureLod(uSheet, way, 0.).b, dust = textureLod(uSheet, way.yx * vec2(2., 3.) + .4, 0.).b, fray = noise(vec2(a * 9., d * 22.) + 60.);
  float milk = smoothstep(.44, .0, abs(d + (cloud - .5) * .22)) * .66 + cloud * .26 + dust * .22 + (fray - .5) * .10;
  float rift = smoothstep(.07, .035, abs(d - .02 + (dust - .5) * .30 + (cloud - .5) * .16)) * smoothstep(.40, .54, cloud + (fray - .5) * .2);
  float steps = smoothstep(.55, .57, milk) * .28 + smoothstep(.68, .70, milk) * .24 + smoothstep(.80, .82, milk) * .24 + smoothstep(.92, .94, milk) * .24;
  float moonless = smoothstep(.25, .9, halo);
  c = mix(c, mix(mix(uStreak, uMid, .3), mix(uDisc, vec3(1., .72, .74), .45), steps * .8), steps * (1. - rift * .9) * dark * .68 * (.35 + .65 * moonless));
  vec2 big = stars(v, 44., .36), mid = stars(v.zxy * vec3(1, 1, -1), 70., .26 + .3 * steps), small = stars(v.yzx * vec3(1, -1, 1), 110., .30 + .5 * steps);
  c = mix(c, uDisc, max(max(big.x, mid.x * .8), small.x * .6) * dark * smoothstep(.1, .3, halo));

  // Curtains of light: three folds hang from high up, sharp at the hem, fading into the dark.
  if (uLights > .02) {
    vec2 way = normalize(v.xz + 1e-5); float rise = asin(clamp(v.y, -1., 1.));
    for (int i = 0; i < 3; i++) {
      float f = float(i), t = uTime * (.010 + f * .004);
      float wave = noise(way * (1.5 + f * .7) + vec2(t, f * 17.)) * .7 + noise(way * (5. + f * 2.) + vec2(f * 9., -t * 2.)) * .3;
      float hem = .11 + f * .12 + (wave - .5) * .36, tall = .20 + .34 * noise(way * 3. + f * 31. + t);
      float comb = noise(way * 9. + vec2(wave * 5., t * 5. + f * 7.)) * .35 + noise(way * 46. + wave * 14. - t * 9.) * .35 + noise(way * 120. + wave * 9.) * .3;
      float up = (rise - hem) / (tall * (.93 + .14 * comb)), lit = smoothstep(0., .09, up) * pow(1. - clamp(up, 0., 1.), 1.9) * (.6 + 1.1 * comb) * smoothstep(.42, .64, noise(way * 1.7 + f * 23. - t * 1.7));
      float tone = lit * .5 + smoothstep(.20, .28, lit) * .16 + smoothstep(.48, .56, lit) * .22 + smoothstep(.8, .88, lit) * .2;
      vec3 green = mix(uStreak, vec3(.56, 1., .70), .88), violet = mix(uStreak, vec3(.78, .40, .92), .85);
      c = mix(c, mix(green, violet, smoothstep(.25, .75, up)), min(tone * 1.25, 1.) * (.16 + .84 * smoothstep(.30, .66, comb)) * uLights * dark * (1. - f * .14));
    }
  }
  return c;
}
`;
