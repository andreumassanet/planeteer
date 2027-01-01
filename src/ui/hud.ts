/** What is on the screen while flying: the dials, the round chart, and the names of places as they come. */
import type { Game } from '../game.ts';
import { handheld } from '../device.ts';
import type { Action } from '../plane/controls.ts';
import { latOf, lonOf } from '../planet/chart.ts';
import { clamp, h, svg } from './dom.ts';
import { createMinimap } from './minimap.ts';
import type { Paper } from './paper.ts';
import { button, type Part } from './buttons.ts';
import { cap } from './widgets.ts';
import { distance, grouped, heightOf, heightUnit, KM_A_UNIT, placeAt, speedOf, speedUnit, type Place } from './words.ts';

const FLOWN = 'planeteer-flown', HELD = 5200, APART = 9000, AGAIN = 240000;
/** Seconds in the air, over the first flights, between which each thing is told; in between the screen is left alone. */
const COURSE = [[0, 12, 'air'], [24, 32, 'more'], [46, 53, 'land'], [68, 75, 'company']] as const, TAUGHT = COURSE[3][1];

/** A paper dial: a scale of `steps`, a hand, a figure under it. */
function dial(name: string, steps: number, extra = ''): { element: HTMLElement; hand(turn: number): void; figure(text: string, unit: string): void; arc(share: number): void } {
  const from = -130, sweep = 260;
  const ticks = Array.from({ length: steps * 2 + 1 }, (_, i) => `<path transform="rotate(${from + (sweep * i) / steps / 2} 60 60)" d="M60 ${i % 2 ? 13 : 12}v${i % 2 ? 4 : 8}" stroke="var(--ink)" stroke-width="${i % 2 ? 1.200 : 2.200}"/>`).join('');
  const face = svg(`<circle cx="60" cy="60" r="58" fill="var(--paper-lit)"/><circle cx="60" cy="60" r="57" fill="none" stroke="var(--ink)" stroke-width="2"/>${extra}${ticks}<g class="hand"><path d="M57.500 66L59 20h2l1.500 46z" fill="var(--red)"/></g><circle cx="60" cy="60" r="5" fill="var(--ink)"/>`, '0 0 120 120');
  const hand = face.querySelector<SVGGElement>('.hand')!, arc = face.querySelector<SVGPathElement>('.arc'), figure = h('strong'), unit = h('span');
  let was = NaN, said = '', open = NaN;
  return {
    element: h('div', { class: 'dial', role: 'img', 'aria-label': name }, face, h('p', {}, figure, unit)),
    hand(turn) { const t = from + sweep * clamp(turn, 0, 1.02); if (Math.abs(t - was) > 0.15 || Number.isNaN(was)) { was = t; hand.setAttribute('transform', `rotate(${t.toFixed(1)} 60 60)`); } },
    figure(text, u) { if (said !== text + u) { said = text + u; figure.textContent = text; unit.textContent = u; } },
    arc(share) { if (arc && (Math.abs(share - open) > 0.004 || Number.isNaN(open))) { open = share; arc.style.strokeDashoffset = String(100 - share * 100); } },
  };
}

export function createHud(game: Game, paper: Paper, openMap: () => void): { element: HTMLElement; /** `shown` is false while something covers it; in the hangar the round chart is got ready. */
  update(dt: number, shown: boolean): void; hidden: boolean; /** The slip of paper at the foot, and a word on it. */ slip: HTMLElement; say(what: 'hidden' | 'home', ms: number): void; /** The lesson again, for the keys or for the controller. */ relearn(): void } {
  // The throttle is the red band round the speed.
  const r = 52.5, start = ((-130 - 90) * Math.PI) / 180, end = ((130 - 90) * Math.PI) / 180, p = (a: number): string => `${(60 + r * Math.cos(a)).toFixed(2)} ${(60 + r * Math.sin(a)).toFixed(2)}`;
  const track = `d="M${p(start)}A${r} ${r} 0 1 1 ${p(end)}" fill="none" pathLength="100"`;
  const speed = dial('Speed and throttle', 8, `<path ${track} stroke="var(--paper-shade)" stroke-width="5"/><path class="arc" ${track} stroke="var(--red)" stroke-width="5" stroke-dasharray="100 200"/>`), height = dial('Altitude', 10);
  const minimap = createMinimap(game, paper, openMap), dials = h('div', { class: 'dials' }, speed.element, height.element);
  const title = h('div', { class: 'title', 'aria-live': 'polite' }), names = h('div', { class: 'names' }), keys = h('div', { class: 'hint' });
  const element = h('div', { class: 'hud' }, names, title, minimap.element, dials);
  const tags = new Map<number, { element: HTMLElement; far: HTMLElement; text: string }>();
  let land = '', since = 1, tick = 1, waiting: Place | null = null, stood = 0, shownAt = -1e9, current = '', leave = 0;
  let flown = 0;
  try { flown = Number(localStorage.getItem(FLOWN)) || 0; } catch { /* Storage is closed: every flight is a first one. */ }
  const seen = new Map<string, number>();

  /** Paper caps for the keys an action has, and what they do. */
  const pair = (text: string, ...actions: Action[]): HTMLElement => h('span', {}, ...actions.map(a => cap(game.settings.value.keys[a][0])), text);
  /** What the mouse does has no cap. */
  const hand = (what: string, text: string): HTMLElement => h('span', {}, h('b', {}, what), text);
  const { pad } = game.controls, press = (text: string, ...parts: Part[]): HTMLElement => h('span', {}, parts.map(part => button(pad, part)), text);
  /** The same with a controller in the hand, where it is another thing to do. */
  const PADDED: Partial<Record<keyof typeof LESSONS, () => HTMLElement[]>> = {
    off: () => [press('hold it to take off', 'rightTrigger')],
    air: () => [press('speed', 'rightTrigger', 'leftTrigger'), press('turn and nose', 'steer'), press('roll', 'leftBumper', 'rightBumper'), press('boost', 'south')],
    company: () => [press('held, shows who is in the sky', 'left')],
    more: () => [press('looks round', 'look'), press('near and far', 'upDown'), press('cockpit', 'north'), press('photo', 'west'), press('map', 'back'), press('hide all this', 'right')],
    land: () => [press('low over any water, let the engine go and it lands itself', 'leftTrigger')],
    beach: () => [press('hold it to back off the shore', 'leftTrigger')],
    hidden: () => [press('brings everything back', 'right')],
  };
  /** And with nothing but two thumbs. */
  const TOUCHED: typeof PADDED = {
    off: () => [hand('Lever', 'push it up to take off')],
    air: () => [hand('Left thumb', 'steers'), hand('Lever', 'speed, and boost at the top')],
    company: () => [hand('Menu', 'who is in the sky, and the chat')],
    more: () => [hand('Drag the sky', 'looks round'), hand('Pinch', 'near and far'), hand('Menu', 'map, photo and cockpit')],
    land: () => [hand('Lever', 'down, low over water, and it lands itself')],
    beach: () => [hand('Lever', 'held right down, backs off the shore')],
  };
  const words = (of: keyof typeof LESSONS): HTMLElement[] => (pad.inUse && PADDED[of] || handheld && TOUCHED[of] || LESSONS[of])();
  const LESSONS = {
    off: () => [pair('hold it to take off', 'faster')],
    air: () => [pair('speed', 'faster', 'slower'), pair('turn', 'left', 'right'), pair('nose', 'noseDown', 'noseUp'), pair('roll', 'rollLeft', 'rollRight'), pair('boost', 'boost')],
    company: () => [pair('talks to everybody', 'chat'), pair('shows who is in the sky', 'pilots')],
    more: () => [hand('Mouse', 'looks round'), hand('Wheel', 'near and far'), pair('cockpit', 'view'), pair('hide all this', 'hide')],
    land: () => [pair('low over any water, let the engine go and it lands itself', 'slower')],
    beach: () => [pair('hold it to back off the shore', 'slower')],
    hidden: () => [pair('brings everything back', 'hide')],
    home: () => [pair('hold it to go back to the hangar', 'home')],
  };
  let moving = 0, stuck = 0, lesson: keyof typeof LESSONS | null = null, said: keyof typeof LESSONS | null = null, until = 0;
  /** What the first flight needs, and only while it needs it. */
  function teach(now: number, on: boolean): void {
    const { afloat, throttle, speed: pace } = game.flight;
    if (!afloat || throttle > 0.05) moving = now;
    if (!on || !afloat || throttle < 0.2 || Math.abs(pace) > 4) stuck = now;
    const next = now < until ? said : on && !covered() && now - stuck > 2500 ? 'beach' : !on || flown >= TAUGHT || covered() ? null : afloat ? (flown < 1 || now - moving > 8000 ? 'off' : null) : COURSE.find(([from, to]) => flown >= from && flown < to)?.[2] ?? null;
    if (next === lesson) return;
    lesson = next;
    if (next) keys.replaceChildren(h('p', { class: 'keyline' }, words(next)));
    keys.classList.toggle('shown', next !== null);
  }
  const covered = (): boolean => document.querySelector('.curtain:not([hidden])') !== null;

  function announce(place: Place, now: number): void {
    seen.set(place.key, now); shownAt = now; if (place.region) seen.set(`r${place.region}`, now); if (place.country) { seen.set(`c${place.country}`, now); land = place.country; } current = place.key;
    title.replaceChildren(h('strong', { class: place.title.length > 16 ? 'long' : '' }, place.title), ...(place.under ? [h('span', {}, place.under)] : []));
    title.classList.remove('gone'); void title.offsetWidth; title.classList.add('shown');
    clearTimeout(leave);
    leave = window.setTimeout(() => title.classList.add('gone'), HELD);
  }
  /** A place is named once one is really there, and not again for a while. */
  function look(now: number): void {
    if (covered()) return;
    let place = placeAt(game.atlas, game.landmarks, latOf(game.flight.z), lonOf(game.flight.x));
    // Over a frontier inside one range or plain it is the country that is new.
    if (place?.kind === 'region' && land && place.country !== land) place = { ...place, key: `c${place.country}`, title: place.country, under: place.title };
    if (!place) { waiting = null; return; }
    if (waiting?.key !== place.key) { waiting = place; stood = now; return; }
    const pause = place.kind === 'landmark' ? 2500 : APART;
    if (place.key === current || now - stood < 900 || now - shownAt < HELD + pause - 4000 || now - (seen.get(place.key) ?? -1e9) < AGAIN) return;
    announce(place, now);
  }

  function pilots(): void {
    const list = game.settings.value.names ? game.labels() : [], here = new Set<number>();
    for (const { id, name, x, y, distance: far } of list) {
      // A name cut by the edge of the screen says nothing.
      if (x < 0.04 || x > 0.96 || y < 0.07 || y > 0.98) continue;
      here.add(id);
      let tag = tags.get(id);
      if (!tag) { const away = h('small'); tag = { element: h('div', { class: 'pilot' }, h('b', {}, name), away), far: away, text: '' }; tags.set(id, tag); names.append(tag.element); }
      const text = distance(far * KM_A_UNIT, game.settings.value.units);
      if (tag.text !== name + text) { tag.text = name + text; tag.element.firstElementChild!.textContent = name; tag.far.textContent = text; }
      tag.element.style.transform = `translate(${(x * innerWidth).toFixed(1)}px, ${(y * innerHeight).toFixed(1)}px) translate(-50%, -100%)`;
    }
    for (const [id, tag] of tags) if (!here.has(id)) { tag.element.remove(); tags.delete(id); }
  }

  return {
    element, slip: keys, hidden: false,
    relearn() { if (lesson) keys.replaceChildren(h('p', { class: 'keyline' }, words(lesson))); },
    say(what, ms) { said = what; until = performance.now() + ms; },
    update(dt, shown) {
      dials.classList.toggle('away', game.inside);
      const on = shown && !this.hidden, now = performance.now();
      teach(now, on);
      element.classList.toggle('away', !on);
      if (!on) { if (game.scene === 'hangar' || game.scene === 'leaving') minimap.update(dt); return; }
      const { flight, settings: { value: { units } } } = game;
      minimap.update(dt);
      pilots();
      speed.hand(speedOf(flight.speed, 'metric') / 800);
      height.hand(Math.sqrt(heightOf(flight.y, 'metric') / 25000));
      speed.arc(clamp(flight.throttle, 0, 1));
      if ((tick += dt) > 0.12) {
        tick = 0;
        speed.figure(String(Math.round(speedOf(flight.speed, units))), speedUnit(units));
        const up = heightOf(flight.y, units), step = up > 1000 ? 10 : up > 100 ? 5 : 1;
        height.figure(grouped(flight.afloat ? 0 : Math.round(up / step) * step), heightUnit(units));
      }
      if ((since += dt) < 0.4) return;
      look(now);
      if (flown < TAUGHT && !flight.afloat && !covered()) { flown += since; try { localStorage.setItem(FLOWN, flown.toFixed(0)); } catch { /* A private window shows it again. */ } }
      since = 0;
    },
  };
}
