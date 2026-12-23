/** The keys that fly the plane, as anybody may have moved them. */
export const ACTIONS = {
  faster: ['KeyW'], slower: ['KeyS'], left: ['KeyA'], right: ['KeyD'],
  noseDown: ['KeyI', 'Numpad5'], noseUp: ['KeyK', 'Numpad2'], rollLeft: ['KeyJ', 'Numpad1'], rollRight: ['KeyL', 'Numpad3'],
  boost: ['ShiftLeft'], view: ['KeyV'], map: ['KeyM'], photo: ['KeyP'], hide: ['KeyH'], home: ['KeyR'],
} as const satisfies Record<string, readonly string[]>;
export type Action = keyof typeof ACTIONS;
export type Keys = Record<Action, string[]>;
export const defaultKeys = (): Keys => Object.fromEntries(Object.entries(ACTIONS).map(([a, k]) => [a, [...k]])) as unknown as Keys;

/** What the hands ask for: pitch up, roll right and yaw right are positive. */
export interface Stick { pitch: number; roll: number; yaw: number; throttle: number; boost: boolean }

export class Controls {
  keys: Keys = defaultKeys();
  /** Pull back to climb, as on a real stick; the other way round for those who want it. */
  invert = false;
  zoom = 1;
  /** Where the eye has been dragged to, in radians; it comes back by itself. */
  readonly look = { yaw: 0, pitch: 0, held: false };
  /** While a sheet of paper is open the plane flies on alone. */
  enabled = true;
  private readonly down = new Set<string>();
  private readonly answers = new Map<Action, () => void>();

  constructor(canvas: HTMLElement) {
    addEventListener('keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey || (e.target as Element | null)?.closest?.('input, textarea, [data-typing]')) return;
      this.down.add(e.code);
      if (!this.enabled) return;
      // Some browsers have a use of their own for a key like the slash or the quote.
      if (/^(Arrow|Numpad|Space)/.test(e.code) || (e.code !== 'Tab' && Object.values(this.keys).some(k => k.includes(e.code)))) e.preventDefault();
      if (!e.repeat) for (const [action, answer] of this.answers) if (this.keys[action].includes(e.code)) { answer(); break; }
    });
    // A Mac keeps quiet about the keys let go while Command is down.
    addEventListener('keyup', e => { if (e.key === 'Meta') this.down.clear(); else this.down.delete(e.code); });
    addEventListener('blur', () => { this.down.clear(); this.look.held = false; });
    canvas.addEventListener('wheel', e => { if (this.enabled) this.zoom = Math.min(Math.max(this.zoom * Math.exp(e.deltaY * (e.deltaMode ? 0.03 : 0.001)), 0.55), 3.2); }, { passive: true });
    canvas.addEventListener('pointerdown', e => { this.look.held = true; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', e => {
      if (!this.look.held) return;
      this.look.yaw -= e.movementX * 0.005;
      this.look.pitch = Math.min(Math.max(this.look.pitch - e.movementY * 0.004, -1.1), 1.1);
    });
    for (const end of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) canvas.addEventListener(end, () => { this.look.held = false; });
  }

  on(action: Action, answer: () => void): void { this.answers.set(action, answer); }
  held(action: Action): boolean { return this.enabled && this.keys[action].some(k => this.down.has(k)); }
  read(): Stick {
    const axis = (plus: Action, minus: Action): number => Number(this.held(plus)) - Number(this.held(minus));
    return { pitch: axis('noseUp', 'noseDown') * (this.invert ? -1 : 1), roll: axis('rollRight', 'rollLeft'), yaw: axis('right', 'left'), throttle: axis('faster', 'slower'), boost: this.held('boost') };
  }
}
