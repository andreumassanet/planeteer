/** The buttons of a controller, drawn as the keycaps are: a lit top, the skirt round it, and the side that is in the shade. */
import type { Button, Pad } from '../plane/pad.ts';
import { h, svg } from './dom.ts';

/** What can be shown: a button, or a way of moving a stick or the cross. */
export type Part = Button | 'steer' | 'turn' | 'nose' | 'look' | 'upDown';

const F = 'var(--face)', S = 'var(--side)', B = 'var(--base)', M = 'var(--mark)', LIT = 'var(--lit)';
const p = (fill: string, d: string): string => `<path fill="${fill}" d="${d}"/>`;
const line = (d: string, wide = 2.3): string => `<path fill="none" stroke="${M}" stroke-width="${wide}" stroke-linecap="round" stroke-linejoin="round" d="${d}"/>`;
const round = (fill: string, y: number, r: number): string => `<circle fill="${fill}" cy="${y}" r="${r}"/>`;
const at = (x: number, y: number, drawn: string, more = ''): string => `<g transform="translate(${x} ${y})${more}">${drawn}</g>`;

/** What is not a letter is drawn, round the middle. */
const BARS = line('M-4.600-3.700h9.200M-4.600 0h9.200M-4.600 3.700h9.200', 1.9);
const SIGNS: Record<string, string> = {
  '✕': line('M-4.200-4.200l8.400 8.400M4.200-4.200l-8.400 8.400'), '○': line('M0-4.900a4.900 4.900 0 1 1-.010 0z'), '□': line('M-4.300-4.300h8.600v8.600h-8.600z'), '△': line('M0-5.400l5.200 8.800H-5.200z'),
  View: line('M-1.700 1.900h-3.300v-6h6.600v2.200M-1.700-1.900h6.600v6h-6.600z', 1.7), Menu: BARS, Options: BARS, Create: line('M-3.200 2.600l-2-4.200M0 1.600v-5.200M3.200 2.600l2-4.200', 2), '−': line('M-4.200 0h8.400', 2.4), '+': line('M-4.200 0h8.400M0-4.200v8.400', 2.4),
};
const print = (mark: string, y: number, size: number): string => SIGNS[mark] ? at(0, y, SIGNS[mark]) : `<text y="${y + size * 0.35}" font-size="${size}" fill="${M}">${mark}</text>`;

const disc = (mark: string, r: number): string => p(B, `M${-r}-1.500a${r} ${r} 0 0 1 ${2 * r} 0v3a${r} ${r} 0 0 1 ${-2 * r} 0z`) + round(S, -1.5, r) + round(F, -2.5, r - 2.2) + print(mark, -2.5, 14);
/** The left one of each; the right one is the same in a mirror. */
const bumper = (l: number, t: number, r: number, b: number, big: number, small: number): string => `M${l} ${b - small}V${t + big}q0 ${-big} ${big} ${-big}H${r - small}q${small} 0 ${small} ${small}V${b - small}q0 ${small} ${-small} ${small}H${l + small}q${-small} 0 ${-small} ${-small}z`;
const trigger = (l: number, t: number, r: number, b: number): string => `M${l + 1} ${b - 5}C${l + 7} ${b - 11} ${l + 1} ${t} ${l + 13} ${t}H${r - 5}q5 0 5 5V${b - 4}q0 4-4 4H${l + 4}q-6 0-3-5z`;
const shoulder = (mark: string, [base, side, face]: string[], mirrored: boolean, x: number): string => `<g${mirrored ? ' transform="scale(-1 1)"' : ''}>${p(B, base!) + p(S, side!) + p(F, face!)}</g>` + at(mirrored ? -x : x, 0, print(mark, -2.4, 12.5));
const BUMPER = [bumper(-20, -13, 20, 14, 13, 5), bumper(-20, -13, 20, 8.5, 13, 5), bumper(-17, -11.6, 17.2, 6.4, 11, 3.6)];
const TRIGGER = [trigger(-17, -14, 16, 14), trigger(-17, -14, 16, 8.5), trigger(-13.4, -12.6, 13.4, 6.4)];

const ARROW = { up: 'M0-14l3.900 4.400h-7.800z', down: 'M0 14l3.900-4.400h-7.800z', left: 'M-14 0l4.400-3.900v7.800z', right: 'M14 0l-4.400-3.900v7.800z' };
type Way = keyof typeof ARROW;
const stick = (mark: string, ways: readonly Way[]): string => p(LIT, ways.map(way => ARROW[way]).join('')) + round(B, 1.1, 8.400) + round(S, -0.7, 8.4) + round(F, -1.1, 6.8) + print(mark, -1.1, 9.5);
const pushed = (mark: string): string => p(LIT, 'M0-7.600l4.200-4.600h-2.400v-1.800h-3.600v1.800h-2.400z') + round(B, 5, 9) + round(S, 3.4, 9) + round(F, 2.9, 7.2) + print(mark, 2.9, 10);
const CROSS = 'M-4.600-4.600V-11q0-1.900 1.900-1.900h5.400q1.900 0 1.900 1.900v6.400H11q1.900 0 1.900 1.900v5.400q0 1.900-1.900 1.900H4.600V11q0 1.900-1.900 1.900h-5.400q-1.900 0-1.900-1.900V4.600H-11q-1.900 0-1.900-1.900v-5.400q0-1.900 1.900-1.900z';
const ARM: Record<Way, number> = { up: 0, right: 90, down: 180, left: 270 };
/** The cross, with the arms that are meant in vermilion. */
const cross = (ways: readonly Way[]): string => at(0, 1.1, p(B, CROSS)) + at(0, -1.1, p(S, CROSS) + p(F, 'M-3-3v-8.300h6V-3h8.300v6H3v8.300h-6V3h-8.300v-6z') + (Object.keys(ARM) as Way[]).map(way => `<g class="arm" data-part="${way}" transform="rotate(${ARM[way]})">${ways.includes(way) ? p(LIT, 'M-4.600-4V-11q0-1.900 1.900-1.900h5.400q1.900 0 1.900 1.900v7L0 0z') + p('var(--paper-lit)', 'M0-11l2.700 4h-5.400z') : p(S, 'M0-10.300l2 3h-4z')}</g>`).join(''));

const WIDE: Partial<Record<Part, number>> = { leftBumper: 40, rightBumper: 40, leftTrigger: 35, rightTrigger: 35, back: 22, start: 22, south: 26, east: 26, west: 26, north: 26, leftStick: 20, rightStick: 20 };
function draw(part: Part, mark: (name: Button) => string): string {
  switch (part) {
    case 'south': case 'east': case 'west': case 'north': return disc(mark(part), 12.5);
    case 'back': case 'start': return disc(mark(part), 10.5);
    case 'leftBumper': case 'rightBumper': return shoulder(mark(part), BUMPER, part === 'rightBumper', 0.5);
    case 'leftTrigger': case 'rightTrigger': return shoulder(mark(part), TRIGGER, part === 'rightTrigger', 1.5);
    case 'leftStick': case 'rightStick': return pushed(part === 'leftStick' ? 'L' : 'R');
    case 'steer': return stick('L', ['up', 'down', 'left', 'right']);
    case 'look': return stick('R', ['up', 'down', 'left', 'right']);
    case 'turn': return stick('L', ['left', 'right']);
    case 'nose': return stick('L', ['up', 'down']);
    case 'upDown': return cross(['up', 'down']);
    default: return cross([part]);
  }
}
const kind = (part: Part): string => /^(up|down|left|right|upDown|steer|turn|nose|look|leftStick|rightStick)$/.test(part) ? 'dark' : part;
const SAID: Partial<Record<Part, string>> = { steer: 'Left stick', turn: 'Left stick', nose: 'Left stick', look: 'Right stick', leftStick: 'Left stick, pressed', rightStick: 'Right stick, pressed', upDown: 'Up and down on the cross', up: 'Up on the cross', down: 'Down on the cross', left: 'Left on the cross', right: 'Right on the cross' };

/** One button as it is on the controller in the hand. */
export const button = (pad: Pad, part: Part): HTMLElement => {
  const wide = WIDE[part] ?? 29, face = svg(`<g class="part ${kind(part)}">${draw(part, name => pad.mark(name))}</g>`, `${-wide / 2} -14.500 ${wide} 29`);
  face.style.aspectRatio = `${wide} / 29`;
  return h('kbd', { class: `button ${pad.brand}`, role: 'img', 'aria-label': SAID[part] ?? pad.mark(part as Button) }, face);
};

/** Half of the shell, from the middle of its top to the middle of its foot. */
const HALF = 'M200 50H262C292 34 330 38 347 72C368 114 392 186 385 226C380 254 349 258 332 234C317 212 300 196 272 196H200z';
const shell = (fill: string, y = 0): string => at(0, y, p(fill, HALF) + `<g transform="translate(400 0) scale(-1 1)">${p(fill, HALF)}</g>`);
const thumb = (name: string): string => `<circle fill="var(--socket)" r="29"/><g class="thumb dark part" data-stick="${name}"><circle fill="${B}" cy="3.500" r="21.500"/><circle fill="${S}" r="21.500"/><circle fill="${F}" cy="-1" r="17.500"/><circle fill="${S}" cy="-1" r="12"/><path fill="${F}" opacity=".45" d="M-9.500 3.500a10.500 10.500 0 0 0 19 0q-9.500 5-19 0z"/></g>`;
/** A whole one, seen from above, with every button where it is on it. */
export function controller(pad: Pad): SVGSVGElement {
  const part = (name: Button, x: number, y: number, scale: number): string => at(x, y, `<g class="part ${kind(name)}" data-part="${name}">${draw(name, b => pad.mark(b))}</g>`, ` scale(${scale})`), sony = pad.brand === 'sony';
  const [sx, sy, cx, cy] = sony ? [150, 152, 98, 100] : [104, 96, 150, 152], [bx, by] = sony ? [146, 66] : [172, 92];
  return svg(`${part('leftTrigger', 88, -8, 1.4) + part('rightTrigger', 312, -8, 1.4) + part('leftBumper', 96, 24, 1.5) + part('rightBumper', 304, 24, 1.5)}
    ${shell('var(--shell-base)', 8) + shell('var(--shell)')}<clipPath id="shell">${`<path d="${HALF}"/><path transform="translate(400 0) scale(-1 1)" d="${HALF}"/>`}</clipPath>
    <g clip-path="url(#shell)">${p('var(--shell-lit)', 'M0 20H400V104Q376 66 340 58 300 48 262 62 200 72 138 62 100 48 60 58 24 66 0 104z') + p('var(--shell-shade)', 'M0 270V170Q30 236 62 230 88 224 104 200 118 184 150 186H250Q282 184 296 200 312 224 338 230 370 236 400 170V270z')}</g>
    ${sony ? '<rect x="164" y="58" width="72" height="44" rx="7" fill="var(--shell-shade)"/><rect x="164" y="58" width="72" height="40" rx="7" fill="var(--shell-lit)"/>' : '<circle cx="200" cy="72" r="9.500" fill="var(--shell-shade)"/><circle cx="200" cy="71" r="7" fill="var(--shell-lit)"/>'}
    <circle cx="${cx}" cy="${cy}" r="29" fill="var(--socket)"/>${at(cx, cy, `<g class="part dark">${cross([])}</g>`, ' scale(1.750)')}${at(sx, sy, thumb('left')) + at(250, 152, thumb('right'))}
    ${part('back', bx, by, 0.95) + part('start', 400 - bx, by, 0.95) + part('north', 298, 72, 1.02) + part('west', 272, 98, 1.02) + part('east', 324, 98, 1.02) + part('south', 298, 124, 1.02)}`, '8 -30 384 290', `controller ${pad.brand}`);
}
