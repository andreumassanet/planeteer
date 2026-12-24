import { FRAGMENT, VERTEX } from '../render/glsl.ts';

/** `iTurn`: the angle, how tall it stands, a seed, how far it has grown. */
export const CLOUD_VERTEX = /* glsl */ `
  attribute vec4 iPlace, iTurn, facing, broad;
  varying vec3 vBroad, vOwn; varying vec4 vHas; ${VERTEX}
  void main(){
    // It swells and sinks as slowly as a breath.
    vec3 q = position + broad.xyz * .035 * sin(dot(position, vec3(4.1, 2.3, 3.3)) + uTime * .07 + iTurn.z) * smoothstep(0., .15, position.y);
    float c = cos(iTurn.x), s = sin(iTurn.x); mat3 turn = mat3(c, 0., s, 0., 1., 0., -s, 0., c);
    vNormalW = turn * facing.xyz; vBroad = turn * broad.xyz; vOwn = q * iPlace.w + iTurn.z * 40.;
    vHas = vec4(facing.w, broad.w, iTurn.w, iPlace.w);
    gl_Position = place(turn * (q * vec3(1., iTurn.y, 1.)) * iPlace.w + iPlace.xyz);
  }`;

/** Three flat tones, the shade violet, the seams brushed; a torn outline, and one that burns against the sun. */
export const CLOUD_FRAGMENT = /* glsl */ `
  ${FRAGMENT}
  uniform vec3 uLight, uMiddle, uShade, uStreak, uDisc, uDiscAt; uniform float uDusk; uniform vec4 uFlash; varying vec3 vBroad, vOwn; varying vec4 vHas;
  void main(){
    vec3 n = normalize(vNormalW), b = normalize(vBroad), ray = vWorld - uEye; float r = length(ray); ray /= r;
    vec3 own = vOwn / vHas.w;
    float big = noise(own.xz * 4.3 + own.y * 3.7) - .5, close = 1. - smoothstep(500., 1600., r), fine = (noise(vOwn.xy * .09 + vOwn.z * .07) - .5) * close;
    float brush = big * .5 + fine * .5, face = -dot(n, ray), body = -dot(b, ray);
    // The rim frays, where the whole cloud turns away and not where one head hides another.
    float fray = (noise(own.xy * 13. + own.zx * 11.) * .6 + (fine + .5 * close) * .4) * (1. - smoothstep(.1, .4, body));
    if (face < fray * .42 - .1 || (fray + brush * .4) * .9 + .1 > vHas.z * 4.) discard;
    if (r < 60. && noise(vOwn.xz * .21 + vOwn.y * .17) > smoothstep(8., 60., r) * 1.1) discard;

    vec3 sun = normalize(uSun + vec3(0., mix(.32, -.16, uDusk), 0.));
    float hollow = vHas.x, light = dot(n, sun) * .5 + dot(b, sun) * .62 - (hollow - .42) * .9 + (vHas.y - .4) * .22 + brush * .34;
    // Against the sun the light creeps round the rim and burns there.
    float burn = smoothstep(.5, .97, dot(ray, uDiscAt)) * (1. - uNight * .4), rim = burn * (1. - smoothstep(.12, .5, face + brush * .3)) * smoothstep(-.9, -.2, n.y);
    light += rim * .55;
    vec3 c = mix(uShade, uMiddle, smoothstep(.02, .09, light));
    // In full light each head still turns: its far side and the hollows keep a breath of the middle tone.
    float turned = 1. - smoothstep(.42, .48, dot(n, sun) * .62 - (hollow - .42) * .9 + brush * .4);
    c = mix(c, mix(uLight, uMiddle, .5 * turned), smoothstep(.40, .47, light));
    // In the shade the sky still models the heads, half a tone up.
    float sky = n.y * .55 + b.y * .25 - (hollow - .42) * .8 + brush * .55;
    c = mix(c, mix(uShade, uMiddle, .34), smoothstep(.16, .23, sky) * (1. - smoothstep(.0, .08, light)));
    // Deep under the base the violet is deeper; a low sun strokes it from below.
    float under = smoothstep(.1, -.55, b.y + brush * .4);
    c = mix(c, uShade * mix(.9, .82, uDusk), under * (1. - smoothstep(.0, .2, light)) * .8);
    float toSun = pow(max(dot(normalize(ray.xz), normalize(uDiscAt.xz + 1e-4)), 0.), 2.);
    c = mix(c, mix(uStreak, uMiddle, .4), under * uDusk * .5 * smoothstep(-.02, .1, noise(own.xz * 7. + 9.) * .7 + fine * .2 - .32) * (.35 + .65 * toSun));
    c = mix(c, mix(uLight, uDisc, .7), smoothstep(.55, .66, rim));
    // Lit from within, the hollows glow before the heads do.
    vec3 from = vWorld - uFlash.xyz; float spark = uFlash.w * exp(-dot(from, from) / (vHas.w * vHas.w * .5)) * (.6 + hollow * .5 + brush * .4);
    c = mix(c, mix(uLight, uDisc, .7), smoothstep(.08, .16, spark) * .3 + smoothstep(.34, .42, spark) * .4);
    gl_FragColor = vec4(haze(c, vWorld), 1.);
  }`;
