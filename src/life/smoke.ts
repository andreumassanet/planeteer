/** What hangs in the air behind things: the plumes of funnels, the breath of whales, and the long strokes of the airliners. */
import { DoubleSide, ShaderMaterial } from 'three';
import { FRAGMENT, shared, VERTEX } from '../render/glsl.ts';
import { Rows } from './water.ts';

/** A plume from a funnel under way: `x, y, z, radius` of the funnel · `yaw, speed, bend of the way, shown` · `seed, -, -, -`. */
export const createPlumes = (): Rows => new Rows(4, 26, 60, ['iPlace', 'iWay', 'iMore'], new ShaderMaterial({
  uniforms: { ...shared }, transparent: true, depthWrite: false, side: DoubleSide,
  vertexShader: /* glsl */ `
    ${VERTEX} attribute vec4 iPlace, iWay, iMore; varying vec4 vRun; varying vec2 vOld;
    // Where the smoke of a while ago hangs now: it rises, slows and goes with the wind.
    vec3 way(float age, float last){
      float t = age / last, back = iWay.y * age, s = sin(iWay.x), k = cos(iWay.x); vec2 q = vec2(-iWay.z * back * back * .5, back);
      return iPlace.xyz + vec3(q.x * k + q.y * s + age * .9, iPlace.w * (.3 + (1. - (1. - t) * (1. - t)) * 8. + sin(age * .8 - uTime * .5 + iMore.x) * t * 1.2), -q.x * s + q.y * k);
    }
    void main(){
      float last = 11. + iPlace.w * 3., age = position.y * last; vec3 w = way(age, last), along = way(age + .2, last) - w, side = normalize(cross(along, w - uEye));
      // One edge is always the upper one, where the light falls.
      side *= side.y < 0. ? -1. : 1.; float wide = iPlace.w * (.95 + 3.4 * pow(position.y, .7));
      vRun = vec4(position.x, uTime - age, position.y, iWay.w); vOld = vec2(wide, iMore.x); vNormalW = vec3(0, 1, 0);
      gl_Position = place(w + side * position.x * wide);
    }`,
  fragmentShader: /* glsl */ `
    ${FRAGMENT} varying vec4 vRun; varying vec2 vOld;
    void main(){
      float t = vRun.z, x = vRun.x, e = vRun.y * mix(1.5, .8, t) + vOld.y * 9.; vec2 q = vec2(e, x * 1.6 + vOld.y);
      float big = noise(q), small = noise(q * 2.7 + 5.), lump = big * .65 + small * .35;
      // Round shoulders of smoke; at the end it comes apart.
      float body = .58 + (lump - .5) * 1.1 * smoothstep(0., .12, t) - smoothstep(.55, 1., t) * .75 * (1.1 - small), a = smoothstep(body, body - .07, abs(x)) * vRun.w;
      if (a < .02) discard;
      float lit = smoothstep(-.06, .02, x * .8 + (small - .5) * .9 + .06), grey = mix(.55, .97, smoothstep(0., .3, t + (big - .5) * .14));
      gl_FragColor = vec4(haze(vec3(1., .975, .97) * grey * mix(mix(uShadeTint, uSunTint, .22), uSunTint, lit * (1. - uNight * .7)), vWorld), a);
    }`,
}), 3);

/** Dabs of spray and breath: `x, y, z, radius` · `red, green, blue, how solid`. */
export const createSmoke = (): Rows => new Rows(1, 1, 120, ['iPlace', 'iTone'], new ShaderMaterial({
  uniforms: { ...shared }, transparent: true, depthWrite: false, side: DoubleSide,
  vertexShader: /* glsl */ `
    ${VERTEX} attribute vec4 iPlace, iTone; varying vec2 vDab; varying vec4 vTone;
    void main(){
      vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
      vDab = vec2(position.x, position.y * 2. - 1.); vTone = iTone; vNormalW = up;
      gl_Position = place(iPlace.xyz + (right * vDab.x + up * vDab.y) * iPlace.w);
    }`,
  fragmentShader: /* glsl */ `
    ${FRAGMENT} varying vec2 vDab; varying vec4 vTone;
    void main(){
      float d = length(vDab) + (noise(vDab * 2.2 + vInk * .04) - .5) * .3;
      if (d > .84) discard;
      // Lit from the sun's side, a tone down below.
      vec2 to = normalize(vec2(dot(uSun, vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0])), uSun.y + .3));
      float lit = smoothstep(-.02, .1, dot(vDab, to) + .12);
      vec3 c = vTone.rgb * mix(mix(uShadeTint, uSunTint, .3), uSunTint, lit);
      gl_FragColor = vec4(haze(c, vWorld), min(vTone.a, 1.) * smoothstep(.84, .72, d));
    }`,
}), 3);

/** `x, y, z, length` · `yaw, half its width, how solid, how far apart its two lines are`. */
export const createTrails = (): Rows => new Rows(1, 24, 24, ['iPlace', 'iWay'], new ShaderMaterial({
  uniforms: { ...shared }, transparent: true, depthWrite: false, side: DoubleSide,
  vertexShader: /* glsl */ `
    ${VERTEX} attribute vec4 iPlace, iWay; varying vec4 vRun;
    void main(){
      vec3 way = vec3(sin(iWay.x), 0., cos(iWay.x)), w = iPlace.xyz + way * position.y * iPlace.w;
      vec3 side = normalize(cross(w - uEye, way)); float wide = iWay.y * (.5 + position.y * 3.2) + iWay.w;
      w += side * position.x * max(wide, distance(w, uEye) * .0014); vRun = vec4(position.xy, iWay.z, iWay.w / max(wide, .01)); vNormalW = vec3(0, 1, 0);
      gl_Position = place(w);
    }`,
  fragmentShader: /* glsl */ `
    ${FRAGMENT} varying vec4 vRun;
    void main(){
      float n = noise(vec2(vRun.y * 46., vRun.x * 1.6 + 7.)), fine = noise(vec2(vRun.y * 190., vRun.x * 3.));
      // Two lines that spread until they are one.
      float line = min(abs(vRun.x - vRun.a * .8), abs(vRun.x + vRun.a * .8)), body = mix(.16, .62, smoothstep(0., .5, vRun.y));
      float a = smoothstep(body, body * .5, line + (fine - .5) * .22) * smoothstep(.0, .02, vRun.y) * smoothstep(vRun.y - .34, vRun.y - .16, n * .8) * (1. - vRun.y * vRun.y) * vRun.z;
      if (a < .02) discard;
      vec3 c = vec3(1., .985, .95) * mix(uShadeTint, uSunTint, .85);
      gl_FragColor = vec4(mix(c, haze(c, vWorld), .3), a);
    }`,
}), 3);
