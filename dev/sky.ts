/**
 * A sheet of skies over an open sea: one cell a region and an hour.
 *
 *   /dev/sky.html?cells=riviera,18.9,0,60;polar,23,40,300&cols=3&size=640x360
 *   a cell is: mood, hour, degrees from the sun, height of the eye, [pitch], [place on the chart]
 *   &shapes=0|1|2 stands every cloud there is in front of the eye, at that grain
 */
import { BufferAttribute, ColorManagement, DataArrayTexture, FloatType, Group, InstancedBufferAttribute, InstancedBufferGeometry, LinearSRGBColorSpace, Mesh, PerspectiveCamera, RedFormat, Scene, type ShaderMaterial, WebGLRenderer } from 'three';
import { MOODS, Weather } from '../src/moods/index.ts';
import { scaleAt, zOf } from '../src/planet/chart.ts';
import { GRAINS, sculpt, SHAPES } from '../src/planet/cloud-shapes.ts';
import { createClouds } from '../src/planet/clouds.ts';
import { createShade } from '../src/planet/overcast.ts';
import { createSea } from '../src/planet/sea.ts';
import { createSky } from '../src/planet/sky.ts';
import { createFinish } from '../src/render/finish.ts';
import { LAYERS, shared } from '../src/render/glsl.ts';

ColorManagement.enabled = false;
const query = new URLSearchParams(location.search), cells = (query.get('cells') ?? 'riviera,18.9,0,60').split(';').map(c => c.split(','));
const cols = Number(query.get('cols') ?? 3), [width, height] = (query.get('size') ?? '640x360').split('x').map(Number) as [number, number];
const renderer = new WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.outputColorSpace = LinearSRGBColorSpace; renderer.autoClear = false; renderer.setSize(width, height, false);
const page = document.createElement('canvas'), pen = page.getContext('2d')!;
page.width = cols * (width + 4); page.height = Math.ceil(cells.length / cols) * (height + 4); document.body.append(page);

/** A chart that is open sea everywhere. */
const flat = (value: number[]): DataArrayTexture => { const t = new DataArrayTexture(new Uint8Array(Array.from({ length: LAYERS }, () => value).flat()), 1, 1, LAYERS); t.needsUpdate = true; return t; };
const bed = new DataArrayTexture(new Float32Array(LAYERS).fill(-60), 1, 1, LAYERS); bed.format = RedFormat; bed.type = FloatType; bed.needsUpdate = true;
shared.uWeights.value = shared.uBaked.value = flat([255, 255, 255, 255]); shared.uCoverA.value = shared.uCoverB.value = flat([0, 0, 0, 0]); shared.uHeights.value = bed;
shared.uLayer.value.forEach((v, l) => v.set(0.5, 0.5, 1 / (8192 * 2 ** l)));

const scene = new Scene(), camera = new PerspectiveCamera(50, width / height, 1, 42000), finish = createFinish(renderer), weather = new Weather();
const sky = createSky(renderer), sea = createSea(), clouds = createClouds(() => 0, createShade(renderer));
scene.add(sky.mesh, sea.mesh, clouds.group); finish.resize(width, height);
const share = new Float32Array(MOODS.length);
export const paint = (times = 1): void => cells.forEach(([mood, hour, turn, high, pitch, place], i) => {
  share.fill(0); share[MOODS.findIndex(m => m.name === mood)] = 1; weather.drift(share, Infinity);
  const x = Number(place ?? i * 90000 + 50000), z = zOf(40), seen = weather.set(Number(hour), 40, x, z), y = Number(high);
  shared.uScale.value = scaleAt(z); shared.uFocusHigh.value.set(0, 0); shared.uFocusLow.value.set(x % 8192, z % 8192); shared.uFocus.value.copy(shared.uFocusLow.value);
  const sun = shared.uDiscAt.value, way = Math.atan2(-sun.x, -sun.z) - (Number(turn) * Math.PI) / 180;
  camera.position.set(0, y, 0); camera.rotation.set((Number(pitch ?? 0) * Math.PI) / 180, way, 0, 'YXZ'); camera.updateMatrixWorld(); camera.updateProjectionMatrix();
  shared.uEye.value.copy(camera.position);
  sky.use(seen.light, seen.air); sea.use(seen.light, seen.land); clouds.use(seen.light, seen.air);
  for (let t = 0; t < times; t++) { sky.update(x, z, 0.016); clouds.update(x, z, camera, 0.016, t === 0); shared.uTime.value += 0.016; finish.render(scene, camera); }
  pen.drawImage(renderer.domElement, (i % cols) * (width + 4), Math.floor(i / cols) * (height + 4));
});
if (query.has('shapes')) {
  const grain = Number(query.get('shapes')), material = (clouds.group.children[0] as Mesh).material as ShaderMaterial, row = new Group();
  SHAPES.forEach(([kind, seed], i) => {
    const skin = sculpt(kind, seed, GRAINS[grain]!), g = new InstancedBufferGeometry();
    g.setAttribute('position', new BufferAttribute(skin.position, 3)); g.setAttribute('facing', new BufferAttribute(skin.normal, 4, true)); g.setAttribute('broad', new BufferAttribute(skin.broad, 4, true)); g.setIndex(new BufferAttribute(skin.index, 1));
    g.setAttribute('iPlace', new InstancedBufferAttribute(new Float32Array([((i % 4) - 1.5) * 720, 0, -2300, 300]), 4)); g.setAttribute('iTurn', new InstancedBufferAttribute(new Float32Array([0, 1, i * 3, 1]), 4)); g.instanceCount = 1;
    const mesh = new Mesh(g, material); mesh.frustumCulled = false; row.add(mesh);
  });
  scene.add(row); scene.remove(clouds.group); clouds.update = () => { row.rotation.y = 0; const e = camera.rotation.y; row.children.forEach((m, i) => { const p = (m as Mesh<InstancedBufferGeometry>).geometry.getAttribute('iPlace'), x = ((i % 4) - 1.5) * 720, z = -2300; p.setXYZW(0, Math.cos(e) * x + Math.sin(e) * z, 1020 - Math.floor(i / 4) * 470, -Math.sin(e) * x + Math.cos(e) * z, 300); p.needsUpdate = true; (m as Mesh<InstancedBufferGeometry>).geometry.getAttribute('iTurn').setX(0, -e); (m as Mesh<InstancedBufferGeometry>).geometry.getAttribute('iTurn').needsUpdate = true; }); };
}
paint();
Object.assign(window, { paint, weather, shared, MOODS, clouds, sea, sky, renderer, scene, camera, finish });
document.title = 'ready';
