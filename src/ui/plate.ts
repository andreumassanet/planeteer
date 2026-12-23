/** The little drawings on the hangar's order form: the three aircraft and the eight ways to paint one. */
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
