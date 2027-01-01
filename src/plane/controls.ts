import { Pad } from './pad.ts';
import { handheld } from '../device.ts';
import { Touch } from './touch.ts';

/** The keys that fly the plane, as anybody may have moved them. */
export const ACTIONS = {
  faster: ['KeyW'], slower: ['KeyS'], left: ['KeyA'], right: ['KeyD'],
  noseDown: ['KeyI', 'Numpad5'], noseUp: ['KeyK', 'Numpad2'], rollLeft: ['KeyJ', 'Numpad1'], rollRight: ['KeyL', 'Numpad3'],
  boost: ['ShiftLeft'], view: ['KeyV'], map: ['KeyM'], photo: ['KeyP'], hide: ['KeyH'], home: ['KeyR'], settings: ['KeyO'], chat: ['Enter', 'KeyT'], pilots: ['Tab'],
} as const satisfies Record<string, readonly string[]>;
export type Action = keyof typeof ACTIONS;
export type Keys = Record<Action, string[]>;
export const defaultKeys = (): Keys => Object.fromEntries(Object.entries(ACTIONS).map(([a, k]) => [a, [...k]])) as unknown as Keys;

/** What the hands ask for: pitch up, roll right and yaw right are positive. */
export interface Stick { pitch: number; roll: number; yaw: number; throttle: number; boost: boolean; /** One thumb has nothing to roll with: the plane banks for it, and the bank makes the turn. */ banks?: boolean }

/** Radians a second a full stick turns the eye, across and up. */
const ACROSS = 2.6, UP = 1.7;
/** The same for each px a finger slides: the glass is small. */
const SLIDE = 0.0062;

export class Controls {
  readonly pad = new Pad();
  readonly touch: Touch;
  keys: Keys = defaultKeys();
  /** Pull back to climb, as on a real stick; the other way round for those who want it. */
  invert = false;
  zoom = 1;
  /** How far the eye turns with the hand. */
  sense = 1;
  /** Up is down, for those who fly the eye as they fly the plane. */
  flip = false;
  /** Called when the browser takes the mouse back: the escape key, or another window. */
  onFree: () => void = () => {};
  /** Where the eye has been turned to, in radians; it comes back by itself. */
  readonly look = { yaw: 0, pitch: 0, held: false };
  /** Seconds since the hand last turned it. */
  get still(): number { return this.look.held || this.touch.looking ? 0 : (performance.now() - this.stirred) / 1000; }
  /** While a sheet of paper is open the plane flies on alone. */
  enabled = true;
  captured = false;
  private wanted = false;
  /** The escape key is down. To the browser it gives the mouse back, so the mouse is not asked for until it is up. */
  private escaping = false;
  private stirred = 0;
  private readonly down = new Set<string>();
  private readonly answers = new Map<Action, () => void>();

  private readonly canvas: HTMLElement;

  constructor(canvas: HTMLElement) {
    this.canvas = canvas;
    this.touch = new Touch(canvas, (dx, dy) => { const turn = SLIDE * this.sense; this.look.yaw -= dx * turn; this.look.pitch -= dy * turn * (this.flip ? -1 : 1); this.stirred = performance.now(); }, back => this.stand(back));
    addEventListener('keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey || (e.target as Element | null)?.closest?.('input, textarea, [data-typing]')) return;
      this.down.add(e.code);
      if (!this.enabled) return;
      // Some browsers have a use of their own for a key like the slash or the quote; Tab, Enter and Space are how a button is reached and pressed.
      const button = Boolean((e.target as Element | null)?.closest?.('button')) && /^(Space|Enter|NumpadEnter)$/.test(e.code);
      if (!button && (/^(Arrow|Numpad|Space)/.test(e.code) || (e.code !== 'Tab' && Object.values(this.keys).some(k => k.includes(e.code))))) e.preventDefault();
      if (!e.repeat) for (const [action, answer] of this.answers) if (this.keys[action].includes(e.code)) { answer(); break; }
    });
    // A Mac keeps quiet about the keys let go while Command is down.
    addEventListener('keyup', e => { if (e.key === 'Meta') this.down.clear(); else this.down.delete(e.code); });
    addEventListener('blur', () => { this.down.clear(); this.look.held = this.escaping = false; });
    canvas.addEventListener('wheel', e => { if (this.enabled) this.stand(e.deltaY * (e.deltaMode ? 0.03 : 0.001)); }, { passive: true });
    canvas.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; this.look.held = true; if (!this.captured) canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse' || (!this.captured && !this.look.held)) return;
      // Some mice jump a whole screen when they are first taken.
      const turn = 0.0032 * this.sense, far = (n: number): number => Math.min(Math.max(n, -160), 160);
      this.look.yaw -= far(e.movementX) * turn; this.look.pitch -= far(e.movementY) * turn * (this.flip ? -1 : 1);
      this.stirred = performance.now();
    });
    for (const end of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) canvas.addEventListener(end, () => { this.look.held = false; });
    // The browser only gives the mouse to a hand that has just done something.
    addEventListener('pointerdown', () => this.take(), { passive: true });
    addEventListener('keydown', e => { this.escaping = e.code === 'Escape'; this.take(); }, { capture: true, passive: true });
    addEventListener('keyup', e => { if (e.code === 'Escape') { this.escaping = false; this.take(); } }, { capture: true, passive: true });
    document.addEventListener('pointerlockchange', () => {
      const had = this.captured; this.captured = document.pointerLockElement === canvas;
      // It may be granted late, when a sheet already needs the arrow.
      if (this.captured && !this.wanted) { document.exitPointerLock(); return; }
      if (!had || this.captured) return;
      this.look.held = false;
      if (this.wanted) { this.wanted = false; this.onFree(); }
    });
  }

  /** While flying the mouse turns the eye and has no arrow; whenever there is something to press, it is given back. */
  capture(wanted: boolean): void {
    if (wanted === this.wanted) return;
    this.wanted = wanted;
    if (wanted) this.take(); else if (this.captured) document.exitPointerLock();
  }
  private take(): void {
    if (!this.wanted || this.captured || this.escaping || handheld) return;
    // Refused, dragging still turns the eye.
    try { void (this.canvas.requestPointerLock() as Promise<void> | undefined)?.catch(() => undefined); } catch { /* No such thing here. */ }
  }

  /** Asks the controller, once a frame, before anybody wants to know. */
  poll(dt: number): void {
    const { pad, look } = this;
    pad.poll();
    if (!this.enabled || !(pad.right.x || pad.right.y)) return;
    look.yaw -= pad.right.x * ACROSS * this.sense * dt; look.pitch -= pad.right.y * UP * this.sense * (this.flip ? -1 : 1) * dt;
    this.stirred = performance.now();
  }
  /** Nearer or farther from the plane. */
  stand(back: number): void { this.zoom = Math.min(Math.max(this.zoom * Math.exp(back), 0.55), 3.2); }

  /** Does what the key of an action would. */
  do(action: Action): void { this.answers.get(action)?.(); }
  on(action: Action, answer: () => void): void { this.answers.set(action, answer); }
  held(action: Action): boolean { return this.enabled && this.keys[action].some(k => this.down.has(k)); }
  read(): Stick {
    const { pad, touch } = this, on = Number(this.enabled);
    /** The keys, the controller and the fingers fly together, and never more than a full stick. */
    const axis = (plus: Action, minus: Action, stick: number): number => Math.min(Math.max(Number(this.held(plus)) - Number(this.held(minus)) + stick * on, -1), 1);
    return { pitch: axis('noseUp', 'noseDown', pad.left.y + touch.stick.y) * (this.invert ? -1 : 1), roll: axis('rollRight', 'rollLeft', Number(pad.held('rightBumper')) - Number(pad.held('leftBumper'))), yaw: axis('right', 'left', pad.left.x + touch.stick.x), throttle: axis('faster', 'slower', pad.pulled('rightTrigger') - pad.pulled('leftTrigger') + touch.pull()), boost: this.held('boost') || (this.enabled && (pad.held('south') || touch.boost)), banks: handheld && !pad.inUse };
  }
}
