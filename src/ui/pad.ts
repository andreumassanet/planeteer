/** The interface under a controller: what each button does in flight, and a way through everything that can be pressed. */
import type { Game, Scene } from '../game.ts';
import type { Controls } from '../plane/controls.ts';
import { decodeLook } from '../plane/look.ts';
import type { Button, Pad } from '../plane/pad.ts';
import { button, controller, type Part } from './buttons.ts';
import { h } from './dom.ts';
import { motion } from './plate.ts';

type Way = 'up' | 'down' | 'left' | 'right';
const WAYS: readonly Way[] = ['up', 'down', 'left', 'right'];
/** A held direction waits, then goes on by itself, ms. */
const WAIT = 380, REPEAT = 110;
/** How far a stick goes before it points somewhere in a menu. */
const FAR = 0.45;

export interface Desk {
  readonly scene: Scene;
  /** The paper on top, where the focus goes round; null with nothing open. */
  top(): HTMLElement | null;
  /** The chart, while it is open. */
  map(): { steer(x: number, y: number, zoom: number, dt: number): void; pick(): void; home(): void; back(): void } | null;
  /** One paper back; false if there was none. */
  back(): boolean;
  /** Answers a button that is printed on the paper on top. */
  quick(): boolean;
  /** Puts away everything that is open. */
  clear(): void;
  menu(): void;
  openMap(): void;
  photo(): void;
  hide(): void;
  pilots(on: boolean): void;
  fly(): void;
}

/** What can be stood on, and the box it is seen as. */
const boxOf = (e: Element): DOMRect => (e.matches('input') ? e.closest('label') ?? e : e).getBoundingClientRect();
function stops(within: HTMLElement): HTMLElement[] {
  return [...within.querySelectorAll<HTMLElement>('button:not(:disabled, .exit), input[type=radio], input[type=range]')].filter(e => { const box = boxOf(e); return box.width > 0 && box.height > 0 && !e.closest('[inert]'); });
}
/** The nearest thing that way: what is straight ahead comes before what is off to the side. */
function next(from: HTMLElement, all: HTMLElement[], way: Way): HTMLElement | null {
  const a = boxOf(from), level = way === 'left' || way === 'right', sign = way === 'right' || way === 'down' ? 1 : -1;
  let best: HTMLElement | null = null, least = Infinity;
  for (const e of all) {
    if (e === from) continue;
    const b = boxOf(e), dx = (b.left + b.right - a.left - a.right) / 2, dy = (b.top + b.bottom - a.top - a.bottom) / 2;
    const gap = level ? (sign > 0 ? b.left - a.right : a.left - b.right) : sign > 0 ? b.top - a.bottom : a.top - b.bottom;
    if ((level ? dx : dy) * sign <= 0 || gap < -6) continue;
    const aside = level ? Math.max(b.top - a.bottom, a.top - b.bottom, 0) : Math.max(b.left - a.right, a.left - b.right, 0);
    // Along a line one stays on the line.
    if (level && aside > a.height) continue;
    const score = Math.max(gap, 0) + aside * 2.5 + Math.abs(level ? dy : dx) * 0.2;
    if (score < least) { least = score; best = e; }
  }
  return best;
}

export function createPadHand(controls: Controls, desk: Desk): (dt: number) => void {
  const { pad } = controls;
  let going: Way | null = null, again = 0, listing = false;

  /** The way that is asked for now, once and then again while it is held. */
  function step(now: number): Way | null {
    const { x, y } = pad.left, stick: Way | null = Math.max(Math.abs(x), Math.abs(y)) < FAR ? null : Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : y > 0 ? 'down' : 'up';
    const way = WAYS.find(w => pad.held(w)) ?? stick;
    if (way === going && (!way || now < again)) return null;
    again = now + (way === going ? REPEAT : WAIT); going = way;
    return way;
  }

  function walk(within: HTMLElement, way: Way): void {
    const all = stops(within), at = document.activeElement as HTMLElement | null;
    if (!at || !all.includes(at)) {
      (within.querySelector<HTMLElement>('.fly') ?? all.find(e => e instanceof HTMLInputElement && e.checked) ?? all[0])?.focus();
      return;
    }
    if (at instanceof HTMLInputElement && at.type === 'range' && (way === 'left' || way === 'right')) {
      if (way === 'right') at.stepUp(5); else at.stepDown(5);
      for (const kind of ['input', 'change']) at.dispatchEvent(new Event(kind, { bubbles: true }));
      return;
    }
    next(at, all, way)?.focus();
  }

  /** Presses what the focus is on; false if it is on nothing. */
  function press(within: HTMLElement): boolean {
    const at = document.activeElement as HTMLElement | null;
    if (!at || !within.contains(at) || !at.matches('button, input[type=radio]')) return false;
    at.click();
    return true;
  }

  /** The tabs at the head of a sheet. */
  function turn(within: HTMLElement, by: number): void {
    const tabs = [...within.querySelectorAll<HTMLInputElement>('.tabs input')], to = tabs[tabs.findIndex(t => t.checked) + by];
    if (to) { to.focus(); to.click(); }
  }

  return dt => {
    const { scene } = desk, now = performance.now(), chart = desk.map(), top = desk.top();
    if (listing && !pad.held('left')) { listing = false; desk.pilots(false); }
    if (chart) {
      const arrow = (plus: Button, minus: Button): number => Number(pad.held(plus)) - Number(pad.held(minus));
      chart.steer(pad.left.x + pad.right.x + arrow('right', 'left'), pad.left.y + pad.right.y + arrow('down', 'up'), pad.pulled('rightTrigger') - pad.pulled('leftTrigger') + arrow('rightBumper', 'leftBumper'), dt);
      if (pad.take(pad.yes)) chart.pick(); else if (pad.take(pad.no)) chart.back(); else if (pad.take('north')) chart.home(); else if (pad.take('back') || pad.take('start')) desk.clear();
      return;
    }
    if (top) {
      const way = step(now);
      if (way) walk(top, way);
      if (desk.quick()) return;
      if (pad.take(pad.yes)) press(top); else if (pad.take(pad.no)) desk.back(); else if (pad.take('start')) desk.clear();
      else if (pad.take('leftBumper')) turn(top, -1); else if (pad.take('rightBumper')) turn(top, 1);
      return;
    }
    if (scene !== 'flying' && scene !== 'hangar') return;
    if (pad.take('east') && desk.back()) return;
    if (pad.take('start')) { desk.menu(); return; }
    if (pad.take('back')) { desk.openMap(); return; }
    if (scene === 'hangar') {
      const form = document.querySelector<HTMLElement>('#ui .form'), way = step(now);
      if (!form) return;
      if (way) walk(form, way);
      if (pad.take(pad.yes) && !press(form)) desk.fly();
      return;
    }
    going = null;
    if (pad.take('north')) controls.do('view');
    if (pad.take('west')) desk.photo();
    if (pad.take('right')) desk.hide();
    if (pad.take('rightStick')) controls.look.yaw = controls.look.pitch = 0;
    if (pad.held('up')) controls.stand(-dt); if (pad.held('down')) controls.stand(dt);
    if (pad.held('left') && !listing) { listing = true; desk.pilots(true); }
  };
}

/** What each part does: beside the drawing with a picture of the plane, or below. */
const LEFT: [Part, string, string][] = [['leftTrigger', 'Slower', 'slower'], ['leftBumper', 'Roll left', 'rollLeft'], ['turn', 'Turn', 'left'], ['nose', 'Nose', 'noseUp']];
const RIGHT: [Part, string, string][] = [['rightTrigger', 'Faster', 'faster'], ['rightBumper', 'Roll right', 'rollRight'], ['south', 'Boost', 'boost'], ['look', 'Look round', 'look']];
type Line = [Part, string, string?];
const REST: Line[][] = [[['north', 'Cockpit'], ['west', 'Photo'], ['upDown', 'Nearer, farther']], [['back', 'Map'], ['left', 'Pilots online', 'held'], ['right', 'Hide it all']], [['start', 'Menu'], ['rightStick', 'Look ahead again']]];

/** The page of the settings that says what is where on a controller, on a drawing that moves with the one in the hand. */
export function createPadPage(game: Game): { element: HTMLElement; draw(): void; update(): void } {
  const { settings, controls: { pad } } = game, state = h('p', { class: 'word', 'aria-live': 'polite' }), whole = h('div', { class: 'hands whole' }), rest = h('div', { class: 'rest' });
  const element = h('div', { class: 'page pad' }, whole, rest, h('div', { class: 'foot' }, state));
  let frame = -1, live: [SVGElement, string][] = [], sticks: [SVGElement, 'left' | 'right'][] = [];
  function draw(): void {
    frame = decodeLook(settings.value.look).frame;
    const column = (parts: typeof LEFT): HTMLElement => h('div', {}, parts.map(([part, text, does]) => h('div', { class: 'does' }, motion(does, frame), h('span', {}, text), button(pad, part))));
    const drawn = controller(pad);
    whole.replaceChildren(column(LEFT), drawn, column(RIGHT));
    rest.replaceChildren(...[REST[0]!, REST[1]!, [...REST[2]!, [pad.no, 'Back, in a menu'] as Line]].map(list => h('div', {}, list.map(([part, text, how]) => h('div', { class: 'key' }, button(pad, part), h('span', {}, text, how ? h('small', {}, how) : null))))));
    live = [...drawn.querySelectorAll<SVGElement>('[data-part]')].map(e => [e, e.dataset['part']!]); sticks = [...drawn.querySelectorAll<SVGElement>('[data-stick]')].map(e => [e, e.dataset['stick'] as 'left' | 'right']);
    state.textContent = pad.present ? 'It climbs, and looks up, the way that is chosen under Keyboard.' : 'Plug a controller in, or pair it, and press any button on it.';
  }
  settings.on(({ look }) => { if (decodeLook(look).frame !== frame) draw(); });
  return {
    element, draw,
    update() {
      for (const [e, name] of live) e.classList.toggle('down', pad.pressed(name as Button));
      for (const [e, side] of sticks) { e.style.transform = `translate(${(pad[side].x * 8).toFixed(1)}px, ${(pad[side].y * 8).toFixed(1)}px)`; e.classList.toggle('down', pad.pressed(`${side}Stick`)); }
    },
  };
}

/** What the controller does on the chart, along its foot. */
export const chartSlip = (pad: Pad): HTMLElement[] => ([['move', 'steer'], ['farther, closer', 'leftTrigger', 'rightTrigger'], ['choose', pad.yes], ['your plane', 'north'], ['back', pad.no]] as [string, ...Part[]][]).map(([text, ...parts]) => h('span', {}, parts.map(part => button(pad, part)), text));
