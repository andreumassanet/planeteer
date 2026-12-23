/** The measures of the hangar, in units, x to the right of the doors, -z out to sea. The aircraft stands over the origin. */
export const FLOOR = 1.5, HALF = 15, FRONT = -14, BACK = 19, EAVE = FLOOR + 7.5, RISE = 4.5, BAYS = 6, BAY = (BACK - FRONT) / BAYS;
/** The front is open up to the arch, where a fan of glazing as deep as `FAN` runs round it; `LINTEL` is the head of the door leaves. */
export const DOOR = 11, LINTEL = FLOOR + 7.2, FAN = 1.7, RIBS = 11;
/** Side windows: half width in their bay, sill and head. The bay left blind carries the chart and the posters. */
export const PANE = 1.75, SILL = FLOOR + 1.9, HEAD = FLOOR + 6.4, BLIND = 1;
/** Roof lights: from and to along x, and half their length in the bay. */
export const LIGHT_FROM = 6.2, LIGHT_TO = 11.4, LIGHT_LONG = 2.05;
export const BACK_PANES = [-10, -5, 0, 5, 10], BACK_PANE = 1.5;
export const roofAt = (x: number): number => EAVE + RISE * (1 - (x / HALF) ** 2);
export const bayAt = (i: number): number => FRONT + (i + 0.5) * BAY;

/** The slip: the quay's edge, the slope, and where the rails end under water. Distances are ahead of the stand. */
export const QUAY = 17.5, SLOPE = 0.2, FOOT = 33;
export const deckAt = (ahead: number): number => FLOOR - Math.max(ahead - QUAY, 0) * SLOPE;
/** Top of the padded beams of the beaching trolley over its rails. */
export const BED = 0.62;

export const LAMPS: [number, number, number][] = [[-4.5, EAVE + 1.1, -8.5], [5.5, EAVE + 1.1, 2.5], [-5, EAVE + 1.1, 12]];
