/**
 * The interface over a still picture, with a game that only pretends.
 *   /dev/ui.html?scene=hangar|flying&at=lat,lon&here=n   `bench` moves it from the console.
 */
import type { Game, Scene } from '../src/game.ts';
import { LANDMARKS } from '../src/landmarks/index.ts';
import type { Peer, Peers, Word } from '../src/net/peers.ts';
import { Atlas } from '../src/planet/atlas.ts';
import { xOf, zOf } from '../src/planet/chart.ts';
import { Controls } from '../src/plane/controls.ts';
import { Flight } from '../src/plane/flight.ts';
import { DEFAULT_LOOK, encodeLook, randomLook } from '../src/plane/look.ts';
import { Store } from '../src/settings.ts';
import type { Sound } from '../src/sound/sound.ts';
import { createCurtain } from '../src/ui/curtain.ts';
import { createUi } from '../src/ui/ui.ts';

const root = document.querySelector<HTMLElement>('#ui')!, canvas = document.querySelector('canvas')!, query = new URLSearchParams(location.search);
const curtain = createCurtain(root), atlas = await Atlas.load('/'), settings = new Store(encodeLook(DEFAULT_LOOK)), controls = new Controls(canvas);
const flight = new Flight({ height: () => 0, isWater: () => true, top: () => 0 }), [lat = 39.62, lon = 2.65] = query.get('at')?.split(',').map(Number) ?? [];
flight.place(xOf(lon), 210, zOf(lat), -0.7); flight.throttle = 0.62; flight.speed = 88;

const still = async (name: string): Promise<ImageBitmap> => createImageBitmap(await (await fetch(`/dev/ui.${name}.jpg`)).blob());
const [upright, wide] = await Promise.all([still('upright'), still('wide')]);
const lay = (): void => { canvas.width = innerWidth; canvas.height = innerHeight; const s = Math.max(innerWidth / wide.width, innerHeight / wide.height); canvas.getContext('2d')!.drawImage(wide, (innerWidth - wide.width * s) / 2, (innerHeight - wide.height * s) / 2, wide.width * s, wide.height * s); };
addEventListener('resize', lay); lay();

const others = new Map<number, Peer>();
const NAMES = ['Velvet Puffin', 'Zoë', 'Wandering Albatross', 'Quiet Heron', 'Mellow Tern', 'Ana', 'Cobalt Gannet', 'WWWWWWWWWWWWWWWWWWWW'], here = Number(query.get('here') ?? 3), pilots = new Map<number, Peer>();
Array.from({ length: here }, (_, i) => NAMES[i % NAMES.length]!).forEach((name, i) => {
  const pose = { x: xOf(lon + ([0.4, -0.7, 28, -80][i] ?? i * 13)), z: zOf(lat + ([0.3, -0.4, 9, 2][i] ?? -i * 2.5)), alt: 200, yaw: i * 1.7, pitch: 0, bank: 0, speed: 60, afloat: i === 1 }, peer: Peer = { id: i + 2, name, look: encodeLook(randomLook()), live: i < 2, sample: () => pose };
  pilots.set(peer.id, peer);
  // The last one is still in the hangar.
  if (i < 2 || i < here - 1) others.set(peer.id, peer);
});
/** Everybody hears; `reply` decides what becomes of our own words. */
let said: readonly Word[] = [], reply: 'said' | 'hushed' | 'lost' = 'said';
const listeners = new Set<() => void>(), told = (id: number, text: string, ago = 0): void => { said = [...said, { id, name: pilots.get(id)?.name ?? settings.value.name, look: pilots.get(id)?.look ?? settings.value.look, text, at: performance.now() - ago }]; listeners.forEach(l => l()); };
const peers: Peers = {
  status: (query.get('status') as Peers['status'] | null) ?? 'online', id: 1, count: here + 1, others, pilots, get said() { return said; }, traffic: { sent: 0, sentBytes: 0, received: 0, receivedBytes: 0 },
  async say(text) { await wait(60); if (reply === 'said') told(1, text); return reply; }, home() {}, wake() {}, send() {}, rename() {}, relook() {}, onChange(l) { listeners.add(l); return () => listeners.delete(l); }, close() {},
};
const sound = { volumes: { ...settings.value.volumes }, ready: Promise.resolve(), unlock() {}, update() {}, ui() {} } as unknown as Sound;
let scene: Scene = (query.get('scene') as Scene | null) ?? 'hangar';
const wait = (ms: number): Promise<void> => new Promise(r => setTimeout(r, ms));

const game: Game = {
  get scene() { return scene; }, inside: false, progress: 1, clock: 14, flight, controls, atlas, landmarks: [...LANDMARKS.values()], peers, settings, sound,
  labels: () => [...others.values()].filter(p => p.live).map((p, i) => ({ id: p.id, name: p.name, x: 0.64 + i * 0.12, y: 0.24 + i * 0.1 + Math.sin(performance.now() / 900 + i) * 0.01, distance: 90 + i * 420 })),
  tag: () => scene === 'hangar' ? { x: 0.63 + Math.sin(performance.now() / 2600) * 0.05, y: 0.42 } : null,
  fly() { scene = 'leaving'; setTimeout(() => { scene = 'flying'; }, 1200); },
  home() { scene = 'hangar'; },
  async travel(a, b) {
    scene = 'travelling';
    await curtain.drop(atlas.around(a, b).sort((p, q) => Math.hypot(p.lat - a, p.lon - b) - Math.hypot(q.lat - a, q.lon - b))[0]?.name ?? '');
    flight.place(xOf(b), 210, zOf(a), -0.7);
    for (let i = 0; i <= 5; i++) { curtain.progress(i / 5); await wait(200); }
    scene = 'flying';
    await curtain.lift();
  },
  picture: (w, h) => createImageBitmap(h > w ? upright : wide, { resizeWidth: w, resizeHeight: h, resizeQuality: 'high' }),
};
const ui = createUi(game, root), bench = document.querySelector('#bench')!;
for (const name of ['hangar', 'flying'] as const) { const b = document.createElement('button'); b.textContent = name; b.onclick = () => { scene = name; }; bench.append(b); }
let last = performance.now();
const frame = (now: number): void => { requestAnimationFrame(frame); const dt = Math.min((now - last) / 1000, 0.05); last = now; controls.poll(dt); if (controls.pad.touched) curtain.touch(); controls.enabled = !ui.open; ui.update(dt); };
requestAnimationFrame(frame);
if (query.has('doors')) { for (let i = 0; i <= 5; i++) { curtain.progress(i / 5, 'Unrolling the maps'); await wait(300); } void curtain.lift(); } else document.querySelector('.cover')!.remove();
Object.assign(window, { bench: { game, ui, curtain, told, reply(how: typeof reply) { reply = how; }, scene(s: Scene) { scene = s; }, press(code: string, key = code) { (document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent('keydown', { code, key, bubbles: true, cancelable: true })); }, at(px: number, py: number) { const c = document.querySelector<HTMLCanvasElement>('.map > canvas')!; for (const type of ['pointerdown', 'pointerup']) { c.setPointerCapture = () => {}; c.dispatchEvent(new PointerEvent(type, { clientX: px, clientY: py, bubbles: true, pointerId: 1 })); } } } });
