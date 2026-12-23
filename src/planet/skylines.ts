/** What cities pile up, and where. */
import { blend, type Coat, COPPER, type Dice, GOLD, hex, IRON, pick, type Put, SLATES, VERMILION, WHITE } from './build.ts';
import { ARCHES, BLANK, BRICK, CONE, COURSES, DECK, DOME, DRUM, FLAT, GABLE, GLASS, GRAVEL, HIP, LAMP, LAWN, LEAVES, PANELS, PEAK, PIERS, QUOINS, RIBBON, SASH, SHOPS, SMOOTH, TURF, ZINC } from './kit.ts';

const PALE = hex('f5e3c4 e8c79c f2d3a8 d9a27c fbeed6 c98868'), CROWN = [COPPER, GOLD, 0xb8604a, SLATES], TINT = hex('5fa3b0 4f86a0 86b7b4 3f6f94 a0c4c4 5f7fb0');
const FLATS = hex('fbe9c4 f0b98c 9fc4bf f6d58d e9a58c d9dccf'), PLAIN = hex('f3e6cc cfd3cc b9c4c6 e2d0b4 d9c7b0'), GREY = 0xb5b3ae;
const coat = (wall: number, look: number, top: number, cover: number, trim: number, marks = 0): Coat => ({ wall, look, top, cover, trim, marks });

/** A mast with a lamp that burns at night, or a hut and machines: what stands on a flat top. */
function top(p: Put, y: number, w: number, d: number, mast: boolean, colour: number): void {
  p.mass(-w * 0.12, y, 0, w * 0.42, 3, d * 0.42, FLAT, 0.4, coat(blend(colour, GREY, 0.4), BLANK, GREY, GRAVEL, GREY));
  if (mast) p.round(w * 0.2, y, 0, 0.9, 15, CONE, WHITE);
  if (!p.details()) return;
  p.bit(w * 0.28, y, d * 0.24, 2.2, 1.2, 1.6, GREY).bit(w * 0.28, y, -d * 0.2, 1.6, 1.6, 1.6, WHITE).bit(-w * 0.3, y, -d * 0.32, 3, 0.9, 1.3, blend(GREY, IRON, 0.3));
  if (mast) p.bit(w * 0.2, y + 14.6, 0, 0.6, 0.6, 0.6, VERMILION, LAMP, VERMILION, 480);
}

/** One tower on a plot `w` by `d`: 0 old New York, 1 glass, 2 flats, 3 needles, 4 plain and gridded. */
export function tower(p: Put, w: number, d: number, tall: number, manner: number, r: Dice): void {
  const v = r(), u = r(), wall = pick(PALE, r()), tint = pick(TINT, r()), more = r();
  if (manner === 0 && v < 0.68) {
    // Setbacks up to a crown.
    const crown = pick(CROWN, r()), steps = tall > 46 ? 3 : 2, slim = 0.68 + u * 0.1, marks = (v < 0.3 ? BRICK : 0) + COURSES;
    let y = 0;
    for (let i = 0; i < steps; i++) {
      const last = i === steps - 1, up = tall * (last ? 1 : i ? 0.8 : 0.42 + v * 0.28), k = slim ** i;
      p.mass(0, y, 0, w * k, up - y, d * k, last && v < 0.4 ? PEAK : FLAT, last && v < 0.4 ? w * k * (0.5 + v * 2) : 1, coat(wall, PIERS + (i ? 0 : ARCHES), last && v < 0.4 ? crown : wall, last && v < 0.4 ? ZINC : GRAVEL, crown, marks));
      // Shoulders of a storey or two at each step.
      if (!last) for (const s of [-1, 1]) p.mass(s * w * k * 0.32, up, 0, w * k * 0.3, tall * 0.07, d * k * 0.7, FLAT, 0.8, coat(wall, PIERS, wall, GRAVEL, crown, marks));
      y = up;
    }
    if (v < 0.4) p.round(0, tall + w * slim ** 2 * 0.4, 0, 1.4, tall * 0.2, CONE, GOLD);
    else if (more < 0.5) p.mass(0, y, 0, w * 0.32, 6, d * 0.32, FLAT, 0.8, coat(wall, PIERS, crown, ZINC, crown)).round(0, y + 6.6, 0, w * 0.3, 5, DOME, crown, ZINC).round(0, y + 11, 0, 0.9, 9, CONE, GOLD);
    else if (p.details()) { for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) p.bit(a, y, c - 1, 0.3, 2.4, 0.3, IRON, 0, 0, 470); p.round(0, y + 2.3, -1, 3.4, 3.4, DRUM, 0xa8704e, 5, BLANK, 0, 0, 470).round(0, y + 5.7, -1, 3.7, 1.6, CONE, 0x6f5a58, SMOOTH, BLANK, 0, 0, 470); }
  } else if (manner === 2 || (manner === 1 && v < 0.2) || (manner === 4 && v < 0.35)) {
    // Flats: a slab, or two that cross, over a foot of shops.
    const face = pick(FLATS, r()), other = pick(FLATS, r()), look = u < 0.6 ? PANELS : RIBBON, body = coat(face, look, 0xc9b9a2, GRAVEL, other);
    p.mass(0, 0, 0, w, 5, d * 0.96, FLAT, 0.8, coat(blend(face, WHITE, 0.4), SASH + SHOPS, 0xd9c7b0, more < 0.5 ? TURF : DECK, other));
    if (v < 0.5) p.mass(0, 5, 0, w * 0.98, tall - 5, d * 0.42, FLAT, 0.9, body).mass(0, 5, 0, w * 0.44, tall - 2, d * 0.92, FLAT, 0.9, coat(blend(face, other, 0.5), look, 0xc9b9a2, GRAVEL, face));
    else p.mass(0, 5, 0, w * 0.96, tall - 5, d * 0.62, FLAT, 0.9, body);
    top(p, tall + (v < 0.5 ? 3 : 0), w * 0.6, d * 0.5, more > 0.8, face);
    if (p.fine && more < 0.5) for (let i = 0; i < 4; i++) p.round((i - 1.5) * w * 0.24, 5.2, d * 0.4, 2, 1.8, 10, 0x5f8f48, LEAVES);
  } else if (manner === 4) {
    const face = pick(PLAIN, r());
    p.mass(0, 0, 0, w, tall * 0.94, d, FLAT, 1, coat(face, RIBBON + SHOPS, GREY, GRAVEL, 0x8f93a0)).mass(-w * 0.3, 0, d * 0.02, w * 0.36, tall, d * 1.02, FLAT, 0.8, coat(blend(face, IRON, 0.25), more < 0.5 ? PIERS : BLANK, GREY, GRAVEL, 0x8f93a0));
    top(p, tall * 0.94, w, d, more > 0.6, face);
    // Signs down the corner, lit after dark.
    if (p.fine) for (let i = 0; i < 4; i++) p.bit(w * 0.5 + 0.5, 6 + i * 3.4, d * 0.4, 1, 2.9, 0.4, pick([VERMILION, 0xf6c94f, 0x4f8fc0, 0xf3a6b4], (more * 7 + i * 0.31) % 1), LAMP, 0, 320);
  } else if (manner === 3 && v < 0.6) {
    const body = coat(wall, GLASS, tint, GRAVEL, tint);
    p.mass(0, 0, 0, w * 0.96, tall * 0.5, d * 0.96, FLAT, 0.7, body).mass(0, tall * 0.5, 0, w * 0.76, tall * 0.34, d * 0.76, FLAT, 0.7, body).mass(0, tall * 0.84, 0, w * 0.54, tall * 0.1, d * 0.54, PEAK, tall * 0.12, { ...body, cover: ZINC }).round(0, tall * 1.02, 0, 1.3, tall * 0.2, CONE, WHITE);
    for (const s of [-1, 1]) p.mass(s * w * 0.46, 0, 0, w * 0.12, tall * (s > 0 ? 0.62 : 0.74), d * 0.5, FLAT, 0.4, coat(blend(wall, WHITE, 0.5), BLANK, WHITE, SMOOTH, tint));
  } else {
    const glass = coat(0xe6efe6, GLASS, tint, GRAVEL, tint), foot = tall > 40 ? 6 : 0;
    if (foot) p.mass(0, 0, 0, w, foot, d, FLAT, 0.8, coat(WHITE, RIBBON + SHOPS, 0xd9d3c4, more < 0.5 ? TURF : DECK, tint));
    if (v > 0.86) { p.round(0, 0, 0, Math.min(w, d) * 0.9, tall, DRUM, wall, GRAVEL, GLASS, tint).round(0, tall, 0, Math.min(w, d) * 0.6, 3, DRUM, WHITE); if (more < 0.5) p.round(0, tall + 3, 0, 1, 14, CONE, WHITE); }
    else if (v > 0.6) p.mass(0, foot, 0, w * 0.86, tall * 0.9 - foot, d * 0.86, v > 0.74 ? HIP : GABLE, tall * 0.12, { ...glass, cover: ZINC }).mass(w * 0.3, 0, -d * 0.3, w * 0.3, tall * 0.97, d * 0.3, FLAT, 0.6, coat(WHITE, BLANK, WHITE, SMOOTH, tint));
    else if (v > 0.4) {
      // Three shafts bound together, none as high as the next.
      for (const [x, z, k] of [[-0.24, 0.1, 0.78], [0.24, -0.1, 1], [0, 0.2, 0.62]] as const) p.mass(x * w, foot, z * d, w * 0.46, tall * k - foot, d * 0.52, FLAT, 0.8, { ...glass, trim: k === 1 ? tint : blend(tint, WHITE, 0.25) });
      top(p, tall, w * 0.4, d * 0.4, more > 0.4, WHITE);
    } else { p.mass(0, foot, 0, w * 0.9, tall * 0.64 - foot, d * 0.9, FLAT, 0.8, { ...glass, cover: TURF }).mass(-w * 0.06, tall * 0.64, 0, w * 0.68, tall * 0.36, d * 0.72, FLAT, 0.8, glass); top(p, tall, w * 0.6, d * 0.6, more > 0.6, WHITE); if (p.fine) p.bit(w * 0.38, tall * 0.64, 0, w * 0.13, 0.6, d * 0.8, 0x6d9a4e, LAWN, 0xd8c39c, 460); }
  }
}

/** One of the lower houses that fill the blocks between towers. */
export function filler(p: Put, w: number, d: number, tall: number, walls: number[], r: Dice): void {
  const wall = pick(walls, r()), trim = pick(FLATS, r()), u = r(), more = r();
  p.mass(0, 0, 0, w, tall, d, FLAT, 0.9, coat(wall, (u < 0.4 ? PANELS : u < 0.7 ? SASH : RIBBON) + SHOPS, GREY, u < 0.25 ? TURF : GRAVEL, trim, u < 0.7 && u >= 0.4 ? BRICK + COURSES + QUOINS : 0));
  top(p, tall, w * 0.8, d * 0.8, false, wall);
  if (!p.fine) return;
  for (let i = 0; i < 3; i++) p.bit((i - 1) * w * 0.31, 2.75, d / 2 + 0.9, w * 0.26, 0.35, 1.8, pick([VERMILION, 0x2f7a78, 0xe0a33e, 0x3f6fa0], (more * 5 + i * 0.37) % 1), 2, WHITE, 300, 0.8);
}

/** Skylines as they stand: lat, lon, kilometres across the heart, units tall, manner. */
export const SKYLINES: [number, number, number, number, number][] = [
  [40.7560, -73.9800, 1.7, 150, 0], [40.7085, -74.0105, 0.9, 150, 0], [40.7180, -74.0340, 0.6, 80, 1], [40.6925, -73.9860, 0.6, 62, 0], [40.7480, -73.9440, 0.5, 58, 1], [40.8020, -73.9560, 1.6, 34, 0],
  [41.8820, -87.6300, 1.2, 145, 0], [41.8960, -87.6220, 0.9, 118, 1], [34.0505, -118.2560, 0.8, 92, 1], [37.7925, -122.4000, 0.8, 98, 0], [47.6070, -122.3350, 0.8, 92, 1], [25.7690, -80.1900, 1.1, 78, 2], [29.7590, -95.3670, 0.8, 98, 1], [32.7810, -96.7990, 0.7, 84, 1],
  [33.7600, -84.3870, 0.9, 84, 1], [42.3560, -71.0560, 0.8, 74, 0], [39.9520, -75.1650, 0.8, 90, 0], [36.1147, -115.1728, 1.5, 58, 3], [43.6480, -79.3810, 1.0, 104, 1], [49.2850, -123.1200, 0.9, 56, 1], [45.5010, -73.5690, 0.8, 62, 1], [51.0470, -114.0680, 0.7, 70, 1], [21.2790, -157.8290, 0.9, 40, 2],
  [22.2810, 114.1580, 1.3, 128, 1], [22.2790, 114.1760, 1.2, 86, 2], [22.2840, 114.2050, 1.6, 66, 2], [22.2830, 114.1360, 1.0, 66, 2], [22.3050, 114.1650, 1.8, 84, 2], [22.3260, 114.1690, 2.0, 60, 2], [22.3700, 114.1100, 1.6, 66, 2], [22.5370, 114.0560, 2.2, 122, 1], [22.5430, 114.1130, 1.4, 92, 1],
  [31.2380, 121.5010, 1.0, 165, 3], [31.2310, 121.4720, 2.2, 82, 0], [31.2200, 121.4300, 2.4, 70, 2], [39.9130, 116.4600, 1.6, 98, 1], [23.1190, 113.3220, 1.6, 130, 1], [29.5600, 106.5780, 1.4, 104, 2], [30.6570, 104.0660, 1.6, 74, 1], [30.5800, 114.2700, 1.6, 84, 2], [39.1200, 117.2000, 1.4, 92, 1], [32.0430, 118.7780, 1.2, 82, 1],
  [35.6905, 139.6930, 0.9, 94, 4], [35.6800, 139.7660, 1.2, 74, 4], [35.6640, 139.7380, 1.5, 72, 1], [35.6590, 139.7020, 0.7, 62, 4], [35.7290, 139.7160, 0.6, 60, 4], [34.7000, 135.4950, 0.9, 76, 4], [34.6460, 135.5130, 0.6, 72, 4], [35.4560, 139.6310, 0.7, 72, 4], [35.1700, 136.8840, 0.6, 72, 4],
  [37.4990, 127.0280, 1.6, 74, 4], [37.5250, 126.9250, 0.8, 82, 1], [37.5670, 126.9800, 1.0, 62, 4], [35.1600, 129.1500, 0.9, 98, 1], [25.0360, 121.5640, 0.8, 76, 1], [1.2840, 103.8510, 0.9, 92, 1], [3.1560, 101.7120, 1.0, 98, 1], [13.7250, 100.5300, 1.6, 82, 1], [13.7400, 100.5600, 1.6, 74, 2], [-6.2200, 106.8150, 1.8, 82, 1],
  [14.5560, 121.0230, 1.0, 82, 1], [10.7760, 106.7030, 0.9, 82, 1], [19.0000, 72.8270, 1.6, 74, 2], [12.9720, 77.5960, 1.0, 34, 1], [25.1970, 55.2750, 1.1, 128, 3], [25.0800, 55.1410, 0.9, 124, 3], [25.2150, 55.2800, 1.1, 92, 3], [24.4870, 54.3590, 1.2, 92, 3], [25.3200, 51.5290, 0.8, 90, 3], [24.7110, 46.6740, 1.2, 82, 3], [29.3760, 47.9860, 0.8, 90, 3], [32.0740, 34.7930, 0.8, 66, 1],
  [-23.5610, -46.6560, 1.8, 72, 2], [-23.5460, -46.6370, 1.5, 66, 2], [-23.5950, -46.6860, 1.6, 66, 2], [-23.5650, -46.5600, 1.2, 50, 2], [-22.9060, -43.1770, 0.7, 54, 4], [-12.9950, -38.5150, 1.0, 50, 2], [-8.1130, -34.8930, 1.0, 56, 2], [-34.6000, -58.3700, 0.9, 60, 1], [-33.4170, -70.6060, 0.8, 82, 1], [8.9800, -79.5180, 0.9, 98, 1], [19.4270, -99.1680, 0.9, 74, 1], [10.4950, -66.8790, 0.8, 58, 2], [4.6100, -74.0700, 0.6, 58, 2], [10.4000, -75.5500, 0.5, 56, 2], [25.6500, -100.3550, 0.6, 72, 1],
  [51.5140, -0.0820, 0.5, 84, 1], [51.5040, -0.0190, 0.5, 86, 4], [48.8920, 2.2370, 0.5, 66, 1], [50.1130, 8.6720, 0.6, 82, 1], [52.2310, 21.0020, 0.7, 74, 1], [55.7490, 37.5390, 0.5, 112, 1], [40.4760, -3.6870, 0.3, 82, 1], [38.5370, -0.1180, 0.9, 56, 2], [45.4840, 9.1900, 0.4, 66, 1], [41.0780, 29.0110, 0.7, 70, 1], [43.7390, 7.4270, 0.5, 40, 2], [51.9180, 4.4840, 0.5, 58, 1], [40.3700, 49.8400, 0.7, 56, 3], [51.1280, 71.4300, 0.9, 60, 3],
  [-33.8640, 151.2090, 0.8, 92, 1], [-37.8140, 144.9620, 0.9, 102, 1], [-27.4700, 153.0250, 0.6, 88, 1], [-31.9550, 115.8580, 0.5, 74, 1], [-28.0020, 153.4300, 1.0, 82, 2], [-36.8480, 174.7650, 0.6, 62, 1], [-26.1950, 28.0450, 0.8, 62, 4], [-1.2870, 36.8190, 0.7, 58, 4], [6.4450, 3.4200, 0.8, 44, 1], [-8.8130, 13.2320, 0.7, 48, 2], [5.3230, -4.0190, 0.5, 48, 4], [30.0560, 31.2280, 0.8, 38, 2], [-33.9190, 18.4240, 0.6, 46, 4], [-29.8570, 31.0270, 0.7, 46, 2],
];
