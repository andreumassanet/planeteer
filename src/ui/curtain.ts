/** What stands before the world: the title picture, and the cloud a journey goes through. */
import './curtain.css';
import { calm, h, icon } from './dom.ts';

export interface Curtain {
  /** How far the loading is, 0 to 1, and what is being done, or where the journey goes. */
  progress(value: number, note?: string): void;
  /** Opens. The title waits for a hand first, so that sound may start. */
  lift(): Promise<void>;
  drop(title?: string): Promise<void>;
  /** A hand on the title that is neither the mouse nor the keys. */
  touch(): void;
}

const ROLL = 1250, AIR = 'cubic-bezier(.4, .1, .3, 1)';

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

/** The layers of the title answer the hand, each by its depth, until the picture is gone. */
function deepen(title: HTMLElement): void {
  let x = 0, y = 0, toX = 0, toY = 0;
  const move = (e: PointerEvent): void => { toX = (e.clientX / innerWidth) * 2 - 1; toY = (e.clientY / innerHeight) * 2 - 1; };
  addEventListener('pointermove', move, { passive: true });
  const step = (): void => {
    if (!title.isConnected) { removeEventListener('pointermove', move); return; }
    x += (toX - x) * 0.05; y += (toY - y) * 0.05;
    title.style.setProperty('--x', x.toFixed(3)); title.style.setProperty('--y', y.toFixed(3));
    requestAnimationFrame(step);
  };
  if (!calm()) step();
}

export function createCurtain(root: HTMLElement): Curtain {
  const title = root.querySelector<HTMLElement>('.cover')!, tag = title.querySelector<HTMLButtonElement>('.tag')!, foot = title.querySelector<HTMLElement>('.foot')!;
  const pictures = [...title.querySelectorAll('img')], cloud = h('div', { class: 'curtain', hidden: true });
  for (const picture of pictures) void picture.decode().catch(() => undefined).then(() => picture.classList.add('here'));
  deepen(title);
  const banks = [bank('#a9a3c6', '#9c96bd', 7), bank('#ecd2bd', '#dfc0b4', 41), bank('#fdf0d4', '#f8e4c4', 90)];
  const where = h('strong'), voyage = h('div', { class: 'voyage' }, h('p', {}, 'Flying to'), where, h('div', { class: 'route' }, icon('plane')));
  cloud.append(...banks, voyage); root.append(cloud);

  const play = (element: HTMLElement, frames: Keyframe[], duration: number, easing: string, delay = 0): Promise<unknown> =>
    element.animate(calm() ? frames.map(({ transform: _, ...rest }) => rest) : frames, { duration: calm() ? 300 : duration, delay: calm() ? 0 : delay, easing, fill: 'both' }).finished.catch(() => undefined);
  const fade = (away: boolean): Promise<unknown> => play(cloud, [{ opacity: away ? 1 : 0 }, { opacity: away ? 0 : 1 }], 300, 'ease');

  /** The picture stands until somebody touches it, once. */
  let touched: () => void = () => {};
  const hand = (): Promise<void> => new Promise(resolve => {
    foot.classList.add('ready'); tag.disabled = false; tag.textContent = 'Open the hangar';
    const done = (event?: Event): void => {
      if (event instanceof KeyboardEvent && (event.ctrlKey || event.metaKey || event.altKey || /^(Shift|Control|Alt|Meta|Tab|F\d+)/.test(event.key))) return;
      event?.preventDefault(); event?.stopImmediatePropagation();
      removeEventListener('keydown', done, true); title.removeEventListener('pointerup', done); touched = () => {};
      tag.disabled = true;
      resolve();
    };
    addEventListener('keydown', done, true); title.addEventListener('pointerup', done); touched = () => done();
  });
  /** The plane comes out of the picture past the eye, and the picture opens after it. */
  const leave = async (): Promise<void> => {
    const [far, name, near, flyer] = ['.far', '.letters', '.near', '.flyer'].map(k => title.querySelector<HTMLElement>(k)!);
    void play(foot, [{ opacity: 1 }, { opacity: 0 }], 250, 'ease');
    void play(flyer!, [{ transform: 'none' }, { transform: 'translate(8%, -6%) scale(1.06) rotate(-2deg)', offset: 0.22 }, { transform: 'translate(190%, 40%) scale(3.4) rotate(9deg)' }], 1150, 'cubic-bezier(.5, .05, .6, .9)');
    void play(name!, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(-60%) scale(1.12)', opacity: 0 }], 900, 'cubic-bezier(.5, 0, .7, .6)', 250);
    void play(near!, [{ transform: 'scale(1.012)' }, { transform: 'translateY(9%) scale(1.5)' }], 1700, 'cubic-bezier(.5, 0, .5, 1)', 250);
    void play(far!, [{ transform: 'none' }, { transform: 'scale(1.18)' }], 1700, 'cubic-bezier(.5, 0, .5, 1)', 250);
    await play(title, [{ opacity: 1 }, { opacity: 0 }], 750, 'ease-in-out', 800);
  };

  const curtains: Curtain = {
    touch: () => touched(),
    progress(next, note) {
      const share = Math.min(Math.max(next, 0), 1).toFixed(3), said = title.isConnected ? tag : where;
      title.style.setProperty('--progress', share); cloud.style.setProperty('--progress', share);
      if (note !== undefined && said.textContent !== note) said.textContent = note;
    },
    async lift() {
      if (title.isConnected) {
        curtains.progress(1);
        if (!navigator.userActivation?.hasBeenActive) await hand();
        await leave(); title.remove();
        return;
      }
      if (cloud.hidden) return;
      curtains.progress(1);
      void play(voyage, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateX(-9vw)' }], 420, 'ease-in');
      if (calm()) await fade(true);
      else await Promise.all(banks.map((piece, i) => play(piece, [{ transform: 'translateX(-60vh)' }, { transform: 'translateX(-425vh)' }], ROLL + (2 - i) * 260, AIR, 160)));
      cloud.hidden = true;
    },
    async drop(name = '') {
      cloud.hidden = false;
      for (const animation of cloud.getAnimations({ subtree: true })) if (!(animation instanceof CSSAnimation) && !(animation instanceof CSSTransition)) animation.cancel();
      curtains.progress(0); where.textContent = name;
      void play(voyage, [{ opacity: 0, transform: 'translateX(9vw)' }, { opacity: 1, transform: 'none' }], 800, 'cubic-bezier(.2, .8, .3, 1)', 620);
      if (calm()) { await fade(false); return; }
      await Promise.all(banks.map((piece, i) => play(piece, [{ transform: 'translateX(105vw)' }, { transform: 'translateX(-60vh)' }], ROLL + i * 190, AIR)));
    },
  };
  return curtains;
}
