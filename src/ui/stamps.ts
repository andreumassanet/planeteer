/** Small cut-outs of the landmarks for the map, painted from the models themselves. */
import type { Landmark } from '../landmarks/landmark.ts';
import { idle } from './dom.ts';

const SIDE = 160, ROOM = 9;
const kept = new Map<string, HTMLCanvasElement | null>();

function paint(landmark: Landmark): HTMLCanvasElement | null {
  const geometry = landmark.build(), p = geometry.getAttribute('position'), tint = geometry.getAttribute('tint');
  if (!p || !tint) return null;
  const cy = Math.cos(0.62), sy = Math.sin(0.62), cx = Math.cos(0.34), sx = Math.sin(0.34), n = p.count, at = new Float32Array(n * 3);
  let left = 1e9, right = -1e9, top = 1e9, bottom = -1e9;
  for (let i = 0; i < n; i++) {
    // Seen from in front of it, a little aside and from above.
    const x0 = -p.getX(i), y0 = Math.max(p.getY(i), -0.5), z0 = -p.getZ(i), x = x0 * cy - z0 * sy, z = x0 * sy + z0 * cy, y = y0 * cx - z * sx;
    at[i * 3] = x; at[i * 3 + 1] = -y; at[i * 3 + 2] = y0 * sx + z * cx;
    left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, -y); bottom = Math.max(bottom, -y);
  }
  const scale = (SIDE - ROOM * 2) / Math.max(right - left, bottom - top), count = Math.floor(n / 3), depth = new Float32Array(count);
  for (let t = 0; t < count; t++) depth[t] = at[t * 9 + 2]! + at[t * 9 + 5]! + at[t * 9 + 8]!;
  const order = Uint32Array.from({ length: count }, (_, i) => i).sort((a, b) => depth[a]! - depth[b]!);
  const sheet = document.createElement('canvas'), c = sheet.getContext('2d')!, ox = SIDE / 2 - ((left + right) / 2) * scale, oy = SIDE - ROOM - bottom * scale;
  sheet.width = sheet.height = SIDE;
  for (const t of order) {
    const i = t * 9, ax = at[i]!, ay = at[i + 1]!, az = at[i + 2]!, ux = at[i + 3]! - ax, uy = at[i + 4]! - ay, uz = at[i + 5]! - az, vx = at[i + 6]! - ax, vy = at[i + 7]! - ay, vz = at[i + 8]! - az;
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const long = Math.hypot(nx, ny, nz) || 1, flip = nz < 0 ? -1 : 1;
    nx *= flip / long; ny *= flip / long; nz *= flip / long;
    const light = -nx * 0.62 - ny * 0.62 + nz * 0.3, k = t * 3;
    let r = tint.getX(k) * 255, g = tint.getY(k) * 255, b = tint.getZ(k) * 255;
    if (light < 0.18) { r += (96 - r) * 0.46; g += (84 - g) * 0.46; b += (150 - b) * 0.46; } else if (light > 0.6) { r += (255 - r) * 0.28; g += (246 - g) * 0.28; b += (220 - b) * 0.28; }
    c.fillStyle = c.strokeStyle = `rgb(${r | 0},${g | 0},${b | 0})`;
    c.beginPath(); c.moveTo(ox + ax * scale, oy + ay * scale); c.lineTo(ox + at[i + 3]! * scale, oy + at[i + 4]! * scale); c.lineTo(ox + at[i + 6]! * scale, oy + at[i + 7]! * scale); c.closePath();
    c.fill(); c.lineWidth = 0.6; c.stroke();
  }
  geometry.dispose();
  // The scissors leave a rim of paper.
  const cut = document.createElement('canvas'), d = cut.getContext('2d')!;
  cut.width = cut.height = SIDE;
  cut.dataset['top'] = String(Math.max(Math.floor(oy + top * scale) - ROOM, 0));
  for (let a = 0; a < 20; a++) d.drawImage(sheet, Math.cos((a / 20) * Math.PI * 2) * 6, Math.sin((a / 20) * Math.PI * 2) * 6);
  d.globalCompositeOperation = 'source-in'; d.fillStyle = '#fdf3dc'; d.fillRect(0, 0, SIDE, SIDE);
  d.globalCompositeOperation = 'source-over'; d.drawImage(sheet, 0, 0);
  return cut;
}

let busy = false;
/** The cut-out, or nothing until there is a quiet moment to make it. */
export function stamp(landmark: Landmark, ready: () => void): HTMLCanvasElement | null {
  const known = kept.get(landmark.name);
  if (known !== undefined || busy) return known ?? null;
  busy = true;
  idle(() => {
    let made: HTMLCanvasElement | null = null;
    try { made = paint(landmark); } catch { /* It stays a mark. */ }
    kept.set(landmark.name, made); busy = false; ready();
  });
  return null;
}
