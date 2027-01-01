/** The interface: which paper is on the table, and which key brings it. */
import './ui.css';
import type { Game, Scene } from '../game.ts';
import type { Action } from '../plane/controls.ts';
import { handheld } from '../plane/touch.ts';
import { button } from './buttons.ts';
import { createChat, Muted } from './chat.ts';
import { clamp, h, icon } from './dom.ts';
import { createHangar } from './hangar.ts';
import { createHud } from './hud.ts';
import { createMap, type ChartMap } from './map.ts';
import { createNametag } from './nametag.ts';
import { chartSlip, createPadHand } from './pad.ts';
import { Paper } from './paper.ts';
import { createPause } from './pause.ts';
import { createPhoto } from './photo.ts';
import { createPilots } from './pilots.ts';
import { createSheet } from './sheet.ts';
import { createHold, fill } from './touch.ts';
import { cap } from './widgets.ts';

export interface Ui {
  update(dt: number): void;
  /** True while there is something to press or to write: the mouse belongs to the page, and the plane flies on alone. */
  readonly open: boolean;
  /** The browser has given the mouse back in flight: opens the sheet with the ways out. */
  pause(): void;
}

/** How long the word on the menu stays on taking off, on coming back from a sheet, and after the arrow moves, ms. */
const FIRST = 14000, AGAIN = 4000, QUIET = 3200;
/** The same Escape may come twice: once as a mouse given back and once as a key. */
const ECHO = 250;

export function createUi(game: Game, root: HTMLElement): Ui {
  const { settings, sound, controls } = game, paper = new Paper(import.meta.env.BASE_URL), muted = new Muted();
  let map: ChartMap | null = null, scene: Scene | '' = '', hinted = 0, quiet = false, covered = false, last: HTMLElement | null = null, paused = -1e9, growth = 1;
  const chart = (): ChartMap => map ??= (() => { const made = createMap(game, paper, () => undefined); made.element.append(slip); root.insertBefore(made.element, pause.element); return made; })();
  const openMap = (): void => { if (scene === 'flying' || scene === 'hangar') { (document.activeElement as HTMLElement | null)?.blur(); chart().show(scene === 'flying' && settings.value.minimap && !hud.hidden ? hud.element.querySelector('.round') : corner); } };
  const leave = (): void => { if (scene === 'flying') game.home(); };
  const pause = createPause(game, muted, { map: openMap, photo: () => void photo.take(), settings: () => sheet.show('menu'), home: leave, chat: () => { cover(false); chat.show(); }, view: () => controls.do('view') });
  const sheet = createSheet(game, () => pause.show()), photo = createPhoto(game), hangar = createHangar(game), hud = createHud(game, paper, openMap), tag = createNametag(game), chat = createChat(game, muted), pilots = createPilots(game, muted);

  /** The one way in with the mouse; in flight, where nothing can be pressed, a word on the key that goes away. */
  const way = h('span', { class: 'by' }), corner = h('button', { type: 'button', class: 'corner', onclick: () => openPause() }, way, 'Menu'), slip = h('p', { class: 'hint keyline shown' });
  const thumbs = handheld ? createHold(game) : null;
  root.append(hud.element, hud.slip, thumbs?.element ?? '', hangar.element, tag.element, corner, chat.element, pilots.element, pause.element, sheet.element, photo.element);

  if (handheld) {
    document.documentElement.classList.add('held');
    addEventListener('contextmenu', e => e.preventDefault());
    // The way in and the way out to the water are presses, and only a press may ask for the whole screen.
    for (const way of [root.querySelector('.cover'), hangar.element.querySelector('.fly')]) way?.addEventListener('click', fill);
    const turn = document.querySelector<HTMLElement>('.sideways button');
    if (turn && 'requestFullscreen' in document.documentElement) { turn.hidden = false; turn.addEventListener('click', fill); }
  }

  const clear = (): void => { chat.hide(); photo.hide(); sheet.hide(); pause.hide(); map?.hide(); };
  /** Under a finger every paper is put away from one place, where the menu was opened. */
  const exit = h('button', { type: 'button', class: 'exit', hidden: true, 'aria-label': 'Close', onmousedown: (e: Event) => e.preventDefault(), onclick: clear }, icon('close'));
  if (handheld) root.append(exit);

  const papers = (): boolean => sheet.open || pause.open || photo.open || photo.busy || (map?.open ?? false);
  const is = (action: Action, code: string): boolean => settings.value.keys[action].includes(code);
  const openPause = (): void => { if ((scene === 'flying' || scene === 'hangar') && !papers()) { hud.hidden = false; pilots.show(false); pause.show(); } };

  const hideAll = (): void => { hud.hidden = !hud.hidden; hud.say('hidden', hud.hidden ? 3200 : 0); sound.ui('move'); };
  const { pad } = controls, padHand = createPadHand(controls, {
    get scene() { return scene || 'loading'; },
    top: () => photo.open ? photo.element : sheet.open ? sheet.element : pause.open ? pause.element : null,
    map: () => map?.open ? map : null,
    back() {
      if (chat.typing) chat.hide(); else if (photo.open) photo.hide(); else if (sheet.open) sheet.back(); else if (pause.open) pause.hide(); else return false;
      return true;
    },
    quick: () => pause.open && pause.quick(),
    clear,
    menu: openPause, openMap: () => { if (!papers()) openMap(); }, photo: () => void photo.take(), hide: hideAll, pilots: on => pilots.show(on), fly: () => hangar.fly(),
  });
  // The arrow goes away and the focus is always seen, for as long as the controller is in the hand.
  const handed = (): void => { document.documentElement.classList.toggle('padded', pad.inUse); way.replaceChildren(...(pad.inUse ? [button(pad, 'start')] : handheld ? [] : [cap('Escape')])); slip.replaceChildren(...(pad.inUse ? chartSlip(pad) : [])); sheet.redraw(); pause.redraw(); hud.relearn(); };
  pad.onChange = handed; handed();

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
      if (chat.typing) chat.hide(); else if (typing) target!.blur(); else if (pilots.shown) pilots.show(false);
      else if (photo.open) photo.hide(); else if (sheet.open) sheet.back(); else if (pause.open) pause.hide(); else if (map?.open) map.hide();
      else openPause();
      return;
    }
    if (typing || e.repeat) return;
    if (is('map', code)) { if (map?.open) map.hide(); else if (!papers()) openMap(); }
    else if (is('photo', code)) { if (photo.open) photo.hide(); else if (!papers() && scene === 'flying') void photo.take(); }
    else if (is('settings', code)) { if (sheet.open) sheet.hide(); else if (!papers() && (scene === 'flying' || scene === 'hangar')) sheet.show(); }
    else if (papers()) return;
    else if (scene === 'flying') {
      if (is('chat', code)) { e.preventDefault(); chat.show(); }
      else if (is('hide', code)) hideAll();
      else if (is('home', code)) hold(code);
    } else if (scene === 'hangar') {
      // Enter belongs to the button it stands on, if there is one.
      if (code === 'Enter') { if (!target || target === document.body || target.matches('input[type=radio]')) hangar.fly(); }
      else if (is('chat', code)) { e.preventDefault(); chat.show(); }
    }
  }, { capture: true });
  addEventListener('keyup', e => { if (is('pilots', e.code)) pilots.show(false); });
  addEventListener('blur', () => pilots.show(false));
  addEventListener('pointermove', () => { if (!controls.captured) hinted = Math.max(hinted, performance.now() + QUIET); }, { passive: true });

  // Under an open sheet nothing else takes the focus; in the hangar it goes back where it was.
  const cover = (now: boolean): void => {
    covered = now;
    for (const part of [hangar.element, tag.element, corner, hud.element, chat.element]) part.inert = now;
    if (now) { chat.hide(); return; }
    hinted = Math.max(hinted, performance.now() + AGAIN);
    if (scene === 'hangar' && !chat.typing) last?.focus({ preventScroll: true });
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
    const across = root.clientWidth, down = root.clientHeight;
    const free = Math.min(across / 1600, down / 900); growth = handheld ? clamp(Math.min(across / 1100, down / 560), 0.62, 1.4) : clamp(free, 1, 2.6);
    if (handheld) {
      // The round chart and the stick under it are one size. Some browsers keep the page clear of the camera by themselves, and still tell of it.
      const disc = clamp(down * 0.34, 108, 168);
      root.style.setProperty('--disc', `${disc.toFixed(0)}px`); root.style.setProperty('--chart', (disc / 220).toFixed(3));
      document.documentElement.classList.toggle('bleeds', across >= Math.max(screen.width, screen.height) - 2);
    }
    root.style.setProperty('--grow', growth.toFixed(3)); root.style.setProperty('--fit', Math.min(growth, down / 700, across / 920).toFixed(3));
  };
  // The page itself is asked: a phone may tell of a turn too early, or not at all.
  new ResizeObserver(grow).observe(root); grow();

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
        if (flying) hinted = now + FIRST;
        if (scene === 'travelling') { sheet.hide(); pause.hide(); photo.hide(); map?.hide(); chat.hide(); pilots.show(false); }
      }
      if (!root.querySelector('.curtain:not([hidden])')) padHand(dt);
      if (papers() !== covered) cover(!covered);
      else if (!covered && scene === 'hangar') last = root.contains(document.activeElement) ? document.activeElement as HTMLElement : null;
      const flying = scene === 'flying', full = map?.open ?? false;
      corner.classList.toggle('bare', !(flying || scene === 'hangar') || (flying && hud.hidden) || full || (handheld && (papers() || chat.typing)));
      if (handheld) exit.hidden = !(papers() || chat.typing);
      const still = !handheld && flying && now > hinted && corner !== document.activeElement;
      if (still !== quiet) { quiet = still; corner.classList.toggle('idle', still); }
      chat.element.classList.toggle('away', full || (flying && hud.hidden && !chat.typing));
      tag.update(dt, scene === 'hangar', growth, handheld ? hangar.element.getBoundingClientRect().right + 16 : (clamp(innerWidth * 0.026, 20, 64) + 420) * growth);
      thumbs?.update(flying && !papers() && !chat.typing && !hud.hidden);
      pilots.update(now); pause.update(now); sheet.update();
      if (!full) hud.update(dt, flying && !photo.open); else hud.element.classList.add('away');
      map?.update(dt);
    },
  };
}
