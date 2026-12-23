/** The round chart at the bottom left: north up, the plane turning in the middle. */
import type { Game } from '../game.ts';
import { decodeLook, COLOURS } from '../plane/look.ts';
import { latOf, lonOf, scaleAt, WORLD, xOf, zOf } from '../planet/chart.ts';
import { clamp, h, svg } from './dom.ts';
import type { Paper } from './paper.ts';

const SIZE = 184, KM_ROUND = 40075;
/** The plane from above, its nose to the north. */
export const PLANE = new Path2D('M0-11c1.300 0 2 1.600 2 3.200v3.600L11.500-.700c.600.200.800.600.800 1.200v2L2-.200 1.500 6l3.700 2.100v2L0 9l-5.200 1.100v-2L-1.500 6-2-.200l-10.300 2.700v-2c0-.600.200-1 .800-1.200L-2-4.200v-3.600c0-1.600.700-3.200 2-3.200z');
export function stampPlane(c: CanvasRenderingContext2D, x: number, y: number, turn: number, size: number, fill: string, edge = '#fdf3dc'): void {
  c.save(); c.translate(x, y); c.rotate(turn); c.scale(size, size);
  c.lineWidth = 4 / size; c.lineJoin = 'round'; c.strokeStyle = edge; c.stroke(PLANE); c.fillStyle = fill; c.fill(PLANE);
  c.restore();
}

export interface Minimap { element: HTMLElement; update(dt: number): void }

export function createMinimap(game: Game, paper: Paper, open: () => void): Minimap {
  const canvas = h('canvas'), context = canvas.getContext('2d')!;
  const ticks = Array.from({ length: 72 }, (_, i) => `<path transform="rotate(${i * 5} 110 110)" d="M110 ${i % 2 ? 11.500 : 9}v${i % 2 ? 3 : 5.500}" stroke="var(--ink)" stroke-width="${i % 6 ? 1 : 1.800}"/>`).join('');
  const bezel = svg(`<path fill="var(--paper-lit)" fill-rule="evenodd" d="M110 2a108 108 0 1 1 0 216 108 108 0 0 1 0-216zm0 17a91 91 0 1 0 0 182 91 91 0 0 0 0-182z"/><circle cx="110" cy="110" r="107" fill="none" stroke="var(--ink)" stroke-width="2"/><circle cx="110" cy="110" r="91" fill="none" stroke="var(--ink)" stroke-width="2"/>${ticks}`
    + ['N', 'E', 'S', 'W'].map((letter, i) => { const x = 110 + [0, 99, 0, -99][i]!, y = 110 + [-99, 0, 99, 0][i]!; return `<circle cx="${x}" cy="${y}" r="9.500" fill="var(--paper-lit)"/><text x="${x}" y="${y + 5}" text-anchor="middle" font-size="14" font-weight="700" fill="${i ? 'var(--ink)' : 'var(--red)'}">${letter}</text>`; }).join('')
    + '<path class="lubber" d="M110 20l-6.500-12h13z" fill="var(--red)" stroke="var(--paper-lit)" stroke-width="1.500"/>', '0 0 220 220', 'bezel');
  const lubber = bezel.querySelector<SVGPathElement>('.lubber')!, chart = h('div', { class: 'glassless' }, canvas);
  const element = h('button', { class: 'round', type: 'button', 'aria-label': 'Open the map', title: 'Map', onclick: open }, chart, bezel);
  let since = 1, wide = 150, turned = NaN;

  return {
    element,
    update(dt) {
      const { flight } = game, heading = -flight.yaw, degrees = (heading * 180) / Math.PI;
      if (Math.abs(degrees - turned) > 0.3 || Number.isNaN(turned)) { turned = degrees; lubber.setAttribute('transform', `rotate(${degrees.toFixed(1)} 110 110)`); }
      const { minimap } = game.settings.value;
      if (chart.hidden === minimap) chart.hidden = !minimap;
      if ((since += dt) < (paper.wet ? 0.03 : 0.07) || !minimap) return;
      since = 0;
      const ratio = Math.min(devicePixelRatio * Number(getComputedStyle(element).zoom || 1), 3), side = Math.round(SIZE * ratio);
      if (canvas.width !== side) canvas.width = canvas.height = side;
      // Some 150 km to the rim, and more from higher up.
      wide += (150 + clamp(flight.y / 3300, 0, 1) * 330 - wide) * 0.06;
      const size = (side / 2 / wide) * KM_ROUND * scaleAt(flight.z), cx = flight.x / WORLD, cy = flight.z / WORLD, c = context;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.fillStyle = '#7dbabf'; c.fillRect(0, 0, side, side);
      paper.draw(c, cx - side / size / 2, cy - side / size / 2, size, side, side, 7);
      paper.settle();
      const at = (x: number, z: number): [number, number] => { let u = x / WORLD - cx; if (u > 0.5) u--; else if (u < -0.5) u++; return [side / 2 + u * size, side / 2 + (z / WORLD - cy) * size]; };
      const inside = (x: number, y: number, room: number): boolean => Math.hypot(x - side / 2, y - side / 2) < side / 2 - room;
      const lat = latOf(flight.z), lon = lonOf(flight.x), taken: [number, number, number, number][] = [];
      c.font = `600 ${11.5 * ratio}px Jost, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round';
      /** Over its mark, or under it if there is no room. */
      const write = (text: string, x: number, mark: number, off: number, colour: string): void => {
        const w = c.measureText(text).width / 2 + 3, free = (y: number): boolean => inside(x - w, y, 2) && inside(x + w, y, 2) && !taken.some(t => t[0] < x + w && t[2] > x - w && t[1] < y + 3 * ratio && t[3] > y - 11 * ratio);
        const y = [mark - off, mark + off + 9 * ratio, mark - off - 13 * ratio, mark + off + 22 * ratio].find(free);
        if (y === undefined) return;
        const box: [number, number, number, number] = [x - w, y - 11 * ratio, x + w, y + 3 * ratio];
        taken.push(box);
        c.lineWidth = 3 * ratio; c.strokeStyle = '#fdf3dcd9'; c.strokeText(text, x, y); c.fillStyle = colour; c.fillText(text, x, y);
      };
      taken.push([side / 2 - 12 * ratio, side / 2 - 12 * ratio, side / 2 + 12 * ratio, side / 2 + 12 * ratio]);
      for (const l of game.landmarks) {
        if (Math.abs(l.lat - lat) > 6) continue;
        const [x, y] = at(xOf(l.lon), zOf(l.lat));
        if (!inside(x, y, 8 * ratio)) continue;
        c.save(); c.translate(x, y); c.rotate(Math.PI / 4); c.fillStyle = '#fdf3dc'; c.fillRect(-5 * ratio, -5 * ratio, 10 * ratio, 10 * ratio); c.fillStyle = '#d9432a'; c.fillRect(-3.300 * ratio, -3.300 * ratio, 6.600 * ratio, 6.600 * ratio); c.restore();
        write(l.name, x, y, 8 * ratio, '#b5311d');
      }
      const towns = game.atlas.around(lat, lon).filter(t => t.thousands > 120).sort((a, b) => b.thousands - a.thousands).slice(0, 9);
      const stood: [number, number][] = [];
      for (const t of towns) {
        const [x, y] = at(xOf(t.lon), zOf(t.lat));
        // A suburb stands aside for its city.
        if (!inside(x, y, 6 * ratio) || stood.some(s => Math.hypot(s[0] - x, s[1] - y) < 20 * ratio)) continue;
        stood.push([x, y]);
        c.beginPath(); c.arc(x, y, 2.600 * ratio, 0, 7); c.fillStyle = '#fdf3dc'; c.fill(); c.lineWidth = 1.600 * ratio; c.strokeStyle = '#1f3260'; c.stroke();
        write(t.name, x, y, 6 * ratio, '#1f3260');
      }
      const now = performance.now();
      for (const peer of game.peers.others.values()) {
        const p = peer.sample(now), [x, y] = at(p.x, p.z);
        if (inside(x, y, 6 * ratio)) stampPlane(c, x, y, -p.yaw, 0.62 * ratio, COLOURS[decodeLook(peer.look).colours[2]]!.hex, '#1f3260');
      }
      stampPlane(c, side / 2, side / 2, heading, 1.05 * ratio, '#d9432a');
    },
  };
}
