/** What is ruled over the chart: the graticule, the paper margin with its scale of degrees, the way to a place. */
import { WORLD, latOf, lonOf, xOf, zOf } from '../planet/chart.ts';
import type { View } from './lettering.ts';

export const MARGIN = 30;
const SOURCES = 'Land cover © ESA WorldCover 2021, Copernicus · Relief: Terrain Tiles · Towns: GeoNames · Natural Earth';
const STEPS = [30, 15, 10, 5, 2, 1, 0.5, 0.25, 0.1];
const PAPER = '#fdf3dc', INK = '#1f3260';
const label = (v: number, plus: string, minus: string): string => { const a = Math.abs(v); return `${Number(a.toFixed(2))}°${a < 0.001 || Math.abs(a - 180) < 0.001 ? '' : v > 0 ? plus : minus}`; };
const yOf = (lat: number): number => zOf(lat) / WORLD;

const stepFor = (view: View): number => STEPS.filter(s => (s / 360) * view.size >= 88).at(-1) ?? 30;
/** The meridians and parallels in sight, as [pixel, degrees]. */
function lines(view: View, step: number): { across: [number, number][]; down: [number, number][] } {
  const across: [number, number][] = [], down: [number, number][] = [];
  for (let k = Math.ceil((view.x * 360 - 180) / step); ; k++) { const x = ((k * step + 180) / 360 - view.x) * view.size; if (x > view.width) break; across.push([x, ((((k * step + 180) % 360) + 360) % 360) - 180]); }
  for (let lat = -90 + step; lat < 90; lat += step) { const y = (yOf(lat) - view.y) * view.size; if (Math.abs(lat) < 85 && y > 0 && y < view.height) down.push([y, lat]); }
  return { across, down };
}

export function graticule(c: CanvasRenderingContext2D, view: View): void {
  const { across, down } = lines(view, stepFor(view));
  c.beginPath();
  for (const [x] of across) { c.moveTo(Math.round(x) + 0.5, 0); c.lineTo(Math.round(x) + 0.5, view.height); }
  for (const [y] of down) { c.moveTo(0, Math.round(y) + 0.5); c.lineTo(view.width, Math.round(y) + 0.5); }
  c.strokeStyle = '#1f326024'; c.lineWidth = 1; c.stroke();
}

export function margin(c: CanvasRenderingContext2D, view: View): void {
  const { width: w, height: h } = view, m = MARGIN, step = stepFor(view), { across, down } = lines(view, step), part = step / 5;
  c.fillStyle = PAPER;
  c.fillRect(0, 0, w, m); c.fillRect(0, h - m, w, m); c.fillRect(0, 0, m, h); c.fillRect(w - m, 0, m, h);
  // The scale: ink and paper by turns, a fifth of a square each.
  const band = 5, at = m - band;
  c.save(); c.beginPath(); c.rect(at, at, w - at * 2, h - at * 2); c.clip();
  c.fillStyle = INK;
  for (let k = Math.floor((view.x * 360 - 180) / part); ; k++) {
    const x = ((k * part + 180) / 360 - view.x) * view.size;
    if (x > w) break;
    if (k % 2 === 0) for (const y of [at, h - m]) c.fillRect(x, y, (part / 360) * view.size, band);
  }
  for (let k = Math.ceil(-85 / part); k * part < 85; k++) {
    if (k % 2) continue;
    const y0 = (yOf((k + 1) * part) - view.y) * view.size, y1 = (yOf(k * part) - view.y) * view.size;
    if (y1 > 0 && y0 < h) for (const x of [at, w - m]) c.fillRect(x, y0, band, y1 - y0);
  }
  c.restore();
  c.strokeStyle = INK; c.lineWidth = 1.5; c.strokeRect(at, at, w - at * 2, h - at * 2); c.strokeRect(m, m, w - m * 2, h - m * 2);
  c.fillStyle = INK; c.font = '500 12px Jost, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  // The sources are named at the foot, as on any chart; the degrees make room.
  c.save(); c.font = '500 11.5px Jost, sans-serif'; c.textAlign = 'right';
  const free = w - m - c.measureText(SOURCES).width - 34;
  c.fillText(SOURCES, w - m + band, h - at / 2 + 1); c.restore();
  for (const [x, lon] of across) if (x > m + 24 && x < w - m - 24) { const text = label(lon, 'E', 'W'); c.fillText(text, x, at / 2 + 1); if (x < free) c.fillText(text, x, h - at / 2 + 1); }
  for (const [y, lat] of down) if (y > m + 24 && y < h - m - 24) for (const x of [at / 2, w - at / 2]) { c.save(); c.translate(x, y); c.rotate(-Math.PI / 2); c.fillText(label(lat, 'N', 'S'), 0, 1); c.restore(); }
}

/** The shortest way over the round world, dotted. */
export function way(c: CanvasRenderingContext2D, view: View, from: [number, number], to: [number, number]): void {
  const point = ([x, z]: [number, number]): [number, number, number] => { const a = (latOf(z) * Math.PI) / 180, o = (lonOf(x) * Math.PI) / 180; return [Math.cos(a) * Math.cos(o), Math.cos(a) * Math.sin(o), Math.sin(a)]; };
  const a = point(from), b = point(to), angle = Math.acos(Math.min(Math.max(a[0] * b[0] + a[1] * b[1] + a[2] * b[2], -1), 1));
  if (angle < 1e-5) return;
  const path = new Path2D(), steps = 64;
  let last = 0;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, p = Math.sin((1 - t) * angle) / Math.sin(angle), q = Math.sin(t * angle) / Math.sin(angle), v = [0, 1, 2].map(k => a[k]! * p + b[k]! * q) as [number, number, number];
    const lat = (Math.asin(Math.min(Math.max(v[2], -1), 1)) * 180) / Math.PI, lon = (Math.atan2(v[1], v[0]) * 180) / Math.PI;
    let x = xOf(lon) / WORLD; const y = zOf(Math.min(Math.max(lat, -84), 84)) / WORLD;
    if (i) x += Math.round(last - x);
    last = x;
    if (i) path.lineTo(x * view.size, y * view.size); else path.moveTo(x * view.size, y * view.size);
  }
  c.save(); c.lineCap = 'round';
  for (const turn of [-1, 0, 1]) {
    c.save(); c.translate((turn - view.x) * view.size, -view.y * view.size);
    c.setLineDash([0.1, 9]); c.lineWidth = 6.5; c.strokeStyle = PAPER; c.stroke(path); c.lineWidth = 4; c.strokeStyle = '#d9432a'; c.stroke(path);
    c.restore();
  }
  c.restore();
}

/** A round length for the scale, and its pixels. */
export function rule(view: View, metric: boolean): { text: string; width: number } {
  const middle = view.y + view.height / view.size / 2, km = (40075 / view.size) / Math.cosh(Math.PI * (1 - 2 * middle)), unit = metric ? 1 : 1.60934, most = (150 * km) / unit, ten = 10 ** Math.floor(Math.log10(most)), n = [5, 2, 1].find(k => k * ten <= most)! * ten;
  return { text: `${n >= 1000 ? `${n / 1000}\u2009000` : n} ${metric ? 'km' : 'mi'}`, width: (n * unit) / km };
}
