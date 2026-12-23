/** The field that looks a name up among the towns, the countries and the landmarks. */
import type { Game } from '../game.ts';
import { h, icon, type Icon } from './dom.ts';
import type { Subject } from './lettering.ts';
import { called, plain } from './words.ts';

interface Entry { said: string; name: string; under: string; weight: number; icon: Icon; subject: Subject }
const MOST = 8;

export function createFind(game: Game, onpick: (subject: Subject) => void): { element: HTMLElement; input: HTMLInputElement; close(): void } {
  const { atlas, landmarks } = game, known = atlas.countries.filter(c => called(c)), countries = new Map([...known].reverse().map(c => [c.iso, called(c)]));
  const entries: Entry[] = [
    ...landmarks.map((landmark): Entry => ({ said: plain(landmark.name), name: landmark.name, under: landmark.place, weight: 40000, icon: 'landmark', subject: { kind: 'landmark', landmark } })),
    ...known.map((country): Entry => ({ said: plain(called(country)), name: called(country), under: 'Country', weight: 60000, icon: 'country', subject: { kind: 'country', country } })),
    ...atlas.towns.map((town): Entry => ({ said: plain(town.name), name: town.name, under: countries.get(town.iso) ?? '', weight: town.thousands * (town.capital ? 2 : 1), icon: 'town', subject: { kind: 'town', town } })),
  ].sort((a, b) => b.weight - a.weight);
  let found: Entry[] = [], at = 0;

  const list = h('ol', { class: 'found', role: 'listbox', id: 'found' }), wipe = h('button', { type: 'button', class: 'wipe', 'aria-label': 'Clear', hidden: true, onclick: () => { input.value = ''; look(); input.focus(); } }, icon('close'));
  const input = h('input', { type: 'text', placeholder: 'Find a town, a country, a landmark', spellcheck: 'false', autocomplete: 'off', role: 'combobox', 'aria-controls': 'found', 'aria-label': 'Find a place', oninput: () => look(), onfocus: () => look(), onkeydown: (e: Event) => keys(e as KeyboardEvent) });
  const element = h('div', { class: 'find' }, h('label', {}, icon('search'), input, wipe), list);

  /** Those that begin so come first, then those with a word that does, then the rest. */
  function search(text: string): Entry[] {
    const tiers: Entry[][] = [[], [], []], want = plain(text).trim();
    for (const entry of entries) {
      const i = entry.said.indexOf(want);
      if (i < 0) continue;
      const tier = tiers[i === 0 ? 0 : entry.said[i - 1] === ' ' ? 1 : 2]!;
      if (tier.length < MOST) tier.push(entry);
      if (tiers[0]!.length === MOST) break;
    }
    // The very name asked for goes on top, however small the place.
    const exact = entries.find(e => e.said === want), all = tiers.flat();
    return (exact ? [exact, ...all.filter(e => e !== exact)] : all).slice(0, MOST);
  }
  function look(): void {
    const text = input.value.trim();
    wipe.hidden = !input.value; at = 0; found = text ? search(text) : [];
    if (text && !found.length) list.replaceChildren(h('li', { class: 'none' }, `No place called “${text}”.`));
    else list.replaceChildren(...found.map((entry, i) => h('li', { role: 'option', onpointerdown: (e: Event) => { e.preventDefault(); take(i); }, onpointermove: () => { if (at !== i) { at = i; mark(); } } }, icon(entry.icon), h('b', {}, entry.name), h('span', {}, entry.under))));
    mark();
  }
  const mark = (): void => { [...list.children].forEach((item, i) => item.setAttribute('aria-selected', String(i === at))); };
  function take(i: number): void { const entry = found[i]; if (!entry) return; input.value = entry.name; wipe.hidden = false; close(); onpick(entry.subject); }
  function close(): void { list.replaceChildren(); input.blur(); }
  function keys(e: KeyboardEvent): void {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (found.length) { at = (at + (e.key === 'ArrowDown' ? 1 : found.length - 1)) % found.length; mark(); } }
    else if (e.key === 'Enter') { e.preventDefault(); take(at); }
    else if (e.key === 'Escape') { e.stopPropagation(); if (input.value) { input.value = ''; look(); } else close(); }
  }
  input.addEventListener('blur', () => list.replaceChildren());
  return { element, input, close };
}
