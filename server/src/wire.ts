/**
 * What the game and the relay say to each other; both import this file. Whoever
 * does not know a message lets it pass, so an older page goes on flying.
 *
 * Poses are binary, 25 bytes, fixed point, so nothing out of range or not finite
 * can be written. The relay puts the pilot's id in front (a 29 byte record) and
 * sends many in one frame: a byte for the kind (`LIVE` or `ROSTER`), then records.
 *
 * The rest is JSON.
 * - up: `{ t: 'me', name, look }` a new name or look; `{ t: 'say', text }` a word to
 *   everybody; `{ t: 'home' }` in the hangar, with no place until the next pose.
 * - down: `{ t: 'hi', id, pilots: [id, name, look][], said: [id, name, look, text, age][] }`
 *   once, then a roster; `{ t: 'pilot', id, name, look }` somebody new or changed;
 *   `{ t: 'home', id }`; `{ t: 'out', id }`; `{ t: 'said', id, name, look, text }` to all,
 *   the one who said it too, or `{ t: 'hush', text }` to that one alone: it went to nobody.
 * - `ping` is answered `pong` by the edge, without waking the relay.
 *
 * A socket opens on `/sky?key=&name=&look=`. The key is the page's secret, and the
 * public id is a hash of it: the same page always comes back as the same pilot.
 */

/** Map units round the world; x wraps here. */
export const WORLD = 2 ** 22;
/** Pilots closer than this see each other live, in map units. */
export const RANGE = 160_000;
/** The gap between two live poses from one pilot, ms. */
export const POSE_MS = 125;
/** How often those out of range are sent, ms. */
export const ROSTER_MS = 3_000;

/** The most characters said at once. */
export const LONGEST = 160;
/** The words kept for those who arrive, and for how long, ms. */
export const KEPT = 30;
export const KEPT_MS = 30 * 60_000;

export const LIVE = 1;
export const ROSTER = 2;
export const POSE_BYTES = 25;
export const RECORD_BYTES = 4 + POSE_BYTES;

/** Why the relay closes a socket. */
export const REPLACED = 4000;
export const IDLE = 4001;
export const FULL = 1013;

export interface Pose {
  /** Chart position in map units, x wrapping at `WORLD`. */
  x: number;
  z: number;
  /** Altitude, units. */
  alt: number;
  /** Radians. */
  yaw: number;
  pitch: number;
  bank: number;
  /** Units a second. */
  speed: number;
  afloat: boolean;
}

const TAU = Math.PI * 2;
const ANGLE = 65536 / TAU;
const MIN_ALT = -1_000;
const MAX_ALT = 50_000;

const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));
export const wrap = (n: number, size: number) => ((n % size) + size) % size;
/** The short way from `a` to `b` round a circle of `size`. */
export const across = (a: number, b: number, size: number) => wrap(b - a + size / 2, size) - size / 2;
export const apart = (ax: number, az: number, bx: number, bz: number) => Math.hypot(across(ax, bx, WORLD), bz - az);

/** `time` is the sender's clock in ms; it goes out in eighths, modulo 2^32. */
export function writePose(view: DataView, at: number, pose: Pose, time: number): void {
  view.setUint32(at, Math.round(time * 8) % 2 ** 32);
  view.setUint32(at + 4, Math.round(wrap(pose.x, WORLD) * 1024) % 2 ** 32);
  view.setInt32(at + 8, Math.round(clamp(pose.z * 512, -(2 ** 31), 2 ** 31 - 1)));
  view.setInt32(at + 12, Math.round(clamp(pose.alt, MIN_ALT, MAX_ALT) * 1024));
  view.setInt16(at + 16, Math.round(pose.yaw * ANGLE));
  view.setInt16(at + 18, Math.round(pose.pitch * ANGLE));
  view.setInt16(at + 20, Math.round(pose.bank * ANGLE));
  view.setUint16(at + 22, Math.round(clamp(pose.speed * 16, 0, 65535)));
  view.setUint8(at + 24, pose.afloat ? 1 : 0);
}

export const readTime = (view: DataView, at: number) => view.getUint32(at);
export const readX = (view: DataView, at: number) => view.getUint32(at + 4) / 1024;
export const readZ = (view: DataView, at: number) => view.getInt32(at + 8) / 512;

export function readPose(view: DataView, at: number): Pose {
  return {
    x: readX(view, at), z: readZ(view, at), alt: view.getInt32(at + 12) / 1024,
    yaw: view.getInt16(at + 16) / ANGLE, pitch: view.getInt16(at + 18) / ANGLE, bank: view.getInt16(at + 20) / ANGLE,
    speed: view.getUint16(at + 22) / 16, afloat: view.getUint8(at + 24) === 1,
  };
}

/** Whether a message is a pose: the size, the altitude and the flag are all that can be wrong. */
export function isPose(view: DataView): boolean {
  if (view.byteLength !== POSE_BYTES || view.getUint8(24) > 1) return false;
  const alt = view.getInt32(12) / 1024;
  return alt >= MIN_ALT && alt <= MAX_ALT;
}

/** One printable line: nothing invisible, nothing that turns the writing round, no towers of accents. */
function line(raw: unknown, most: number): string {
  if (typeof raw !== 'string') return '';
  const text = raw.slice(0, most * 8).normalize('NFC').replace(/\s+/gu, ' ').replace(/[\p{Cc}\p{Cf}\p{Cs}\p{Co}\p{DI}]/gu, '').replace(/ {2,}/g, ' ').replace(/(\p{M}{2})\p{M}+/gu, '$1').trim();
  return Array.from(text).slice(0, most).join('').trim();
}
/** At most 20 characters; `''` if nothing is left. */
export const cleanName = (raw: unknown): string => line(typeof raw === 'string' ? raw.replace(/[<>]/g, '') : raw, 20);
/** What is said, as plain text; whoever shows it never reads it as anything else. */
export const cleanText = (raw: unknown): string => line(raw, LONGEST);

/** A look as it travels, or `''`; only the game knows what it means. */
export const cleanLook = (raw: unknown): string => (typeof raw === 'string' && /^[\w.~-]{1,40}$/.test(raw) ? raw : '');

export const isKey = (raw: unknown): raw is string => typeof raw === 'string' && /^[\w-]{16,64}$/.test(raw);
