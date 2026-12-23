/** The page of the settings where the keys are: a hand of keycaps on either side, and one for each thing besides. */
import type { Game } from '../game.ts';
import { type Action, ACTIONS, defaultKeys, type Keys } from '../plane/controls.ts';
import { COLOURS, decodeLook } from '../plane/look.ts';
import { h } from './dom.ts';
import { motion } from './plate.ts';
import { choice, field, slider, type Scale } from './widgets.ts';
import { keyName, onPrinted } from './words.ts';

const NAMES: Record<Action, string> = {
  faster: 'Faster', slower: 'Slower', left: 'Turn left', right: 'Turn right', noseUp: 'Pull back', noseDown: 'Push forward', rollLeft: 'Roll left', rollRight: 'Roll right',
  boost: 'Boost', view: 'Cockpit', hide: 'Hide it all', map: 'Map', photo: 'Photo', home: 'To the hangar', settings: 'Settings', chat: 'Chat', pilots: 'Pilots online',
};
const HANDS: [string, string, [up: Action, left: Action, down: Action, right: Action]][] = [
  ['one', 'Left hand', ['faster', 'left', 'slower', 'right']], ['two', 'Right hand', ['noseDown', 'rollLeft', 'noseUp', 'rollRight']],
];
const SIDES = ['up', 'left', 'down', 'right'];
/** Three columns: the plane, the eye and the others, the ways out. */
const REST: Action[][] = [['boost', 'view', 'hide'], ['map', 'photo', 'chat', 'pilots'], ['settings', 'home']];
/** From a third to two and a half times, one near the middle. */
const HAND: Scale = { value: at => 0.3 * (2.5 / 0.3) ** at, at: v => Math.log(v / 0.3) / Math.log(2.5 / 0.3), say: v => `${v.toFixed(1)}×` };

export function createKeys(game: Game): { element: HTMLElement; /** Every key that goes down here; true if one was awaited, and this is it. */ take(e: KeyboardEvent): boolean; rest(): void } {
  const { settings, sound } = game, said = h('p', { class: 'word', 'aria-live': 'polite' });
  const caps: { action: Action; slot: number; element: HTMLElement; face: HTMLElement }[] = [];
  let waiting: { action: Action; slot: number } | null = null, frame = -1;

  /** A cap that is pressed to give it another key. */
  function cap(action: Action, slot: number, kind = ''): HTMLElement {
    const face = h('b'), element = h('button', { type: 'button', class: `cap ${kind}`, onclick: () => {
      const on = waiting?.action === action && waiting.slot === slot;
      waiting = on ? null : { action, slot }; sound.ui('move');
      said.textContent = on ? '' : `Press the key for “${NAMES[action]}”. Esc leaves it as it is, Delete takes it off.`; draw();
    } }, face);
    caps.push({ action, slot, element, face });
    return element;
  }
  const pictures = new Map<Action, HTMLElement>();
  const hand = ([kind, title, actions]: typeof HANDS[number]): HTMLElement => h('section', { class: `hand ${kind}`, 'aria-label': title }, h('h3', {}, title),
    actions.flatMap((action, i) => { const picture = h('i'); pictures.set(action, picture); return [h('div', { class: `does ${SIDES[i]}` }, picture, h('span', {}, NAMES[action]), cap(action, 1, 'small')), h('div', { class: `at ${SIDES[i]}` }, cap(action, 0, `large ${kind === 'one' ? 'ink' : 'red'}`))]; }));

  const change = (patch: Parameters<typeof settings.change>[0]): void => { sound.ui('press'); settings.change(patch); };
  const climb = choice('To climb', [{ value: 0, label: 'Pull back' }, { value: 1, label: 'Push forward' }], v => change({ invert: v === 1 }));
  const mouse = slider('Mouse', v => settings.change({ mouse: Math.round(v * 100) / 100 }), () => sound.ui('press'), HAND);
  const look = choice('Mouse up', [{ value: 0, label: 'Looks up' }, { value: 1, label: 'Looks down' }], v => change({ flip: v === 1 }));
  const element = h('div', { class: 'page keys' }, h('div', { class: 'hands' }, HANDS.map(hand)),
    h('div', { class: 'rest' }, REST.map((column, i) => h('div', {}, i === 2 ? h('div', { class: 'key' }, h('kbd', { class: 'cap long fixed' }, h('b', {}, 'Esc')), h('span', {}, 'Menu')) : null,
      column.map(action => h('div', { class: 'key' }, cap(action, 0), h('span', {}, NAMES[action], action === 'home' || action === 'pilots' ? h('small', {}, 'held') : null), cap(action, 1, 'small')))))),
    h('div', { class: 'fields' }, field('To climb', climb.element), field('Mouse', mouse.element), field('Mouse up', look.element)),
    h('div', { class: 'foot' }, h('button', { type: 'button', class: 'quiet', onclick: () => { waiting = null; change({ keys: defaultKeys(), invert: false, mouse: 1, flip: false }); said.textContent = 'Everything here is as it came.'; } }, 'Put it all back as it came'), said));

  function draw(): void {
    const { keys, invert, flip, mouse: speed, look: dress } = settings.value, plane = decodeLook(dress);
    for (const { action, slot, element: key, face } of caps) {
      const code = keys[action][slot], on = waiting?.action === action && waiting.slot === slot, text = on ? '…' : keyName(code) || (slot ? '+' : '–');
      if (face.textContent !== text) face.textContent = text;
      key.classList.toggle('long', text.length > 1); key.classList.toggle('empty', !code && !on); key.classList.toggle('waiting', on);
      key.dataset['code'] = code ?? ''; key.setAttribute('aria-label', `${NAMES[action]}, ${slot ? 'second' : 'first'} key: ${keyName(code) || 'none'}`);
    }
    // Drawn with the pilot's own plane, in its own colours.
    ['--body', '--wing', '--accent'].forEach((name, i) => element.style.setProperty(name, COLOURS[plane.colours[i]!]!.hex));
    if (plane.frame !== frame) { frame = plane.frame; for (const [action, picture] of pictures) picture.replaceChildren(motion(action, frame)); }
    climb.set(invert ? 1 : 0); look.set(flip ? 1 : 0); mouse.set(speed);
  }

  /** A key can do one thing: the one that had it takes the key this one leaves. */
  function bind(action: Action, slot: number, code: string | null): void {
    const keys = Object.fromEntries(Object.entries(settings.value.keys).map(([a, k]) => [a, [...k]])) as Keys, old = keys[action][slot];
    said.textContent = '';
    if (code) for (const other of Object.keys(ACTIONS) as Action[]) {
      const at = keys[other].indexOf(code);
      if (at < 0) continue;
      if (other === action) { keys[action].splice(at, 1); continue; }
      if (old) { keys[other][at] = old; said.textContent = `${keyName(code)} was “${NAMES[other]}”, which is now ${keyName(old)}.`; }
      else { keys[other].splice(at, 1); said.textContent = keys[other].length ? `${keyName(code)} no longer does “${NAMES[other]}”.` : `“${NAMES[other]}” has no key now.`; }
    }
    if (code) keys[action][Math.min(slot, keys[action].length)] = code; else keys[action].splice(slot, 1);
    settings.change({ keys });
  }
  /** The caps go down with the keys under the fingers. */
  const sink = (code: string, on: boolean): void => { for (const { element: key } of caps) if (key.dataset['code'] === code) key.classList.toggle('down', on); };
  addEventListener('keyup', e => sink(e.code, false));
  addEventListener('blur', () => { for (const { element: key } of caps) key.classList.remove('down'); });
  settings.on(draw); onPrinted(draw);
  return {
    element,
    take(e) {
      if (!waiting) { if (e.code) sink(e.code, true); return false; }
      if (/^(Meta|OS|ContextMenu|F\d+$)/.test(e.code) || !e.code) return false;
      e.preventDefault(); e.stopImmediatePropagation();
      if (e.repeat) return true;
      const { action, slot } = waiting;
      waiting = null; sound.ui('press');
      if (e.code === 'Escape') { said.textContent = ''; draw(); } else bind(action, slot, e.code === 'Delete' ? null : e.code);
      return true;
    },
    rest() { waiting = null; said.textContent = ''; draw(); },
  };
}
