/** The menu, in flight and in the hangar: the ways out, and beside them who else is there. The plane flies on behind it. */
import type { Game } from '../game.ts';
import type { Button } from '../plane/pad.ts';
import { latOf, lonOf } from '../planet/chart.ts';
import { handheld } from '../device.ts';
import type { Muted } from './chat.ts';
import { h, icon, type Icon } from './dom.ts';
import { createRoster } from './pilots.ts';
import { button } from './buttons.ts';
import { cap } from './widgets.ts';
import { placeAt } from './words.ts';

export interface Ways { map(): void; photo(): void; settings(): void; home(): void; chat(): void; view(): void }
export interface Pause { element: HTMLElement; open: boolean; show(): void; /** `on` to another sheet, whose own sound is enough. */ hide(on?: boolean): void; key(e: KeyboardEvent): boolean; /** Another controller, or none. */ redraw(): void; /** A button that is printed here. */ quick(): boolean; update(now: number): void }

const PADDED: { map: Button; photo: Button; pilots: Button; [other: string]: Button | undefined } = { map: 'back', photo: 'west', pilots: 'left' };

export function createPause(game: Game, muted: Muted, ways: Ways): Pause {
  const { settings, sound, controls: { pad } } = game, title = h('h2'), under = h('p'), caps = new Map<keyof Ways | 'pilots', HTMLElement>();
  const by = (name: typeof caps extends Map<infer K, unknown> ? K : never): HTMLElement => { const key = h('span', { class: 'by' }); caps.set(name, key); return key; };
  const go = (name: keyof Ways): void => { api.hide(name === 'map' || name === 'photo' || name === 'settings'); ways[name](); };
  const way = (name: keyof Ways, face: Icon, text: string): HTMLElement => h('button', { type: 'button', class: 'way', onclick: () => go(name) }, icon(face), h('span', {}, text), by(name));
  const word = h('span'), on = h('button', { type: 'button', class: 'stamp', onclick: () => api.hide() }, word, icon('plane'));
  // A hand without keys finds here what has no entry elsewhere.
  const all = { map: way('map', 'map', 'Map'), photo: way('photo', 'photo', 'Photo'), view: way('view', 'eye', 'Cockpit'), chat: way('chat', 'chat', 'Chat'), settings: way('settings', 'settings', 'Settings'), home: way('home', 'home', handheld ? 'Hangar' : 'Back to the hangar') };
  const list = h('nav', { 'aria-label': 'Menu' }, on, Object.values(all));
  const talk = h('span', {}, by('chat'), 'talks to everybody'), roster = createRoster(game, muted, h('p', { class: 'tell' }, h('span', {}, by('pilots'), 'held, shows this'), talk));
  const element = h('div', { class: 'over pause', hidden: true, onpointerdown: (e: Event) => { if (!(e.target as Element).closest('.leaf, .exit')) api.hide(); } },
    h('div', { class: 'sheet', role: 'dialog', tabindex: -1, 'aria-label': 'Menu' }, h('div', {}, h('section', { class: 'leaf lined ways' }, h('header', {}, title, under), list)), h('div', {}, roster.element)));

  const redraw = (): void => {
    const { keys, chat } = settings.value;
    // With a controller the rest is reached by walking down to it.
    for (const [action, key] of caps) { const part = PADDED[action]; key.replaceChildren(...(handheld && !pad.inUse ? [] : !pad.inUse || action === 'chat' ? [cap(keys[action][0])] : part ? [button(pad, part)] : [])); }
    talk.hidden = !chat;
  };
  settings.on(redraw);
  const api: Pause = {
    element, open: false, redraw,
    quick() { const name = (['map', 'photo'] as const).find(n => !all[n].hidden && pad.take(PADDED[n])); if (api.open && name) go(name); return Boolean(name); },
    show() {
      if (api.open) return;
      const { flight, atlas, landmarks, clock } = game, flying = game.scene === 'flying', place = placeAt(atlas, landmarks, latOf(flight.z), lonOf(flight.x), 2), minutes = Math.floor(clock * 60) % 1440;
      title.textContent = flying ? place?.title ?? 'Open water' : 'The hangar'; title.classList.toggle('long', title.textContent.length > 16);
      under.textContent = [place?.under, `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`].filter(Boolean).join(' · ');
      word.textContent = flying ? 'Fly on' : 'Back to the plane'; all.photo.hidden = all.home.hidden = !flying;
      all.view.hidden = !handheld || !flying; all.view.children[1]!.textContent = game.inside ? 'From outside' : 'Cockpit'; all.chat.hidden = !handheld || !settings.value.chat;
      api.open = true; element.hidden = false; sound.ui('open'); roster.show(true);
      void element.offsetWidth; element.classList.add('shown'); on.focus({ preventScroll: true });
    },
    hide(on = false) {
      if (!api.open) return;
      api.open = false; if (!on) sound.ui('close'); roster.show(false);
      element.classList.remove('shown'); (document.activeElement as HTMLElement | null)?.blur();
      setTimeout(() => { if (!api.open) element.hidden = true; }, 260);
    },
    key(e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return false;
      const step = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0, open = ([...list.children] as HTMLElement[]).filter(b => !b.hidden);
      if (step) { e.preventDefault(); open[(open.indexOf(document.activeElement as HTMLElement) + step + open.length) % open.length]!.focus(); return true; }
      // Every key that is printed here does here what it says; Enter and Tab are the page's own.
      if (e.repeat || /^(Enter|NumpadEnter|Tab|Space|Escape)$/.test(e.code)) return false;
      const { keys, chat } = settings.value, name = (Object.keys(all) as (keyof typeof all)[]).find(k => !all[k].hidden && keys[k].includes(e.code)) ?? (chat && keys.chat.includes(e.code) ? 'chat' : null);
      if (!name) return false;
      e.preventDefault(); go(name);
      return true;
    },
    update(now) { if (api.open) roster.update(now); },
  };
  return api;
}
