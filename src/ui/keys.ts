/** The page of the settings where the keys are: a drawing of the board and a line for each thing they do. */
import type { Game } from '../game.ts';
import { type Action, ACTIONS, defaultKeys, type Keys } from '../plane/controls.ts';
import { h, svg } from './dom.ts';
import { choice, row } from './widgets.ts';
import { keyName, onPrinted } from './words.ts';

const NAMES: Record<Action, string> = {
  faster: 'Faster', slower: 'Slower', left: 'Turn left', right: 'Turn right', noseUp: 'Pull back', noseDown: 'Push forward', rollLeft: 'Roll left', rollRight: 'Roll right',
  boost: 'Boost', view: 'Cockpit view', map: 'Map', photo: 'Photo', hide: 'Hide everything', home: 'Back to the hangar',
};
const HANDS: Partial<Record<Action, string>> = { faster: 'one', slower: 'one', left: 'one', right: 'one', boost: 'one', noseUp: 'two', noseDown: 'two', rollLeft: 'two', rollRight: 'two' };
const ORDER: Action[] = ['faster', 'slower', 'left', 'right', 'boost', 'view', 'hide', 'noseDown', 'noseUp', 'rollLeft', 'rollRight', 'map', 'photo', 'home'];

/** Rows of [code, wide], from where each row starts; a unit is a key. */
const BOARD: [number, [string, number][]][] = [
  [0, [['Tab', 1.5], ...'QWERTYUIOP'.split('').map((k): [string, number] => [`Key${k}`, 1]), ['BracketLeft', 1], ['BracketRight', 1]]],
  [0, [['CapsLock', 1.8], ...'ASDFGHJKL'.split('').map((k): [string, number] => [`Key${k}`, 1]), ['Semicolon', 1], ['Quote', 1]]],
  [0, [['ShiftLeft', 2.3], ...'ZXCVBNM'.split('').map((k): [string, number] => [`Key${k}`, 1]), ['Comma', 1], ['Period', 1], ['Slash', 1], ['ShiftRight', 1.2]]],
];
const PAD = [['Numpad7', 'Numpad8', 'Numpad9'], ['Numpad4', 'Numpad5', 'Numpad6'], ['Numpad1', 'Numpad2', 'Numpad3']];

export function createKeys(game: Game): { element: HTMLElement; /** True while a key is awaited: it takes the next one. */ take(e: KeyboardEvent): boolean; rest(): void } {
  const { settings, sound } = game, plate = h('div', { class: 'board' }), lines = h('div', { class: 'actions' }), said = h('p', { class: 'word', 'aria-live': 'polite' });
  let waiting: { action: Action; slot: number } | null = null;

  const nose = choice('Nose', [{ value: 0, label: 'Pull back to climb' }, { value: 1, label: 'Push forward to climb' }], v => { sound.ui('press'); settings.change({ invert: v === 1 }); });
  const element = h('div', { class: 'page' }, plate, lines, said, row('Nose', nose.element),
    h('button', { type: 'button', class: 'quiet', onclick: () => { waiting = null; sound.ui('press'); said.textContent = 'The keys are as they came.'; settings.change({ keys: defaultKeys(), invert: false }); } }, 'Put the keys back as they came'));

  function draw(): void {
    const { keys } = settings.value, doing = new Map<string, Action>(), U = 46, G = 4;
    for (const action of ORDER) for (const code of keys[action]) doing.set(code, action);
    const cap = (code: string, x: number, y: number, w: number): string => {
      const action = doing.get(code), kind = action ? HANDS[action] ?? 'other' : '', wide = w * U - G;
      return `<g class="cap ${kind}" data-code="${code}"><rect x="${x * U}" y="${y * (U - 6)}" width="${wide}" height="${U - 6 - G}"/><text x="${x * U + wide / 2}" y="${y * (U - 6) + 23.500}">${keyName(code).replace('Num ', '').replace('Right ', '').replace('<', '&lt;')}</text></g>`;
    };
    let out = '';
    BOARD.forEach(([start, keysOf], j) => { let x = start; for (const [code, w] of keysOf) { out += cap(code, x, j, w); x += w; } });
    PAD.forEach((line, j) => line.forEach((code, i) => { out += cap(code, 14 + i, j, 1); }));
    plate.replaceChildren(svg(out, `0 0 ${17 * U - G} ${3 * (U - 6) - G}`));
    const at = [...lines.querySelectorAll('button')].indexOf(document.activeElement as HTMLButtonElement);
    lines.replaceChildren(...ORDER.map(action => h('div', { class: `action ${HANDS[action] ?? 'other'}`, onpointerenter: () => light(action, true), onpointerleave: () => light(action, false) }, h('span', {}, NAMES[action]),
      [0, 1].map(slot => {
        const code = keys[action][slot], on = waiting?.action === action && waiting.slot === slot;
        return h('button', { type: 'button', class: `key${on ? ' waiting' : ''}${code ? '' : ' empty'}`, 'aria-label': `${NAMES[action]}, key ${slot + 1}: ${keyName(code) || 'none'}`, onclick: () => { waiting = on ? null : { action, slot }; sound.ui('move'); said.textContent = on ? '' : `Press the key for “${NAMES[action]}”. Esc leaves it, Delete clears it.`; draw(); } }, on ? 'Press…' : keyName(code) || '+');
      }))));
    if (at >= 0) lines.querySelectorAll('button')[at]?.focus({ preventScroll: true });
    nose.set(settings.value.invert ? 1 : 0);
  }
  const light = (action: Action, on: boolean): void => { for (const code of settings.value.keys[action]) plate.querySelector(`[data-code="${code}"]`)?.classList.toggle('lit', on); };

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
  settings.on(draw); onPrinted(draw);
  return {
    element,
    take(e) {
      if (!waiting) return false;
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
