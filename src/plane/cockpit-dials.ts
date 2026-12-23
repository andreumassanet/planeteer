import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter } from 'three';
import { letter } from './look-glyphs.ts';

/** Every dial face on one sheet of square cells, three to a row, with the compass card along its foot. */
export const DIALS = ['speed', 'height', 'climb', 'engine', 'turn', 'clock'] as const;
export type Dial = (typeof DIALS)[number];
const CELL = 384, CARD = 176, WIDTH = CELL * 3, HEIGHT = CELL * 2 + CARD;
/** Half the sweep of a needle, clockwise from the top. */
export const SWEEP = 2.36;

/** From a point of a face, -1 to 1, to the sheet. */
export const dialSpot = (dial: Dial, x: number, y: number): [number, number, number] => {
  const i = DIALS.indexOf(dial);
  return [((i % 3) + 0.5 + x * 0.49) / 3, 1 - ((Math.floor(i / 3) + 0.5 - y * 0.49) * CELL) / HEIGHT, 0];
};
export const cardSpot = (turn: number, up: number): [number, number, number] => [turn, (0.04 + 0.92 * up) * (CARD / HEIGHT), 0];

const FACE = '#26335a', MARK = '#fff0cf', WARM = '#f8b03a', RED = '#ee5a3c';

function face(c: CanvasRenderingContext2D, dial: Dial, x: number, y: number): void {
  const R = CELL / 2, at = (a: number, r: number): [number, number] => [x + Math.sin(a) * r * R, y - Math.cos(a) * r * R];
  const tick = (a: number, from: number, to: number, wide: number, colour = MARK): void => { c.strokeStyle = colour; c.lineWidth = wide; c.beginPath(); c.moveTo(...at(a, from)); c.lineTo(...at(a, to)); c.stroke(); };
  const arc = (a: number, b: number, r: number, wide: number, colour: string): void => { c.strokeStyle = colour; c.lineWidth = wide; c.beginPath(); c.arc(x, y, r * R, a - Math.PI / 2, b - Math.PI / 2); c.stroke(); };
  const write = (text: string, a: number, r: number, size: number, colour = MARK): void => { c.strokeStyle = colour; letter(c, text, ...at(a, r), size, 2.1); };
  if (dial === 'turn') {
    for (const a of [-0.9, 0, 0.9]) tick(a, 0.72, 0.94, 14);
    c.strokeStyle = MARK; c.lineWidth = 8; c.beginPath(); c.arc(x, y - R * 0.55, R * 1.08, Math.PI * 0.36, Math.PI * 0.64); c.stroke();
    c.fillStyle = MARK; c.beginPath(); c.arc(x, y + R * 0.37, 22, 0, 7); c.fill();
    write('L', -0.9, 0.52, 44); write('R', 0.9, 0.52, 44);
    return;
  }
  if (dial === 'clock') { for (let i = 0; i < 12; i++) tick((i / 12) * Math.PI * 2, i % 3 ? 0.82 : 0.72, 0.94, i % 3 ? 7 : 15); return; }
  if (dial === 'climb') {
    for (let i = -8; i <= 8; i++) tick(-Math.PI / 2 + i * 0.3, i % 2 ? 0.84 : 0.76, 0.94, i % 2 ? 6 : 11);
    write('0', -Math.PI / 2, 0.55, 52); write('UP', 0.0, 0.5, 40); write('DN', Math.PI, 0.5, 40);
    return;
  }
  for (let i = 0; i <= 20; i++) { const a = -SWEEP + (i / 20) * SWEEP * 2; tick(a, i % 4 ? 0.85 : 0.76, 0.94, i % 4 ? 6 : 12); if (i % 4 === 0) write(String(dial === 'engine' ? i / 4 : i / 2), a, 0.56, 50); }
  if (dial === 'speed') { arc(-SWEEP * 0.5, SWEEP * 0.6, 0.97, 12, '#5fc0a8'); arc(SWEEP * 0.6, SWEEP, 0.97, 12, WARM); }
  if (dial === 'engine') arc(SWEEP * 0.8, SWEEP, 0.97, 14, RED);
  write({ speed: 'SPEED', height: 'ALT', engine: 'RPM' }[dial], Math.PI, 0.66, 38, WARM);
}

let sheet: CanvasTexture | undefined;
export function dialSheet(): CanvasTexture {
  if (sheet) return sheet;
  const canvas = document.createElement('canvas'), c = canvas.getContext('2d')!;
  canvas.width = WIDTH; canvas.height = HEIGHT;
  c.fillStyle = FACE; c.fillRect(0, 0, WIDTH, HEIGHT);
  DIALS.forEach((dial, i) => face(c, dial, ((i % 3) + 0.5) * CELL, (Math.floor(i / 3) + 0.5) * CELL));
  const top = CELL * 2;
  c.fillStyle = MARK;
  for (let i = 0; i < 36; i++) { const x = (i / 36) * WIDTH; c.fillRect(x - 2, top + CARD - (i % 3 ? 22 : 40), 6, 42); }
  ['N', '3', '6', 'E', '12', '15', 'S', '21', '24', 'W', '30', '33'].forEach((text, i) => {
    c.strokeStyle = 'NESW'.includes(text) ? WARM : MARK;
    for (const wrap of i ? [0] : [0, WIDTH]) letter(c, text, (i / 12) * WIDTH + wrap, top + 66, 'NESW'.includes(text) ? 104 : 76, 2.2);
  });
  sheet = new CanvasTexture(canvas); sheet.minFilter = LinearMipmapLinearFilter; sheet.magFilter = LinearFilter; sheet.anisotropy = 8;
  return sheet;
}
