/**
 * One model on a turntable, under the world's own light and finish.
 *
 *   /dev/sheet.html?landmark=<file name>            src/landmarks/<file name>.ts
 *   /dev/sheet.html?plane=<wire code>               src/plane
 *   &cockpit=1  sits in the plane; `sheet.look({ turn, up })` turns the head
 *   &hour=midday|evening|night  &turn=degrees  &up=degrees  &far=1.0  &aim=0.4  &spin=1
 *
 * `sheet.look({ turn, up, far, aim, hour })` moves it from the console; `sheet.info` counts it; `sheet.dress(code)` changes the plane.
 * A row of houses (12 units wide) and the plane stand beside a landmark for scale.
 */
import { ColorManagement, Group, LinearSRGBColorSpace, Mesh, PerspectiveCamera, PlaneGeometry, Scene, Vector3, WebGLRenderer, type BufferGeometry, type Object3D } from 'three';
import { createCast } from '../src/render/cast.ts';
import { createFinish } from '../src/render/finish.ts';
import { shared } from '../src/render/glsl.ts';
import { Weather } from '../src/moods/index.ts';
import { Model, solid } from '../src/render/model.ts';
import { createSky } from '../src/planet/sky.ts';

ColorManagement.enabled = false;
const query = new URLSearchParams(location.search), canvas = document.querySelector('canvas')!;
const renderer = new WebGLRenderer({ canvas, antialias: false });
renderer.outputColorSpace = LinearSRGBColorSpace;
renderer.autoClear = false;
const scene = new Scene(), camera = new PerspectiveCamera(35, 1, 0.5, 40000), finish = createFinish(renderer), cast = createCast(renderer), sky = createSky(renderer);
const material = solid(), stand = new Group();
const view = { turn: 35, up: 14, far: 1, aim: 0.42, hour: 'midday', ...Object.fromEntries([...query].map(([k, v]) => [k, Number.isNaN(Number(v)) || v === '' ? v : Number(v)])) } as { turn: number; up: number; far: number; aim: number; hour: string; spin?: number };

const landmarks = import.meta.glob<{ default: { name: string; build(): BufferGeometry } }>('../src/landmarks/*.ts');
let dress: ((code: string) => void) | undefined, seat: Vector3 | undefined, size = 10, tall = 10, name = '', tick: ((dt: number) => void) | undefined;
const slug = query.get('landmark');
if (slug) {
  const landmark = (await landmarks[`../src/landmarks/${slug}.ts`]!()).default, geometry = landmark.build();
  geometry.computeBoundingBox();
  const box = geometry.boundingBox!;
  size = Math.max(box.max.x - box.min.x, box.max.z - box.min.z, box.max.y * 1.2); tall = box.max.y; name = landmark.name;
  stand.add(new Mesh(geometry, material));
  const houses = new Model();
  for (let i = 0; i < 4; i++) houses.box(i % 2 ? '#fbe8c4' : '#f2c78a', 11, 8 + i, 10, box.max.x + 14 + i * 14, 0, box.max.z * 0.6).gable('#d9683f', 12, 3, 11, box.max.x + 14 + i * 14, 8 + i, box.max.z * 0.6);
  stand.add(new Mesh(houses.build(), material));
} else if (query.has('plane')) {
  const modules = import.meta.glob<{ showPlane(code: string): { object: Object3D; size: number; name: string; tick(dt: number): void; dress(code: string): void; plane: { inside(on: boolean): void; eye: Vector3 } } }>('../src/plane/show.ts');
  const shown = (await modules['../src/plane/show.ts']!()).showPlane(query.get('plane')!);
  stand.add(shown.object); size = shown.size; tall = size * 0.4; name = shown.name; tick = shown.tick; dress = shown.dress;
  if (query.has('cockpit')) { shown.plane.inside(true); seat = shown.plane.eye; view.turn = view.up = 0; camera.fov = 62; camera.near = 0.1; }
}
const floor = new Mesh(new Model().add(new PlaneGeometry(size * 12, size * 12).rotateX(-Math.PI / 2), '#d9c98c').build(), material);
floor.position.y = query.has('plane') ? -size * 0.35 : 0;
scene.add(sky.mesh, floor, stand);

// The sun and the colours of an hour, by the same clock as the game's; &mood= is a mood's number.
const CLOCK: Record<string, number> = { dawn: 7, midday: 13.6, evening: 18.9, night: 23.5 }, weather = new Weather();
const share = new Float32Array(18); share[Number(query.get('mood') ?? 0)] = 1; weather.drift(share, Infinity);
const HOURS = Object.fromEntries(Object.entries(CLOCK).map(([name, clock]) => [name, () => { const seen = weather.set(clock, 40); sky.use(seen.light, seen.air); }]));
let hour = '';
const resize = (): void => {
  renderer.setSize(innerWidth, innerHeight, false); finish.resize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
};
addEventListener('resize', resize); resize();
let last = performance.now();
function frame(now: number): void {
  requestAnimationFrame(frame);
  const dt = Math.min((now - last) / 1000, 0.05); last = now;
  if (hour !== view.hour) HOURS[(hour = view.hour)]!();
  if (view.spin) view.turn += dt * 20;
  tick?.(dt);
  shared.uTime.value += dt;
  const a = (view.turn * Math.PI) / 180, b = (view.up * Math.PI) / 180, r = size * 2.1 * view.far, aim = tall * view.aim;
  camera.position.set(Math.sin(a) * Math.cos(b) * r, aim + Math.sin(b) * r, Math.cos(a) * Math.cos(b) * r);
  camera.lookAt(0, aim, 0);
  if (seat) { camera.position.copy(seat); camera.rotation.set(b, a, 0, 'YXZ'); }
  camera.updateMatrixWorld();
  shared.uEye.value.copy(camera.position);
  renderer.info.reset();
  cast(scene, [sky.mesh, floor], new Vector3(0, 0, 0));
  finish.render(scene, camera);
}
requestAnimationFrame(frame);
let triangles = 0;
stand.children[0]?.traverse(o => { const g = (o as Mesh).geometry as BufferGeometry | undefined; if (g) triangles += (g.index?.count ?? g.getAttribute('position').count) / 3; });
document.querySelector('p')!.textContent = `${name} · ${triangles} triangles · ${size.toFixed(0)} across · ${tall.toFixed(0)} tall`;
Object.assign(window, { sheet: { look: (v: Partial<typeof view>) => Object.assign(view, v), dress, info: { name, triangles, size, tall } } });
