/** Small hands for building the paper parts of the screen. */
type Child = Node | string | number | null | undefined | false;
type Props = Record<string, unknown> & { class?: string };

/** An element with its attributes, listeners (`onclick`) and children. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...children: (Child | Child[])[]): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue;
    if (key.startsWith('on')) element.addEventListener(key.slice(2), value as EventListener);
    else if (key === 'style') element.style.cssText = String(value);
    else element.setAttribute(key, value === true ? '' : String(value));
  }
  element.append(...children.flat().filter((c): c is Node | string | number => c !== null && c !== undefined && c !== false).map(c => c instanceof Node ? c : String(c)));
  return element;
}

export function svg(markup: string, box = '0 0 24 24', name = ''): SVGSVGElement {
  const holder = document.createElement('div');
  holder.innerHTML = `<svg viewBox="${box}" aria-hidden="true"${name ? ` class="${name}"` : ''}>${markup}</svg>`;
  return holder.firstElementChild as SVGSVGElement;
}

/** Drawn with a flat nib: filled shapes, no hairlines. */
const ICONS = {
  plane: 'M12 1.6c1 0 1.6 1.2 1.6 2.7v4.3l8.2 3.2c.5.2.7.5.7 1v1.7l-8.9-1.3-.4 5 3 1.7v1.600L12 20.700l-4.200.800v-1.600l3-1.700-.400-5-8.900 1.300v-1.700c0-.500.200-.800.700-1l8.200-3.200V4.300c0-1.500.600-2.700 1.600-2.700z',
  map: 'M2.5 5.2 8.4 3v15.8L2.5 21zM9.6 3l4.8 2.2V21l-4.8-2.200zM15.600 5.200 21.500 3v15.800L15.600 21z',
  photo: 'M4 2.500h16v19H4zM6 4.500v11h12v-11zM8 17.200v1.600h8v-1.600zM6.800 14.800l3.600-5.300 2.600 3.300 1.600-1.800 2.600 3.800z',
  settings: 'M3 5.400h7.200a2.600 2.600 0 0 1 5 0H21v1.800h-5.800a2.600 2.600 0 0 1-5 0H3zM3 11.100h1.600a2.600 2.600 0 0 1 5 0H21v1.800H9.600a2.600 2.600 0 0 1-5 0H3zM3 16.800h9.800a2.600 2.600 0 0 1 5 0H21v1.800h-3.200a2.600 2.600 0 0 1-5 0H3z',
  close: 'm5.600 4.200 6.400 6.400 6.400-6.400 1.400 1.400-6.400 6.400 6.400 6.400-1.400 1.400-6.400-6.400-6.400 6.400-1.400-1.400 6.400-6.400-6.400-6.400z',
  search: 'M10.200 3a7.200 7.200 0 0 1 5.700 11.600l5 5-1.400 1.400-5-5A7.200 7.200 0 1 1 10.200 3zm0 2a5.200 5.200 0 1 0 0 10.400 5.200 5.200 0 0 0 0-10.400z',
  shuffle: 'M16.500 3.500 21.500 7l-5 3.500V8H14l-6.700 9H2.500v-2h3.800L13 6h3.500zM2.500 6h4.800l2.100 2.800-1.300 1.700L6.300 8H2.500zm10 8.800L14 17h2.500v-2.500l5 3.500-5 3.500V19H13l-1.800-2.500z',
  plus: 'M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z',
  minus: 'M5 11h14v2H5z',
  here: 'M11 1.500h2v3.100a7.500 7.500 0 0 1 6.400 6.400h3.100v2h-3.100a7.500 7.500 0 0 1-6.400 6.400v3.100h-2v-3.100A7.500 7.500 0 0 1 4.600 13H1.500v-2h3.100A7.500 7.500 0 0 1 11 4.600zM12 6.500a5.500 5.500 0 1 0 0 11 5.500 5.500 0 0 0 0-11zm0 3a2.500 2.500 0 1 1 0 5 2.500 2.500 0 0 1 0-5z',
  town: 'M12 5a7 7 0 1 1 0 14 7 7 0 0 1 0-14zm0 2.200a4.800 4.800 0 1 0 0 9.600 4.800 4.800 0 0 0 0-9.600zM12 10a2 2 0 1 1 0 4 2 2 0 0 1 0-4z',
  country: 'M5 2.500h2V4h12l-3.500 4.500L19 13H7v8.500H5z',
  landmark: 'm12 2.500 9 5.500v2H3V8zM4.500 11.500h2.600v6H4.500zm6.200 0h2.600v6h-2.600zm6.200 0h2.600v6h-2.600zM3 19h18v2.500H3z',
  home: 'M12 2.500 2 8.300V21h4.200V11h11.600v10H22V8.300zM8.300 13.200h7.400v2H8.300zm0 3.900h7.400v2H8.300z',
  chat: 'M3 3.500h18v13H11.500L6 21.500v-5H3zM6.500 7.200V9h11V7.200zm0 3.800v1.800h7.500V11z',
  pen: 'M15.700 2.800l5.500 5.500L8.600 20.900 2 22l1.100-6.600zM15.700 5.700 14 7.400l2.600 2.600 1.700-1.700zM5 16.400l-.500 3.100 3.100-.500z',
  eye: 'M12 5C6.5 5 2.800 9.300 1.500 12c1.300 2.700 5 7 10.500 7s9.200-4.300 10.500-7C21.200 9.300 17.500 5 12 5zm0 2.500a4.500 4.500 0 1 1 0 9 4.500 4.500 0 0 1 0-9zm0 2.200a2.300 2.300 0 1 0 0 4.600 2.300 2.300 0 0 0 0-4.600z',
  save: 'M11 3h2v9l3.600-3.600L18 9.800l-6 6-6-6 1.400-1.400L11 12zM4 18.500h16v2H4z',
  copy: 'M8 3h12v13h-4v5H4V8h4zm2 2v3h6v6h2V5zM6 10v9h8v-9z',
} as const;
export type Icon = keyof typeof ICONS;
export const icon = (name: Icon): SVGSVGElement => svg(`<path fill="currentColor" fill-rule="evenodd" d="${ICONS[name]}"/>`, '0 0 24 24', `icon icon-${name}`);

export const calm = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const clamp = (v: number, low: number, high: number): number => Math.min(Math.max(v, low), high);
export const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
/** Something for the time nobody is waiting. */
export const idle = (work: () => void): void => { if ('requestIdleCallback' in window) requestIdleCallback(work, { timeout: 1200 }); else setTimeout(work, 30); };
