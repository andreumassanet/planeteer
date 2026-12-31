/** The little drawings: the three aircraft, the eight ways to paint one, and what each hand does with it. */
import { FRAMES, LIVERIES } from '../plane/look.ts';
import { svg } from './dom.ts';

const B = 'var(--body)', W = 'var(--wing)', A = 'var(--accent)', K = 'var(--ink)', S = '#1f32602e';
const p = (fill: string, d: string): string => `<path fill="${fill}" d="${d}"/>`;
const blade = (x: number, y: number, r: number): string => `<ellipse cx="${x}" cy="${y}" rx="1.500" ry="${r}" fill="${K}" opacity=".85"/>`;
const float = (x: number, y: number, long: number): string => p(A, `M${x} ${y}q2-5 12-5h${long}l13 3.500-20 5.500H${x + 10}q-9 0-10-4z`) + p(S, `M${x} ${y}h${long + 25}l-20 4H${x + 10}q-9 0-10-4z`);
const strut = (x0: number, y0: number, x1: number, y1: number): string => `<path stroke="${K}" stroke-width="1.700" d="M${x0} ${y0}L${x1} ${y1}"/>`;

const PLANES = [
  blade(11.500, 27, 13) + strut(34, 36, 30, 50) + strut(60, 36, 66, 50) + strut(40, 34, 60, 50)
  + p(B, 'M13 27q0-7 9-8l13-1 6-7h28q18 4 40 10l5 5q-28 12-66 12H22q-9-1-9-11z') + p(S, 'M13 28q28 7 101-2-28 12-66 12H22q-9-1-9-10z')
  + p(K, 'M37 18l5-5.500h5V20h-9zM49 12.500h7V20h-7zM58 12.500h7l4 7.500H58z') + p(A, 'M100 20l7-15q7-1 8 2l-1 18z') + p(W, 'M30 6.500q1-3 7-3h38q6 0 7 3.500l-7 4H36z') + p(A, 'M94 24h20q2 2 0 4H96z') + float(12, 53, 58),
  blade(9.500, 29, 13) + strut(37, 36, 33, 50) + strut(58, 37, 63, 50) + strut(36, 9, 42, 38) + strut(56, 9, 62, 38)
  + p(B, 'M11 29q1-7 13-8l28-1 5 2h9l5-3 40 8 4 4q-28 9-64 9H25q-12-1-14-11z') + p(S, 'M11 30q28 6 104 0-28 9-64 9H25q-12-1-14-9z') + `<circle cx="61" cy="18" r="4" fill="#94532f"/>`
  + p(A, 'M102 26l5-15q7-2 9 1l-1 17z') + p(W, 'M27 7q1-3 6-3h29q6 0 7 3l-6 3H33z') + p(W, 'M35 37q1-3 6-3h28q6 0 7 3l-6 3H41z') + p(A, 'M96 28h18q2 2 0 4H98z') + float(11, 53, 54),
  strut(50, 14, 46, 30) + strut(64, 14, 68, 30) + p(B, 'M4 32q12-11 30-12l34 1q24 3 44 1l4 5q-20 8-42 13l-20 2-4 7H24Q8 45 4 32z') + p(A, 'M4 33q16 7 48 7l22 0-20 2-4 7H24Q8 45 4 33z') + p(S, 'M8 40q14 5 44 4l-2 5H24q-10-1-16-9z')
  + p(K, 'M27 20l5-6 2 6z') + `<circle cx="38" cy="17.500" r="4" fill="#94532f"/>` + p(A, 'M101 22l6-19q7-1 9 2l-2 20z') + p(W, 'M96 9h22q2 2 0 4H98z') + p(W, 'M36 18q1-3 7-3h32q6 0 7 3l-7 3H43z') + p(B, 'M46 8q1-5 8-5h10q8 1 10 4-3 4-10 5H53q-6 0-7-4z') + blade(45, 7.500, 7.500) + strut(66, 21, 68, 40) + p(A, 'M56 41q2-3 7-3h10l6 2-8 4H62q-5 0-6-3z'),
];
export const aircraft = (frame: number): SVGSVGElement => svg(PLANES[frame] ?? PLANES[0]!, '0 0 122 62', `aircraft ${FRAMES[frame] ?? ''}`);

const HULL = 'M3 22q1-9 15-10l27-1q5 0 8-3l5-7h8l-2 16 5 5q-20 11-44 11Q4 33 3 22z';
const PAINT = [
  p(W, 'M52 0h20v12H52z'),
  p(A, 'M0 20q30 5 72-3v5Q30 30 0 25z') + p(A, 'M0 27.500q30 5 72-2v1.500Q30 34 0 29.500z') + p(A, 'M52 0h20v7H52z'),
  Array.from({ length: 9 }, (_, i) => { const a = -1.75 + i * 0.37, b = a + 0.17; return p(A, `M8 27L${(8 + 80 * Math.cos(a)).toFixed(1)} ${(27 + 80 * Math.sin(a)).toFixed(1)} ${(8 + 80 * Math.cos(b)).toFixed(1)} ${(27 + 80 * Math.sin(b)).toFixed(1)}z`); }).join(''),
  Array.from({ length: 24 }, (_, i) => i).filter(i => ((i % 6) + Math.floor(i / 6)) % 2).map(i => p(A, `M${42 + (i % 6) * 5} ${Math.floor(i / 6) * 5}h5v5h-5z`)).join('') + p(A, 'M0 0h12v40H0z'),
  p(W, 'M0 22q36 2 72-10v28H0z') + p(A, 'M0 21q36 2 72-10v3Q36 25 0 24z'),
  [14, 24, 34, 44, 54].map(x => p(A, `M${x} 0h4.500v40h-4.500z`)).join(''),
  [10, 21, 32, 43, 54].map(x => p(A, `M${x} 0l7 21-7 19h5l7-19-7-21z`)).join(''),
  p(A, 'M0 0h66v12q-4 7-8 0-4 7-8 0-5 9-10 1-5 9-10 1-5 9-10 1-5 8-10 1-5 6-10 0z'),
];
export const livery = (index: number): SVGSVGElement =>
  svg(`<clipPath id="hull${index}"><path d="${HULL}"/></clipPath><g clip-path="url(#hull${index})">${p(B, 'M0 0h74v40H0z')}${PAINT[index] ?? ''}${p(S, 'M0 25q36 6 74-6v21H0z')}</g>`, '0 0 72 35', `livery ${LIVERIES[index] ?? ''}`);

export const propeller = (index: number): SVGSVGElement => {
  const n = index + 2, colours = ['#a5653a', '#8490a6', 'var(--accent)'];
  return svg(Array.from({ length: n }, (_, i) => `<path transform="rotate(${(i * 360) / n + (n === 3 ? 0 : 38)} 12 12)" fill="${colours[index]}" d="M11 12Q8.600 5 10.600 1.500q1.400-1 2.600.500Q14.600 6 13 12z"/>`).join('') + `<circle cx="12" cy="12" r="2.600" fill="${K}"/>`, '0 0 24 24', 'propeller');
};

/** From behind and from above, nose up, for the page of the keys. */
const BEHIND = strut(44, 24, 32, 41) + strut(56, 24, 68, 41) + p(W, 'M3 15q0-3 4-3.300 43-4 86 0 4 .300 4 3.300 0 2-4 2-43-3-86 0-4 0-4-2z') + `<circle cx="50" cy="25" r="10.500" fill="${B}"/>` + p(S, 'M39.500 25a10.500 10.500 0 0 0 21 0q-10 5-21 0z') + p(A, 'M48.600 7h2.800v18h-2.800zM35 25.500h30v2.800H35z') + `<ellipse cx="32" cy="44" rx="5" ry="6" fill="${A}"/><ellipse cx="68" cy="44" rx="5" ry="6" fill="${A}"/>`;
const ABOVE = p(B, 'M50 8q7 0 7.500 11l-3 45h-9l-3-45Q43 8 50 8z') + p(S, 'M50 8q7 0 7.500 11l-3 45H50z') + p(W, 'M5 31q0-5 5-5h80q5 0 5 5t-5 5.500l-32 2H42l-32-2Q5 36 5 31z') + p(A, 'M34 57h32q2 5-2 6.500H36q-4-1.500-2-6.500z') + p(K, 'M38 5.500h24v2H38z');
const swing = (d: string): string => `<path d="${d}" fill="none" stroke="${K}" stroke-width="3.200" stroke-linecap="round" stroke-linejoin="round"/>`;
const EYE = p('#fffaf0', 'M22 40Q52 12 82 40 52 68 22 40z') + `<circle cx="52" cy="40" r="12" fill="${A}"/><circle cx="52" cy="40" r="5.500" fill="${K}"/>` + swing('M22 40Q52 12 82 40 52 68 22 40z');
/** What the plane does for a key: [the drawing, its turn, the stroke that says which way]. */
export function motion(what: string, frame: number): SVGSVGElement {
  const side = `<g transform="translate(-7 6) scale(.94)">${PLANES[frame] ?? PLANES[0]!}</g>`, top = `<g transform="translate(2 4)">${ABOVE}</g>`, back = `<g transform="translate(2 14)">${BEHIND}</g>`;
  const turned = (by: number, of: string): string => `<g transform="rotate(${by} 52 38)">${of}</g>`;
  const drawn: Record<string, string> = {
    faster: turned(0, top) + swing('M20 50v18M84 50v18M30 62v10M74 62v10'), slower: turned(0, top) + swing('M20 54v5M84 54v5'),
    left: turned(-32, top) + swing('M34 6Q18 10 11 23M11 12v11h11'), right: turned(32, top) + swing('M70 6q16 4 23 17M93 12v11H82'),
    noseUp: turned(20, side) + swing('M7 42Q3 28 10 14M3 21l7-7 6 8'), noseDown: turned(-18, side) + swing('M8 22Q3 38 11 52M4 45l7 7 6-8'),
    boost: turned(0, side) + swing('M2 66h30M12 73h34'), look: EYE + swing('M20 22Q8 30 8 44M1 37l7 8 8-6M84 22q12 8 12 22M103 37l-7 8-8-6'),
    rollLeft: turned(-26, back) + swing('M28 8Q12 12 7 26M4 16l3 10 10-3'), rollRight: turned(26, back) + swing('M76 8q16 4 21 18M100 16l-3 10-10-3'),
  };
  return svg(drawn[what] ?? '', '0 0 104 76', 'motion');
}
