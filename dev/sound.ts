import { createSound, type Channel, type SoundState, type Touch } from '../src/sound/sound.ts';

/** Flying alone at noon over nothing much. */
export const REST: SoundState = {
  flying: true, inside: false, afloat: false, menu: false, throttle: 0.6, speed: 0.55, boost: 0, load: 0, altitude: 60, height: 60,
  sea: 0, woods: 0, town: 0, night: 0, rain: 0, thunder: 0, touch: 'none', others: [],
};
export const SCENES: Record<string, Partial<SoundState>> = {
  hangar: { menu: true, flying: false, throttle: 0, speed: 0, altitude: 0, height: 0, sea: 0.5 },
  cruise: {}, coast: { altitude: 12, height: 12, sea: 0.9 }, woods: { altitude: 12, woods: 1 },
  town: { altitude: 14, town: 1, woods: 0.2 }, night: { altitude: 12, woods: 0.7, night: 1 },
  high: { altitude: 380, height: 380, speed: 0.7 }, boost: { boost: 1, throttle: 1, speed: 1 }, turn: { load: 1, speed: 0.7 },
  cockpit: { inside: true }, afloat: { afloat: true, throttle: 0, speed: 0, altitude: 0, height: 0, sea: 1 },
  taxi: { afloat: true, throttle: 0.35, speed: 0.25, altitude: 0, height: 0, sea: 1 },
  company: { others: [{ distance: 30, pan: -0.6, speed: 0.6 }, { distance: 90, pan: 0.7, speed: 0.5 }] },
};
const state: SoundState = { ...REST }, sound = createSound({ heard: n => { if (n.part === 'tune') by('notes').textContent = `${n.piece}: ${n.voice} ${n.midi}`; } });
const by = (id: string): HTMLElement => document.getElementById(id)!, syncs: (() => void)[] = [], sync = (): void => syncs.forEach(update => update());
function button(to: string, text: string, press: () => void): HTMLButtonElement {
  const node = document.createElement('button');
  node.textContent = text;
  node.onclick = () => { sound.unlock(); press(); sync(); };
  by(to).append(node);
  return node;
}
function slider<K extends string>(to: string, values: Record<K, number>, key: K, max = 1): void {
  const label = document.createElement('label'), input = document.createElement('input'), out = document.createElement('output');
  Object.assign(input, { type: 'range', min: '0', max: String(max), step: String(max / 100) });
  input.oninput = () => { values[key] = Number(input.value) as Record<K, number>[K]; sync(); };
  by(to).append(label);
  label.append(key, input, out);
  syncs.push(() => { input.value = String(values[key]); out.value = values[key].toFixed(2); });
}
for (const [name, scene] of Object.entries(SCENES)) button('scenes', name, () => Object.assign(state, REST, scene));
for (const key of ['flying', 'inside', 'afloat', 'menu'] as const) {
  const node = button('flags', key, () => { state[key] = !state[key]; });
  syncs.push(() => node.setAttribute('aria-pressed', String(state[key])));
}
for (const kind of ['splash', 'leave'] as const) button('events', kind, () => { state.touch = kind; });
for (const kind of ['move', 'press', 'open', 'close', 'shutter'] as Touch[]) button('events', kind, () => sound.ui(kind));
for (const key of ['throttle', 'speed', 'boost', 'load', 'sea', 'woods', 'town', 'night'] as const) slider('sliders', state, key);
for (const key of ['altitude', 'height'] as const) slider('sliders', state, key, 500);
for (const key of Object.keys(sound.volumes) as Channel[]) slider('volumes', sound.volumes, key);
sync();
let last = performance.now();
requestAnimationFrame(function frame(now): void {
  sound.update(state, Math.min(0.1, (now - last) / 1000));
  state.touch = 'none';
  last = requestAnimationFrame(frame) && now;
});
