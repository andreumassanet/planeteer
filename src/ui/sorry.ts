/** When the game cannot go on: a card over everything, saying what happened and what to do. */
import { h } from './dom.ts';

export function sorry(title: string, text: string, again?: string): void {
  if (document.querySelector('.sorry')) return;
  const button = again && h('button', { type: 'button', style: 'padding:.6em 1.8em;background:var(--red);color:var(--paper-lit);font:600 19px/1.3 var(--type);border:0;cursor:pointer', onclick: () => location.reload() }, again);
  document.body.append(h('div', { class: 'sorry', role: 'alertdialog', 'aria-label': title, style: 'position:fixed;inset:0;z-index:100;display:grid;place-items:center;padding:24px;background:#17264dcc' },
    h('div', { style: 'max-width:27em;padding:2.4em 2.6em;display:grid;gap:1.1em;justify-items:start;background:var(--paper-lit);color:var(--ink);font:500 17px/1.45 var(--type)' }, h('h2', { style: 'font-size:34px;line-height:1.05' }, title), h('p', {}, text), button)));
  if (button) button.focus();
}
