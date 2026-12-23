/** The pilot's name, on a label tied to the plane in the hangar and written there. */
import type { Game } from '../game.ts';
import { cleanName } from '../net/peers.ts';
import { calm, clamp, h, icon, svg } from './dom.ts';

/** From where the string is tied to the eyelet of the label, in the size of the drawing. */
const OFF = [58, -64] as const;

export function createNametag(game: Game): { element: HTMLElement; update(dt: number, on: boolean, grow: number): void } {
  const { settings } = game;
  const input = h('input', { maxlength: 20, size: 1, spellcheck: 'false', autocomplete: 'off', 'aria-label': 'Pilot’s name',
    oninput: () => { const clean = cleanName(input.value); room.dataset['name'] = input.value || ' '; if (clean) settings.change({ name: clean }); },
    onblur: () => write(), onfocus: () => input.select(), onkeydown: (e: Event) => { if ((e as KeyboardEvent).key === 'Enter') input.blur(); } });
  // The label is as long as the name on it.
  const room = h('span', { class: 'room' }, input), label = h('label', { title: 'Your name, as the others read it' }, h('i', { class: 'eyelet' }), h('span', { class: 'pilot-is' }, h('small', {}, 'Pilot'), room), icon('pen'));
  const string = svg('<path fill="none" stroke="var(--ink)" stroke-width="2"/>', '0 0 1 1', 'string'), line = string.firstElementChild!, hung = h('div', { class: 'hung' }, label);
  string.removeAttribute('viewBox');
  const element = h('div', { class: 'nametag away' }, hung, string);
  const write = (): void => { input.value = settings.value.name; room.dataset['name'] = settings.value.name; };
  settings.on(() => { if (document.activeElement !== input) write(); });
  let swing = 0, speed = 0, was = NaN, away = true;

  return {
    element,
    update(dt, on, grow) {
      const at = on ? game.tag() : null, writing = document.activeElement === input;
      if (!at !== away && !(writing && on)) { away = !at; element.classList.toggle('away', away); }
      if (!at) { was = NaN; return; }
      // The order form on the left is never covered.
      const x = at.x * innerWidth, y = at.y * innerHeight, left = clamp(x + OFF[0] * grow, (clamp(innerWidth * 0.026, 20, 64) + 420) * grow, innerWidth - hung.offsetWidth - 24), top = clamp(y + OFF[1] * grow, 84 * grow, innerHeight - 120);
      // It hangs, so it lags behind what the view does.
      const pull = Number.isNaN(was) || calm() || writing ? 0 : clamp((x - was) / Math.max(dt, 0.004), -300, 300) / 300; was = x;
      speed += (-swing * 46 - speed * 5 - pull * 60) * Math.min(dt, 0.03); swing = writing ? 0 : clamp(swing + speed * dt, -9, 9);
      hung.style.transformOrigin = `${(19.5 * grow).toFixed(1)}px 0`; hung.style.transform = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px) rotate(${swing.toFixed(2)}deg)`;
      const sag = 20 * grow;
      line.setAttribute('d', `M${x.toFixed(1)} ${y.toFixed(1)}Q${((x + left) / 2 - sag * 0.6).toFixed(1)} ${((y + top) / 2 + sag).toFixed(1)} ${(left + 19.5 * grow).toFixed(1)} ${top.toFixed(1)}`);
    },
  };
}
