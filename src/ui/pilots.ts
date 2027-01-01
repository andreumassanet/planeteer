/** Who is in the sky, where, and how far: beside the menu, and by itself while its key is held. */
import type { Game } from '../game.ts';
import { decodeLook, COLOURS } from '../plane/look.ts';
import { kilometres, latOf, lonOf } from '../planet/chart.ts';
import type { Muted } from './chat.ts';
import { h } from './dom.ts';
import { aircraft } from './plate.ts';
import { distance, placeAt } from './words.ts';

/** Rows at most, and how many make a second column. */
const MOST = 24, COLUMN = 12, AGAIN = 900;

interface Row { element: HTMLElement; plane: HTMLElement; name: HTMLElement; where: HTMLElement; far: HTMLElement; mute: HTMLButtonElement | null; look: string }
export interface Roster { element: HTMLElement; /** Pilots on the list. */ readonly size: number; /** Keeps the list as it is now for as long as it is shown. */ show(on: boolean): void; update(now: number): void }

/** The list itself, on a leaf of its own; with `muted`, a pilot can be told to be quiet there. */
export function createRoster(game: Game, muted?: Muted, foot?: Node): Roster {
  const { peers, settings, atlas, landmarks } = game;
  const state = h('p', { class: 'state', 'aria-live': 'polite' }), list = h('ol'), word = h('p', { class: 'word' }), rows = new Map<number, Row>();
  const element = h('section', { class: 'leaf lined roster', 'aria-label': 'Pilots in the sky' }, h('header', {}, h('h2', {}, 'In the sky'), state), list, word, foot);
  let shown = false, drawnAt = -1e9, size = 0;

  function row(id: number): Row {
    const known = rows.get(id);
    if (known) return known;
    const plane = h('i'), name = h('b'), where = h('span'), far = h('em'), mute = id && muted ? h('button', { type: 'button', class: 'quiet', onclick: () => { muted.toggle(id); draw(); } }) : null;
    const made: Row = { element: h('li', { class: id ? '' : 'self' }, plane, name, where, far, mute), plane, name, where, far, mute, look: '' };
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
    size = here.length;
    for (const [id, old] of rows) if (!here.some(p => p.id === id)) { old.element.remove(); rows.delete(id); }
    const lines = here.map(p => {
      const r = row(p.id);
      if (r.look !== p.look) {
        const { frame, colours } = decodeLook(p.look);
        r.look = p.look; r.plane.replaceChildren(aircraft(frame));
        ['--body', '--wing', '--accent'].forEach((key, i) => r.plane.style.setProperty(key, COLOURS[colours[i]!]!.hex));
      }
      r.name.textContent = p.name;
      r.where.textContent = p.far === Infinity ? 'In the hangar' : place(p.x, p.z, p.afloat, here.length <= COLUMN);
      r.far.textContent = !p.id ? 'You' : p.far === Infinity ? '' : distance(p.far, settings.value.units);
      if (r.mute && muted) { const quiet = muted.has(p.id); r.mute.hidden = !settings.value.chat; r.mute.textContent = quiet ? 'Muted' : 'Mute'; r.element.classList.toggle('muted', quiet); }
      return r.element;
    });
    // Left where they are while nothing has changed places, or a hand would lose the button it is on.
    if (lines.length !== list.childElementCount || lines.some((line, i) => list.children[i] !== line)) list.replaceChildren(...lines);
    state.className = `state ${status}`; state.textContent = status === 'connecting' ? 'Looking for the others' : away ? 'Flying alone' : `${count} online`;
    word.textContent = status === 'away' ? 'The others are out of reach for now. It is tried again by itself.' : status === 'connecting' ? '' : count < 2 ? 'Only you for now. Whoever opens the game comes into this same sky.' : people.length >= MOST ? `And ${people.length - MOST + 1} more, farther away.` : '';
    word.hidden = !word.textContent;
  }
  peers.onChange(() => { if (shown) draw(); });

  return {
    element,
    get size() { return size; },
    show(on) { shown = on; if (on) { peers.wake(); draw(); } },
    update(now) { if (shown && now - drawnAt > AGAIN) draw(); },
  };
}

export interface Pilots { element: HTMLElement; readonly shown: boolean; show(on: boolean): void; update(now: number): void }

export function createPilots(game: Game): Pilots {
  const roster = createRoster(game), element = h('div', { class: 'pilots' }, roster.element);
  let shown = false;
  const lay = (): void => { element.classList.toggle('wide', roster.size > COLUMN); element.classList.toggle('ashore', game.scene === 'hangar'); };
  return {
    element,
    get shown() { return shown; },
    show(on) {
      if (on === shown) return;
      shown = on; roster.show(on); lay();
      element.classList.toggle('shown', on);
    },
    update(now) { if (!shown) return; roster.update(now); lay(); },
  };
}
