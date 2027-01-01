/** Fingers on the glass: the thumb that holds the stick, the lever, and whatever turns the eye. */

/** A phone or a tablet: nothing hovers over it, and it is pressed with a finger. */
export const handheld = typeof matchMedia === 'function' && matchMedia('(hover: none) and (pointer: coarse)').matches;

/** How far the thumb goes for a full stick, px; what it may tremble, and how much finer it is near the middle. */
export const REACH = 42;
const REST = 0.12, FINE = 1.35;
/** The side of the screen that is the stick's, and how close to where it should be the lever lets go. */
const SIDE = 0.42, NEAR = 0.012;

interface Spot { x: number; y: number }

export class Touch {
  /** Right and down are positive, as on a controller. */
  readonly stick = { x: 0, y: 0 };
  /** Where the thumb came down, and how far from there it is, px. */
  base: Spot | null = null;
  readonly off = { x: 0, y: 0 };
  /** In flight the left side is a stick; anywhere else every finger turns the eye. */
  steering = false;
  /** Where the throttle has been asked to stand, until it stands there; where it stands now. */
  goal: number | null = null;
  stands = 0;
  /** A finger is on the lever, and has it past its end. */
  gripped = false;
  boost = false;
  private thumb = -1;
  private readonly eyes = new Map<number, Spot>();
  private readonly turn: (dx: number, dy: number) => void;
  private readonly stand: (back: number) => void;

  constructor(canvas: HTMLElement, turn: (dx: number, dy: number) => void, stand: (back: number) => void) {
    this.turn = turn; this.stand = stand;
    // A long press would bring up the phone's own magnifier and menu.
    canvas.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
    canvas.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse') return;
      canvas.setPointerCapture(e.pointerId);
      const at = { x: e.clientX, y: e.clientY };
      if (this.steering && this.thumb < 0 && at.x < innerWidth * SIDE) { this.thumb = e.pointerId; this.base = at; this.lean(0, 0); } else this.eyes.set(e.pointerId, at);
    });
    canvas.addEventListener('pointermove', e => {
      const was = this.eyes.get(e.pointerId);
      if (e.pointerId === this.thumb && this.base) this.lean(e.clientX - this.base.x, e.clientY - this.base.y);
      else if (was) this.slide(was, e);
    });
    for (const end of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) canvas.addEventListener(end, e => { if (e.pointerId === this.thumb) this.release(); this.eyes.delete(e.pointerId); });
    addEventListener('blur', () => this.let());
  }

  /** A finger is turning the eye. */
  get looking(): boolean { return this.eyes.size > 0; }
  /** What the throttle is asked, as the keys would: at the very bottom it goes on pulling, which backs off a shore. */
  get throttle(): number {
    if (this.goal === null) return 0;
    if (this.gripped && this.goal <= 0) return -1;
    const rest = this.goal - this.stands;
    if (Math.abs(rest) < NEAR) { if (!this.gripped) this.goal = null; return 0; }
    return Math.min(Math.max(rest * 9, -1), 1);
  }
  /** Lets go of everything: a sheet has opened, or the plane is somewhere else. */
  let(): void { this.release(); this.eyes.clear(); this.goal = null; this.gripped = this.boost = false; }

  private release(): void { this.thumb = -1; this.base = null; this.lean(0, 0); }
  private lean(x: number, y: number): void {
    const far = Math.hypot(x, y), held = Math.min(far, REACH) / REACH, much = held > REST ? ((held - REST) / (1 - REST)) ** FINE : 0;
    this.off.x = far ? (x / far) * held * REACH : 0; this.off.y = far ? (y / far) * held * REACH : 0;
    this.stick.x = far ? (x / far) * much : 0; this.stick.y = far ? (y / far) * much : 0;
  }
  /** One finger turns the eye; of two, how far apart they are says how far back it stands. */
  private slide(was: Spot, e: PointerEvent): void {
    const other = [...this.eyes.values()].find(at => at !== was), gap = (at: Spot): number => other ? Math.max(Math.hypot(at.x - other.x, at.y - other.y), 20) : 1;
    if (other) this.stand(Math.log(gap(was) / gap({ x: e.clientX, y: e.clientY }))); else this.turn(e.clientX - was.x, e.clientY - was.y);
    was.x = e.clientX; was.y = e.clientY;
  }
}
