/** Figures, keys and places as they are printed. */
import type { Landmark } from '../landmarks/landmark.ts';
import type { Atlas, Country, Town } from '../planet/atlas.ts';
import { kilometres, latOf, lonOf, METRES, metresOf } from '../planet/chart.ts';
import type { Settings } from '../settings.ts';

export type Units = Settings['units'];
/** Metres a drawn unit is on the ground, in thousands. */
export const KM_A_UNIT = METRES / 1000;
/** What the dial says for a speed in units a second: an old seaplane's figures, not the chart's. */
const KMH = 3;

export const grouped = (n: number): string => Math.round(n).toString().replace(/\B(?=(\d{3})+$)/g, '\u2009');
export const speedOf = (units: number, u: Units): number => Math.max(units, 0) * KMH * (u === 'metric' ? 1 : 0.6214);
export const speedUnit = (u: Units): string => u === 'metric' ? 'km/h' : 'mph';
export const heightOf = (y: number, u: Units): number => Math.max(metresOf(y), 0) * (u === 'metric' ? 1 : 3.2808);
export const heightUnit = (u: Units): string => u === 'metric' ? 'm' : 'ft';
export function distance(km: number, u: Units): string {
  const n = u === 'metric' ? km : km * 0.6214;
  return `${n < 10 ? n.toFixed(1) : grouped(n)} ${u === 'metric' ? 'km' : 'mi'}`;
}
export const degrees = (lat: number, lon: number): string =>
  `${Math.abs(lat).toFixed(1)}° ${lat < 0 ? 'S' : 'N'}, ${Math.abs(lon).toFixed(1)}° ${lon < 0 ? 'W' : 'E'}`;

const NAMED: Record<string, string> = { Escape: 'Esc',
  ShiftLeft: 'Shift', ShiftRight: 'Right Shift', ControlLeft: 'Ctrl', ControlRight: 'Right Ctrl', AltLeft: 'Alt', AltRight: 'Alt Gr', Space: 'Space', Enter: 'Enter', Tab: 'Tab',
  Backspace: 'Back', CapsLock: 'Caps', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', NumpadAdd: 'Num +', NumpadSubtract: 'Num −', NumpadEnter: 'Num Enter',
  Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Semicolon: ';', Quote: '\'', Comma: ',', Period: '.', Slash: '/', Backslash: '\\', Backquote: '`', IntlBackslash: '<',
};
/** The letters this keyboard has printed on it, where the browser tells. */
const printed = new Map<string, string>();
type Keyboard = { getLayoutMap(): Promise<Iterable<[string, string]>> };
const readers = new Set<() => void>();
void (navigator as Navigator & { keyboard?: Keyboard }).keyboard?.getLayoutMap?.().then(map => { for (const [code, key] of map) if (key.trim()) printed.set(code, key.toLocaleUpperCase()); for (const read of readers) read(); }).catch(() => undefined);
/** Runs when the keyboard has told what is printed on it. */
export const onPrinted = (read: () => void): void => { readers.add(read); };
export function keyName(code: string | undefined): string {
  if (!code) return '';
  return NAMED[code] && !printed.has(code) ? NAMED[code] : printed.get(code) ?? code.replace(/^Key|^Digit/, '').replace(/^Numpad/, 'Num ');
}

/** Letters without their marks, for looking things up. */
const PLAIN: Record<string, string> = { đ: 'd', ð: 'd', ł: 'l', ø: 'o', ı: 'i', ß: 'ss', æ: 'ae', œ: 'oe', þ: 'th', ħ: 'h', ə: 'a', '’': '\'', '‘': '\'', ʻ: '\'', '-': ' ' };
export const plain = (text: string): string => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[đðłøıßæœþħə’‘ʻ-]/g, c => PLAIN[c]!).replace(/'/g, '');

/** Countries as people call them, where the survey is more formal. */
const CALLED: Record<string, string> = {
  'Russian Federation': 'Russia', 'Democratic Republic of the Congo': 'DR Congo', 'Republic of the Congo': 'Congo', 'Dem. Rep. Korea': 'North Korea', 'Republic of Korea': 'South Korea', 'Lao PDR': 'Laos',
  'Kingdom of eSwatini': 'Eswatini', 'Falkland Islands / Malvinas': 'Falkland Islands', 'Brunei Darussalam': 'Brunei', 'Republic of Cabo Verde': 'Cabo Verde', 'Faeroe Islands': 'Faroe Islands', 'The Gambia': 'Gambia',
  'Côte d\'Ivoire': 'Ivory Coast', 'Federated States of Micronesia': 'Micronesia', 'São Tomé and Principe': 'São Tomé and Príncipe', 'United States Virgin Islands': 'US Virgin Islands', Macao: 'Macau', 'Czech Republic': 'Czechia',
};
/** Slips of land that are a matter for lawyers; nobody flies to them by name. */
const SLIPS = /Cosmodrome|Buffer Zone|Siachen|Bir Tawil|Ice Field|Dhekelia|Akrotiri|Naval Base|Brazilian Island|Scarborough|Serranilla|Spratly|Ashmore|Heard I|Minor Outlying|Clipperton|Indian Ocean Territor/;
export const called = (country: Country | null | undefined): string => !country || SLIPS.test(country.name) ? '' : CALLED[country.name] ?? country.name;

export interface Place { key: string; title: string; under: string; /** Whose it is. */ country: string; /** The region it is in, if that has a name. */ region: string; kind: 'landmark' | 'town' | 'country' | 'region' | 'sea' }

/** How far off a town counts as being there, by its size. */
const reach = (town: Town): number => 2.5 + Math.sqrt(town.thousands) * 0.22;

/** Regions too large to say where a town is. */
const WIDE = /Plain|Mountains|Range|Basin|Plateau|Desert|Upland|Peninsula|Highland|Hills|Steppe|Shield|Lowland|Valley|Alps|Massif|Sea|Ocean|Bay|Gulf|Strait|Channel/;

/** What to call where one is: a landmark or a town if it is under the wing, else the region or the sea. */
export function placeAt(atlas: Atlas, landmarks: readonly Landmark[], lat: number, lon: number, close = 1): Place | null {
  const country = called(atlas.country(lat, lon)), region = atlas.region(lat, lon) ?? '', whose = { country, region };
  let best: Landmark | null = null, least = 7 * close;
  for (const l of landmarks) if (Math.abs(l.lat - lat) < 1) { const d = kilometres(lat, lon, l.lat, l.lon); if (d < least) { least = d; best = l; } }
  // The grid of countries is coarse: a landmark and a town know better whose they are.
  if (best) { const own = called(atlas.country(best.lat, best.lon)) || country; return { country: own, region, key: `l${best.name}`, title: best.name, under: [...new Set([best.place, own])].filter(x => x && x !== best!.name).join(', '), kind: 'landmark' }; }
  let town: Town | null = null, share = close;
  for (const t of atlas.around(lat, lon)) { const d = kilometres(lat, lon, t.lat, t.lon) / reach(t); if (close > 1 ? d < share : d < 1 && t.thousands >= 60 && t.thousands > (town?.thousands ?? 0)) { share = d; town = t; } }
  if (town) { const { iso } = town, own = called(atlas.countries.find(c => c.iso === iso)) || country; return { country: own, region, key: `t${town.name}${iso}`, title: town.name, under: [region && !WIDE.test(region) ? region : '', own].filter(Boolean).join(', '), kind: 'town' }; }
  if (!country) return region ? { ...whose, key: `s${region}`, title: region, under: '', kind: 'sea' } : null;
  return region ? { ...whose, key: `r${region}`, title: region, under: country, kind: 'region' } : { ...whose, key: `c${country}`, title: country, under: '', kind: 'country' };
}
export const placeUnder = (atlas: Atlas, landmarks: readonly Landmark[], x: number, z: number): Place | null => placeAt(atlas, landmarks, latOf(z), lonOf(x));
