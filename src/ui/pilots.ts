/** Who is in the sky, where, and how far: shown while its key is held. */
import type { Game } from '../game.ts';
import { decodeLook, COLOURS } from '../plane/look.ts';
import { kilometres, latOf, lonOf } from '../planet/chart.ts';
import type { Muted } from './chat.ts';
import { h } from './dom.ts';
import { aircraft } from './plate.ts';
import { distance, placeAt } from './words.ts';

/** Rows at most, and how many make a second column. */
const MOST = 24, COLUMN = 12, AGAIN = 900;

interface Row { element: HTMLElement; plane: HTMLElement; name: HTMLElement; where: HTMLElement; far: HTMLElement; mute: HTMLButtonElement; look: string }
export interface Pilots { element: HTMLElement; readonly shown: boolean; show(on: boolean): void; update(now: number): void }

export function createPilots(game: Game, muted: Muted): Pilots {
  const { peers, settings, atlas, landmarks, controls } = game;
  const state = h('p', { class: 'state', 'aria-live': 'polite' }), list = h('ol'), word = h('p', { class: 'word' }), rows = new Map<number, Row>();
  const element = h('div', { class: 'pilots' }, h('section', { class: 'leaf lined', 'aria-label': 'Pilots in the sky' }, h('header', {}, h('h2', {}, 'In the sky'), state), list, word));
  let shown = false, drawnAt = -1e9;

  function row(id: number): Row {
    const known = rows.get(id);
    if (known) return known;
    const plane = h('i'), name = h('b'), where = h('span'), far = h('em'), mute = h('button', { type: 'button', class: 'quiet', onclick: () => { muted.toggle(id); draw(); } });
    const made: Row = { element: h('li', { class: id ? '' : 'self' }, plane, name, where, far, id ? mute : null), plane, name, where, far, mute, look: '' };
    rows.set(id, made);
    return made;
  }
  /** Says where a pilot is, as one would over the radio. */
  function place(x: number, z: number, afloat: boolean, whose: boolean): string {
    const at = placeAt(atlas, landmarks, latOf(z), lonOf(x), 2), name = at ? [at.title, !whose || at.country === at.title ? '' : at.country].filter(Boolean).join(', ') : 'the open sea';
    return afloat ? `On the water, ${name}` : name;
  }

  function draw(): void {
    drawnAt = performance.now();
    const { status, count, others } = peers, { flight } = game, lat = latOf(flight.z), lon = lonOf(flight.x);
    const away = status !== 'online', people = [...peers.pilots.values()].map(({ id, name, look }) => {
      const pose = others.get(id)?.sample(drawnAt);
      return { id, name, look, x: pose?.x ?? 0, z: pose?.z ?? 0, afloat: pose?.afloat ?? false, far: pose ? kilometres(lat, lon, latOf(pose.z), lonOf(pose.x)) : Infinity };
    }).sort((a, b) => a.far - b.far);
    const me = { id: 0, name: settings.value.name, look: settings.value.look, x: flight.x, z: flight.z, afloat: flight.afloat, far: game.scene === 'flying' ? 0 : Infinity }, here = [me, ...people.slice(0, MOST - 1)];
    for (const [id, old] of rows) if (!here.some(p => p.id === id)) { old.element.remove(); rows.delete(id); }
    list.replaceChildren(...here.map(p => {
      const r = row(p.id);
      if (r.look !== p.look) {
        const { frame, colours } = decodeLook(p.look);
        r.look = p.look; r.plane.replaceChildren(aircraft(frame));
        ['--body', '--wing', '--accent'].forEach((key, i) => r.plane.style.setProperty(key, COLOURS[colours[i]!]!.hex));
      }
      r.name.textContent = p.name;
      r.where.textContent = p.far === Infinity ? 'In the hangar' : place(p.x, p.z, p.afloat, here.length <= COLUMN);
      r.far.textContent = !p.id ? 'You' : p.far === Infinity ? '' : distance(p.far, settings.value.units);
      r.mute.textContent = muted.has(p.id) ? 'Muted' : 'Mute'; r.element.classList.toggle('muted', muted.has(p.id));
      return r.element;
    }));
    list.classList.toggle('two', here.length > COLUMN); element.classList.toggle('wide', here.length > COLUMN); element.classList.toggle('ashore', game.scene === 'hangar');
    // There is only something to press when there is something to press it with.
    element.classList.toggle('free', !controls.captured && settings.value.chat);
    state.className = `state ${status}`; state.textContent = status === 'connecting' ? 'Looking for the others' : away ? 'Flying alone' : `${count} online`;
    word.textContent = status === 'away' ? 'The others are out of reach for now. It is tried again by itself.' : status === 'connecting' ? '' : count < 2 ? 'Only you for now. Whoever opens the game comes into this same sky.' : people.length >= MOST ? `And ${people.length - MOST + 1} more, farther away.` : '';
    word.hidden = !word.textContent;
  }
  peers.onChange(() => { if (shown) draw(); });

  return {
    element,
    get shown() { return shown; },
    show(on) {
      if (on === shown) return;
      shown = on;
      if (on) { peers.wake(); draw(); }
      element.classList.toggle('shown', on);
    },
    update(now) { if (shown && now - drawnAt > AGAIN) draw(); },
  };
}
