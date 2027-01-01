/** The chart of the world, unrolled over the whole screen. */
import type { Game } from '../game.ts';
import { handheld } from '../plane/touch.ts';
import { COLOURS, decodeLook } from '../plane/look.ts';
import { latOf, lonOf, WORLD, xOf, zOf } from '../planet/chart.ts';
import { calm, clamp, h, icon, svg } from './dom.ts';
import { createFind } from './find.ts';
import { Lettering, type Subject, type View } from './lettering.ts';
import { graticule, margin, MARGIN, rule, way } from './margin.ts';
import { stampPlane } from './minimap.ts';
import type { Paper } from './paper.ts';
import { createTicket, type Goal } from './ticket.ts';
import { called, placeAt } from './words.ts';

const MOST = 2 ** 11.4 * 256;

export interface ChartMap { element: HTMLElement; open: boolean; show(from?: Element | null): void; hide(): void; update(dt: number): void; key(e: KeyboardEvent): boolean;
  /** By a controller: the chart moves under a cross in the middle. */
  steer(x: number, y: number, zoom: number, dt: number): void; pick(): void; home(): void; back(): void }

export function createMap(game: Game, paper: Paper, closed: () => void): ChartMap {
  const canvas = h('canvas'), c = canvas.getContext('2d', { alpha: false })!, lettering = new Lettering(game.atlas, game.landmarks);
  const view: View = { x: 0, y: 0, size: 2000, width: 1, height: 1 };
  /** Where the view is gliding to, and the point of the screen that stays. */
  let aim: { x: number; y: number; size: number } | null = null, zoom = 0, anchor: [number, number] = [0, 0], glide = [0, 0], dragged = 0, holding = false, dirty = 2, version = -1, hovered = '', beat = 0, metric = '', goal: Goal | null = null;

  const ticket = createTicket(game, () => { goal = null; dirty = 2; }, target => { api.hide(); void game.travel(target.lat, target.lon, target.altitude ? { altitude: target.altitude } : undefined); });
  const find = createFind(game, subject => { choose(subject); });
  const scale = h('p', { class: 'scale' }, h('i'), h('span'));
  const element = h('section', { class: 'map', hidden: true, 'aria-label': 'Map of the world' }, canvas, svg('<path d="M20 3v10M20 27v10M3 20h10M27 20h10"/><circle cx="20" cy="20" r="10"/>', '0 0 40 40', 'cross'), find.element, ticket.element, scale,
    h('div', { class: 'tools' }, h('button', { type: 'button', title: 'Closer', 'aria-label': 'Closer', onclick: () => nudge(1) }, icon('plus')), h('button', { type: 'button', title: 'Farther', 'aria-label': 'Farther', onclick: () => nudge(-1) }, icon('minus')), h('button', { type: 'button', title: 'Your plane', 'aria-label': 'Your plane', onclick: () => home() }, icon('here'))),
    h('button', { type: 'button', class: 'shut', title: 'Close', 'aria-label': 'Close the map', onclick: () => api.hide() }, icon('close')));

  const least = (): number => Math.max((view.height - MARGIN * 2) / 0.8, view.width * 0.62);
  const hold = (): void => {
    view.size = clamp(view.size, least(), MOST);
    const tall = view.height / view.size, room = MARGIN / view.size;
    view.y = clamp(view.y, 0.1 - room, Math.max(0.905 - tall + room, 0.1 - room));
    if (view.x < 0 || view.x >= 1) { const turn = Math.floor(view.x); view.x -= turn; if (aim) aim.x -= turn; }
  };
  const nudge = (steps: number, at: [number, number] = [view.width / 2, view.height / 2]): void => { aim = null; anchor = at; zoom += steps * 0.8; dirty = 2; };
  /** Glides so that a place stands in the middle at a size. */
  function go(x: number, z: number, size: number): void {
    zoom = 0; glide = [0, 0];
    const s = clamp(size, least(), MOST), cx = view.x + view.width / view.size / 2;
    let u = x / WORLD; u += Math.round(cx - u);
    aim = { x: u, y: z / WORLD, size: s };
    if (calm()) { view.size = s; view.x = u - view.width / s / 2; view.y = z / WORLD - view.height / s / 2; aim = null; hold(); }
    dirty = 2;
  }
  const home = (): void => go(game.flight.x, game.flight.z, 2 ** 6.4 * 256);

  function choose(subject: Subject, move = true): void {
    const { atlas } = game;
    if (subject.kind === 'landmark') { const { landmark: l } = subject; goal = { title: l.name, under: [l.place, called(atlas.country(l.lat, l.lon))].filter(x => x && x !== l.name).join(', '), lat: l.lat, lon: l.lon, landmark: l }; if (move) go(xOf(l.lon), zOf(l.lat), Math.max(view.size, 2 ** 7 * 256)); }
    else if (subject.kind === 'town') { const { town: t } = subject, country = called(atlas.countries.find(k => k.iso === t.iso)); goal = { title: t.name, under: `${t.capital ? 'Capital of ' : ''}${country}`, lat: t.lat, lon: t.lon }; if (move) go(xOf(t.lon), zOf(t.lat), Math.max(view.size, 2 ** 7 * 256)); }
    else if (subject.kind === 'country') { const { country: k } = subject; goal = { title: called(k), under: 'Country', lat: k.lat, lon: k.lon }; if (move) go(xOf(k.lon), zOf(clamp(k.lat, -70, 76)), 2 ** (6.4 - k.rank * -0.1) * 256 * 0.62); }
    else { goal = { title: subject.name, under: subject.sea ? '' : called(atlas.country(subject.lat, subject.lon)), lat: subject.lat, lon: subject.lon }; }
    game.sound.ui('press'); ticket.show(goal); dirty = 2;
  }
  const spot = (px: number, py: number): [number, number] => [((((view.x + px / view.size) % 1) + 1) % 1) * WORLD, (view.y + py / view.size) * WORLD];
  const screen = (x: number, z: number): [number, number] => { let u = (((x / WORLD - view.x) % 1) + 1) % 1 * view.size; if (u > view.width + 40) u -= view.size; return [u, (z / WORLD - view.y) * view.size]; };

  function press(px: number, py: number): void {
    const now = performance.now();
    for (const peer of game.peers.others.values()) {
      const p = peer.sample(now), [x, y] = screen(p.x, p.z);
      if (Math.hypot(px - x, py - y) < 18) { goal = { title: peer.name, under: 'Pilot in the sky', lat: latOf(p.z), lon: lonOf(p.x), altitude: Math.max(p.alt, 130), pilot: peer.id }; game.sound.ui('press'); ticket.show(goal); dirty = 2; return; }
    }
    const name = lettering.pick(view, px, py);
    if (name) return choose(name.subject, false);
    if (goal) { ticket.hide(); goal = null; dirty = 2; return; }
    const [x, z] = spot(px, py), lat = latOf(z), lon = lonOf(x), place = placeAt(game.atlas, game.landmarks, lat, lon, 2);
    goal = { title: place?.title ?? 'Open water', under: place?.under ?? '', lat, lon };
    game.sound.ui('press'); ticket.show(goal); dirty = 2;
  }

  canvas.addEventListener('wheel', e => { e.preventDefault(); aim = null; anchor = [e.offsetX, e.offsetY]; zoom = clamp(zoom - e.deltaY * (e.deltaMode ? 0.05 : 0.0023) * (e.ctrlKey ? 3 : 1), -3, 3); dirty = 2; }, { passive: false });
  /** The fingers on it, where each was last: two of them stretch the chart between them. */
  const fingers = new Map<number, [number, number]>(), SHAKE = handheld ? 9 : 4;
  const stretch = (e: PointerEvent, other: readonly [number, number], was: readonly [number, number]): void => {
    const gap = (x: number, y: number): number => Math.max(Math.hypot(x - other[0], y - other[1]), 24), size = clamp(view.size * gap(e.offsetX, e.offsetY) / gap(...was), least(), MOST), mx = (was[0] + other[0]) / 2, my = (was[1] + other[1]) / 2, nx = (e.offsetX + other[0]) / 2, ny = (e.offsetY + other[1]) / 2;
    view.x += mx / view.size - nx / size; view.y += my / view.size - ny / size; view.size = size; hold(); dragged = 99; dirty = 2;
  };
  canvas.addEventListener('pointerdown', e => { if (e.button) return; fingers.set(e.pointerId, [e.offsetX, e.offsetY]); if (fingers.size > 1) { canvas.setPointerCapture(e.pointerId); glide = [0, 0]; dragged = 99; return; } holding = true; dragged = 0; glide = [0, 0]; aim = null; zoom = 0; canvas.setPointerCapture(e.pointerId); find.close(); });
  canvas.addEventListener('pointermove', e => {
    const was = fingers.get(e.pointerId);
    if (was) {
      const other = [...fingers.values()].find(at => at !== was), dx = e.offsetX - was[0], dy = e.offsetY - was[1];
      fingers.set(e.pointerId, [e.offsetX, e.offsetY]);
      if (other) { stretch(e, other, was); return; }
      if (!holding) return;
      dragged += Math.abs(dx) + Math.abs(dy);
      if (dragged < SHAKE) return;
      canvas.style.cursor = 'grabbing';
      view.x -= dx / view.size; view.y -= dy / view.size; hold();
      const since = Math.max(e.timeStamp - beat, 1); beat = e.timeStamp;
      glide = [glide[0]! * 0.6 + (dx / since) * 400, glide[1]! * 0.6 + (dy / since) * 400];
      dirty = 2;
      return;
    }
    const over = lettering.pick(view, e.offsetX, e.offsetY)?.key ?? '';
    if (over !== hovered) { hovered = over; canvas.style.cursor = over ? 'pointer' : 'grab'; dirty = 2; }
  });
  canvas.addEventListener('pointerup', e => { fingers.delete(e.pointerId); if (!holding || fingers.size) return; holding = false; canvas.style.cursor = 'grab'; if (dragged < SHAKE) press(e.offsetX, e.offsetY); else if (e.timeStamp - beat > 70 || calm()) glide = [0, 0]; });
  for (const lost of ['pointercancel', 'lostpointercapture'] as const) canvas.addEventListener(lost, e => { fingers.delete(e.pointerId); if (fingers.size) return; holding = false; canvas.style.cursor = 'grab'; });
  canvas.addEventListener('dblclick', e => nudge(1.4, [e.offsetX, e.offsetY]));

  function move(dt: number): void {
    if (aim) {
      const cx = view.x + view.width / view.size / 2, cy = view.y + view.height / view.size / 2, k = 1 - Math.exp(-dt * 5.5), rate = Math.log(aim.size / view.size), size = view.size * Math.exp(rate * k);
      const x = cx + (aim.x - cx) * k, y = cy + (aim.y - cy) * k;
      view.size = size; view.x = x - view.width / size / 2; view.y = y - view.height / size / 2;
      if (Math.abs(rate) < 0.002 && Math.hypot(aim.x - x, aim.y - y) * size < 0.4) aim = null;
      dirty = 2;
    } else if (Math.abs(zoom) > 0.002) {
      const part = calm() ? zoom : zoom * (1 - Math.exp(-dt * 13)), size = clamp(view.size * 2 ** part, least(), MOST);
      zoom -= part;
      view.x += anchor[0] / view.size - anchor[0] / size; view.y += anchor[1] / view.size - anchor[1] / size; view.size = size;
      dirty = 2;
    }
    if (!holding && Math.hypot(glide[0]!, glide[1]!) > 4) {
      view.x -= (glide[0]! * dt) / view.size; view.y -= (glide[1]! * dt) / view.size;
      const slow = Math.exp(-dt * 4.2); glide = [glide[0]! * slow, glide[1]! * slow]; dirty = 2;
    }
    hold();
  }

  function draw(dt: number): void {
    const ratio = Math.min(devicePixelRatio, 2.5), w = Math.round(view.width * ratio), t = Math.round(view.height * ratio);
    if (canvas.width !== w || canvas.height !== t) { canvas.width = w; canvas.height = t; }
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = '#7dbabf'; c.fillRect(0, 0, w, t);
    c.imageSmoothingQuality = 'medium';
    paper.draw(c, view.x, view.y, view.size * ratio, w, t);
    paper.settle();
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    graticule(c, view);
    const { flight } = game, me = screen(flight.x, flight.z), units = game.settings.value.units;
    if (goal) way(c, view, [flight.x, flight.z], [xOf(goal.lon), zOf(goal.lat)]);
    if (lettering.draw(c, view, ratio, dt, [[me[0] - 13, me[1] - 13, me[0] + 13, me[1] + 13]], hovered)) dirty = 2;
    const now = performance.now(), told = [[me[0] - 14, me[1] - 14, me[0] + 14, me[1] + 14]];
    for (const peer of game.peers.others.values()) {
      const p = peer.sample(now), [x, y] = screen(p.x, p.z);
      if (x < -50 || y < 0 || x > view.width + 50 || y > view.height) continue;
      if (goal?.pilot === peer.id) { goal.lat = latOf(p.z); goal.lon = lonOf(p.x); }
      stampPlane(c, x, y, -p.yaw, 0.9, COLOURS[decodeLook(peer.look).colours[2]]!.hex, '#1f3260');
      c.font = '600 13.5px Jost, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      const half = c.measureText(peer.name).width / 2 + 6;
      if (told.some(b => b[0]! < x + half && b[2]! > x - half && b[1]! < y + 33 && b[3]! > y + 14)) continue;
      told.push([x - half, y + 14, x + half, y + 33]);
      c.fillStyle = '#1f3260'; c.fillRect(x - half, y + 14, half * 2, 19); c.fillStyle = '#fdf3dc'; c.fillText(peer.name, x, y + 24);
    }
    stampPlane(c, me[0], me[1], -flight.yaw, 1.45, '#d9432a');
    margin(c, view);
    if (goal) ticket.stand(...screen(xOf(goal.lon), zOf(goal.lat)), view.width, view.height, goal.landmark ? 52 : 22);
    const { text, width } = rule(view, units === 'metric');
    if (text + width.toFixed(0) !== metric) { metric = text + width.toFixed(0); (scale.firstElementChild as HTMLElement).style.width = `${width.toFixed(0)}px`; scale.lastElementChild!.textContent = text; }
  }

  let playing: Animation | null = null, origin = '50% 100%';
  /** Spreads from the round chart it was opened with, and goes back into it. */
  const unroll = (away: boolean): Promise<unknown> => {
    playing?.cancel();
    const shut = calm() ? { opacity: 0 } : { clipPath: `circle(0px at ${origin})`, opacity: 1 }, wide = calm() ? { opacity: 1 } : { clipPath: `circle(${Math.hypot(view.width, view.height).toFixed(0)}px at ${origin})`, opacity: 1 };
    playing = element.animate(away ? [wide, shut] : [shut, wide], { duration: calm() ? 150 : away ? 380 : 620, easing: away ? 'cubic-bezier(.5, .1, .7, .6)' : 'cubic-bezier(.3, .3, .2, 1)', fill: 'both' });
    return playing.finished.catch(() => 'cut');
  };
  const drop = (): void => { ticket.hide(); goal = null; dirty = 2; };
  const api: ChartMap = {
    element, open: false, home,
    steer(x, y, closer, dt) {
      if (closer) { aim = null; anchor = [view.width / 2, view.height / 2]; zoom = clamp(zoom + closer * 2.6 * dt, -3, 3); dirty = 2; }
      if (!x && !y) return;
      // What was picked is left behind, and the next press is for what is under the cross now.
      if (element.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
      aim = null; glide = [0, 0]; dirty = 2;
      view.x += (clamp(x, -1, 1) * 900 * dt) / view.size; view.y += (clamp(y, -1, 1) * 900 * dt) / view.size; hold();
      hovered = lettering.pick(view, view.width / 2, view.height / 2)?.key ?? '';
    },
    pick() {
      const at = document.activeElement;
      if (goal && at instanceof HTMLButtonElement && ticket.element.contains(at)) at.click(); else { goal = null; press(view.width / 2, view.height / 2); }
    },
    back() { if (goal) drop(); else api.hide(); },
    show(from) {
      if (api.open) return;
      api.open = true; element.hidden = false;
      view.width = element.clientWidth; view.height = element.clientHeight;
      const box = from?.getBoundingClientRect();
      origin = box ? `${(box.left + box.width / 2).toFixed(0)}px ${(box.top + box.height / 2).toFixed(0)}px` : '50% 50%';
      view.size = Math.max(2 ** 5.6 * 256, least()); view.x = game.flight.x / WORLD - view.width / view.size / 2; view.y = game.flight.z / WORLD - view.height / view.size / 2; hold();
      aim = null; zoom = 0; glide = [0, 0]; dirty = 2; version = -1;
      game.sound.ui('open');
      void unroll(false).then(end => { if (end !== 'cut') { playing?.cancel(); playing = null; } });
    },
    hide() {
      if (!api.open) return;
      api.open = false; find.close(); ticket.hide(); goal = null;
      game.sound.ui('close');
      void unroll(true).then(end => { if (end !== 'cut' && !api.open) { element.hidden = true; playing?.cancel(); playing = null; } });
      closed();
    },
    update(dt) {
      if (element.hidden) return;
      const { clientWidth: w, clientHeight: t } = element;
      if (w !== view.width || t !== view.height) { view.width = w; view.height = t; dirty = 2; }
      move(Math.min(dt, 0.05));
      if (paper.version !== version || paper.wet) { version = paper.version; dirty = 2; }
      if (game.peers.others.size && (beat2 += dt) > 0.05) { beat2 = 0; dirty = Math.max(dirty, 1); }
      // The plane flies on under the open map: its stamp follows it by the half pixel.
      const { x, z } = game.flight;
      if (Math.hypot(x - stamped[0], z - stamped[1]) * view.size > WORLD / 2) { stamped = [x, z]; dirty = Math.max(dirty, 1); }
      if (dirty > 0) { dirty--; draw(dt); }
    },
    key(e) {
      if (e.target instanceof HTMLInputElement) return false;
      const step = 160 / view.size, way: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }, by = way[e.key];
      if (by) { const base = aim ?? { x: view.x + view.width / view.size / 2, y: view.y + view.height / view.size / 2, size: view.size }; aim = { x: base.x + by[0], y: clamp(base.y + by[1], 0.12, 0.88), size: base.size }; dirty = 2; return true; }
      if (e.key === '+' || e.key === '=') { nudge(1); return true; }
      if (e.key === '-') { nudge(-1); return true; }
      if (e.key === 'Escape' && goal) { drop(); return true; }
      if (/^[\p{L}/]$/u.test(e.key) && !e.ctrlKey && !e.metaKey && e.key === '/') { find.input.focus(); return true; }
      return false;
    },
  };
  let beat2 = 0, stamped: [number, number] = [0, 0];
  return api;
}
