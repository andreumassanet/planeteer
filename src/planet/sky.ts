import { BufferGeometry, type Color, Float32BufferAttribute, Mesh, ShaderMaterial, type Texture, Vector2, type WebGLRenderer } from 'three';
import type { Air } from '../moods/air.ts';
import type { LightPaint } from '../moods/mood.ts';
import { colours } from '../render/colours.ts';
import { NOISE, shared } from '../render/glsl.ts';
import { across, scaleAt } from './chart.ts';
import { NIGHT, SKY_WAY } from './night.ts';
import { paintSheet } from './sky-paint.ts';

/** Units one repeat of the sheet covers: strands, fleece, broken sheets, and the weather over them all. */
const SPANS = { uTails: 36000, uFleeceAt: 15000, uSheetAt: 26000, uSlow: 118000 } as const;
/** Units a second each of them drifts, east and south. */
const WINDS = { uTails: [95, 6], uFleeceAt: [48, 10], uSheetAt: [60, -8], uSlow: [70, 25] } as const;
type Layer = keyof typeof SPANS;

export interface Sky { mesh: Mesh; sheet: Texture; use(light: LightPaint, air: Air): void; update(x: number, z: number, dt: number): void }

export function createSky(renderer: WebGLRenderer): Sky {
  const sheet = paintSheet(renderer), paint = colours({ uTop: '#000', uMid: '#000', uLow: '#000', uStreak: '#000', uDisc: '#000', uCloud: '#000', uCloudShade: '#000' });
  const at = Object.fromEntries(Object.keys(SPANS).map(k => [k, { value: new Vector2() }])) as Record<Layer, { value: Vector2 }>;
  const amount = Object.fromEntries(['uMares', 'uFleece', 'uSheets', 'uVeil', 'uLights', 'uDusk', 'uMoonly'].map(k => [k, { value: 0 }])) as Record<string, { value: number }>;
  // One triangle over the whole picture, as far as the eye goes; each corner looks along its own ray.
  const whole = new BufferGeometry().setAttribute('position', new Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const mesh = new Mesh(whole, new ShaderMaterial({
    uniforms: { ...shared, ...paint, ...at, ...amount, uSheet: { value: sheet } }, depthWrite: false,
    vertexShader: 'varying vec3 vWay; void main(){ vWay = vec3((position.xy + vec2(projectionMatrix[2][0], projectionMatrix[2][1])) / vec2(projectionMatrix[0][0], projectionMatrix[1][1]), -1.) * mat3(viewMatrix); gl_Position = vec4(position.xy, 1., 1.); }',
    fragmentShader: /* glsl */ `
      ${NOISE}
      uniform vec3 uTop, uMid, uLow, uStreak, uDisc, uCloud, uCloudShade, uDiscAt, uHazeFar, uHazeSun, uEye;
      uniform float uNight, uTime, uMares, uFleece, uSheets, uVeil, uLights, uDusk, uMoonly;
      uniform vec2 uTails, uFleeceAt, uSheetAt, uSlow; uniform vec4 uMist; uniform sampler2D uSheet; varying vec3 vWay;
      ${SKY_WAY}
      ${NIGHT}
      void main(){
        vec3 raw = normalize(vWay), v = raw;
        // The higher the eye, the lower the horizon.
        v.y += 2. * sqrt(max(uEye.y, 0.) / 130000.); v = normalize(v);
        float y = max(v.y, 0.); vec2 way = normalize(v.xz + 1e-5), sun = normalize(uDiscAt.xz + 1e-5);
        float facing = clamp(dot(way, sun), -1., 1.), toward = facing * .5 + .5, halo = acos(clamp(dot(v, uDiscAt), -1., 1.));
        vec3 side = normalize(cross(vec3(0, 1, 0), uDiscAt)), over = cross(uDiscAt, side); vec2 round = normalize(vec2(dot(v, side), dot(v, over)) + 1e-5);
        float low = 1. - smoothstep(.04, .36, uDiscAt.y), brush = noise(way * 5. + y * vec2(22., 13.) + 20.) - .5;

        // Bands with a brushed edge. The gold climbs on the sun's side; across from it the violet comes down.
        float h = clamp((y + brush * .035 * smoothstep(0., .15, y)) / .62 / mix(1., .62 + .62 * toward * toward, uDusk), 0., 1.);
        float band = h * 10.; h = mix(h, (floor(band) + smoothstep(.32, .68, fract(band))) / 10., .7);
        vec3 foot = mix(uHazeFar, uHazeSun, pow(max(facing, 0.), 4.) * .7);
        vec3 c = mix(foot, uLow, smoothstep(0., .1, h));
        c = mix(c, uMid, smoothstep(.08, .40, h));
        c = mix(c, uTop, smoothstep(.34 - .05 * uDusk, .95 - .17 * uDusk, h));
        c = mix(c, mix(uTop, uMid, .5), uDusk * pow(1. - toward, 1.5) * .7 * smoothstep(.02, .16, h) * (1. - smoothstep(.3, .7, h)));

        // Flat rings of light round the disc, wider as it sinks, and broad rays painted through the haze.
        float ring = halo + (noise(round * 3. + 7.) - .5) * .012, grow = 1. + .55 * low;
        vec3 glow = mix(uDisc, uLow, .35 * uDusk);
        c = mix(c, glow, (.20 * (1. - smoothstep(.40, .408, ring / grow)) + .24 * (1. - smoothstep(.235, .242, ring / grow)) + .30 * (1. - smoothstep(.125, .131, ring / grow))) * mix(1., .4, uMoonly));
        float fan = noise(round * 4.2 + uTime * .004 + 3.) * .65 + noise(round * 11. - uTime * .006 + 30.) * .35;
        c = mix(c, glow, smoothstep(.49, .55, fan + brush * .06) * smoothstep(.1, .3, halo) * (1. - smoothstep(.3, 1.2, halo)) * (.05 + .19 * uDusk) * (1. - uMoonly));

        if (uNight > .01) c = night(c, v, halo, round);

        vec4 slow = vec4(.5); vec2 far = onDeck(raw, 9500.) , near = onDeck(raw, 4600.); float seen = smoothstep(.015, .07, y);
        slow = texture(uSheet, far / ${SPANS.uSlow}. + uSlow);
        // A thin high veil, with the ring that ice draws round the light.
        c = mix(c, mix(uStreak, uDisc, .3), uVeil * (.18 + .34 * smoothstep(.40, .47, slow.b) + .2 * smoothstep(.55, .6, slow.b)) * smoothstep(0., .2, y));
        c = mix(c, uDisc, uVeil * .5 * smoothstep(.372, .380, halo) * (1. - smoothstep(.398, .412, halo)));
        // Mares' tails, in true perspective: they run to one point low in the east and one in the west.
        if (uMares > .01) {
          float f = texture(uSheet, far / ${SPANS.uTails}. + uTails).r, least = mix(.98, .50 - uMares * .06, smoothstep(-.2, .16, slow.a * .6 + slow.b * .4 - 1. + uMares * .72)), soft = .012 + fwidth(f) * .8;
          vec3 lit = mix(uStreak, mix(uCloud, uDisc, .5), clamp(.25 + .55 * pow(max(dot(v, uDiscAt), 0.), 3.) + .3 * (1. - uDusk), 0., 1.));
          c = mix(c, lit, (smoothstep(least, least + soft, f) * .5 + smoothstep(least + .09, least + .09 + soft, f) * .38) * seen);
        }

        // The disc: great and flat at the horizon, small when it stands high. The moon has its seas.
        float size = mix(.046, .088, low) * mix(1., .72, uMoonly);
        c = mix(c, uMoonly > .5 ? moon(v, side, over, size) : uDisc, 1. - smoothstep(size, size + .0022, halo));

        // The middle deck, seen from below: a burning edge towards the sun, violet bellies.
        if (uFleece + uSheets > .01) {
          vec2 up = sun * -${(260).toFixed(1)}; vec3 rim = mix(uCloud, uDisc, .35 + .5 * smoothstep(.75, .97, dot(v, uDiscAt)));
          vec2 a = near / ${SPANS.uSheetAt}. + uSheetAt, b = near / ${SPANS.uFleeceAt}. + uFleeceAt;
          float s = texture(uSheet, a).b, sLit = s - texture(uSheet, a - up / ${SPANS.uSheetAt}.).b, sLeast = 1.02 - uSheets * .62 - (slow.a - .5) * .5;
          float sOn = smoothstep(sLeast, sLeast + .02 + fwidth(s), s), thick = smoothstep(sLeast + .03, sLeast + .12, s);
          float k = texture(uSheet, b).g, kLit = (k - texture(uSheet, b - up / ${SPANS.uFleeceAt}. * .35).g) * .4, kLeast = mix(1.04, .36, smoothstep(-.13, .13, slow.b * .5 + slow.a * .5 - 1. + uFleece * .75));
          float kOn = smoothstep(kLeast, kLeast + .03 + fwidth(k), k);
          vec3 belly = mix(uCloudShade, uMid, .28), mid = mix(mix(uCloud, uMid, .35), uStreak, .3);
          c = mix(c, mix(mix(mid, belly, smoothstep(.02, .08, -kLit)), rim, smoothstep(.02, .07, kLit)), kOn * seen * .86);
          c = mix(c, mix(mix(mid, belly, thick * .9), rim, smoothstep(.005, .035, sLit) * (1. - thick * .65)), sOn * seen * .94);
        }
        c = mix(foot, c, smoothstep(-.004, .05, v.y));
        // Within a cloud there is no sky, only its own folds going by.
        if (uMist.w > 0.) {
          vec2 fold = raw.xz / (abs(raw.y) + .5) * 1.7 + uFleeceAt * 90.; float roll = noise(fold) * .65 + noise(fold * 2.6 + raw.y * 5.) * .35;
          vec3 wool = mix(mix(uMist.rgb, uCloudShade, .32), mix(uMist.rgb, uCloud, .7), smoothstep(.30, .36, roll) * .5 + smoothstep(.56, .62, roll) * .5);
          c = mix(c, wool, 1. - exp(-900. * uMist.w));
        }
        gl_FragColor = vec4(c, 1.);
      }`,
  }));
  mesh.frustumCulled = false;
  // Last of what is solid, so it is only painted where it is seen.
  mesh.renderOrder = 10;
  let was: [number, number] | null = null;
  return {
    mesh, sheet,
    use({ sky, sun, cloud }, air) {
      const set = (k: string, c: Color): void => void paint[k]!.value.copy(c), high = shared.uDiscAt.value.y, dark = shared.uNight.value;
      set('uTop', sky.top); set('uMid', sky.middle); set('uLow', sky.low); set('uStreak', sky.streak); set('uDisc', sun.disc); set('uCloud', cloud.light); set('uCloudShade', cloud.shade);
      amount.uMares!.value = air.mares; amount.uFleece!.value = air.fleece; amount.uSheets!.value = air.sheets; amount.uVeil!.value = air.veil; amount.uLights!.value = air.lights;
      amount.uDusk!.value = Math.min(Math.max((0.5 - high) / 0.36, 0), 1) * (1 - dark * 0.8);
      amount.uMoonly!.value = shared.uMoon.value;
    },
    update(x, z, dt) {
      // The sheets hang still over the chart while the plane goes by under them, and have a wind of their own.
      const scale = scaleAt(z), dx = was ? across(x, was[0]) * scale : 0, dz = was ? (z - was[1]) * scale : 0;
      was = [x, z];
      for (const k of Object.keys(SPANS) as Layer[]) { const to = at[k].value; to.set((to.x + (dx - WINDS[k][0] * dt) / SPANS[k]) % 1, (to.y + (dz - WINDS[k][1] * dt) / SPANS[k]) % 1); }
    },
  };
}
