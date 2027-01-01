/** The luggage label tied to a place on the map. */
import type { Game } from '../game.ts';
import type { Landmark } from '../landmarks/landmark.ts';
import { kilometres, latOf, lonOf } from '../planet/chart.ts';
import { handheld } from '../device.ts';
import { clamp, h, icon } from './dom.ts';
import { stamp } from './stamps.ts';
import { degrees, distance } from './words.ts';

/** What the ticket keeps clear of at the edges of the map, px: in the hand there is the way out on the right, and less height. */
const [SIDE, TOP, FOOT] = handheld ? [96, 64, 38] : [44, 92, 50];

export interface Goal { title: string; under: string; lat: number; lon: number; landmark?: Landmark; altitude?: number; pilot?: number }

export function createTicket(game: Game, shut: () => void, fly: (goal: Goal) => void): { element: HTMLElement; show(goal: Goal): void; hide(): void; stand(x: number, y: number, width: number, height: number, off: number): void } {
  const title = h('h2'), under = h('p', { class: 'under' }), far = h('p', { class: 'far' }), picture = h('div', { class: 'picture' });
  let goal: Goal | null = null;
  const hide = (): void => { goal = null; element.classList.remove('shown'); };
  const go = h('button', { type: 'button', class: 'stamp', onclick: () => { const to = goal; if (to) { hide(); fly(to); } } }, 'Fly there', icon('plane'));
  const element = h('div', { class: 'ticket', role: 'dialog', 'aria-label': 'Place' }, h('div', { class: 'leaf' }, h('i', { class: 'eyelet' }), picture, h('div', { class: 'said' }, title, under, far), go,
    h('button', { type: 'button', class: 'wipe', 'aria-label': 'Close', onclick: () => { hide(); shut(); } }, icon('close'))));
  return {
    element, hide,
    show(next) {
      goal = next;
      const { flight, settings } = game;
      title.textContent = next.title; title.classList.toggle('long', next.title.length > 16);
      under.textContent = next.under; under.hidden = !next.under;
      far.textContent = `${distance(kilometres(latOf(flight.z), lonOf(flight.x), next.lat, next.lon), settings.value.units)} from you · ${degrees(next.lat, next.lon)}`;
      const put = (): void => { if (goal !== next || !next.landmark) return; const made = stamp(next.landmark, put); if (made) { const own = h('canvas'); const top = Number(made.dataset['top']); own.width = made.width; own.height = made.height - top; own.getContext('2d')!.drawImage(made, 0, -top); picture.replaceChildren(own); } };
      picture.replaceChildren(); picture.hidden = !next.landmark; put();
      element.classList.remove('shown'); void element.offsetWidth; element.classList.add('shown');
      go.focus({ preventScroll: true });
    },
    stand(x, y, width, height, off) {
      const w = element.offsetWidth, t = element.offsetHeight, left = x + off + 4 + w < width - SIDE, px = clamp(left ? x + off : x - w - off, 44, width - w - SIDE), py = clamp(y - t / 2, TOP, height - t - FOOT);
      element.classList.toggle('west', !left);
      element.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px)`;
    },
  };
}
