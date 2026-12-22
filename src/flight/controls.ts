import type { Stick } from './flight.ts';

/** The mouse is the stick: the plane goes where the pointer is. The keys do the same. */
export function createControls(canvas: HTMLElement): { read(): Stick; press(code: string, answer: () => void): void; zoom: number } {
  const down = new Set<string>(), answers = new Map<string, () => void>();
  let x = 0, y = 0, idle = true;
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey) return;
    if (!e.repeat) answers.get(e.code)?.();
    down.add(e.code);
    if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
  });
  addEventListener('keyup', e => void down.delete(e.code));
  addEventListener('blur', () => down.clear());
  addEventListener('pointermove', e => { idle = false; x = (e.clientX / innerWidth) * 2 - 1; y = 1 - (e.clientY / innerHeight) * 2; });
  document.addEventListener('pointerleave', () => (idle = true));
  const ease = (v: number): number => Math.sign(v) * Math.min(Math.max((Math.abs(v) - 0.07) / 0.75, 0), 1) ** 1.35;
  const axis = (plus: string[], minus: string[]): number => Number(plus.some(k => down.has(k))) - Number(minus.some(k => down.has(k)));
  const controls = {
    zoom: 1,
    read: (): Stick => {
      const kx = axis(['KeyD', 'ArrowRight'], ['KeyA', 'ArrowLeft']), ky = axis(['ArrowUp'], ['ArrowDown']);
      return { x: kx || (idle ? 0 : ease(x)), y: ky || (idle ? 0 : ease(y)), throttle: axis(['KeyW'], ['KeyS']), boost: down.has('ShiftLeft') || down.has('Space') };
    },
    press: (code: string, answer: () => void): void => void answers.set(code, answer),
  };
  canvas.addEventListener('wheel', e => { controls.zoom = Math.min(Math.max(controls.zoom * Math.exp(e.deltaY * 0.001), 0.6), 3); }, { passive: true });
  return controls;
}
