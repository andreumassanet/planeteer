/** The printer: a picture and a place's name, composed as a travel poster. */
export const LAYOUTS = ['Paper margin', 'Name in the sky', 'Colour band', 'Arched window'] as const;
export interface Print { picture: ImageBitmap; title: string; under: string; layout: number }
type Tone = [number, number, number];
type Box = { x: number; y: number; w: number; h: number };

const PAPER = '#f8ebcd', INK = '#1f3260', RED = '#d9432a', GOLD = '#f8b03a';
/** The deep inks a poster is printed with, by the hue of the picture they go with; a sandy one takes the blue across the wheel. */
const DEEPS: readonly [number, string][] = [[18, '#7c2439'], [68, '#1f3260'], [165, '#1d5344'], [205, '#1a5566'], [255, '#1f3260'], [310, '#42356f'], [360, '#7c2439']];
const luma = ([r, g, b]: Tone): number => (r * 0.3 + g * 0.59 + b * 0.11) / 255;

/** What the picture is made of: how bright and how busy each part is, and a deep colour of its own. */
function study(picture: ImageBitmap): { top: number; topBusy: number; low: number; light: number; deep: string } {
  const n = 48, canvas = new OffscreenCanvas(n, n), c = canvas.getContext('2d', { willReadFrequently: true })!;
  c.drawImage(picture, 0, 0, n, n);
  const d = c.getImageData(0, 0, n, n).data, at = (x: number, y: number): Tone => [d[(y * n + x) * 4]!, d[(y * n + x) * 4 + 1]!, d[(y * n + x) * 4 + 2]!];
  const part = (from: number, to: number): [number, number] => { let s = 0, q = 0, k = 0; for (let y = from; y < to; y++) for (let x = 2; x < n - 2; x++) { const l = luma(at(x, y)); s += l; k++; if (y > from) q += Math.abs(l - luma(at(x, y - 1))) + Math.abs(l - luma(at(x - 1, y))); } return [s / k, q / k]; };
  const bins = new Map<number, { n: number; sum: Tone }>();
  for (let i = 0; i < n * n; i++) {
    const t = at(i % n, Math.floor(i / n)), l = luma(t), most = Math.max(...t), strong = most ? (most - Math.min(...t)) / most : 0;
    if (l > 0.62 || strong < 0.25) continue;
    const key = (t[0] >> 5) * 64 + (t[1] >> 5) * 8 + (t[2] >> 5), bin = bins.get(key) ?? { n: 0, sum: [0, 0, 0] as Tone };
    bin.n += 0.4 + strong; t.forEach((v, k) => { bin.sum[k]! += v * (0.4 + strong); }); bins.set(key, bin);
  }
  const best = [...bins.values()].sort((a, b) => b.n - a.n)[0], [r, g, b] = best ? best.sum.map(v => v / best.n) as Tone : [31, 50, 96] as Tone, most = Math.max(r, g, b), span = most - Math.min(r, g, b) || 1;
  const hue = ((most === r ? (g - b) / span + 6 : most === g ? (b - r) / span + 2 : (r - g) / span + 4) % 6) * 60, deep = DEEPS.find(([to]) => hue <= to)![1];
  const [top, topBusy] = part(0, 14), [low] = part(34, 48), [light] = part(0, 48);
  return { top, topBusy, low, light, deep };
}

/** The layout a picture asks for. */
export function suggest(picture: ImageBitmap, title: string): number {
  const { topBusy, light } = study(picture);
  if (light < 0.24) return 3;
  if (topBusy < 0.055 && title.length <= 16) return 1;
  return light < 0.5 ? 2 : 0;
}

interface Set { lines: string[]; size: number; leading: number; height: number }
/** The largest a name can be set in a box, in as many lines as suit it. */
function set(c: OffscreenCanvasRenderingContext2D, text: string, w: number, h: number, most = 3): Set {
  const words = text.toLocaleUpperCase('en').split(/\s+|(?<=-)/), marks = /\p{M}/u.test(text.normalize('NFD')), leading = marks ? 1.12 : 0.94, wide = (s: string): number => c.measureText(s).width;
  const join = (some: string[]): string => some.join(' ').replace(/- /g, '-');
  c.font = '700 100px Jost, sans-serif'; c.letterSpacing = '1.5px';
  let best: Set = { lines: [join(words)], size: 0, leading, height: 0 };
  const split = (from: number, left: number): string[][] => left === 1 ? [[join(words.slice(from))]] : Array.from({ length: words.length - from - left + 1 }, (_, i) => split(from + i + 1, left - 1).map(rest => [join(words.slice(from, from + i + 1)), ...rest])).flat();
  for (let n = 1; n <= Math.min(most, words.length); n++) for (const lines of split(0, n)) {
    const size = Math.min((w / Math.max(...lines.map(wide))) * 100, h / (0.7 + (marks ? 0.25 : 0) + (n - 1) * leading));
    if (size > best.size * 1.04) best = { lines, size, leading, height: size * (0.7 + (marks ? 0.25 : 0) + (n - 1) * leading) };
  }
  return best;
}
/** Sets the name with its foot on `y`; returns nothing but ink. */
function letter(c: OffscreenCanvasRenderingContext2D, name: Set, x: number, y: number, colour: string, align: CanvasTextAlign = 'left', shadow = ''): void {
  c.font = `700 ${name.size}px Jost, sans-serif`; c.letterSpacing = `${name.size * 0.015}px`; c.textAlign = align; c.textBaseline = 'alphabetic';
  name.lines.forEach((line, i) => {
    const foot = y - (name.lines.length - 1 - i) * name.size * name.leading, off = Math.max(name.size * 0.012, 1.5);
    if (shadow) { c.fillStyle = shadow; for (let k = 4; k > 0; k--) c.fillText(line, x + off * k, foot + off * k); }
    c.fillStyle = colour; c.fillText(line, x, foot);
  });
  c.letterSpacing = '0px';
}
function small(c: OffscreenCanvasRenderingContext2D, text: string, x: number, y: number, size: number, colour: string, align: CanvasTextAlign, weight = 600, spacing = 0.02): void {
  c.font = `${weight} ${size}px Jost, sans-serif`; c.letterSpacing = `${size * spacing}px`; c.textAlign = align; c.textBaseline = 'alphabetic'; c.fillStyle = colour; c.fillText(text, x, y); c.letterSpacing = '0px';
}
function cover(c: OffscreenCanvasRenderingContext2D, p: ImageBitmap, { x, y, w, h }: Box, foot = 0.5): void {
  const s = Math.max(w / p.width, h / p.height), sw = w / s, sh = h / s;
  c.drawImage(p, (p.width - sw) / 2, (p.height - sh) * foot, sw, sh, x, y, w, h);
}
function grain(c: OffscreenCanvasRenderingContext2D, w: number, h: number): void {
  const n = 256, tile = new OffscreenCanvas(n, n), t = tile.getContext('2d')!, image = t.createImageData(n, n);
  for (let i = 0; i < n * n; i++) { const v = Math.random() < 0.5 ? 0 : 255; image.data.set([v, v * 0.96, v * 0.85, Math.random() * 13], i * 4); }
  t.putImageData(image, 0, 0); c.fillStyle = c.createPattern(tile, 'repeat')!; c.fillRect(0, 0, w, h);
}

/** Prints at the picture's own proportions of sheet. */
export async function print({ picture, title, under, layout }: Print, w: number, h: number): Promise<OffscreenCanvas> {
  await document.fonts.load('700 100px Jost', title);
  const canvas = new OffscreenCanvas(w, h), c = canvas.getContext('2d')!, short = Math.min(w, h), m = short * 0.05, note = short * 0.0225, inner = w - m * 2, { top, deep } = study(picture);
  c.imageSmoothingQuality = 'high';
  c.fillStyle = PAPER; c.fillRect(0, 0, w, h);
  const line = (y: number, x0: number, x1: number, colour: string): void => { if (under) small(c, under, x0, y, note * 1.25, colour, 'left', 600); small(c, 'PLANETEER', x1, y, note, colour, 'right', 700, 0.22); };

  if (layout === 1) {
    // The name stands in the sky of the picture; the margin says the rest.
    const box = { x: m, y: m, w: inner, h: h - m * 2 - note * 1.9 }, dark = top < 0.52, name = set(c, title, inner * 0.88, box.h * (w > h ? 0.19 : 0.2), 2);
    cover(c, picture, box, 0.5);
    letter(c, name, w / 2, box.y + box.h * 0.065 + name.height, dark ? PAPER : INK, 'center', dark ? INK : '');
    line(h - m * 0.98, m, w - m, INK);
  } else if (layout === 2) {
    // A band of the picture's own deepest colour, under three stripes.
    const name = set(c, title, inner - m * 1.8, h * (w > h ? 0.21 : 0.2), w > h ? 1 : 2), foot = h - m - m * 1.25 - note * 2.1, from = foot - name.height - m * 1.05;
    cover(c, picture, { x: m, y: m, w: inner, h: from - m }, 0.5);
    c.fillStyle = deep; c.fillRect(m, from, inner, h - m - from);
    const s = short * 0.0085; [RED, GOLD, PAPER].forEach((colour, i) => { c.fillStyle = colour; c.fillRect(m, from - s * (3 - i), inner, s + 0.5); });
    letter(c, name, m * 1.9, foot, PAPER);
    line(h - m - m * 0.85, m * 1.95, w - m * 1.9, PAPER);
  } else if (layout === 3) {
    // Seen through a tall round-headed window in a coloured wall.
    c.fillStyle = deep; c.fillRect(m * 0.55, m * 0.55, w - m * 1.1, h - m * 1.1);
    const flat = w > h, name = flat ? set(c, title, w * 0.36, h * 0.5, 4) : set(c, title, inner - m * 2, h * 0.17, 2);
    const box = flat ? { x: w * 0.47, y: m * 1.6, w: w * 0.53 - m * 1.9, h: h - m * 1.6 - m * 0.55 } : { x: m * 1.9, y: m * 1.6, w: w - m * 3.8, h: h - m * 3.4 - name.height - note * 4.4 };
    const r = box.w / 2, arch = (grow: number): Path2D => { const p = new Path2D(); p.moveTo(box.x - grow, box.y + box.h); p.lineTo(box.x - grow, box.y + r); p.arc(box.x + r, box.y + r, r + grow, Math.PI, 0); p.lineTo(box.x + box.w + grow, box.y + box.h); p.closePath(); return p; };
    for (const [grow, colour] of [[3, GOLD], [2, deep], [1, PAPER]] as const) { c.fillStyle = colour; c.fill(arch(grow * short * 0.009)); }
    c.save(); c.clip(arch(0)); cover(c, picture, box, 0.5); c.restore();
    if (flat) {
      letter(c, name, m * 1.9, h / 2 + name.height / 2, PAPER);
      if (under) small(c, under, m * 1.95, h / 2 + name.height / 2 + note * 2.4, note * 1.4, GOLD, 'left');
      small(c, 'PLANETEER', m * 1.95, h - m * 1.8, note, PAPER, 'left', 700, 0.22);
    } else { c.fillStyle = PAPER; c.fillRect(m * 0.55, box.y + box.h, w - m * 1.1, short * 0.009); letter(c, name, w / 2, h - m * 1.75 - note * 2.3, PAPER, 'center'); line(h - m * 1.55, m * 1.9, w - m * 1.9, PAPER); }
  } else {
    // A plain margin of paper, and the name at the foot as wide as it goes.
    const name = set(c, title, inner, h * (w > h ? 0.2 : 0.19), w > h ? 1 : 2), foot = h - m - note * 2.35, from = foot - name.height - m * 0.85;
    cover(c, picture, { x: m, y: m, w: inner, h: from - m }, 0.5);
    letter(c, name, m - name.size * 0.05 * (/^[A-ZÀ-Ý]/.test(name.lines[0]!) ? 1 : 0), foot, INK);
    c.fillStyle = RED; c.fillRect(m, foot + note * 0.75, inner, short * 0.004);
    line(h - m, m, w - m, INK);
  }
  grain(c, w, h);
  return canvas;
}
