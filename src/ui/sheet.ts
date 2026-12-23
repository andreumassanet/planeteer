/** The settings, on a sheet of paper laid over the game. */
import type { Game } from '../game.ts';
import { cleanName } from '../net/peers.ts';
import type { Settings } from '../settings.ts';
import { h } from './dom.ts';
import { createKeys } from './keys.ts';
import { choice, row, slider } from './widgets.ts';

export interface Sheet { element: HTMLElement; open: boolean; show(): void; hide(): void; key(e: KeyboardEvent): boolean }

const CHANNELS = [['master', 'Everything'], ['engine', 'Engine'], ['world', 'Wind and sea'], ['music', 'Music']] as const;
const HOURS: [Settings['time'], string][] = [['moving', 'Moving'], ['dawn', 'Dawn'], ['midday', 'Midday'], ['evening', 'Evening'], ['night', 'Night']];

export function createSheet(game: Game): Sheet {
  const { settings, sound } = game, keys = createKeys(game);
  const set = (patch: Partial<Settings>): void => { sound.ui('press'); settings.change(patch); };
  const levels = CHANNELS.map(([channel, label]) => slider(label, value => settings.change({ volumes: { ...settings.value.volumes, [channel]: value } }), () => sound.ui('press')));
  const units = choice('Units', [{ value: 'metric' as const, label: 'Kilometres' }, { value: 'imperial' as const, label: 'Miles' }], v => set({ units: v }));
  const time = choice('Time of day', HOURS.map(([value, label]) => ({ value, label })), v => set({ time: v }));
  const detail = choice('Detail', [{ value: 'auto' as const, label: 'Automatic' }, { value: 'low' as const, label: 'Less' }, { value: 'high' as const, label: 'More' }], v => set({ detail: v }));
  const yes = (label: string, key: 'minimap' | 'names'): ReturnType<typeof choice<string>> => choice<string>(label, [{ value: 'yes', label: 'Shown' }, { value: 'no', label: 'Hidden' }], v => set({ [key]: v === 'yes' }));
  const minimap = yes('Round chart', 'minimap'), names = yes('Pilots’ names', 'names');
  const name = h('input', { class: 'write', maxlength: 20, spellcheck: 'false', autocomplete: 'off', 'aria-label': 'Your name', oninput: () => { const clean = cleanName(name.value); if (clean) settings.change({ name: clean }); }, onblur: () => { name.value = settings.value.name; }, onkeydown: (e: Event) => { if ((e as KeyboardEvent).key === 'Enter') name.blur(); } });

  const pages: [string, HTMLElement][] = [
    ['Controls', keys.element],
    ['Sound', h('div', { class: 'page' }, levels.map(l => l.element))],
    ['View', h('div', { class: 'page' }, row('Time of day', time.element), row('Units', units.element), row('Detail', detail.element, 'Less is faster'), row('Round chart', minimap.element), row('Pilots’ names', names.element))],
    ['Pilot', h('div', { class: 'page' }, row('Your name', name, 'Others see it over your plane'))],
  ];
  const tabs = choice('Settings', pages.map(([label], value) => ({ value, label })), at => { sound.ui('move'); turn(at); }, 'tabs');
  const resume = h('button', { type: 'button', class: 'stamp', onclick: () => api.hide() }), home = h('button', { type: 'button', class: 'plain', onclick: () => { api.hide(); game.home(); } }, 'Back to the hangar');
  const element = h('div', { class: 'over', hidden: true, onpointerdown: (e: Event) => { if (e.target === element) api.hide(); } },
    h('section', { class: 'sheet', role: 'dialog', tabindex: -1, 'aria-label': 'Settings' }, h('div', { class: 'leaf lined' }, h('header', {}, h('h2', {}, 'Settings'), tabs.element), h('div', { class: 'pages' }, pages.map(([, page]) => page)), h('footer', {}, home, resume))));

  /** While the light is being chosen the sheet darkens nothing. */
  const turn = (at: number): void => { tabs.set(at); keys.rest(); pages.forEach(([, page], i) => { page.hidden = i !== at; }); element.classList.toggle('clear', pages[at]![0] === 'View'); };

  settings.on(s => {
    CHANNELS.forEach(([channel], i) => levels[i]!.set(s.volumes[channel]));
    units.set(s.units); time.set(s.time); detail.set(s.detail); minimap.set(s.minimap ? 'yes' : 'no'); names.set(s.names ? 'yes' : 'no');
    if (document.activeElement !== name) name.value = s.name;
  });
  turn(0);
  const api: Sheet = {
    element, open: false,
    show() {
      if (api.open) return;
      api.open = true; element.hidden = false; sound.ui('open');
      const flying = game.scene === 'flying';
      home.hidden = !flying; resume.textContent = flying ? 'Fly on' : 'Done';
      void element.offsetWidth; element.classList.add('shown'); element.querySelector<HTMLElement>('.sheet')!.focus({ preventScroll: true });
    },
    hide() {
      if (!api.open) return;
      api.open = false; sound.ui('close'); keys.rest();
      element.classList.remove('shown'); (document.activeElement as HTMLElement | null)?.blur();
      setTimeout(() => { if (!api.open) element.hidden = true; }, 260);
    },
    key: e => keys.take(e),
  };
  return api;
}
