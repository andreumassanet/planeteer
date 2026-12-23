/** What the pilots say to each other: strips of paper over the round chart, and a line to write the next. */
import type { Game } from '../game.ts';
import { LONGEST, type Word } from '../net/peers.ts';
import { COLOURS, decodeLook } from '../plane/look.ts';
import { h, icon } from './dom.ts';

/** How long a strip stays, ms, and what counts as just said for one who arrives. */
const STAYS = 11000, RECENT = 60000, MOST = 60;

/** Whom one would rather not read, while the page lasts. */
export class Muted {
  private readonly ids = new Set<number>();
  private readonly listeners: (() => void)[] = [];
  has(id: number): boolean { return this.ids.has(id); }
  toggle(id: number): void { if (!this.ids.delete(id)) this.ids.add(id); for (const listener of this.listeners) listener(); }
  on(listener: () => void): void { this.listeners.push(listener); }
}

export const accent = (look: string): string => COLOURS[decodeLook(look).colours[2]]!.hex;

export interface Chat { element: HTMLElement; readonly typing: boolean; show(): void; hide(): void }

export function createChat(game: Game, muted: Muted): Chat {
  const { peers, settings, sound } = game;
  let drawn: readonly Word[] = [], typing = false;

  const input = h('input', { type: 'text', maxlength: LONGEST, spellcheck: 'false', autocomplete: 'off', 'aria-label': 'Say something to everybody', oninput: () => count(), onkeydown: (e: Event) => keys(e as KeyboardEvent),
    onblur: () => { if (document.hasFocus()) api.hide(); } });
  const who = h('b'), left = h('output'), log = h('ol', { class: 'log', role: 'log', 'aria-label': 'What the pilots say' }), line = h('label', { class: 'saying' }, who, input, left);
  // A press on a name must not take the hand off the line.
  const element = h('section', { class: 'chat', 'aria-label': 'Chat', onmousedown: (e: Event) => { if (e.target !== input) e.preventDefault(); } }, log, line);
  const count = (): void => { const rest = LONGEST - input.value.length; left.textContent = rest < 40 ? String(rest) : ''; };

  /** Glued on, and taken off by itself after a while; the line brings all of them back. */
  function glue(strip: HTMLElement, stays: number): void {
    if (stays > 0) setTimeout(() => strip.classList.add('old'), stays); else strip.classList.add('old');
    const low = log.scrollHeight - log.scrollTop - log.clientHeight < 40;
    log.append(strip);
    while (log.childElementCount > MOST) log.firstElementChild!.remove();
    if (low) log.scrollTop = log.scrollHeight;
  }
  function strip(word: Word): HTMLElement {
    const name = h('button', { type: 'button', class: 'who', tabindex: -1, style: `--accent:${accent(word.look)}`, onclick: () => { if (word.id === peers.id) return; muted.toggle(word.id); note(`${word.name} is muted. The list of pilots brings the voice back.`); } }, icon('plane'), word.name);
    if (word.id !== peers.id) name.title = `Mute ${word.name}`;
    // Set as text: whatever comes is only ever read.
    const item = h('li', {}, name, h('span', {}, word.text), h('time'));
    item.dataset['from'] = String(word.id); item.dataset['at'] = String(word.at); item.hidden = muted.has(word.id);
    return item;
  }
  const note = (text: string): void => glue(h('li', { class: 'note' }, text), 5000);

  function hear(): void {
    const { said } = peers;
    if (said === drawn) return;
    const last = drawn.at(-1), from = last ? said.indexOf(last) + 1 : 0, now = performance.now();
    // After the relay has been away its own memory counts.
    if (!from) log.replaceChildren();
    for (const word of said.slice(from)) {
      glue(strip(word), now - word.at < RECENT ? STAYS : 0);
      if (from && word.id !== peers.id && settings.value.chat && !muted.has(word.id)) sound.ui('move');
    }
    drawn = said;
  }
  const invite = (): void => { input.placeholder = peers.status !== 'online' ? 'Looking for the others…' : peers.count < 2 ? 'Leave a word for whoever comes next' : 'Say something to everybody'; };
  peers.onChange(() => { hear(); invite(); }); hear(); invite();
  settings.on(s => { who.textContent = s.name; element.hidden = !s.chat; });
  muted.on(() => { for (const item of log.children as HTMLCollectionOf<HTMLElement>) if (item.dataset['from']) item.hidden = muted.has(Number(item.dataset['from'])); });

  async function send(): Promise<void> {
    const text = input.value.trim();
    input.value = ''; count(); api.hide();
    if (!text) return;
    const how = await peers.say(text);
    if (how === 'said') return;
    // It is not lost: it waits in the line.
    if (!input.value) { input.value = text; count(); }
    note(how === 'hushed' ? 'Slowly, one thing at a time: that was not sent.' : 'Nobody can hear us right now. Your words wait in the line.');
  }
  function keys(e: KeyboardEvent): void {
    if (e.isComposing) return;
    if (e.key === 'Enter') { e.preventDefault(); void send(); }
    else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); log.scrollBy({ top: e.key === 'ArrowUp' ? -60 : 60, behavior: 'smooth' }); }
  }

  const api: Chat = {
    element,
    get typing() { return typing; },
    show() {
      if (typing || !settings.value.chat) return;
      typing = true; peers.wake(); invite();
      for (const item of log.children as HTMLCollectionOf<HTMLElement>) { const at = item.dataset['at'], ago = at ? Math.floor((performance.now() - Number(at)) / 60000) : 0; if (ago) item.querySelector('time')!.textContent = `${ago} min`; }
      element.classList.add('typing'); log.scrollTop = log.scrollHeight; input.focus({ preventScroll: true });
    },
    hide() {
      if (!typing) return;
      typing = false; element.classList.remove('typing'); input.blur();
    },
  };
  return api;
}
