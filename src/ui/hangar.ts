/** The order form in the hangar: every line of it repaints the plane that stands beside. */
import type { Game } from '../game.ts';
import { cleanName } from '../net/peers.ts';
import { cleanMark, COLOURS, decodeLook, encodeLook, FRAMES, LIVERIES, type PlaneLook, PROPS, randomLook } from '../plane/look.ts';
import { h, icon } from './dom.ts';
import { aircraft, livery, propeller } from './plate.ts';
import { choice } from './widgets.ts';

const PARTS = ['Body', 'Wings', 'Trim'] as const;

export function createHangar(game: Game): { element: HTMLElement; fly(): void } {
  const { settings, sound } = game;
  let part = 0;
  const change = (patch: Partial<PlaneLook>): void => { sound.ui('press'); settings.change({ look: encodeLook({ ...decodeLook(settings.value.look), ...patch }) }); };

  const frames = choice('Aircraft', FRAMES.map((label, value) => ({ value, label, face: h('b', {}, aircraft(value), h('em', {}, label)) })), frame => change({ frame }), 'frames');
  const liveries = choice('Livery', LIVERIES.map((label, value) => ({ value, label, face: h('b', {}, livery(value), h('em', {}, label)) })), value => change({ livery: value }), 'liveries');
  const props = choice('Propeller', PROPS.map((label, value) => ({ value, label, face: propeller(value) })), prop => change({ prop }), 'props');
  const parts = choice('Part to paint', PARTS.map((label, value) => ({ value, label, face: h('b', {}, h('i', { class: `dab part${value}` }), label) })), value => { sound.ui('move'); part = value; show(); }, 'parts');
  const paints = choice('Colour', COLOURS.map(({ name, hex }, value) => ({ value, label: name, face: h('i', { class: 'dab', style: `--dab:${hex}` }) })), value => {
    const colours = [...decodeLook(settings.value.look).colours] as PlaneLook['colours'];
    colours[part] = value;
    change({ colours });
  }, 'paints');
  const said = h('span', { class: 'said' });

  const mark = h('input', { class: 'write mark', maxlength: 5, spellcheck: 'false', autocomplete: 'off', 'aria-label': 'Painted mark', oninput: () => {
    const at = mark.selectionStart; mark.value = cleanMark(mark.value); mark.setSelectionRange(at, at);
    settings.change({ look: encodeLook({ ...decodeLook(settings.value.look), mark: mark.value }) });
  } });
  const name = h('input', { class: 'write', maxlength: 20, spellcheck: 'false', autocomplete: 'off', 'aria-label': 'Pilot’s name',
    oninput: () => { const clean = cleanName(name.value); if (clean) settings.change({ name: clean }); }, onblur: () => { name.value = settings.value.name; } });
  for (const input of [mark, name]) input.addEventListener('keydown', e => { if (e.key === 'Enter') input.blur(); });

  const shuffle = h('button', { class: 'quiet', type: 'button', onclick: () => {
    sound.ui('press');
    const { mark: kept } = decodeLook(settings.value.look);
    settings.change({ look: encodeLook({ ...randomLook(), mark: kept }) });
    shuffle.firstElementChild!.animate([{ rotate: '0deg' }, { rotate: '180deg' }], { duration: 280, easing: 'ease-out' });
  } }, icon('shuffle'), 'Surprise me');
  const fly = (): void => { if (game.scene !== 'hangar') return; sound.ui('open'); (document.activeElement as HTMLElement | null)?.blur(); game.fly(); };

  const element = h('section', { class: 'form', 'aria-label': 'Your seaplane' }, h('div', { class: 'leaf lined' },
    h('header', {}, h('h1', {}, 'Planeteer'), shuffle),
    h('fieldset', {}, h('legend', {}, 'Aircraft'), frames.element),
    h('fieldset', {}, h('legend', {}, 'Livery'), liveries.element),
    h('fieldset', {}, h('legend', {}, 'Paint', said), parts.element, paints.element),
    h('div', { class: 'pair' }, h('fieldset', {}, h('legend', {}, 'Propeller'), props.element), h('fieldset', {}, h('legend', {}, 'Mark'), mark), h('fieldset', { class: 'grow' }, h('legend', {}, 'Pilot'), name)),
    h('button', { class: 'fly', type: 'button', onclick: fly }, 'Fly', icon('plane'))));

  function show(): void {
    const look = decodeLook(settings.value.look);
    frames.set(look.frame); liveries.set(look.livery); props.set(look.prop); parts.set(part); paints.set(look.colours[part]!);
    said.textContent = COLOURS[look.colours[part]!]!.name;
    ['--body', '--wing', '--accent'].forEach((key, i) => element.style.setProperty(key, COLOURS[look.colours[i]!]!.hex));
    if (document.activeElement !== mark) mark.value = look.mark;
    if (document.activeElement !== name) name.value = settings.value.name;
  }
  settings.on(show);
  return { element, fly };
}
