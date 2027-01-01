/** What a thumb holds in flight: a stick that comes to where it is put down, and the lever of the engine. */
import type { Game } from '../game.ts';
import { clamp, h, icon, svg } from './dom.ts';

/** The share of the lever that is the throttle; the rest, over the line, is the boost. */
const FULL = 0.8;

export interface Hold { element: HTMLElement; /** `on` while the plane is flown and nothing lies over it. */ update(on: boolean): void }

export function createHold(game: Game): Hold {
  const { touch } = game.controls, { flight } = game;
  const ring = svg(`<circle cx="70" cy="70" r="66" fill="var(--paper-lit)" fill-opacity=".3"/><circle cx="70" cy="70" r="66" fill="none" stroke="var(--ink)" stroke-width="6"/><circle cx="70" cy="70" r="66" fill="none" stroke="var(--paper-lit)" stroke-width="3"/>${[0, 90, 180, 270].map(a => `<path transform="rotate(${a} 70 70)" d="M70 11l7 9H63z" fill="var(--paper-lit)" stroke="var(--ink)" stroke-width="1.500"/>`).join('')}`, '0 0 140 140');
  const knob = h('i', { class: 'knob' }, icon('plane')), stick = h('div', { class: 'thumb' }, ring, knob);
  const ticks = Array.from({ length: 9 }, (_, i) => `<path d="M${i % 2 ? 9 : 6} ${20 + i * 20}H15M57 ${20 + i * 20}h${i % 2 ? 6 : 9}" stroke="var(--ink)" stroke-width="${i % 2 ? 1.200 : 2}"/>`).join('');
  const scale = svg(ticks, '0 0 72 200'), fill = h('i', { class: 'fill' }), grip = h('i', { class: 'grip' });
  scale.setAttribute('preserveAspectRatio', 'none');
  const slot = h('div', { class: 'slot' }, h('i', { class: 'past' }), fill, grip), lever = h('div', { class: 'lever', role: 'slider', 'aria-label': 'Throttle', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-orientation': 'vertical' }, scale, slot);
  const element = h('div', { class: 'hold away' }, stick, h('div', { class: 'engine' }, lever));
  let finger = -1, shown = false, was = NaN, x = NaN, y = NaN, based = false;

  /** Where on its slot the finger is, 0 to 1 from the bottom. */
  const pull = (e: PointerEvent): void => {
    const box = slot.getBoundingClientRect(), at = clamp((box.bottom - e.clientY) / box.height, 0, 1);
    touch.boost = at > FULL + 0.06; touch.goal = clamp(at / FULL, 0, 1);
    // The ends are easy to find without looking.
    if (touch.goal < 0.04) touch.goal = 0; else if (touch.goal > 0.96) touch.goal = 1;
  };
  lever.addEventListener('pointerdown', e => { if (finger >= 0) return; finger = e.pointerId; lever.setPointerCapture(finger); touch.gripped = true; lever.classList.add('down'); pull(e); });
  lever.addEventListener('pointermove', e => { if (e.pointerId === finger) pull(e); });
  const drop = (): void => { finger = -1; touch.gripped = touch.boost = false; lever.classList.remove('down'); };
  for (const end of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) lever.addEventListener(end, e => { if (e.pointerId === finger) drop(); });

  return {
    element,
    update(on) {
      if (on !== shown) { shown = on; touch.steering = on; element.classList.toggle('away', !on); if (!on) { touch.let(); drop(); } }
      touch.stands = flight.throttle;
      if (!on) return;
      const at = (touch.boost ? 1 : (touch.goal ?? flight.throttle) * FULL);
      if (Math.abs(at - was) > 0.002 || Number.isNaN(was)) { was = at; lever.style.setProperty('--at', at.toFixed(3)); lever.setAttribute('aria-valuenow', String(Math.round(Math.min(at / FULL, 1) * 100))); }
      lever.classList.toggle('boost', touch.boost);
      const { base, off } = touch;
      if (Boolean(base) !== based) { based = Boolean(base); stick.classList.toggle('down', based); stick.style.translate = base ? `${base.x}px ${base.y}px` : ''; }
      if (off.x !== x || off.y !== y) { x = off.x; y = off.y; knob.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${(x * 0.6).toFixed(1)}deg)`; }
    },
  };
}

/** The whole screen and on its side, where the browser lets a page ask for it; it has to be asked from a press. */
export function fill(): void {
  const page = document.documentElement;
  if (document.fullscreenElement || !page.requestFullscreen) return;
  void page.requestFullscreen({ navigationUI: 'hide' }).then(() => (screen.orientation as ScreenOrientation & { lock?(way: string): Promise<void> }).lock?.('landscape')).catch(() => undefined);
}
