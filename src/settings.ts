/** What the pilot has chosen, kept in the browser. */
import { type Action, defaultKeys, type Keys } from './plane/controls.ts';
import { handheld } from './plane/touch.ts';

export interface Settings {
  name: string;
  /** The plane's wire code. */
  look: string;
  keys: Keys;
  /** Pushing the stick up raises the nose: on glass that is what a thumb expects. */
  invert: boolean;
  /** How far the eye turns with the mouse, 0.3 to 2.5, and whether up is down. */
  mouse: number;
  flip: boolean;
  volumes: { master: number; engine: number; world: number; music: number };
  units: 'metric' | 'imperial';
  /** The hour, moving or held where it is most liked. */
  time: 'moving' | 'dawn' | 'midday' | 'evening' | 'night';
  /** Lines of paint on the screen: fewer is faster. */
  detail: 'auto' | 'low' | 'high';
  minimap: boolean;
  names: boolean;
  /** What the others say, and the line to answer. */
  chat: boolean;
}

const KEY = 'planeteer';
const ADJECTIVES = ['Amber', 'Brave', 'Cobalt', 'Drifting', 'Early', 'Gentle', 'Golden', 'Happy', 'Indigo', 'Lucky', 'Mellow', 'Northern', 'Quiet', 'Scarlet', 'Silver', 'Sunny', 'Velvet', 'Wandering'];
const BIRDS = ['Albatross', 'Avocet', 'Curlew', 'Egret', 'Finch', 'Gannet', 'Heron', 'Kestrel', 'Lark', 'Osprey', 'Pelican', 'Petrel', 'Plover', 'Puffin', 'Robin', 'Swallow', 'Swift', 'Tern'];
const pick = <T>(list: T[]): T => list[Math.floor(Math.random() * list.length)]!;

const fresh = (look: string): Settings => ({
  name: `${pick(ADJECTIVES)} ${pick(BIRDS)}`, look, keys: defaultKeys(), invert: handheld, mouse: 1, flip: false,
  volumes: { master: 0.8, engine: 0.6, world: 0.7, music: 0.6 }, units: 'metric', time: 'moving', detail: 'auto', minimap: true, names: true, chat: true,
});

const CHOICES = { units: ['metric', 'imperial'], time: ['moving', 'dawn', 'midday', 'evening', 'night'], detail: ['auto', 'low', 'high'] } as const;

/** Anything missing or of another kind falls back to what is new. */
function merged<T extends object>(base: T, kept: unknown): T {
  if (!kept || typeof kept !== 'object') return base;
  const out = { ...base } as Record<string, unknown>;
  for (const [k, v] of Object.entries(base)) {
    const old = (kept as Record<string, unknown>)[k];
    if (Array.isArray(v)) { if (Array.isArray(old) && old.every(x => typeof x === 'string')) out[k] = old; }
    else if (v && typeof v === 'object') out[k] = merged(v, old);
    else if (typeof old === typeof v && !(typeof old === 'number' && !Number.isFinite(old))) out[k] = old;
  }
  return out as T;
}

export class Store {
  readonly value: Settings;
  private readonly listeners = new Set<(s: Settings) => void>();
  constructor(look: string) {
    let kept: unknown;
    try { kept = JSON.parse(localStorage.getItem(KEY) ?? 'null'); } catch { kept = null; }
    const first = fresh(look);
    this.value = merged(first, kept);
    // A key that is new here does not take one the pilot has given to something else.
    const own = (kept as { keys?: Partial<Keys> } | null)?.keys ?? {}, taken = new Set(Object.values(own).flat());
    for (const action of Object.keys(first.keys) as Action[]) if (!own[action]) this.value.keys[action] = first.keys[action].filter(code => !taken.has(code));
    for (const key of ['units', 'time', 'detail'] as const) if (!(CHOICES[key] as readonly string[]).includes(this.value[key])) Object.assign(this.value, { [key]: first[key] });
    this.value.mouse = Math.min(Math.max(this.value.mouse, 0.3), 2.5);
    this.save();
  }
  change(patch: Partial<Settings>): void {
    Object.assign(this.value, patch);
    this.save();
    for (const listener of this.listeners) listener(this.value);
  }
  on(listener: (s: Settings) => void): void { this.listeners.add(listener); listener(this.value); }
  private save(): void { try { localStorage.setItem(KEY, JSON.stringify(this.value)); } catch { /* A private window keeps nothing. */ } }
}
