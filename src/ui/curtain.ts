/** What stands before the world: the painted hangar doors, and the cloud a journey goes through. */
import './curtain.css';
import { calm, h, icon } from './dom.ts';

export type Drop = 'doors' | 'cloud';
export interface Curtain {
  /** How far the loading is, 0 to 1. On the doors the note is what is being done; in the cloud, where the journey goes. */
  progress(value: number, note?: string): void;
  /** Opens. The first time it waits for a hand on the doors, so that sound may start; `wait: false` opens at once. */
  lift(options?: { wait?: boolean }): Promise<void>;
  drop(kind: Drop, title?: string): Promise<void>;
}

const DOOR = '<div class="mural"><i></i><i></i><i></i><i></i><i></i></div>';
const SLIDE = 1500, ROLL = 1250, HEAVY = 'cubic-bezier(.62, .02, .22, 1)', AIR = 'cubic-bezier(.4, .1, .3, 1)';

/** A cloudbank with a round front and a round back, taller than the window. */
function bank(lit: string, shade: string, seed: number): HTMLElement {
  let state = seed, edge = '', folds = '';
  const random = (): number => (state = (state * 16807) % 2147483647) / 2147483647;
  for (const x of [330, 3450]) for (let y = -40; y < 960; y += 78) edge += `<circle cx="${(x + (random() - 0.5) * 90).toFixed(0)}" cy="${(y + random() * 30).toFixed(0)}" r="${(100 + random() * 95).toFixed(0)}"/>`;
  for (let i = 0; i < 16; i++) {
    const x = 420 + (i % 8) * 400 + random() * 160, y = i < 8 ? 120 + random() * 170 : 700 + random() * 150, w = 150 + random() * 170;
    for (let k = 0; k < 5; k++) { const r = w * (0.2 + 0.22 * Math.sin((Math.PI * (k + 0.5)) / 5)); folds += `M${(x + (k - 2) * w * 0.36 - r).toFixed(0)} ${y.toFixed(0)}a${r.toFixed(0)} ${r.toFixed(0)} 0 0 1 ${(2 * r).toFixed(0)} 0z`; }
  }
  const holder = h('div', { class: 'bank' });
  holder.innerHTML = `<svg viewBox="0 0 3780 900" preserveAspectRatio="none"><g fill="${lit}"><path d="M330 -20h3120v940H330z"/>${edge}</g><path fill="${shade}" d="${folds}"/></svg>`;
  return holder;
}

export function createCurtain(root: HTMLElement): Curtain {
  const found = root.querySelector<HTMLElement>('.curtain'), curtain = found ?? h('div', { class: 'curtain' });
  if (!found) { for (let i = 0; i < 2; i++) { const door = h('div', { class: 'door' }); door.innerHTML = DOOR; curtain.append(door); } root.append(curtain); }
  const doors = [...curtain.querySelectorAll<HTMLElement>('.door')];
  const tag = h('button', { class: 'tag', disabled: true, 'aria-live': 'polite' });
  curtain.append(tag);
  const banks = [bank('#a9a3c6', '#9c96bd', 7), bank('#ecd2bd', '#dfc0b4', 41), bank('#fdf0d4', '#f8e4c4', 90)];
  const title = h('strong'), voyage = h('div', { class: 'voyage' }, h('p', {}, 'Flying to'), title, h('div', { class: 'route' }, icon('plane')));
  let kind: Drop = 'doors', touched = false, value = 0;

  const show = (which: Drop): void => {
    kind = which;
    curtain.hidden = false;
    for (const door of doors) door.hidden = which !== 'doors';
    tag.hidden = which !== 'doors';
    if (which === 'cloud') curtain.append(...banks, voyage); else for (const piece of [...banks, voyage]) piece.remove();
  };
  const play = (element: HTMLElement, frames: Keyframe[], duration: number, easing: string, delay = 0): Promise<unknown> =>
    element.animate(calm() ? frames.map(({ transform: _, ...rest }) => rest) : frames, { duration: calm() ? 300 : duration, delay: calm() ? 0 : delay, easing, fill: 'both' }).finished.catch(() => undefined);
  const fade = (away: boolean): Promise<unknown> => play(curtain, [{ opacity: away ? 1 : 0 }, { opacity: away ? 0 : 1 }], 300, 'ease');

  /** The doors stand still until somebody touches them, once. */
  const hand = (): Promise<void> => new Promise(resolve => {
    tag.disabled = false; tag.textContent = 'Open the doors';
    const done = (event: Event): void => {
      if (event instanceof KeyboardEvent && (event.ctrlKey || event.metaKey || event.altKey || /^(Shift|Control|Alt|Meta|Tab|F\d+)/.test(event.key))) return;
      event.preventDefault(); event.stopImmediatePropagation();
      removeEventListener('keydown', done, true); curtain.removeEventListener('pointerup', done);
      tag.disabled = true;
      resolve();
    };
    addEventListener('keydown', done, true); curtain.addEventListener('pointerup', done);
  });

  const curtains: Curtain = {
    progress(next, note) {
      value = Math.min(Math.max(next, 0), 1);
      curtain.style.setProperty('--progress', value.toFixed(3));
      const said = kind === 'doors' ? tag : title;
      if (note !== undefined && said.textContent !== note) said.textContent = note;
    },
    async lift({ wait = true } = {}) {
      if (curtain.hidden) return;
      curtains.progress(1);
      if (kind === 'doors') {
        if (wait && !touched && !navigator.userActivation?.hasBeenActive) await hand();
        touched = true;
        tag.classList.add('gone');
        if (calm()) await fade(true);
        else await Promise.all(doors.map((door, i) => play(door, [{ transform: 'none' }, { transform: `translateX(${i ? 101 : -101}%)` }], SLIDE, HEAVY, 120)));
      } else {
        void play(voyage, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateX(-9vw)' }], 420, 'ease-in');
        if (calm()) await fade(true);
        else await Promise.all(banks.map((piece, i) => play(piece, [{ transform: 'translateX(-60vh)' }, { transform: 'translateX(-425vh)' }], ROLL + (2 - i) * 260, AIR, 160)));
      }
      curtain.hidden = true;
    },
    async drop(which, name = '') {
      show(which);
      for (const animation of curtain.getAnimations({ subtree: true })) if (!(animation instanceof CSSAnimation) && !(animation instanceof CSSTransition)) animation.cancel();
      curtains.progress(0);
      if (which === 'doors') {
        tag.textContent = ''; tag.classList.remove('gone');
        if (calm()) await fade(false);
        else await Promise.all(doors.map((door, i) => play(door, [{ transform: `translateX(${i ? 101 : -101}%)` }, { transform: 'none' }], SLIDE * 0.8, HEAVY)));
        return;
      }
      title.textContent = name;
      void play(voyage, [{ opacity: 0, transform: 'translateX(9vw)' }, { opacity: 1, transform: 'none' }], 800, 'cubic-bezier(.2, .8, .3, 1)', 620);
      if (calm()) { await fade(false); return; }
      await Promise.all(banks.map((piece, i) => play(piece, [{ transform: 'translateX(105vw)' }, { transform: 'translateX(-60vh)' }], ROLL + i * 190, AIR)));
    },
  };
  return curtains;
}
