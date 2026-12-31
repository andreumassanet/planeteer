/** A game controller, read once a frame: the browser tells of no button, it has to be asked. */

/** Where the buttons are on the standard layout, whatever is printed on them. */
export const BUTTONS = { south: 0, east: 1, west: 2, north: 3, leftBumper: 4, rightBumper: 5, leftTrigger: 6, rightTrigger: 7, back: 8, start: 9, leftStick: 10, rightStick: 11, up: 12, down: 13, left: 14, right: 15 } as const;
export type Button = keyof typeof BUTTONS;

const NAMES = Object.keys(BUTTONS) as Button[];
/** What a stick at rest may still say, and how much finer it is near the middle. */
const REST = 0.15, FINE = 1.4;
export type Brand = 'xbox' | 'sony' | 'nintendo';
const MARKS: Record<Brand, Partial<Record<Button, string>>> = {
  xbox: { south: 'A', east: 'B', west: 'X', north: 'Y', leftBumper: 'LB', rightBumper: 'RB', leftTrigger: 'LT', rightTrigger: 'RT', back: 'View', start: 'Menu' },
  sony: { south: '✕', east: '○', west: '□', north: '△', leftBumper: 'L1', rightBumper: 'R1', leftTrigger: 'L2', rightTrigger: 'R2', back: 'Create', start: 'Options' },
  nintendo: { south: 'B', east: 'A', west: 'Y', north: 'X', leftBumper: 'L', rightBumper: 'R', leftTrigger: 'ZL', rightTrigger: 'ZR', back: '−', start: '+' },
};

/** One axis without its rest, finer near the middle. */
const eased = (v: number): number => { const far = Math.min((Math.abs(v) - REST) / (1 - REST), 1); return far > 0 ? Math.sign(v) * far ** FINE : 0; };

export class Pad {
  /** Right and down are positive. */
  readonly left = { x: 0, y: 0 };
  readonly right = { x: 0, y: 0 };
  /** The last thing touched was the controller, not the keys or the mouse. */
  inUse = false;
  /** There is one here that the browser knows the layout of. */
  present = false;
  /** Called when the hand goes from the keys to the controller or back, or takes another controller. */
  onChange: () => void = () => {};
  brand: Brand = 'xbox';
  private index = -1;
  private readonly down = new Set<Button>();
  private readonly fresh = new Set<Button>();
  /** Already answered: silent until it is let go. */
  private readonly spent = new Set<Button>();
  private readonly pull = { leftTrigger: 0, rightTrigger: 0 };

  constructor() {
    const other = (): void => { if (this.inUse) { this.inUse = false; this.onChange(); } };
    addEventListener('keydown', other, { capture: true });
    addEventListener('pointerdown', other, { capture: true, passive: true });
    // A table that shakes is not a hand on the mouse.
    addEventListener('pointermove', e => { if (Math.abs(e.movementX) + Math.abs(e.movementY) > 2) other(); }, { capture: true, passive: true });
  }

  poll(): void {
    this.fresh.clear();
    const known = (navigator.getGamepads?.() ?? []).filter((p): p is Gamepad => p !== null && p.connected && p.mapping === 'standard');
    const busy = (p: Gamepad): boolean => p.buttons.some(b => b.pressed) || p.axes.slice(0, 4).some(a => Math.abs(a) > 0.5);
    let pad = known.find(p => p.index === this.index);
    if (!pad || !busy(pad)) pad = known.find(busy) ?? pad ?? known[0];
    const had = this.present, index = pad?.index ?? -1, another = index !== this.index;
    this.present = Boolean(pad); this.index = index;
    // Another window has the keys: what is held there means nothing here, now or on coming back.
    const here = document.hasFocus();
    for (const name of NAMES) {
      const button = pad?.buttons[BUTTONS[name]], on = Boolean(button && (button.pressed || button.value > 0.5));
      if (on && !this.down.has(name)) { this.down.add(name); if (here) this.fresh.add(name); }
      if (!on) { this.down.delete(name); this.spent.delete(name); } else if (!here) this.spent.add(name);
    }
    const axis = (i: number): number => here ? eased(pad?.axes[i] ?? 0) : 0, trigger = (name: 'leftTrigger' | 'rightTrigger'): number => { const v = here ? pad?.buttons[BUTTONS[name]]?.value ?? 0 : 0; return v > 0.06 ? v : 0; };
    this.left.x = axis(0); this.left.y = axis(1); this.right.x = axis(2); this.right.y = axis(3);
    this.pull.leftTrigger = trigger('leftTrigger'); this.pull.rightTrigger = trigger('rightTrigger');
    if (pad && another) this.brand = /054c|sony|dualsense|dualshock|playstation/i.test(pad.id) ? 'sony' : /057e|nintendo|joy-con/i.test(pad.id) ? 'nintendo' : 'xbox';
    const used = here && Boolean(pad && busy(pad)) && !this.inUse, gone = this.inUse && !pad;
    if (used) this.inUse = true; else if (gone) this.inUse = false;
    if (used || gone || had !== this.present || (another && this.inUse)) this.onChange();
  }

  /** Any button that has just gone down. */
  get touched(): boolean { return this.fresh.size > 0; }
  /** True once for each press; whoever takes it is the only one to have it. */
  take(name: Button): boolean {
    if (!this.fresh.delete(name)) return false;
    this.spent.add(name);
    return true;
  }
  /** The buttons that say yes and no in a menu: on a Nintendo one A is on the right, and still says yes. */
  get yes(): Button { return this.brand === 'nintendo' ? 'east' : 'south'; }
  get no(): Button { return this.brand === 'nintendo' ? 'south' : 'east'; }
  /** Under the finger, whoever has answered. */
  pressed(name: Button): boolean { return this.down.has(name); }
  held(name: Button): boolean { return this.down.has(name) && !this.spent.has(name); }
  /** How far a trigger is pulled, 0 to 1. */
  pulled(name: 'leftTrigger' | 'rightTrigger'): number { return this.spent.has(name) ? 0 : this.pull[name]; }
  /** What is printed on a button of the controller in the hand. */
  mark(name: Button): string { return MARKS[this.brand][name] ?? ''; }
}
