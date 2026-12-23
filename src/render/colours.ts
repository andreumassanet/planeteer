import { Color } from 'three';

/** A set of colour uniforms, black until something paints them. */
export const colours = (names: Record<string, string>): Record<string, { value: Color }> =>
  Object.fromEntries(Object.entries(names).map(([k, v]) => [k, { value: new Color(v) }]));
