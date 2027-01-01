/** The settings, on a sheet of paper laid over the game. */
import type { Game } from '../game.ts';
import { handheld } from '../device.ts';
import type { Settings } from '../settings.ts';
import { COLOURS, decodeLook } from '../plane/look.ts';
import { button } from './buttons.ts';
import { h } from './dom.ts';
import { createKeys } from './keys.ts';
import { createPadPage } from './pad.ts';
import { choice, row, slider } from './widgets.ts';

export interface Sheet { element: HTMLElement; open: boolean; /** It shows a page that is about what is behind it. */ readonly clear: boolean; /** `from` the menu, there is a way back to it. */ show(from?: 'menu'): void; hide(on?: boolean): void; key(e: KeyboardEvent): boolean; /** Another controller, or none. */ redraw(): void; update(): void }

const CHANNELS = [['master', 'Everything'], ['engine', 'Engine'], ['world', 'Wind and sea'], ['music', 'Music']] as const;
const HOURS: [Settings['time'], string][] = [['moving', 'Moving'], ['dawn', 'Dawn'], ['midday', 'Midday'], ['evening', 'Evening'], ['night', 'Night']];

export function createSheet(game: Game, menu: () => void): Sheet {
  const { settings, sound } = game, keys = createKeys(game), pad = createPadPage(game), before = h('span', { class: 'by' }), after = h('span', { class: 'by' });
  const set = (patch: Partial<Settings>): void => { sound.ui('press'); settings.change(patch); };
  const levels = CHANNELS.map(([channel, label]) => slider(label, value => settings.change({ volumes: { ...settings.value.volumes, [channel]: value } }), () => sound.ui('press')));
  const units = choice('Units', [{ value: 'metric' as const, label: 'Kilometres' }, { value: 'imperial' as const, label: 'Miles' }], v => set({ units: v }));
  const time = choice('Time of day', HOURS.map(([value, label]) => ({ value, label })), v => set({ time: v }));
  const detail = choice('Detail', [{ value: 'auto' as const, label: 'Automatic' }, { value: 'low' as const, label: 'Less' }, { value: 'high' as const, label: 'More' }], v => set({ detail: v }));
  const yes = (label: string, key: 'minimap' | 'names' | 'chat'): ReturnType<typeof choice<string>> => choice<string>(label, [{ value: 'yes', label: 'Shown' }, { value: 'no', label: 'Hidden' }], v => set({ [key]: v === 'yes' }));
  const minimap = yes('Round chart', 'minimap'), names = yes('Pilots’ names', 'names'), chat = yes('Chat', 'chat');

  const climb = choice('Thumb up', [{ value: 'yes', label: 'Climbs' }, { value: 'no', label: 'Dives' }], v => set({ invert: v === 'yes' })), sense = slider('Looking round', value => settings.change({ mouse: 0.3 + value * 2.2 }), () => sound.ui('press'));
  const hands: [string, HTMLElement][] = handheld ? [['Touch', h('div', { class: 'page' }, row('Thumb up', climb.element, 'What the plane does when the stick goes up'), sense.element)]] : [['Keyboard', keys.element], ['Controller', pad.element]];
  const pages: [string, HTMLElement][] = [
    ...hands,
    ['Sound', h('div', { class: 'page' }, levels.map(l => l.element))],
    ['View', h('div', { class: 'page' }, row('Time of day', time.element), row('Units', units.element), row('Detail', detail.element, 'Less is faster'), row('Round chart', minimap.element), row('Pilots’ names', names.element), row('Chat', chat.element, 'What the others say, and the line to answer'))],
  ];
  const tabs = choice('Settings', pages.map(([label], value) => ({ value, label })), at => { sound.ui('move'); turn(at); }, 'tabs');
  const resume = h('button', { type: 'button', class: 'stamp', onclick: () => api.hide() }), back = h('button', { type: 'button', class: 'plain', onclick: () => { api.hide(true); menu(); } }, 'Back');
  const element = h('div', { class: 'over', hidden: true, onpointerdown: (e: Event) => { if (e.target === element) api.hide(); } },
    h('section', { class: 'sheet', role: 'dialog', tabindex: -1, 'aria-label': 'Settings' }, h('div', { class: 'leaf lined' }, h('header', {}, h('h2', {}, 'Settings'), before, tabs.element, after), h('div', { class: 'pages' }, pages.map(([, page]) => page)), h('footer', {}, back, resume))));

  /** While the light is being chosen the sheet darkens nothing. */
  const turn = (at: number): void => { tabs.set(at); keys.rest(); pages.forEach(([, page], i) => { page.hidden = i !== at; }); element.classList.toggle('clear', pages[at]![0] === 'View'); };

  settings.on(s => {
    // The planes on it are the pilot's own, in its colours.
    const { colours } = decodeLook(s.look);
    ['--body', '--wing', '--accent'].forEach((name, i) => element.style.setProperty(name, COLOURS[colours[i]!]!.hex));
    CHANNELS.forEach(([channel], i) => levels[i]!.set(s.volumes[channel]));
    climb.set(s.invert ? 'yes' : 'no'); sense.set((s.mouse - 0.3) / 2.2);
    units.set(s.units); time.set(s.time); detail.set(s.detail); minimap.set(s.minimap ? 'yes' : 'no'); names.set(s.names ? 'yes' : 'no'); chat.set(s.chat ? 'yes' : 'no');
  });
  turn(0);
  const api: Sheet = {
    element, open: false,
    get clear() { return element.classList.contains('clear'); },
    show(from) {
      if (api.open) return;
      api.open = true; element.hidden = false; sound.ui('open');
      if (!handheld && game.controls.pad.inUse && !keys.element.hidden) turn(1);
      back.hidden = from !== 'menu'; resume.textContent = game.scene === 'flying' ? 'Fly on' : 'Done';
      void element.offsetWidth; element.classList.add('shown'); element.querySelector<HTMLElement>('.sheet')!.focus({ preventScroll: true });
    },
    hide(on = false) {
      if (!api.open) return;
      api.open = false; if (!on) sound.ui('close'); keys.rest();
      element.classList.remove('shown'); (document.activeElement as HTMLElement | null)?.blur();
      setTimeout(() => { if (!api.open) element.hidden = true; }, 260);
    },
    key: e => keys.take(e), update() { if (api.open && !handheld && !pad.element.hidden) pad.update(); },
    redraw() { const { pad: held } = game.controls; pad.draw(); before.replaceChildren(...(held.inUse ? [button(held, 'leftBumper')] : [])); after.replaceChildren(...(held.inUse ? [button(held, 'rightBumper')] : [])); },
  };
  return api;
}
