/** The dress of a plane: what the hangar edits and what travels to the other players. */
export interface PlaneLook {
  /** Index in `FRAMES`. */
  frame: number;
  /** Index in `LIVERIES`. */
  livery: number;
  /** Body, wing and accent, as indexes in `COLOURS`. */
  colours: [number, number, number];
  /** Up to five of A-Z, 0-9 and the hyphen. */
  mark: string;
  /** Index in `PROPS`. */
  prop: number;
}

export const FRAMES = ['Gull', 'Swallow', 'Pelican'] as const;
export const LIVERIES = ['Plain', 'Cheat line', 'Sunburst', 'Checkers', 'Two-tone', 'Hoops', 'Chevrons', 'Scallops'] as const;
export const PROPS = ['Two blades, walnut', 'Three blades, steel', 'Four blades, painted'] as const;

export const COLOURS = [
  { name: 'Paper', hex: '#fff0cf' }, { name: 'Vermilion', hex: '#e4472f' }, { name: 'Ink', hex: '#2a3a66' }, { name: 'Marigold', hex: '#f8b03a' },
  { name: 'Lagoon', hex: '#2e9a94' }, { name: 'Sky', hex: '#8fcbd8' }, { name: 'Coral', hex: '#f48a6c' }, { name: 'Bordeaux', hex: '#94293f' },
  { name: 'Olive', hex: '#929c4c' }, { name: 'Pine', hex: '#22614f' }, { name: 'Cobalt', hex: '#2f72bd' }, { name: 'Lemon', hex: '#f9de74' },
  { name: 'Lilac', hex: '#b7a0d3' }, { name: 'Sand', hex: '#dfbb8b' },
] as const;

export const DEFAULT_LOOK: PlaneLook = { frame: 0, livery: 1, colours: [0, 1, 1], mark: 'EC-07', prop: 0 };

const LIMITS = [FRAMES.length, LIVERIES.length, COLOURS.length, COLOURS.length, COLOURS.length, PROPS.length];

export const cleanMark = (text: string): string => text.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 5);

/** Six base-36 digits, then the mark. */
export function encodeLook(look: PlaneLook): string {
  const digits = [look.frame, look.livery, ...look.colours, look.prop];
  return digits.map((d, i) => (d >= 0 && d < LIMITS[i]! ? Math.floor(d) : 0).toString(36)).join('') + cleanMark(look.mark);
}

/** Any text gives a plane: what cannot be read is the default's. */
export function decodeLook(code: unknown): PlaneLook {
  const text = typeof code === 'string' ? code : '', d = DEFAULT_LOOK, fallback = [d.frame, d.livery, ...d.colours, d.prop];
  if (text.length < 6) return { ...d, colours: [...d.colours] };
  const [frame, livery, a, b, c, prop] = LIMITS.map((limit, i) => {
    const n = parseInt(text[i]!, 36);
    return n < limit ? n : fallback[i]!;
  }) as [number, number, number, number, number, number];
  return { frame, livery, colours: [a, b, c], mark: cleanMark(text.slice(6)), prop };
}

/** Body, wing, accent: threes that hold together on a poster. */
const TRIOS: [number, number, number][] = [
  [0, 1, 1], [0, 1, 2], [0, 4, 1], [0, 10, 3], [1, 0, 2], [2, 0, 1], [2, 3, 0], [3, 2, 1], [3, 0, 7], [4, 0, 6], [5, 0, 1], [5, 2, 11],
  [6, 0, 4], [7, 13, 0], [8, 0, 1], [9, 11, 0], [9, 13, 6], [10, 0, 1], [11, 9, 0], [11, 10, 0], [12, 0, 7], [13, 7, 0], [0, 12, 9], [0, 6, 4],
];

export function randomLook(random: () => number = Math.random): PlaneLook {
  const pick = (n: number): number => Math.min(Math.floor(random() * n), n - 1), letter = (): string => String.fromCharCode(65 + pick(26));
  return {
    frame: pick(FRAMES.length), livery: pick(LIVERIES.length), colours: [...TRIOS[pick(TRIOS.length)]!],
    mark: `${letter()}${letter()}-${pick(10)}${pick(10)}`, prop: pick(PROPS.length),
  };
}
