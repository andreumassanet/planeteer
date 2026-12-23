import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter } from 'three';
import { letter } from '../plane/look-glyphs.ts';

/** What hangs on the walls, on one sheet: four posters, the chart of the world and the name over the doors. */
const WIDE = 2048, TALL = 1440;
const AREAS = { sun: [0, 0, 512, 740], coast: [512, 0, 512, 740], night: [1024, 0, 512, 740], light: [1536, 0, 512, 740], chart: [0, 740, 1240, 700], name: [1240, 740, 808, 150], stripes: [1240, 890, 808, 150] } as const;
export type Print = keyof typeof AREAS;
/** From a print, 0 to 1 across and up, to the sheet. */
export const printSpot = (print: Print, u: number, v: number): [number, number, number] => { const [x, y, w, h] = AREAS[print]; return [(x + 1 + u * (w - 2)) / WIDE, 1 - (y + 1 + (1 - v) * (h - 2)) / TALL, 0]; };

const PAPER = '#fdeecb', INK = '#24406e', RED = '#e4472f', SEA = '#1f8fae', DEEP = '#16608f', MINT = '#7fcdc0', GOLD = '#f8b03a', ROSE = '#f3a184', PLUM = '#6d3a5c', PINE = '#1f6a5a';
type C = CanvasRenderingContext2D;
type Dots = readonly (readonly [number, number])[];

function shape(c: C, colour: string, points: Dots, curved = false): void {
  c.fillStyle = colour; c.beginPath();
  points.forEach(([x, y], i) => {
    if (!i) { c.moveTo(x, y); return; }
    const next = points[i + 1];
    if (curved && next) c.quadraticCurveTo(x, y, (x + next[0]) / 2, (y + next[1]) / 2); else c.lineTo(x, y);
  });
  c.fill();
}
const disc = (c: C, colour: string, x: number, y: number, r: number): void => { c.fillStyle = colour; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
const name = (c: C, colour: string, x: number, y: number, tall: number): void => { c.strokeStyle = colour; letter(c, 'PLANETEER', x, y, tall); };
function wings(c: C, colour: string, x: number, y: number, s: number, tilt: number): void {
  c.save(); c.translate(x, y); c.rotate(tilt); c.scale(s, s);
  shape(c, colour, [[-100, -8], [-90, -14], [90, -14], [100, -8], [90, -2], [-90, -2]]);
  shape(c, colour, [[-9, -22], [0, -28], [9, -22], [11, 14], [0, 22], [-11, 14]]);
  for (const k of [-1, 1]) { shape(c, colour, [[k * 20, 30], [k * 27, 26], [k * 34, 30], [k * 32, 42], [k * 27, 46], [k * 22, 42]]); shape(c, colour, [[k * 7, 12], [k * 10, 12], [k * 29, 30], [k * 25, 30]]); }
  c.restore();
}

const POSTERS: Record<'sun' | 'coast' | 'night' | 'light', (c: C) => void> = {
  // A great sun, its rays, and an aircraft coming out of it.
  sun(c) {
    c.fillStyle = GOLD; c.fillRect(0, 0, 512, 740);
    for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; shape(c, '#fbc864', [[256, 330], [256 + Math.cos(a) * 800, 330 + Math.sin(a) * 800], [256 + Math.cos(a + 0.17) * 800, 330 + Math.sin(a + 0.17) * 800]]); }
    disc(c, PAPER, 256, 330, 132); shape(c, DEEP, [[0, 470], [120, 440], [260, 478], [400, 450], [512, 476], [512, 740], [0, 740]], true);
    shape(c, SEA, [[0, 530], [140, 502], [300, 540], [512, 508], [512, 740], [0, 740]], true); shape(c, MINT, [[0, 596], [180, 566], [340, 604], [512, 574], [512, 740], [0, 740]], true);
    wings(c, RED, 256, 316, 1.9, -0.1); name(c, INK, 256, 676, 52);
  },
  // Red cliffs over a deep bay.
  coast(c) {
    c.fillStyle = MINT; c.fillRect(0, 0, 512, 740); shape(c, PAPER, [[0, 150], [140, 96], [260, 150], [390, 110], [512, 160], [512, 260], [0, 260]], true);
    shape(c, '#8fb6c9', [[0, 270], [90, 190], [170, 236], [280, 160], [400, 240], [512, 200], [512, 400], [0, 400]]);
    c.fillStyle = SEA; c.fillRect(0, 300, 512, 440); shape(c, DEEP, [[0, 420], [200, 380], [512, 440], [512, 740], [0, 740]], true);
    shape(c, RED, [[512, 210], [420, 250], [380, 330], [330, 372], [352, 450], [290, 520], [330, 620], [512, 620]]); shape(c, PLUM, [[380, 330], [330, 372], [352, 450], [290, 520], [330, 620], [400, 620], [392, 480], [410, 400]]);
    for (const [x, y] of [[446, 246], [486, 230], [404, 296]] as const) { c.fillStyle = PLUM; c.fillRect(x - 3, y - 40, 6, 46); shape(c, PINE, [[x - 40, y - 34], [x - 26, y - 62], [x + 6, y - 70], [x + 36, y - 56], [x + 42, y - 34]], true); }
    shape(c, PAPER, [[120, 520], [120, 420], [186, 520]]); shape(c, PAPER, [[112, 520], [112, 440], [70, 520]]); shape(c, RED, [[62, 530], [196, 530], [176, 552], [86, 552]]);
    wings(c, PAPER, 178, 210, 0.9, 0.16); c.fillStyle = INK; c.fillRect(0, 620, 512, 120); name(c, PAPER, 256, 680, 52);
  },
  // Night over a harbour.
  night(c) {
    c.fillStyle = '#1b2f66'; c.fillRect(0, 0, 512, 740); for (let i = 0; i < 40; i++) disc(c, PAPER, (i * 197) % 512, (i * 89) % 330, 1.6 + (i % 3));
    disc(c, PAPER, 366, 150, 74); disc(c, '#1b2f66', 336, 134, 66); shape(c, '#304c8c', [[0, 380], [110, 290], [210, 350], [330, 270], [512, 390], [512, 470], [0, 470]]);
    c.fillStyle = '#0f2354'; c.fillRect(0, 440, 512, 300); for (let i = 0; i < 9; i++) { c.fillStyle = GOLD; c.fillRect(30 + i * 54, 420 - (i % 3) * 9, 16, 16); c.fillStyle = '#b98a48'; c.fillRect(32 + i * 54, 452 + (i % 2) * 8, 12, 60 + (i % 3) * 26); }
    wings(c, ROSE, 220, 230, 1.15, -0.2); name(c, GOLD, 256, 676, 52);
  },
  // A lighthouse and its beam.
  light(c) {
    c.fillStyle = ROSE; c.fillRect(0, 0, 512, 740); shape(c, '#fac79b', [[0, 220], [512, 130], [512, 740], [0, 740]]); shape(c, PAPER, [[250, 200], [0, 60], [0, 250]]); shape(c, PAPER, [[262, 200], [512, 110], [512, 300]]);
    c.fillStyle = DEEP; c.fillRect(0, 470, 512, 270); shape(c, SEA, [[0, 530], [170, 500], [330, 540], [512, 512], [512, 740], [0, 740]], true);
    shape(c, PLUM, [[90, 560], [150, 480], [230, 452], [320, 470], [400, 540], [450, 600], [60, 600]]);
    shape(c, PAPER, [[226, 470], [234, 236], [278, 236], [286, 470]]); for (const y of [276, 356, 436]) { c.fillStyle = RED; c.fillRect(229, y, 54, 34); }
    c.fillStyle = INK; c.fillRect(222, 224, 68, 14); c.fillRect(238, 182, 36, 44); disc(c, GOLD, 256, 204, 15); shape(c, RED, [[230, 184], [256, 156], [282, 184]]); name(c, PAPER, 256, 676, 52);
  },
};

const LANDS: Dots[] = [
  [[-168, 66], [-156, 71], [-125, 70], [-95, 72], [-80, 73], [-62, 60], [-56, 52], [-66, 45], [-70, 42], [-76, 35], [-81, 31], [-80, 25], [-84, 30], [-97, 27], [-97, 20], [-90, 21], [-87, 21], [-88, 16], [-83, 10], [-78, 8], [-85, 10], [-95, 16], [-105, 20], [-112, 29], [-117, 33], [-124, 41], [-124, 48], [-133, 56], [-150, 60], [-160, 55], [-166, 61]],
  [[-78, 8], [-72, 12], [-60, 9], [-50, 0], [-35, -6], [-39, -15], [-48, -26], [-58, -36], [-65, -43], [-69, -53], [-74, -50], [-72, -35], [-70, -18], [-78, -10], [-81, -4], [-78, 2]],
  [[-17, 15], [-16, 22], [-9, 31], [-5, 36], [10, 37], [20, 31], [32, 31], [36, 23], [43, 12], [51, 12], [41, -2], [40, -15], [33, -27], [26, -34], [18, -34], [13, -18], [12, -5], [9, 4], [-8, 4]],
  [[-9, 37], [-9, 43], [-1, 44], [-4, 48], [4, 52], [9, 54], [8, 57], [6, 62], [15, 69], [28, 71], [42, 67], [60, 69], [75, 73], [105, 77], [140, 73], [170, 69], [178, 65], [162, 58], [157, 51], [155, 60], [140, 54], [135, 44], [128, 37], [126, 35], [122, 40], [120, 35], [121, 29], [110, 21], [106, 19], [109, 12], [104, 9], [101, 13], [103, 2], [98, 10], [94, 17], [88, 22], [80, 13], [77, 8], [72, 20], [66, 25], [57, 26], [59, 22], [52, 16], [43, 13], [35, 28], [35, 36], [27, 37], [22, 37], [13, 45], [18, 40], [15, 38], [8, 44], [0, 40], [-5, 36]],
  [[114, -22], [122, -17], [131, -12], [137, -12], [142, -11], [146, -19], [153, -27], [150, -37], [140, -38], [130, -32], [116, -35]],
  [[-55, 60], [-43, 60], [-22, 70], [-20, 80], [-50, 82], [-68, 77]], [[-5, 50], [1, 51], [-1, 55], [-4, 58], [-5, 54]], [[131, 32], [140, 35], [142, 43], [138, 37]],
  [[44, -24], [47, -25], [50, -15], [47, -15]], [[167, -46], [174, -40], [178, -38], [172, -44]], [[109, 1], [117, 6], [118, 0], [112, -3]], [[131, -1], [145, -5], [150, -10], [138, -8]], [[96, 5], [104, -2], [106, -6], [100, 0]], [[-24, 65], [-14, 65], [-18, 63]],
];
function chart(c: C): void {
  const [, , w, h] = AREAS.chart, x = (lon: number): number => w / 2 + (lon / 180) * (w / 2 - 50), y = (lat: number): number => h / 2 + 36 - (lat / 90) * (h / 2 - 20);
  c.fillStyle = PAPER; c.fillRect(0, 0, w, h); c.fillStyle = '#9fd3cb'; c.fillRect(28, 28, w - 56, h - 56);
  c.strokeStyle = '#7fbdb8'; c.lineWidth = 3;
  for (let i = -5; i <= 5; i++) { c.beginPath(); c.moveTo(x(i * 30), 28); c.lineTo(x(i * 30), h - 28); c.stroke(); }
  for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(28, y(i * 28)); c.lineTo(w - 28, y(i * 28)); c.stroke(); }
  LANDS.forEach((land, i) => shape(c, [GOLD, '#8fb35c', '#e9935a', '#dcb35f', '#e4704a', PAPER, RED][i % 7]!, land.map(([a, b]) => [x(a), y(b)] as const)));
  // Routes flown, pinned in red.
  c.strokeStyle = RED; c.lineWidth = 6; c.setLineDash([16, 10]);
  for (const [a, b, d, e] of [[3, 40, -74, 41], [3, 40, 31, 30], [31, 30, 77, 22], [77, 22, 139, 36], [-74, 41, -43, -23]] as const) { c.beginPath(); c.moveTo(x(a), y(b)); c.quadraticCurveTo((x(a) + x(d)) / 2, Math.min(y(b), y(e)) - 60, x(d), y(e)); c.stroke(); }
  c.setLineDash([]); for (const [a, b] of [[3, 40], [-74, 41], [31, 30], [77, 22], [139, 36], [-43, -23]] as const) disc(c, RED, x(a), y(b), 11);
  c.strokeStyle = INK; c.lineWidth = 8; c.strokeRect(24, 24, w - 48, h - 48);
}

export function createPrints(): CanvasTexture {
  const canvas = document.createElement('canvas'), c = canvas.getContext('2d')!;
  canvas.width = WIDE; canvas.height = TALL;
  const inside = (print: Print, draw: (c: C) => void): void => { const [x, y, w, h] = AREAS[print]; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y); draw(c); c.restore(); };
  for (const p of ['sun', 'coast', 'night', 'light'] as const) inside(p, k => { POSTERS[p](k); k.strokeStyle = PAPER; k.lineWidth = 28; k.strokeRect(0, 0, 512, 740); });
  inside('chart', chart);
  inside('name', k => { k.fillStyle = INK; k.fillRect(0, 0, 808, 150); name(k, PAPER, 404, 75, 96); });
  inside('stripes', k => { k.fillStyle = PAPER; k.fillRect(0, 0, 808, 150); for (let i = 0; i < 5; i++) shape(k, RED, [[i * 180, 0], [i * 180 + 90, 0], [i * 180 + 20, 150], [i * 180 - 70, 150]]); });
  const texture = new CanvasTexture(canvas); texture.minFilter = LinearMipmapLinearFilter; texture.magFilter = LinearFilter; texture.anisotropy = 8;
  return texture;
}
