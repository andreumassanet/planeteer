/** The interface: which paper is on the table, and which key brings it. */
import './ui.css';
import type { Game, Scene } from '../game.ts';
import type { Action } from '../plane/controls.ts';
import { clamp, h, icon } from './dom.ts';
import { createHangar } from './hangar.ts';
import { createHud } from './hud.ts';
import { createMap, type ChartMap } from './map.ts';
import { Paper } from './paper.ts';
import { createPhoto } from './photo.ts';
import { createSheet } from './sheet.ts';
import { keyName } from './words.ts';

export interface Ui { update(dt: number): void; readonly open: boolean }

const QUIET = 3200;

export function createUi(game: Game, root: HTMLElement): Ui {
  const { settings, peers, sound } = game, paper = new Paper(import.meta.env.BASE_URL);
  let map: ChartMap | null = null, scene: Scene | '' = '', moved = performance.now(), quiet = false, covered = false, last: HTMLElement | null = null;
  const chart = (): ChartMap => map ??= (() => { const made = createMap(game, paper, () => undefined); root.insertBefore(made.element, sheet.element); return made; })();
  const openMap = (): void => { if (scene === 'flying' || scene === 'hangar') { (document.activeElement as HTMLElement | null)?.blur(); chart().show(scene === 'flying' && settings.value.minimap && !hud.hidden ? hud.element.querySelector('.round') : corner.querySelector('.to-map')); } };
  const sheet = createSheet(game), photo = createPhoto(game), hangar = createHangar(game), hud = createHud(game, paper, openMap);

  const sky = h('p', { class: 'sky' }, icon('plane'), h('span'));
  const button = (name: 'map' | 'photo' | 'settings', text: string, act: () => void): HTMLElement => h('button', { type: 'button', class: `to-${name}`, 'aria-label': text, onclick: act }, icon(name), h('span', {}, text));
  const toPhoto = button('photo', 'Photo', () => void photo.take());
  const corner = h('div', { class: 'corner' }, h('nav', { 'aria-label': 'Menu' }, button('map', 'Map', openMap), toPhoto, button('settings', 'Settings', () => sheet.show())), sky);
  root.append(hud.element, hud.slip, hangar.element, corner, sheet.element, photo.element);

  peers.onChange(count); count();
  /** One quiet mark: how many are up there, or that one is alone. */
  function count(): void {
    const { status, count: n } = peers;
    sky.classList.toggle('away', status !== 'online');
    sky.lastElementChild!.textContent = status === 'connecting' ? 'Looking for others' : status === 'away' ? 'Flying alone' : n < 2 ? 'Only you in the sky' : `${n} pilots in the sky`;
  }
  settings.on(({ keys }) => { for (const [name, action] of [['map', 'map'], ['photo', 'photo']] as const) corner.querySelector<HTMLElement>(`.to-${name}`)!.title = `${name === 'map' ? 'Map' : 'Photo'} (${keyName(keys[action][0])})`; corner.querySelector<HTMLElement>('.to-settings')!.title = 'Settings (Esc)'; });

  const isOpen = (): boolean => sheet.open || photo.open || (map?.open ?? false);
  const is = (action: Action, code: string): boolean => settings.value.keys[action].includes(code);
  // Ahead of the plane's own keys, so that one press never does two things.
  addEventListener('keydown', e => {
    if (root.hidden || e.isComposing) return;
    if (sheet.open && sheet.key(e)) return;
    if (photo.open && photo.key(e)) return;
    if (map?.open && map.key(e)) { e.preventDefault(); return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const target = e.target instanceof HTMLElement ? e.target : null, typing = target?.matches('input:not([type=radio], [type=range])') ?? false;
    if (e.code === 'Escape' && !e.repeat) {
      if (typing) { target!.blur(); return; }
      if (photo.open) photo.hide(); else if (sheet.open) sheet.hide(); else if (map?.open) map.hide(); else if (scene === 'flying' || scene === 'hangar') { if (hud.hidden) show(); else sheet.show(); }
      return;
    }
    if (typing || e.repeat) return;
    if (is('map', e.code)) { if (map?.open) map.hide(); else if (!isOpen()) openMap(); }
    else if (is('photo', e.code)) { if (photo.open) photo.hide(); else if (!isOpen() && scene === 'flying') void photo.take(); }
    else if (isOpen()) return;
    else if (scene === 'flying') { if (is('hide', e.code)) { if (hud.hidden) show(); else { hud.hidden = true; hud.say('hidden', 3200); sound.ui('move'); } } else if (is('home', e.code)) leave(e.code); }
    else if (scene === 'hangar' && e.code === 'Enter' && (!target || target === document.body || target.matches('input[type=radio]'))) hangar.fly();
  }, { capture: true });
  const show = (): void => { hud.hidden = false; hud.say('hidden', 0); sound.ui('move'); };
  addEventListener('pointermove', () => { moved = performance.now(); }, { passive: true });

  // Under an open sheet nothing else takes the focus; in the hangar it goes back where it was.
  const cover = (now: boolean): void => { covered = now; for (const part of [hangar.element, corner, hud.element]) part.inert = now; if (!now && scene === 'hangar') last?.focus({ preventScroll: true }); };

  /** The hangar is far from where one was: the key is held, not brushed. */
  function leave(code: string): void {
    hud.say('home', 1600);
    const timer = setTimeout(() => { done(); if (scene === 'flying' && !isOpen()) { hud.say('home', 0); game.home(); } }, 800);
    const done = (): void => { clearTimeout(timer); removeEventListener('keyup', up); removeEventListener('blur', done); }, up = (e: KeyboardEvent): void => { if (e.code === code) done(); };
    addEventListener('keyup', up); addEventListener('blur', done);
  }

  /** On a large screen the paper is larger, not farther away. */
  const grow = (): void => { root.style.setProperty('--grow', clamp(Math.min(innerWidth / 1600, innerHeight / 900), 1, 2.6).toFixed(3)); };
  addEventListener('resize', grow); grow();

  return {
    get open() { return isOpen(); },
    update(dt) {
      if (root.hidden) return;
      if (game.scene !== scene) {
        scene = game.scene;
        hangar.element.classList.toggle('away', scene !== 'hangar');
        corner.classList.toggle('flying', scene === 'flying');
        toPhoto.hidden = scene !== 'flying';
        if (scene === 'travelling') { sheet.hide(); photo.hide(); map?.hide(); }
      }
      if (isOpen() !== covered) cover(!covered);
      else if (!covered && scene === 'hangar') last = root.contains(document.activeElement) ? document.activeElement as HTMLElement : null;
      const flying = scene === 'flying', full = map?.open ?? false;
      corner.classList.toggle('bare', !(flying || scene === 'hangar') || (flying && hud.hidden) || full);
      const still = flying && performance.now() - moved > QUIET;
      if (still !== quiet) { quiet = still; corner.classList.toggle('idle', still); }
      if (!full) hud.update(dt, flying && !photo.open); else hud.element.classList.add('away');
      map?.update(dt);
    },
  };
}
