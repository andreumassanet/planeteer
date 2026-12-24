/** Rain under the great clouds: a curtain to look at from afar, drops to fly through, the bow across from a low sun, and at night a light within the cloud. */
import { BufferGeometry, DoubleSide, DynamicDrawUsage, Float32BufferAttribute, Group, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, ShaderMaterial, Vector3, Vector4 } from 'three';
import { FRAGMENT, NOISE, shared, VERTEX } from '../render/glsl.ts';

const MOST = 48, ROUND = 32, DROPS = 900, ROOM = [64, 44, 64] as const;
/** Half the length and half the depth of a curtain, over its cloud's size, and how far its foot trails behind the wind. */
const LONG = 0.54, DEEP = 0.32, TRAIL = 0.3;
/** Seconds in which a cloud lights up once at most, and units its thunder goes in one. */
const BEAT = 13, SOUND = 650;

export interface Rainy { x: number; y: number; z: number; size: number; angle: number; shown: number; seed: number; rain: number; cx: number; cz: number }
export interface Showers {
  group: Group;
  /** Where a cloud is lit from within, and how brightly. */
  flash: { value: Vector4 };
  /** How much rain falls on the eye, 0 to 1. */
  wet: number;
  /** Set for one frame when thunder arrives: how near it was, 0 to 1. */
  thunder: number;
  begin(eye: Vector3): void;
  add(cloud: Rainy): void;
  end(dx: number, dz: number, dt: number, fresh: boolean): void;
}

const clamp = (v: number): number => Math.min(Math.max(v, 0), 1), ease = (a: number, b: number, v: number): number => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const lot = (a: number, b: number, c: number): number => { const h = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return h - Math.floor(h); };
/** Two slow swells of light, never a strobe. */
const glow = (age: number): number => Math.max(ease(0, 0.09, age) * (1 - ease(0.12, 0.6, age)) * 0.7, ease(0.5, 0.66, age) * (1 - ease(0.7, 1.7, age)));

/** `paint` holds the colours the clouds are painted with. */
export function createShowers(paint: Record<string, { value: unknown }>): Showers {
  const group = new Group(), flash = { value: new Vector4() }, points: number[] = [], index: number[] = [];
  for (let r = 0; r <= 4; r++) for (let i = 0; i <= ROUND; i++) {
    points.push(Math.cos((i / ROUND) * Math.PI * 2), r / 4, Math.sin((i / ROUND) * Math.PI * 2));
    if (r < 4 && i < ROUND) { const p = r * (ROUND + 1) + i, q = p + ROUND + 1; index.push(p, q, p + 1, p + 1, q, q + 1); }
  }
  const skirt = new InstancedBufferGeometry(), place = new InstancedBufferAttribute(new Float32Array(MOST * 4), 4), turn = new InstancedBufferAttribute(new Float32Array(MOST * 3), 3);
  place.usage = turn.usage = DynamicDrawUsage;
  skirt.setIndex(index); skirt.setAttribute('position', new Float32BufferAttribute(points, 3)); skirt.setAttribute('iPlace', place); skirt.setAttribute('iTurn', turn);
  const curtains = new Mesh(skirt, new ShaderMaterial({
    uniforms: { ...shared, ...paint, uFlash: flash }, transparent: true, depthWrite: false, side: DoubleSide,
    vertexShader: /* glsl */ `
      ${VERTEX} attribute vec4 iPlace; attribute vec3 iTurn; varying vec4 vFall; varying vec3 vHas;
      void main(){
        float c = cos(iTurn.x), s = sin(iTurn.x), v = position.y, wide = iPlace.w * (1.1 - .16 * v); mat2 turn = mat2(c, s, -s, c);
        vec2 out2 = turn * (position.xz * vec2(${LONG}, ${DEEP})) * wide, n = normalize(turn * (position.xz / vec2(${LONG}, ${DEEP})));
        vec2 to = normalize(iPlace.xz - uEye.xz + 1e-3);
        // Strands are told apart across the line of sight, so they run on round the curtain without a seam.
        vFall = vec4(dot(out2, vec2(-to.y, to.x)) / iPlace.w, v, dot(out2, to) / iPlace.w, iTurn.y); vHas = vec3(iTurn.z, iPlace.w, iPlace.y); vNormalW = vec3(n.x, 0., n.y);
        vec3 w = vec3(iPlace.x + out2.x - (1. - v) * (1. - v * .4) * ${TRAIL} * iPlace.w, mix(-6., iPlace.y + iPlace.w * .1, v), iPlace.z + out2.y);
        gl_Position = place(w);
      }`,
    fragmentShader: /* glsl */ `
      ${FRAGMENT} uniform vec3 uLight, uMiddle, uShade, uStreak, uDisc, uDiscAt; uniform vec4 uFlash; varying vec4 vFall; varying vec3 vHas;
      void main(){
        vec3 ray = vWorld - uEye; float r = length(ray), v = vFall.y; ray /= r;
        float u = vFall.x + vFall.w, side = vFall.z > 0. ? 7. : 0.;
        float broad = noise(vec2(u * 5. + side, v * .9 + uTime * .05)), strand = noise(vec2(u * 17. + side, v * 1.3 + uTime * .22)), fine = noise(vec2(u * 61., v * 2.6 + uTime * .7 + side));
        float rim = abs(dot(normalize(vNormalW.xz), normalize(ray.xz + 1e-4))), body = broad * .5 + strand * .33 + fine * .17;
        // Loose veils with sky between them: full under the cloud, thin at the sides, and most are gone before they land.
        float veil = smoothstep(.34, .66, broad * .6 + strand * .4), fall = smoothstep(-.25, .6, v + (broad - .5) * .7 + (strand - .5) * .3);
        float thick = (.25 + .75 * veil) * fall * smoothstep(.1, .95, rim + (strand - .5) * .3);
        float a = (thick * .34 + smoothstep(.34, .46, thick + (fine - .5) * .16) * .10) * smoothstep(60., 320., r) * vHas.x;
        if (a < .01) discard;
        float toSun = pow(max(dot(normalize(ray.xz + 1e-4), normalize(uDiscAt.xz + 1e-4)), 0.), 3.) * (1. - uNight);
        vec3 c = mix(uShade, uMiddle, .12 + .3 * smoothstep(.46, .54, body));
        // With the sun behind it the rain is lit through.
        c = mix(c, mix(uStreak, uDisc, .35), toSun * (.35 + .3 * smoothstep(.5, .58, strand)));
        float lit = uFlash.w * exp(-dot(vWorld - uFlash.xyz, vWorld - uFlash.xyz) / (vHas.y * vHas.y * .7));
        // Away from the sun it has only its own shade to be seen by.
        gl_FragColor = vec4(haze(mix(c, uDisc, lit * .45), vWorld), a * mix(1.5, 1., toSun));
      }`,
  }));

  // The bow stands round the point across from the sun, as far off as the rain that makes it.
  const arc: number[] = [], strip: number[] = [];
  for (let i = 0; i <= 120; i++) { arc.push(i / 120, 0, 0, i / 120, 1, 0); if (i < 120) strip.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); }
  const bowed = { uFar: { value: 3000 }, uBow: { value: 0 } }, bow = new Mesh(new BufferGeometry().setIndex(strip).setAttribute('position', new Float32BufferAttribute(arc, 3)), new ShaderMaterial({
    uniforms: { ...shared, ...bowed }, transparent: true, depthWrite: false, side: DoubleSide,
    vertexShader: /* glsl */ `
      uniform vec3 uEye, uDiscAt; uniform float uFar; varying vec2 vAt;
      void main(){
        vec3 axis = -uDiscAt, side = normalize(cross(vec3(0, 1, 0), axis)), over = cross(axis, side); float t = position.x * 6.2831853, a = mix(.655, .765, position.y);
        vAt = position.xy; gl_Position = projectionMatrix * viewMatrix * vec4(uEye + (axis * cos(a) + (side * cos(t) + over * sin(t)) * sin(a)) * uFar, 1.);
      }`,
    fragmentShader: /* glsl */ `
      ${NOISE} uniform float uBow; uniform vec3 uHazeSun; varying vec2 vAt;
      const vec3 BANDS[6] = vec3[6](vec3(.55, .44, .74), vec3(.33, .58, .80), vec3(.45, .74, .56), vec3(.99, .86, .42), vec3(.98, .62, .34), vec3(.93, .38, .30));
      void main(){
        float brush = noise(vec2(vAt.x * 90., vAt.y * 2.)) - .5, dry = noise(vec2(vAt.x * 230., vAt.y * 9. + 4.)), h = clamp(vAt.y + brush * .05, 0., .999) * 6.; int k = int(h);
        vec3 c = mix(BANDS[k], BANDS[min(k + 1, 5)], smoothstep(.8, 1., fract(h)));
        float edge = smoothstep(0., .14, vAt.y + (dry - .5) * .08) * smoothstep(1., .9, vAt.y + (dry - .5) * .08), cloudy = .62 + .38 * smoothstep(.3, .6, noise(vec2(vAt.x * 14., 3.)));
        gl_FragColor = vec4(mix(c, uHazeSun, .16), edge * cloudy * uBow);
      }`,
  }));

  const drop = new InstancedBufferGeometry(), seeds = new Float32Array(DROPS * 3).map((_, i) => lot(i, 3, 7));
  drop.setIndex([0, 1, 2, 2, 1, 3]); drop.setAttribute('position', new Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0], 3)); drop.setAttribute('iSeed', new InstancedBufferAttribute(seeds, 3)); drop.instanceCount = DROPS;
  const falling = { uGone: { value: new Vector3() }, uRush: { value: new Vector3() }, uWet: { value: 0 } }, drops = new Mesh(drop, new ShaderMaterial({
    uniforms: { ...shared, ...paint, ...falling }, transparent: true, depthWrite: false, side: DoubleSide,
    vertexShader: /* glsl */ `
      attribute vec3 iSeed; uniform vec3 uEye, uGone, uRush; uniform float uTime, uWet; varying float vOn;
      void main(){
        const vec3 room = vec3(${ROOM.map(v => v.toFixed(1)).join(', ')}), fall = vec3(7., -52., 2.);
        vec3 p = mod(iSeed * room + mod(uTime * fall, room) - uGone, room) - room * .5; float d = length(p);
        vec3 run = fall - uRush, side = normalize(cross(run, p) + 1e-4);
        vOn = step(fract(iSeed.x * 71.3 + iSeed.y * 13.7), uWet) * smoothstep(30., 18., d) * smoothstep(4., 9., d);
        gl_Position = vOn < .02 ? vec4(2., 2., 2., 1.) : projectionMatrix * viewMatrix * vec4(uEye + p + run * position.y * .026 + side * position.x * .034, 1.);
      }`,
    fragmentShader: 'uniform vec3 uLight, uMiddle; varying float vOn; void main(){ gl_FragColor = vec4(mix(uMiddle, uLight, .6), vOn * .5); }',
  }));
  for (const [i, mesh] of [curtains, bow, drops].entries()) { mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = 6 + i; }
  group.add(curtains, bow, drops);

  const at = new Vector3(), heard: { when: number; near: number }[] = [];
  let count = 0, wet = 0, best = 0, far = 3000, bright = 0, turnWas = -1, now = 0;
  const api: Showers = {
    group, flash, wet: 0, thunder: 0,
    begin(eye) { at.copy(eye); count = 0; wet = best = bright = 0; now = Date.now() / 1000; },
    add(cloud) {
      const on = cloud.rain * ease(0.35, 0.8, cloud.shown);
      if (on < 0.02 || count >= MOST) return;
      const { size } = cloud, dx = cloud.x - at.x, dz = cloud.z - at.z, d = Math.hypot(dx, dz), sun = shared.uDiscAt.value, night = shared.uNight.value;
      place.setXYZW(count, cloud.x, cloud.y, cloud.z, size); turn.setXYZ(count++, cloud.angle, cloud.seed, on);
      // Under it: its foot trails behind.
      const v = clamp(at.y / cloud.y), ex = -dx + (1 - v) * (1 - v * 0.4) * TRAIL * size, ez = -dz, c = Math.cos(cloud.angle), s = Math.sin(cloud.angle);
      const q = Math.hypot((c * ex + s * ez) / (LONG * size), (c * ez - s * ex) / (DEEP * size));
      wet = Math.max(wet, on * ease(1.1, 0.6, q) * ease(cloud.y + 30, cloud.y - 60, at.y));
      // The bow wants a low sun behind the eye and rain before it.
      const across = -(dx * sun.x + dz * sun.z) / Math.max(d * Math.hypot(sun.x, sun.z), 1), good = on * ease(0.45, 0.8, across) * ease(7500, 4200, d) * ease(0.6, 0.44, sun.y) * ease(0.02, 0.09, sun.y) * (1 - ease(0.05, 0.4, night));
      // Not every shower has one, or it would be no surprise.
      if (cloud.seed < 30 && good > best) { best = good; far = Math.max(d, 260); }
      if (night < 0.4 || cloud.rain < 0.9) return;
      const beat = Math.floor(now / BEAT), age = now - beat * BEAT - lot(cloud.cx, cloud.cz, beat + 0.5) * (BEAT - 2);
      if (lot(cloud.cx, cloud.cz, beat % 9973) > 0.4 || age < 0 || age > 1.8) return;
      const light = glow(age) * on;
      if (light > bright) { bright = light; flash.value.set(cloud.x, cloud.y + size * 0.35, cloud.z, light); }
      // One clap for each light, as late as it is far.
      if (d < 6500 && turnWas !== beat) { turnWas = beat; heard.push({ when: now + d / SOUND, near: 1 - d / 7500 }); }
    },
    end(dx, dz, dt, fresh) {
      if (!bright) flash.value.w = 0;
      const k = fresh ? 1 : 1 - Math.exp(-dt * 0.7), { uGone, uRush, uWet } = falling, { uBow, uFar } = bowed;
      uBow.value += (best * 0.62 - uBow.value) * k; uFar.value += (far - uFar.value) * k;
      api.wet += (wet - api.wet) * (fresh ? 1 : 1 - Math.exp(-dt * 1.6)); uWet.value = api.wet;
      if (dt > 0 && !fresh) uRush.value.set(dx / dt, 0, dz / dt).clampLength(0, 120);
      const g = uGone.value; g.set((g.x + dx) % ROOM[0], at.y % ROOM[1], (g.z + dz) % ROOM[2]);
      const first = heard[0]; api.thunder = 0;
      if (first && now >= first.when) { heard.shift(); if (now - first.when < 2) api.thunder = first.near; }
      curtains.visible = count > 0; skirt.instanceCount = count; bow.visible = uBow.value > 0.01; drops.visible = api.wet > 0.02;
      if (count) for (const a of [place, turn]) { a.clearUpdateRanges(); a.addUpdateRange(0, count * a.itemSize); a.needsUpdate = true; }
    },
  };
  return api;
}
