import './ui/ui.css';
import { BufferGeometry, ColorManagement, Euler, Group, LinearSRGBColorSpace, MathUtils, Mesh, Quaternion, Scene, Vector3, WebGLRenderer } from 'three';
import type { Game, Scene as Stage } from './game.ts';
import { DUG, createHangar, HANGAR, LEAVING } from './hangar/hangar.ts';
import { createPeers } from './net/peers.ts';
import { SKY_URL } from './net/url.ts';
import { createPlane, warmPlanes } from './plane/body.ts';
import { Chase } from './plane/chase.ts';
import { Controls } from './plane/controls.ts';
import { Flight } from './plane/flight.ts';
import { DEFAULT_LOOK, decodeLook, encodeLook } from './plane/look.ts';
import { Others } from './plane/others.ts';
import { Ribbon } from './plane/trails.ts';
import { Wake } from './plane/wake.ts';
import { Atlas } from './planet/atlas.ts';
import { EDGE_LATITUDE, latOf, lonOf, scaleAt, xOf, zOf } from './planet/chart.ts';
import { createPlanet, landmarks } from './planet/planet.ts';
import { createCast } from './render/cast.ts';
import { createFinish } from './render/finish.ts';
import { shared } from './render/glsl.ts';
import { Clock, Detail } from './rhythm.ts';
import { Store } from './settings.ts';
import { createSound } from './sound/sound.ts';
import { createCurtain } from './ui/curtain.ts';
import { sorry } from './ui/sorry.ts';
import { createUi } from './ui/ui.ts';

const { smoothstep, clamp } = MathUtils;
// Colours are mixed as a printer mixes them: display values in, display values out.
ColorManagement.enabled = false;

const canvas = document.querySelector('canvas')!, page = document.querySelector<HTMLElement>('#ui')!, base = import.meta.env.BASE_URL;
const curtain = createCurtain(page), atlasLoading = Atlas.load(base).catch((error: unknown) => {
  sorry('The atlas did not arrive', 'The names and the borders of the world are still on their way. Look at your connection, then ask for them again.', 'Ask again');
  throw error;
});
const renderer = ((): WebGLRenderer => {
  try { return new WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); } catch (error) {
    sorry('This browser cannot paint', 'planeteer is painted with WebGL 2. Turn on hardware acceleration in the browser\'s settings, or open it in another browser.');
    throw error;
  }
})();
renderer.outputColorSpace = LinearSRGBColorSpace;
renderer.autoClear = false;
renderer.info.autoReset = false;

const settings = new Store(encodeLook(DEFAULT_LOOK)), atlas = await atlasLoading;
const scene = new Scene(), planet = createPlanet(renderer, atlas, base, DUG), hangar = createHangar();
const plane = createPlane(decodeLook(settings.value.look)), wake = new Wake(), sound = createSound();
const strokes = [0, 1].map(() => new Ribbon({ points: 80, every: 0.03, width: 0.05, spread: 0.13, opacity: 0.8 }));
const peers = createPeers({ url: SKY_URL, name: settings.value.name, look: settings.value.look }), others = new Others(peers);
scene.add(planet.group, hangar.group, plane.group, wake.group, others.group, ...strokes.map(s => s.mesh));
// Nothing of the town's stands at the hangar, nor in the water the plane slides out to.
for (const [ahead, round] of [[0, 40], [60, 44]] as const) {
  const z = zOf(HANGAR.lat), way = (-HANGAR.heading * Math.PI) / 180, off = ahead / scaleAt(z);
  planet.stand.reserve(xOf(HANGAR.lon) - Math.sin(way) * off, z - Math.cos(way) * off, round);
}
const cast = createCast(renderer), finish = createFinish(renderer), clock = new Clock(), detail = new Detail();
const controls = new Controls(canvas), chase = new Chase(), { camera } = chase;
const flight: Flight = new Flight({ height: (x, z) => planet.layers.height(x, z), isWater: (x, z) => planet.layers.isWater(x, z), swell: (x, z) => planet.swell(x, z), top: (x, z) => Math.max(planet.top(x, z), hangar.group.visible ? hangar.top((x - flight.x) * scaleAt(z), (z - flight.z) * scaleAt(z)) : 0) });

/** Units round the plane where everything has to stand before the curtain opens, and map units: towards the poles the ground that is fine enough covers less. Then the seconds it waits when nothing more comes, or at all. */
const STANDING = 2600, STANDING_MU = 8000, PATIENCE = 12, LONGEST = 30;
let stage: Stage = 'loading', settling = false, leaving = 0, fresh = true, held = false, curtained = true, eager = false, lost = false, primed = false;
const stats = { fps: 0, calls: 0, triangles: 0, worst: 0, settled: 0 };
const centre = new Vector3(), tip = new Vector3(), lean = new Quaternion();

let wide = 0, high = 0;
const resize = (width = Math.max(wide = canvas.clientWidth, 64), height = Math.max(high = canvas.clientHeight, 64), rows = detail.rows): void => {
  // Paint does not need more than so many rows; the screen enlarges the rest.
  const ratio = Math.min(devicePixelRatio, rows / height);
  renderer.setPixelRatio(1);
  renderer.setSize(Math.round(width * ratio), Math.round(height * ratio), false);
  finish.resize(canvas.width, canvas.height);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
};
// A window carried to a screen of another density keeps its size and is told nothing else.
const watchDensity = (): void => matchMedia(`(resolution: ${devicePixelRatio}dppx)`).addEventListener('change', () => { resize(); watchDensity(); }, { once: true });
watchDensity();
canvas.addEventListener('webglcontextlost', () => {
  lost = true; sound.volumes.master = 0;
  sorry('The paint has run', 'The graphics card let go of the picture. A fresh sheet puts it right.', 'Paint it again');
});
detail.onChange = () => resize();

settings.on(s => {
  controls.keys = s.keys; controls.invert = s.invert; controls.sense = s.mouse; controls.flip = s.flip;
  Object.assign(sound.volumes, s.volumes);
  clock.hold = s.time; detail.wish = s.detail;
  const look = decodeLook(s.look);
  plane.setLook(look); hangar.receive(look.frame);
  peers.rename(s.name); peers.relook(s.look);
});
// A finger counts as a hand only once it is lifted.
for (const kind of ['pointerdown', 'pointerup', 'keydown'] as const) addEventListener(kind, () => sound.unlock(), { capture: true });

/** Waits for the ground, and then for what stands on it. */
const settle = async (note?: string): Promise<void> => {
  let began = performance.now(), moved = began, best = 0;
  settling = true;
  for (;;) {
    await new Promise(r => setTimeout(r, 60));
    const now = performance.now();
    // Nothing loads into a hidden page.
    if (document.hidden) began = moved = now;
    // One tile is a small share of them all, but not the one it stands on.
    // Until a frame has gone by, the planet still answers for the last place.
    const ground = fresh ? 0 : Math.min(planet.layers.settled() / 0.97, 1), firm = ground === 1 && planet.layers.grade(flight.x, flight.z) === 0;
    const share = ground * 0.6 + (firm ? Math.min(planet.stands() / Math.min(STANDING, STANDING_MU * scaleAt(flight.z)), 1) * 0.4 : 0);
    if (share > best + 0.001) { best = share; moved = now; curtain.progress(best, note); }
    if (share >= 1 || now - moved > PATIENCE * 1000 || now - began > LONGEST * 1000) break;
  }
  settling = false;
  // The first picture of a place takes its time: it is made before the curtain moves.
  for (let i = 0; i < 3; i++) await new Promise(r => setTimeout(r, 50));
};
/** Puts the plane where the hangar has it: on the trolley, or on the water at the end of the slip. */
const onTrolley = (): void => {
  const at = hangar.pose(leaving), way = (-HANGAR.heading * Math.PI) / 180, scale = scaleAt(zOf(HANGAR.lat)), was = { x: flight.x, y: flight.y, z: flight.z };
  const x = xOf(HANGAR.lon) - (Math.sin(way) * at.ahead) / scale, z = zOf(HANGAR.lat) - (Math.cos(way) * at.ahead) / scale;
  flight.place(x, at.y, z, at.yaw, at.afloat);
  flight.y = at.y; flight.pitch = at.pitch; flight.speed = at.speed;
  flight.turn.setFromEuler(new Euler(at.pitch, at.yaw, 0, 'YXZ'));
  if (stage === 'leaving') flight.moved.set((x - was.x) * scale, at.y - was.y, (z - was.z) * scale);
};
const toHangar = (): void => {
  leaving = 0; eager = false; onTrolley(); flight.throttle = 0; controls.look.yaw = controls.look.pitch = 0; fresh = true; chase.inside = false; stage = 'hangar'; peers.home();
  wake.group.visible = true; strokes.forEach(s => s.clear());
};

/** One journey at a time, with the plane's keys and the doors left alone until it is over. */
const journey = async (go: () => Promise<void>): Promise<void> => {
  if (curtained || (stage !== 'flying' && stage !== 'hangar')) return;
  curtained = true; stage = 'travelling';
  try { await go(); await curtain.lift(); } finally { curtained = false; }
};

const game: Game = {
  get scene() { return stage; },
  get inside() { return chase.inside; },
  get progress() { return planet.layers.settled(); },
  get clock() { return clock.hour; },
  flight, controls, atlas, landmarks, peers, settings, sound,
  labels: () => others.labels,
  tag() {
    if (stage !== 'hangar') return null;
    tip.set(0, plane.eye.y + 0.75, plane.eye.z).applyMatrix4(plane.group.matrixWorld).project(camera);
    return { x: (tip.x + 1) / 2, y: (1 - tip.y) / 2 };
  },
  fly() { eager = stage === 'hangar'; },
  home: () => journey(async () => { await curtain.drop('The hangar'); toHangar(); await settle(); }),
  travel: (place, lon, { altitude, heading } = {}) => journey(async () => {
    const lat = clamp(place, 1 - EDGE_LATITUDE, EDGE_LATITUDE - 1);
    const near = planet.stand.nearest(xOf(lon), zOf(lat)), seen = near && near.far < 600 ? near.landmark : null;
    const name = seen?.name ?? atlas.around(lat, lon).sort((a, b) => Math.hypot(a.lat - lat, a.lon - lon) - Math.hypot(b.lat - lat, b.lon - lon))[0]?.name ?? atlas.region(lat, lon) ?? '';
    await curtain.drop(name); detail.renew();
    curtain.progress(0, name);
    // It comes in with the light at its back, a little way off, looking at the place.
    const sun = shared.uSun.value, way = heading === undefined ? Math.atan2(-sun.x, sun.z) + 0.6 : (heading * Math.PI) / 180;
    const off = (seen ? 420 + seen.keep * 3 : 500) / scaleAt(zOf(lat));
    flight.place(xOf(lon) - Math.sin(way) * off, altitude ?? 150, zOf(lat) + Math.cos(way) * off, -way);
    chase.snap(flight); fresh = true; strokes.forEach(s => s.clear());
    await settle(name);
    const ground = Math.max(planet.layers.height(flight.x, flight.z), planet.layers.height(xOf(lon), zOf(lat)), 0);
    flight.y = ground + (altitude ?? 130); chase.snap(flight);
    await new Promise(r => setTimeout(r, 700));
    stage = 'flying';
  }),
  async picture(width, height) {
    // The bitmap is taken at once, so the screen never shows a picture of another size.
    try { resize(width, height, height); draw(0); return createImageBitmap(canvas); } finally { resize(); draw(0); }
  },
};
const ui = createUi(game, page);
controls.onFree = () => ui.pause();
controls.on('view', () => { if (stage === 'flying') chase.inside = !chase.inside; });

/** The plane's own business: standing in the hangar, sliding out of it, or flying. */
function move(dt: number): void {
  if (stage === 'flying' && !held) { flight.step(controls.read(), dt); return; }
  flight.moved.set(0, 0, 0); flight.touch = 'none';
  if (stage === 'hangar') { onTrolley(); if (eager && !curtained) { stage = 'leaving'; eager = false; } }
  if (stage !== 'leaving') return;
  const over = Math.max(leaving + dt / LEAVING - 1, 0) * LEAVING;
  leaving = Math.min(leaving + dt / LEAVING, 1);
  const wet = flight.afloat; onTrolley();
  flight.touch = flight.afloat && !wet ? 'splash' : 'none';
  // What is left of the last frame is already flown, or the handover would show.
  if (leaving === 1) { stage = 'flying'; flight.step(controls.read(), over); chase.snap(flight); }
}

/** Afloat, the plane leans with the slope of the swell under it. */
function rock(x: number, z: number): void {
  const reach = 3.5 / scaleAt(z), east = planet.swell(x + reach, z) - planet.swell(x - reach, z), south = planet.swell(x, z + reach) - planet.swell(x, z - reach);
  plane.group.quaternion.premultiply(lean.setFromEuler(new Euler(south / 7, 0, -east / 7)));
}

function draw(dt: number): void {
  shared.uTime.value += dt;
  const { x, z } = flight, inHangar = stage === 'hangar' || stage === 'leaving' || stage === 'loading';
  flight.waterline = -plane.waterline;
  if (fresh) wake.clear();
  planet.prepare(x, z, clock.hour, dt, fresh, settling); fresh = false;
  plane.group.position.set(0, flight.y, 0); plane.group.quaternion.copy(flight.turn);
  if (flight.afloat) rock(x, z);
  plane.group.updateMatrixWorld();
  plane.animate({ aileron: flight.stick.roll, elevator: flight.stick.pitch, rudder: flight.stick.yaw, throttle: stage === 'hangar' ? -1 : stage === 'leaving' ? leaving * 0.5 : 0.25 + flight.throttle * 0.6 + flight.boost * 0.15 }, dt);
  plane.inside(chase.inside && stage === 'flying');
  plane.lamplit = inHangar ? 1 - smoothstep(leaving, 0.55, 0.85) : 0;
  plane.gauges(clamp(flight.speed / 260, 0, 1), clamp(flight.y / 3300, 0, 1), -flight.yaw, flight.pitch, flight.bank);
  hangar.group.visible = inHangar || stage === 'flying';
  if (hangar.group.visible) {
    const s = scaleAt(zOf(HANGAR.lat));
    hangar.group.position.set((xOf(HANGAR.lon) - x) * s, 0, (zOf(HANGAR.lat) - z) * s);
    hangar.group.visible = Math.hypot(hangar.group.position.x, hangar.group.position.z) < 5000;
    if (hangar.group.visible) hangar.update(dt);
  }
  if (inHangar) hangar.frame(camera, leaving, controls.look, controls.zoom, dt);
  else { if (camera.view?.enabled) camera.clearViewOffset(); chase.update(flight, controls, plane.eye, (px, pz) => planet.under(px, pz, flight), dt); }
  shared.uEye.value.copy(camera.position);
  strokes.forEach((s, i) => s.update(tip.copy(plane.tips[i]!).applyMatrix4(plane.group.matrixWorld), stage === 'flying' && !flight.afloat ? smoothstep(flight.load + flight.boost * 0.4, 0.4, 0.95) : 0, camera.position, flight.moved, dt));
  wake.update(flight, dt, plane.beam, planet.layers.isWater(x, z) ? Math.max(planet.layers.height(x, z), 0) : NaN);
  attempt('others', () => others.update(flight, camera, performance.now(), dt));
  attempt('planet', () => planet.show(x, z, camera, dt, settling));

  // Behind the curtain nobody sees the picture, and a phone needs all it has for what is being built.
  if (!primed || settling) return;
  renderer.info.reset();
  camera.getWorldDirection(centre).setY(0).multiplyScalar(inHangar ? 40 : 380);
  centre.y = Math.max(planet.layers.height(x, z), 0);
  cast(scene, [...planet.hidden, wake.group, ...strokes.map(s => s.mesh), others.group], centre);
  finish.render(scene, camera, chase.inside && stage === 'flying' ? plane.group : null);
  stats.calls = renderer.info.render.calls; stats.triangles = renderer.info.render.triangles; stats.settled = planet.layers.settled();
}

function listen(dt: number): void {
  const cover = planet.layers.cover(flight.x, flight.z), ground = Math.max(planet.layers.height(flight.x, flight.z), 0), menu = stage !== 'flying';
  sound.update({
    flying: !menu, inside: chase.inside, afloat: flight.afloat, menu, throttle: flight.throttle, speed: clamp(flight.speed / 118, 0, 1), boost: flight.boost, load: clamp(flight.load, 0, 1),
    altitude: flight.y - ground, height: flight.y, sea: clamp(1 - planet.layers.coast(flight.x, flight.z) / 160, 0, 1), woods: cover.woods, town: cover.built, night: shared.uNight.value, rain: planet.showers.wet, thunder: planet.showers.thunder,
    touch: flight.touch, others: others.heard(camera),
  }, dt);
}

const failed = new Set<string>();
/** One part that fails does not take the flight with it; it is told once and tried again the next frame. */
function attempt(what: string, work: () => void): void {
  try { work(); } catch (error) { if (!failed.has(what)) { failed.add(what); console.error(`The ${what} failed`, error); } }
}

let last = performance.now(), frames = 0, since = last;
function frame(now: number): void {
  if (lost) return;
  requestAnimationFrame(frame);
  const took = now - last, dt = Math.min(took / 1000, 0.05);
  last = now;
  // A phone may tell of a turn before its page has the new size, or not at all: the canvas itself is asked.
  if (canvas.clientWidth !== wide || canvas.clientHeight !== high) resize();
  stats.worst = Math.max(stats.worst, took);
  controls.poll(dt);
  if (controls.pad.touched) { sound.unlock(); curtain.touch(); }
  controls.enabled = !ui.open && (stage === 'flying' || stage === 'hangar');
  controls.capture(!ui.open && !page.hidden && (stage === 'flying' || stage === 'leaving' || stage === 'travelling'));
  clock.tick(dt); if (!curtained) detail.watch(took);
  attempt('flight', () => move(dt));
  if (stage === 'flying') peers.send({ x: flight.x, z: flight.z, alt: flight.y, yaw: flight.yaw, pitch: flight.pitch, bank: flight.bank, speed: Math.max(flight.speed, 0), afloat: flight.afloat });
  attempt('picture', () => draw(dt)); attempt('sound', () => listen(dt)); attempt('interface', () => ui.update(dt));
  if (++frames && now - since > 500) { stats.fps = Math.round((frames * 1000) / (now - since)); frames = 0; since = now; }
}

/** For the console and the screenshots: hold the plane somewhere, at an hour. */
const tools = {
  game, flight, plane, chase, planet, scene, layers: planet.layers, stats, controls, atlas, shared, renderer, settings, clock,
  hour(h: number): void { clock.set(h); },
  hold(lat: number, lon: number, y: number, degrees: number, roll = 0): void {
    held = true; fresh = true; stage = 'flying';
    flight.place(xOf(lon), y, zOf(lat), (-degrees * Math.PI) / 180);
    flight.bank = roll; chase.snap(flight);
  },
  release(): void { held = false; },
  async ready(): Promise<number> {
    const t = performance.now();
    await settle();
    // Never under the hills.
    const least = planet.layers.height(flight.x, flight.z) + 25;
    if (held && flight.y < least) { flight.y = least; chase.snap(flight); fresh = true; }
    await new Promise(r => setTimeout(r, 900));
    return Math.round(performance.now() - t);
  },
  /** Milliseconds the machine needs to paint this frame, whatever the screen's own rhythm. */
  cost(times = 40): number {
    const gl = renderer.getContext(), dot = new Uint8Array(4), wait = (): void => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot);
    draw(0); wait();
    const began = performance.now();
    for (let i = 0; i < times; i++) draw(1e-4);
    wait();
    return Math.round(((performance.now() - began) / times) * 100) / 100;
  },
  where: () => [latOf(flight.z), lonOf(flight.x), flight.y],
};
Object.assign(window, { game: tools });

resize();
const at = new URLSearchParams(location.search).get('at')?.split(',').map(Number);
toHangar();
if (at) { clock.set(at[4] ?? 13); tools.hold(at[0]!, at[1]!, at[2] ?? 200, at[3] ?? 0); } else stage = 'loading';
requestAnimationFrame(frame);
while (warmPlanes()) await new Promise(r => setTimeout(r));
// The machine makes every brush ready at once, off to a side, or a first visit stops at each new thing it sees.
{
  const spare = new Group(), nothing = new BufferGeometry();
  spare.add(...planet.towns.paints.map(paint => new Mesh(nothing, paint))); scene.add(spare);
  await Promise.race([Promise.all([renderer.compileAsync(scene, camera), finish.prime()]), new Promise(r => setTimeout(r, 12000))]);
  scene.remove(spare); primed = true;
}
await settle();
if (stage === 'loading') stage = 'hangar';
if (at) page.hidden = true; else await curtain.lift();
curtained = false;
