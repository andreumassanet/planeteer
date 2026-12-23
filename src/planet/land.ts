import { BufferAttribute, Color, Frustum, InstancedBufferAttribute, InstancedBufferGeometry, Matrix4, Mesh, PerspectiveCamera, ShaderMaterial, Sphere } from 'three';
import type { LandPaint } from '../moods/mood.ts';
import { FRAGMENT, LAYERS_GLSL, shared, VERTEX } from '../render/glsl.ts';
import { lift, scaleAt } from './chart.ts';

/** Quads along a block, blocks along half a ring, and map units between the points of the first ring. */
const QUADS = 32, HALF = 4, SPACING = 8, RINGS = 7;
const MOST = (HALF * 2) ** 2 * RINGS;

function block(): InstancedBufferGeometry {
  const side = QUADS + 1, points = new Float32Array(side * side * 3), index: number[] = [];
  for (let j = 0; j < side; j++) for (let i = 0; i < side; i++) points.set([i, 0, j], (j * side + i) * 3);
  for (let j = 0; j < QUADS; j++) for (let i = 0; i < QUADS; i++) {
    const a = j * side + i;
    // Diagonals alternate, so no ridge is combed one way.
    if ((i + j) % 2) index.push(a, a + side, a + 1, a + 1, a + side, a + side + 1); else index.push(a, a + side, a + side + 1, a, a + side + 1, a + 1);
  }
  const geometry = new InstancedBufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(points, 3));
  geometry.setIndex(index);
  return geometry;
}

export interface Land { mesh: Mesh; use(paint: LandPaint): void; update(camera: PerspectiveCamera, x: number, z: number): void }

const NAMES = ['grass', 'grassDeep', 'dry', 'wood', 'woodDeep', 'rock', 'rockPale', 'high', 'sand', 'town', 'snow', 'scrub', 'hedge', 'lake'] as const;

export function createLand(): Land {
  const colours = Object.fromEntries(NAMES.map(n => [`u_${n}`, { value: new Color() }])) as Record<string, { value: Color }>;
  const uFields = { value: Array.from({ length: 6 }, () => new Color()) }, uFieldKind = { value: [1, 0, 0, 0] }, uSnowline = { value: 1e4 };
  const geometry = block(), corners = new InstancedBufferAttribute(new Float32Array(MOST * 3), 3);
  geometry.setAttribute('iBlock', corners);
  const mesh = new Mesh(geometry, new ShaderMaterial({
    uniforms: { ...shared, ...colours, uFields, uFieldKind, uSnowline },
    vertexShader: /* glsl */ `
      ${VERTEX}
      ${LAYERS_GLSL}
      attribute vec3 iBlock;
      void main(){
        // Points near the rim of a ring slide onto the coarser one that goes round it.
        vec2 rel = iBlock.xy + position.xz * iBlock.z, far = abs(rel);
        float morph = smoothstep(83., 95., max(far.x, far.y) / iBlock.z);
        rel -= mod(position.xz, 2.) * iBlock.z * morph;
        vec2 map = uFocusHigh + (uFocusLow + rel);
        float y = spotOf(uHeights, spotAt(map)).r, r = length(rel) * uScale;
        // Lifted off the sea, or drowned, by a hair more the farther it is: depth runs out of steps out there.
        y += y > 0. ? min(r * .0006, 6.) : -r * .001;
        vNormalW = vec3(0, 1, 0);
        gl_Position = place(vec3(rel.x * uScale, y, rel.y * uScale));
      }`,
    fragmentShader: /* glsl */ `
      ${FRAGMENT}
      ${NAMES.map(n => `uniform vec3 u_${n};`).join(' ')}
      uniform vec3 uFields[6]; uniform vec4 uFieldKind; uniform float uSnowline;
      vec3 pickField(float h){ return h < .24 ? uFields[0] : h < .42 ? uFields[1] : h < .6 ? uFields[2] : h < .76 ? uFields[3] : h < .9 ? uFields[4] : uFields[5]; }
      float rows(float along, float near){ return 1. - .13 * near * step(.5, fract(along / 4.)); }
      // Small plots, turned every which way, with hedges.
      vec3 plots(vec2 p, float near){
        float turn = floor(noise(p * (1. / 1024.)) * 5.);
        p = turn < 1. ? p : turn < 2. ? mat2(2, 1, -1, 2) * p * .4472 : turn < 3. ? mat2(1, 1, -1, 1) * p * .7071 : turn < 4. ? mat2(1, 2, -2, 1) * p * .4472 : mat2(3, 1, -1, 3) * p * .3162;
        float row = floor(p.y / 46.); p.x += hash(vec2(row, 3.)) * 90.;
        vec2 cell = vec2(floor(p.x / 78.), row), f = vec2(fract(p.x / 78.) * 78., fract(p.y / 46.) * 46.);
        if (hash(cell + 9.) > .55) { float cut = step(39., f.x); cell.x += cut * 128.; f.x = mod(f.x, 39.); }
        vec3 c = pickField(hash(cell)) * mix(1., rows(hash(cell + 4.) > .5 ? f.x : f.y, near), step(.3, hash(cell + 2.)));
        return mix(c, u_hedge, step(min(f.x, f.y), 2.) * .75);
      }
      // The surveyor's square sections, halved and quartered.
      vec3 sections(vec2 p, float near){
        vec2 cell = floor(p / 128.), f = fract(p / 128.) * 128.; float h = hash(cell + 21.);
        if (h > .35) { float cut = step(64., f.x); cell.x += cut * 64.; f.x = mod(f.x, 64.); }
        if (h > .7) { float cut = step(64., f.y); cell.y += cut * 64.; f.y = mod(f.y, 64.); }
        vec3 c = pickField(hash(cell)) * rows(f.x, near);
        return mix(c, u_dry * 1.06, step(min(f.x, f.y), 1.6));
      }
      // Terraces and paddies that follow the ground, some of them flooded.
      vec3 paddies(vec2 p, float near){
        p += (vec2(noise(p * (12. / 1024.)), noise(p.yx * (12. / 1024.) + 31.)) - .5) * 56.;
        vec2 cell = floor(p / vec2(34., 18.)); p.x += hash(vec2(cell.y, 5.)) * 34.; cell.x = floor(p.x / 34.);
        vec2 f = fract(p / vec2(34., 18.)) * vec2(34., 18.);
        vec3 c = hash(cell + 40.) < .3 ? mix(u_lake, uHazeNear, .35) : pickField(hash(cell));
        return mix(c, u_hedge, step(min(f.x, f.y), 1.8) * .55);
      }
      // Wheels of green drawn on the desert by a well and an arm.
      vec3 pivots(vec2 p, vec3 bare, float near){
        vec2 cell = floor(p / 96.), f = fract(p / 96.) * 96. - 48.; float r = length(f), h = hash(cell);
        float a = atan(f.y, f.x), slice = step(hash(cell + 5.) * 5. - 1.5, a) * step(.6, hash(cell + 6.));
        vec3 c = mix(pickField(h), pickField(fract(h + .37)), slice) * (1. - .1 * near * step(.5, fract(r / 4.)));
        return mix(bare, c, step(r, 44.) * step(.12, h));
      }
      float lamps(vec2 p, float cell){
        vec2 i = floor(p / cell);
        return step(.62, hash(i)) * (1. - smoothstep(.1, .19, length(fract(p / cell) - .3 - .4 * vec2(hash(i + 7.), hash(i + 19.)))));
      }
      void main(){
        Spot s = spotAt(vMap);
        vec4 baked = spotOf(uBaked, s);
        vec3 n = vec3(baked.r, 0., baked.g); n.y = sqrt(max(1. - dot(n.xz, n.xz), .02));
        vec2 p = vInk;
        float a = noise(p * (112. / 1024.)), b = noise(p * (24. / 1024.)), brush = a * .6 + b * .4 - .5;
        // Borders between covers are torn by the brush.
        vec2 tear = (vec2(a, noise(p.yx * (112. / 1024.) + 40.)) - .5) * 11.;
        Spot t = s; t.fine.xy += tear * uLayer[int(s.fine.z)].z; t.coarse.xy += tear * 2. * uLayer[int(s.coarse.z)].z;
        vec4 A = spotOf(uCoverA, t), B = spotOf(uCoverB, t);
        // From afar a wood or a town is one shape, not the sum of its clearings.
        float afar = smoothstep(1100., 3000., distance(uEye, vWorld)) * .8;
        if (afar > 0.) { vec3 wide = layerUv(vMap + tear * 3., min(int(s.fine.z) + 2, 5)); A.rgb = mix(A.rgb, textureLod(uCoverA, wide, 0.).rgb, afar); B.rgb = mix(B.rgb, textureLod(uCoverB, wide, 0.).rgb, afar); }
        float coast = coastOf(s, vMap, uScale);
        float steep = 1. - n.y, r = distance(uEye, vWorld), near = 1. - smoothstep(700., 1900., r);

        vec3 c = mix(u_grass, u_grassDeep, smoothstep(.45, .5, b * .55 + noise(p * (7. / 1024.) + 23.) * .45));
        c = mix(c, u_dry, smoothstep(.59, .62, a * .22 + b * .3 + noise(p * (9. / 1024.) + 3.) * .48));
        c = mix(c, mix(u_scrub, mix(u_scrub, u_grassDeep, .5), smoothstep(.5, .55, a * .3 + noise(p * (13. / 1024.) + 17.) * .7)), smoothstep(.4, .5, B.b));
        c = mix(c, mix(u_dry, u_grass, .35), smoothstep(.56, .585, noise(p * (6. / 1024.) + 61.) * .72 + a * .28) * smoothstep(.4, .5, B.b));
        vec3 ground = mix(u_sand, u_dry, smoothstep(.44, .52, b) * .55);
        ground = mix(ground, u_rock, smoothstep(.6, .64, noise(p * (9. / 1024.) + 11.)) * .4);
        c = mix(c, ground, smoothstep(.4, .5, B.r));
        if (A.b > .35) {
          vec3 f = uFieldKind.x * plots(p, near);
          if (uFieldKind.y > .01) f += uFieldKind.y * sections(p, near);
          if (uFieldKind.z > .01) f += uFieldKind.z * paddies(p, near);
          if (uFieldKind.w > .01) f += uFieldKind.w * pivots(p, u_sand, near);
          c = mix(c, f, smoothstep(.42, .5, A.b) * step(steep, .24));
        }
        c = mix(c, mix(u_woodDeep, mix(u_wood, u_woodDeep, afar * .6), smoothstep(.48, .54, noise(p * (52. / 1024.)) * .55 + noise(p * (11. / 1024.) + 5.) * .45)), smoothstep(.4, .5, A.r));
        vec3 streets = mix(u_town, mix(u_grass, u_grassDeep, step(.5, a)), smoothstep(.57, .6, noise(p * (30. / 1024.) + 51.) * .8 + a * .2) * .85 * (1. - afar));
        // From up there a city is its roofs: a warm shape with violet daubs, which wins over its gardens.
        streets = mix(streets, mix(u_town, mix(u_town, vec3(.42, .34, .56), .42), smoothstep(.5, .54, noise(p * (40. / 1024.) + 9.) * .6 + a * .4)), afar);
        c = mix(c, streets, smoothstep(.4 - .2 * afar, .55 - .24 * afar, A.g));

        float strata = noise(vec2(vWorld.y * .13 + b * 3., b * 4.));
        vec3 rock = mix(u_rock, u_rockPale, smoothstep(.45, .55, strata));
        rock = mix(rock, u_high, smoothstep(170., 330., vWorld.y + brush * 70.));
        // Facets cut down the face, only where they can be told apart.
        rock *= 1. - .16 * near * smoothstep(.55, .58, noise(vec2((p.x + p.y) * .09, vWorld.y * .03 + (p.x - p.y) * .02)));
        float cliff = smoothstep(.30, .34, steep + brush * .22 + smoothstep(230., 460., vWorld.y) * .12);
        cliff *= 1. - smoothstep(.45, .6, A.r) * (1. - smoothstep(.42, .5, steep));
        c = mix(c, rock, cliff);
        float ice = smoothstep(.42, .5, B.g) * (1. - smoothstep(.36, .44, steep + brush * .3));
        // Over the snowline the ledges hold white and the walls shed it; tongues of it run down the gullies.
        float white = vWorld.y - uSnowline + brush * 90. + (b - .5) * 110. - steep * 150.;
        ice = max(ice, smoothstep(0., 14., white) * (1. - smoothstep(.0, .07, steep + brush * .2 - .4 - clamp(white / 1400., 0., .25))));
        c = mix(c, u_snow, ice);
        // Wind-drawn dunes and drifts, only where nothing else is.
        float drift = noise(vec2(p.x * (8. / 1024.) + p.y * (3. / 1024.), p.y * (56. / 1024.)));
        c *= 1. - .07 * smoothstep(.52, .56, drift) * max(ice, smoothstep(.45, .55, B.r) * (1. - cliff));
        float beach = (1. - smoothstep(4., 6., coast + brush * 5.)) * step(vWorld.y, 9.) * (1. - cliff) * (1. - ice);
        // A town meets the water with a quay, not a beach.
        if (beach > 0.) {
          float quay = A.g, step1 = 16. * uLayer[int(s.fine.z)].z;
          for (int i = 0; i < 4; i++) { Spot q = s; q.fine.xy += (i < 2 ? vec2(float(i * 2 - 1), 0.) : vec2(0., float(i * 2 - 5))) * step1; quay = max(quay, textureLod(uCoverA, q.fine, 0.).g); }
          quay = smoothstep(.18, .34, quay); c = mix(c, mix(u_rock, u_town, .35) * .9, quay * beach * (1. - smoothstep(4., 6., coast))); beach *= 1. - quay;
        }
        c = mix(c, u_sand, beach);

        float lake = smoothstep(.46, .5, A.a + brush * .06), bank = smoothstep(.3, .36, A.a + brush * .1) - lake;
        c = mix(c, u_sand, bank * .6 * (1. - ice));
        float open = baked.b * castShade(vWorld);
        // Snow is so bright that it takes the light sooner.
        vec3 lit = paint(c, n, open, brush * .22 + ice * .17);
        lit *= mix(.82, 1., smoothstep(.55, .85, baked.a + brush * .1));
        if (lake > 0.) {
          float ripple = noise(vec2(p.x * (24. / 1024.), p.y * (160. / 1024.)) + uTime * vec2(.06, .02));
          // Low light: a lake holds the sky more than its own colour.
          vec3 still = mix(u_lake * min(uSunTint, vec3(1.)), uHazeNear, smoothstep(1., .75, uSunTint.g) * .4);
          vec3 water = mix(still, mix(still, uHazeNear, .5), smoothstep(.56, .6, ripple) * .5);
          lit = mix(lit, mix(shadeOf(water) * 1.1, water, mix(open, 1., .4)), lake);
        }
        lit = mix(lit, vec3(.97, .93, .80) * mix(uSunTint, uShadeTint, .4), (1. - smoothstep(.0, .9, vWorld.y)) * .5 * step(coast, 12.));
        // Far towns are a scatter of lamps at night, coarser with distance; near by, the towns hang their own.
        if (uNight > .01 && A.g > .3) {
          float lamp = mix(lamps(p, 20.) * smoothstep(900., 1900., r), lamps(p, 48.), smoothstep(2200., 3400., r));
          lit += uLamp * uNight * smoothstep(.4, .6, A.g) * (mix(.3, .16, smoothstep(1200., 3600., r)) + lamp * 1.5);
        }
        gl_FragColor = vec4(haze(lit, vWorld), 1.);
      }`,
  }));
  mesh.frustumCulled = false;
  const frustum = new Frustum(), matrix = new Matrix4(), ball = new Sphere();
  return {
    mesh,
    use(paint) {
      for (const n of NAMES) colours[`u_${n}`]!.value.copy(paint[n]);
      paint.fields.forEach((c, i) => uFields.value[i]!.copy(c));
      uFieldKind.value = [...paint.fieldKind];
      uSnowline.value = lift(paint.snowline);
    },
    update(camera, x, z) {
      frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      const scale = scaleAt(z), eye = camera.position;
      let count = 0, inner: [number, number, number] | null = null;
      for (let ring = 0; ring < RINGS; ring++) {
        const s = SPACING * 2 ** ring, size = QUADS * s, cx = Math.round(x / (size * 2)) * size * 2, cz = Math.round(z / (size * 2)) * size * 2;
        for (let j = -HALF; j < HALF; j++) for (let i = -HALF; i < HALF; i++) {
          const left = cx + i * size, top = cz + j * size;
          if (inner && left >= inner[0] - inner[2] && left < inner[0] + inner[2] && top >= inner[1] - inner[2] && top < inner[1] + inner[2]) continue;
          const mx = (left + size / 2 - x) * scale, mz = (top + size / 2 - z) * scale, d2 = (mx - eye.x) ** 2 + (mz - eye.z) ** 2;
          ball.center.set(mx, 350 - d2 / 130000, mz); ball.radius = size * scale * 0.72 + 900;
          if (!frustum.intersectsSphere(ball)) continue;
          corners.setXYZ(count++, left - x, top - z, s);
        }
        inner = [cx, cz, size * HALF];
      }
      geometry.instanceCount = count;
      corners.needsUpdate = true;
    },
  };
}
