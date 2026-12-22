import './style.css';
import { ColorManagement, LinearSRGBColorSpace, MathUtils, Scene, Vector3, WebGLRenderer } from 'three';
import { Chase } from './flight/chase.ts';
import { createControls } from './flight/controls.ts';
import { Flight } from './flight/flight.ts';
import { createPlane } from './flight/plane.ts';
import { Trails } from './flight/trails.ts';
import { createBake } from './render/bake.ts';
import { createCast } from './render/cast.ts';
import { createFinish, type FinishKind } from './render/finish.ts';
import { shared } from './render/glsl.ts';
import { LIGHTS, useLight } from './render/light.ts';
import { createClouds } from './world/clouds.ts';
import { createFlora } from './world/flora.ts';
import { createLand } from './world/land.ts';
import { createLandmarks } from './world/landmarks.ts';
import { solid } from './world/model.ts';
import { loadRegion } from './world/region.ts';
import { createSea } from './world/sea.ts';
import { createSky } from './world/sky.ts';
import { createTowns } from './world/towns.ts';

// Colours are mixed as a printer mixes them: display values in, display values out.
ColorManagement.enabled = false;

const canvas = document.querySelector('canvas')!;
const renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.outputColorSpace = LinearSRGBColorSpace;
renderer.autoClear = false;
renderer.info.autoReset = false;

const region = await loadRegion('mallorca');
const scene = new Scene();
const sky = createSky(), sea = createSea(), clouds = createClouds(region), land = createLand(region);
const landmarks = createLandmarks(region, solid());
const towns = createTowns(region, landmarks.taken), flora = createFlora(region, landmarks.taken);
const plane = createPlane(), trails = new Trails();
scene.add(sky.mesh, land.group, sea.mesh, ...towns.meshes, landmarks.group, flora.group, clouds.mesh, plane.group, trails.mesh);

const bake = createBake(renderer, region), cast = createCast(renderer), finish = createFinish(renderer);
const flight = new Flight(region, (x, z) => Math.max(region.woods(x, z) * 11, region.built(x, z) * 19, landmarks.top(x, z))), chase = new Chase(), controls = createControls(canvas);

type LightName = keyof typeof LIGHTS;
let light: LightName = 'midday';
const setLight = (name: LightName): void => {
  light = name;
  useLight(LIGHTS[name]);
  for (const part of [sky, sea, clouds, finish]) part.use(LIGHTS[name]);
  bake();
  mark('light', name);
};
const setFinish = (kind: FinishKind): void => { finish.kind = kind; mark('finish', kind); };
function mark(group: string, value: string): void {
  for (const b of document.querySelectorAll<HTMLElement>(`[data-${group}]`)) b.setAttribute('aria-pressed', String(b.dataset[group] === value));
}
const start = (): void => {
  const [x, z] = region.toXZ(39.49, 2.627);
  flight.start(x, 62, z, -0.28);
  chase.snap(flight);
};
const resize = (): void => {
  // Paint does not need more than this many rows; the screen enlarges the rest.
  const ratio = Math.min(devicePixelRatio, 1100 / innerHeight);
  renderer.setPixelRatio(1);
  renderer.setSize(Math.round(innerWidth * ratio), Math.round(innerHeight * ratio), false);
  finish.resize(canvas.width, canvas.height);
  chase.camera.aspect = innerWidth / innerHeight;
};
addEventListener('resize', resize);
resize(); setLight(light); setFinish('paint'); start();

controls.press('Digit1', () => setFinish('paint'));
controls.press('Digit2', () => setFinish('pixel'));
controls.press('KeyT', () => setLight(light === 'midday' ? 'evening' : 'midday'));
controls.press('KeyV', () => { chase.inside = !chase.inside; });
controls.press('KeyR', start);
controls.press('KeyH', () => document.body.classList.toggle('bare'));
for (const b of document.querySelectorAll<HTMLElement>('[data-finish]')) b.onclick = () => { setFinish(b.dataset['finish'] as FinishKind); b.blur(); };
for (const b of document.querySelectorAll<HTMLElement>('[data-light]')) b.onclick = () => { setLight(b.dataset['light'] as LightName); b.blur(); };

const stats = { fps: 0, calls: 0, triangles: 0, trees: flora.count, houses: towns.count };
const tips = [new Vector3(), new Vector3()], centre = new Vector3();
let last = performance.now(), frozen = false, frames = 0, since = last;

function draw(dt: number): void {
  shared.uTime.value += dt;
  plane.group.position.copy(flight.at);
  plane.group.quaternion.copy(flight.turn);
  plane.group.updateMatrixWorld();
  plane.spin(dt);
  plane.blades.visible = !chase.inside;
  chase.update(flight, region, controls.zoom, dt);
  const { camera } = chase;
  shared.uEye.value.copy(camera.position);
  tips.forEach((t, i) => t.copy(plane.tips[i]!).applyMatrix4(plane.group.matrixWorld));
  trails.update(tips, MathUtils.smoothstep(flight.load, 0.35, 0.8), camera.position, dt);
  land.update(camera, camera.position);
  flora.update(camera, camera.position);
  renderer.info.reset();
  camera.getWorldDirection(centre).setY(0).multiplyScalar(380).add(flight.at);
  centre.y = Math.max(region.heightAt(flight.at.x, flight.at.z), 0);
  cast(scene, [sky.mesh, land.group, sea.mesh, clouds.mesh, trails.mesh, plane.disc], centre);
  finish.render(scene, camera, shared.uTime.value);
  stats.calls = renderer.info.render.calls; stats.triangles = renderer.info.render.triangles;
}

const speed = document.querySelector('#speed')!, height = document.querySelector('#height')!;
function frame(now: number): void {
  requestAnimationFrame(frame);
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  if (!frozen) for (let left = dt; left > 1e-5; left -= 1 / 120) flight.step(controls.read(), Math.min(left, 1 / 120));
  draw(dt);
  if (++frames && now - since > 500) {
    stats.fps = Math.round((frames * 1000) / (now - since)); frames = 0; since = now;
    speed.textContent = String(Math.round(flight.speed * 3.1)); height.textContent = String(Math.round((flight.at.y * 10) / 2.4));
  }
}
requestAnimationFrame(frame);
document.body.classList.add('ready');

/** For the console and the screenshots: stand the plane somewhere and hold it there. */
const game = {
  flight, chase, region, stats, controls, setLight, setFinish,
  hold(lat: number, lon: number, y: number, degrees: number, bank = 0, pitch = 0): void {
    const [x, z] = region.toXZ(lat, lon);
    frozen = true;
    flight.start(x, Math.max(y, region.heightAt(x, z) + 6), z, (-degrees * Math.PI) / 180);
    flight.bank = bank; flight.pitch = pitch; flight.step({ x: bank / 1.12, y: pitch / 0.72, throttle: 0, boost: false }, 1e-4);
    chase.snap(flight);
  },
  release(): void { frozen = false; },
};
Object.assign(window, { game });
