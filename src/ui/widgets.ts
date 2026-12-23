/** The few controls everything is set with. */
import { h } from './dom.ts';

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
export function slider(label: string, onmove: (value: number) => void, ondone?: () => void): Slider {
  const figure = h('output'), show = (v: number): void => { input.style.setProperty('--at', `${v}%`); figure.textContent = v === 0 ? 'off' : String(v); };
  const input = h('input', { type: 'range', min: 0, max: 100, step: 1, 'aria-label': label, oninput: () => { show(input.valueAsNumber); onmove(input.valueAsNumber / 100); }, onchange: () => ondone?.() });
  return { element: h('label', { class: 'slider' }, h('span', {}, label), input, figure), set(value) { input.value = String(Math.round(value * 100)); show(Math.round(value * 100)); } };
}

/** A sheet row: what it is on the left, how it is set on the right. */
export const row = (label: string, control: Node, note?: string): HTMLElement => h('div', { class: 'row' }, h('div', { class: 'what' }, label, note ? h('small', {}, note) : null), control);
