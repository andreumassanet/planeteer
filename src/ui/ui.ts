/** The interface: which paper is on the table, and which key brings it. */
import './ui.css';
import type { Game, Scene } from '../game.ts';
import type { Action } from '../plane/controls.ts';
import { createChat, Muted } from './chat.ts';
import { clamp, h, icon, type Icon } from './dom.ts';
import { createHangar } from './hangar.ts';
import { createHud } from './hud.ts';
import { createMap, type ChartMap } from './map.ts';
import { createNametag } from './nametag.ts';
import { Paper } from './paper.ts';
import { createPause } from './pause.ts';
import { createPhoto } from './photo.ts';
import { createPilots } from './pilots.ts';
import { createSheet } from './sheet.ts';
import { cap } from './widgets.ts';
import { keyName } from './words.ts';

export interface Ui {
  update(dt: number): void;
  /** True while there is something to press or to write: the mouse belongs to the page, and the plane flies on alone. */
  readonly open: boolean;
  /** The browser has given the mouse back in flight: opens the sheet with the ways out. */
  pause(): void;
}

/** How long the hints stay on taking off, on coming back from a sheet, and after the arrow moves, ms. */
const FIRST = 14000, AGAIN = 4000, QUIET = 3200;
/** The same Escape may come twice: once as a mouse given back and once as a key. */
const ECHO = 250;

export function createUi(game: Game, root: HTMLElement): Ui {
  const { settings, sound, controls } = game, paper = new Paper(import.meta.env.BASE_URL), muted = new Muted();
  let map: ChartMap | null = null, scene: Scene | '' = '', hinted = 0, quiet = false, covered = false, last: HTMLElement | null = null, paused = -1e9, pinned = false, growth = 1;
  const chart = (): ChartMap => map ??= (() => { const made = createMap(game, paper, () => undefined); root.insertBefore(made.element, pause.element); return made; })();
  const openMap = (): void => { if (scene === 'flying' || scene === 'hangar') { (document.activeElement as HTMLElement | null)?.blur(); chart().show(scene === 'flying' && settings.value.minimap && !hud.hidden ? hud.element.querySelector('.round') : corner.querySelector('.to-map')); } };
  const leave = (): void => { if (scene === 'flying') game.home(); };
  const pause = createPause(game, { map: openMap, photo: () => void photo.take(), settings: () => sheet.show(), home: leave });
  const sheet = createSheet(game, () => pause.show()), photo = createPhoto(game), hangar = createHangar(game), hud = createHud(game, paper, openMap), tag = createNametag(game), chat = createChat(game, muted), pilots = createPilots(game, muted);

  /** Buttons in the hangar; in flight, where nothing can be pressed, what the keys are. */
  const way = (name: string, face: Icon, text: string, action: Action | null, act: () => void): HTMLElement => {
    const key = h('span', { class: 'by' }), element = h('button', { type: 'button', class: `to-${name}`, 'aria-label': text, onclick: act }, icon(face), key, h('span', {}, text));
    settings.on(({ keys }) => { const code = action ? keys[action][0] : 'Escape'; key.replaceChildren(action ? cap(code) : h('kbd', { class: 'cap long' }, h('b', {}, 'Esc'))); element.title = action ? `${text} (${keyName(code) || 'no key'})` : text; });
    return element;
  };
  const toChat = way('chat', 'chat', 'Chat', 'chat', () => chat.show()), toPilots = way('pilots', 'plane', 'Pilots', 'pilots', () => { pinned = !pilots.shown; pilots.show(pinned); });
  const inFlight = [way('photo', 'photo', 'Photo', 'photo', () => void photo.take()), way('menu', 'settings', 'Menu', null, () => openPause())], ashore = way('settings', 'settings', 'Settings', null, () => sheet.show());
  const corner = h('nav', { class: 'corner', 'aria-label': 'Menu' }, way('map', 'map', 'Map', 'map', openMap), inFlight[0], toChat, toPilots, inFlight[1], ashore);
  root.append(hud.element, hud.slip, hangar.element, tag.element, corner, chat.element, pilots.element, pause.element, sheet.element, photo.element);
  settings.on(s => { toChat.hidden = !s.chat; });

  const papers = (): boolean => sheet.open || pause.open || photo.open || photo.busy || (map?.open ?? false);
  const is = (action: Action, code: string): boolean => settings.value.keys[action].includes(code);
  const openPause = (): void => { if (scene === 'flying' && !papers()) { hud.hidden = false; pilots.show(false); pause.show(); } };

  // Ahead of the plane's own keys, so that one press never does two things.
  addEventListener('keydown', e => {
    if (root.hidden || e.isComposing || root.querySelector('.curtain:not([hidden])')) return;
    const { code } = e, escape = code === 'Escape';
    if (escape && performance.now() - paused < ECHO) return;
    if (sheet.open && sheet.key(e)) return;
    if (photo.open && photo.key(e)) return;
    if (pause.open && pause.key(e)) return;
    if (map?.open && map.key(e)) { e.preventDefault(); return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const target = e.target instanceof HTMLElement ? e.target : null, typing = target?.matches('input:not([type=radio], [type=range])') ?? false;
    if (!papers() && is('pilots', code) && !(typing && e.key.length === 1)) {
      // In the hangar Tab also goes from one thing to the next: held, it is the list.
      if (scene === 'hangar' && code === 'Tab' && !chat.typing && !e.repeat) return;
      e.preventDefault(); if (scene === 'flying' || scene === 'hangar') pilots.show(true);
      return;
    }
    if (escape && !e.repeat) {
      if (chat.typing) chat.hide(); else if (typing) target!.blur(); else if (pilots.shown) { pinned = false; pilots.show(false); }
      else if (photo.open) photo.hide(); else if (sheet.open) sheet.back(); else if (pause.open) pause.hide(); else if (map?.open) map.hide();
      else if (scene === 'flying') openPause(); else if (scene === 'hangar') sheet.show();
      return;
    }
    if (typing || e.repeat) return;
    if (is('map', code)) { if (map?.open) map.hide(); else if (!papers()) openMap(); }
    else if (is('photo', code)) { if (photo.open) photo.hide(); else if (!papers() && scene === 'flying') void photo.take(); }
    else if (papers()) return;
    else if (scene === 'flying') {
      if (is('chat', code)) { e.preventDefault(); chat.show(); }
      else if (is('hide', code)) { hud.hidden = !hud.hidden; hud.say('hidden', hud.hidden ? 3200 : 0); sound.ui('move'); }
      else if (is('home', code)) hold(code);
    } else if (scene === 'hangar') {
      // Enter belongs to the button it stands on, if there is one.
      if (code === 'Enter') { if (!target || target === document.body || target.matches('input[type=radio]')) hangar.fly(); }
      else if (is('chat', code)) { e.preventDefault(); chat.show(); }
    }
  }, { capture: true });
  addEventListener('keyup', e => { if (is('pilots', e.code) && !pinned) pilots.show(false); });
  addEventListener('blur', () => { if (!pinned) pilots.show(false); });
  addEventListener('pointermove', () => { if (!controls.captured) hinted = Math.max(hinted, performance.now() + QUIET); }, { passive: true });
  addEventListener('pointerdown', e => { if (pinned && !(e.target as Element).closest?.('.pilots, .to-pilots')) { pinned = false; pilots.show(false); } });

  // Under an open sheet nothing else takes the focus; in the hangar it goes back where it was.
  const cover = (now: boolean): void => {
    covered = now;
    for (const part of [hangar.element, tag.element, corner, hud.element, chat.element]) part.inert = now;
    if (now) { chat.hide(); return; }
    hinted = Math.max(hinted, performance.now() + AGAIN);
    if (scene === 'hangar') last?.focus({ preventScroll: true });
  };

  /** The hangar is far from where one was: the key is held, not brushed. */
  function hold(code: string): void {
    hud.say('home', 1600);
    const timer = setTimeout(() => { done(); if (!papers()) { hud.say('home', 0); leave(); } }, 800);
    const done = (): void => { clearTimeout(timer); removeEventListener('keyup', up); removeEventListener('blur', done); }, up = (e: KeyboardEvent): void => { if (e.code === code) done(); };
    addEventListener('keyup', up); addEventListener('blur', done);
  }

  /** On a large screen the paper is larger, not farther away; a sheet that would not fit in a low window is smaller. */
  const grow = (): void => {
    const free = Math.min(innerWidth / 1600, innerHeight / 900); growth = clamp(free, 1, 2.6);
    root.style.setProperty('--grow', growth.toFixed(3)); root.style.setProperty('--fit', Math.min(growth, innerHeight / 700, innerWidth / 920).toFixed(3));
  };
  addEventListener('resize', grow); grow();

  return {
    get open() { return papers() || chat.typing; },
    pause() { paused = performance.now(); openPause(); },
    update(dt) {
      if (root.hidden) return;
      const now = performance.now();
      if (game.scene !== scene) {
        scene = game.scene;
        hangar.element.classList.toggle('away', scene !== 'hangar');
        const flying = scene === 'flying';
        for (const part of [corner, chat.element]) part.classList.toggle('flying', flying);
        inFlight.forEach(part => { part.hidden = !flying; }); ashore.hidden = flying;
        if (flying) hinted = now + FIRST;
        if (scene === 'travelling') { sheet.hide(); pause.hide(); photo.hide(); map?.hide(); chat.hide(); pinned = false; pilots.show(false); }
      }
      if (papers() !== covered) cover(!covered);
      else if (!covered && scene === 'hangar') last = root.contains(document.activeElement) ? document.activeElement as HTMLElement : null;
      const flying = scene === 'flying', full = map?.open ?? false;
      corner.classList.toggle('bare', !(flying || scene === 'hangar') || (flying && (hud.hidden || pilots.shown)) || full);
      const still = flying && now > hinted && !corner.contains(document.activeElement);
      if (still !== quiet) { quiet = still; corner.classList.toggle('idle', still); }
      chat.element.classList.toggle('away', full || (flying && hud.hidden && !chat.typing));
      tag.update(dt, scene === 'hangar', growth);
      pilots.update(now);
      if (!full) hud.update(dt, flying && !photo.open); else hud.element.classList.add('away');
      map?.update(dt);
    },
  };
}
