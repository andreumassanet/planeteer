/** The few controls everything is set with. */
import { h } from './dom.ts';
import { keyName } from './words.ts';

/** A keycap with what is printed on it. */
export const cap = (code: string | undefined, kind = ''): HTMLElement => { const said = keyName(code) || '–'; return h('kbd', { class: `cap ${kind}${said.length > 1 ? ' long' : ''}` }, h('b', {}, said)); };

export interface Option<T> { value: T; label: string; face?: Node }
export interface Choice<T> { element: HTMLElement; set(value: T): void }

let count = 0;
/** One of several, as printed boxes; the arrow keys go through them. */
export function choice<T extends string | number>(label: string, options: readonly Option<T>[], onpick: (value: T) => void, style = 'boxes'): Choice<T> {
  const name = `choice${++count}`, inputs = new Map<T, HTMLInputElement>();
  const element = h('div', { class: `choice ${style}`, role: 'radiogroup', 'aria-label': label }, options.map(({ value, label: text, face }) => {
    const input = h('input', { type: 'radio', name, 'aria-label': text, onchange: () => onpick(value) });
    inputs.set(value, input);
    return h('label', { title: face ? text : null }, input, h('span', {}, face ?? text));
  }));
  return { element, set(value) { const input = inputs.get(value); if (input) input.checked = true; } };
}

export interface Slider { element: HTMLElement; set(value: number): void }
/** How a lever's place, 0 to 1, is read as a value and printed. */
export interface Scale { value(at: number): number; at(value: number): number; say(value: number): string }
const LOUD: Scale = { value: at => at, at: v => v, say: v => v === 0 ? 'off' : String(Math.round(v * 100)) };
export function slider(label: string, onmove: (value: number) => void, ondone?: () => void, scale = LOUD): Slider {
  const figure = h('output'), show = (at: number): void => { input.style.setProperty('--at', `${at}%`); figure.textContent = scale.say(scale.value(at / 100)); };
  const input = h('input', { type: 'range', min: 0, max: 100, step: 1, 'aria-label': label, oninput: () => { show(input.valueAsNumber); onmove(scale.value(input.valueAsNumber / 100)); }, onchange: () => ondone?.() });
  return { element: h('label', { class: 'slider' }, h('span', {}, label), input, figure), set(value) { const at = Math.round(scale.at(value) * 100); input.value = String(at); show(at); } };
}

/** A name over its control, for where they stand side by side. */
export const field = (label: string, control: Node): HTMLElement => h('div', { class: 'field' }, h('span', {}, label), control);

/** A sheet row: what it is on the left, how it is set on the right. */
export const row = (label: string, control: Node, note?: string): HTMLElement => h('div', { class: 'row' }, h('div', { class: 'what' }, label, note ? h('small', {}, note) : null), control);
