/** The way out of the flight: one sheet with everything the mouse is needed for. The plane flies on behind it. */
import type { Game } from '../game.ts';
import { latOf, lonOf } from '../planet/chart.ts';
import { h, icon, type Icon } from './dom.ts';
import { cap } from './widgets.ts';
import { placeAt } from './words.ts';

export interface Pause { element: HTMLElement; open: boolean; show(): void; hide(): void; key(e: KeyboardEvent): boolean }
export interface Ways { map(): void; photo(): void; settings(): void; home(): void }

export function createPause(game: Game, ways: Ways): Pause {
  const { settings, sound } = game, title = h('h2'), under = h('p'), keys = new Map<'map' | 'photo' | 'home', HTMLElement>();
  const way = (name: keyof Ways, face: Icon, text: string): HTMLElement => {
    const key = h('span', { class: 'by' });
    if (name !== 'settings') keys.set(name, key);
    return h('button', { type: 'button', class: 'way', onclick: () => { api.hide(); ways[name](); } }, icon(face), h('span', {}, text), key);
  };
  const on = h('button', { type: 'button', class: 'stamp', onclick: () => api.hide() }, 'Fly on', icon('plane'));
  const list = h('nav', { 'aria-label': 'Menu' }, on, way('map', 'map', 'Map'), way('photo', 'photo', 'Photo'), way('settings', 'settings', 'Settings'), way('home', 'home', 'Back to the hangar'));
  const element = h('div', { class: 'over pause', hidden: true, onpointerdown: (e: Event) => { if (e.target === element) api.hide(); } },
    h('section', { class: 'sheet', role: 'dialog', tabindex: -1, 'aria-label': 'Menu' }, h('div', { class: 'leaf lined' }, h('header', {}, title, under), list)));

  settings.on(({ keys: now }) => { for (const [action, key] of keys) key.replaceChildren(cap(now[action][0])); });
  const api: Pause = {
    element, open: false,
    show() {
      if (api.open) return;
      const { flight, atlas, landmarks, clock } = game, place = placeAt(atlas, landmarks, latOf(flight.z), lonOf(flight.x), 2), minutes = Math.floor(clock * 60) % 1440;
      title.textContent = place?.title ?? 'Open water'; title.classList.toggle('long', title.textContent.length > 16);
      under.textContent = [place?.under, `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`].filter(Boolean).join(' · ');
      api.open = true; element.hidden = false; sound.ui('open');
      void element.offsetWidth; element.classList.add('shown'); on.focus({ preventScroll: true });
    },
    hide() {
      if (!api.open) return;
      api.open = false; sound.ui('close');
      element.classList.remove('shown'); (document.activeElement as HTMLElement | null)?.blur();
      setTimeout(() => { if (!api.open) element.hidden = true; }, 260);
    },
    key(e) {
      const step = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0, all = [...list.children] as HTMLElement[];
      if (!step) return false;
      e.preventDefault(); all[(all.indexOf(document.activeElement as HTMLElement) + step + all.length) % all.length]!.focus();
      return true;
    },
  };
  return api;
}
