/** The other pilots: a socket to the relay, kept open or quietly retried, and who is on it. */
import {
  FULL, IDLE, LIVE, POSE_BYTES, POSE_MS, RANGE, RECORD_BYTES, REPLACED, ROSTER_MS,
  across, apart, cleanLook, cleanName, cleanText, isKey, readPose, readTime, writePose,
} from '../../server/src/wire.ts';
import type { Pose } from '../../server/src/wire.ts';
import { Track } from './track.ts';

export { cleanLook, cleanName, LONGEST } from '../../server/src/wire.ts';
export type { Pose } from '../../server/src/wire.ts';

export type Status = 'connecting' | 'online' | 'away';

export interface Peer {
  readonly id: number;
  readonly name: string;
  readonly look: string;
  /** In range, with poses many times a second; otherwise one every few seconds. */
  readonly live: boolean;
  /** The pose to draw at `now` (`performance.now()`). The object is reused by the next call. */
  sample(now: number): Pose;
}

/** Something said to everybody; `at` is `performance.now()` when it was. */
export interface Word { readonly id: number; readonly name: string; readonly look: string; readonly text: string; readonly at: number }

export interface Peers {
  readonly status: Status;
  /** This page's own id, 0 before the first connection. */
  readonly id: number;
  /** Everybody in the sky, us included; 0 when not online. */
  readonly count: number;
  /** The others whose place is known. */
  readonly others: ReadonlyMap<number, Peer>;
  /** All the others, those still in their hangar too. */
  readonly pilots: ReadonlyMap<number, Pick<Peer, 'id' | 'name' | 'look'>>;
  /** The last words, oldest first; a new list whenever it changes. */
  readonly said: readonly Word[];
  /** Tells everybody; it comes back in `said`. `hushed` went to nobody for being too much, `lost` for want of a relay. */
  say(text: string): Promise<'said' | 'hushed' | 'lost'>;
  /** In the hangar: out of the sky until the next `send`. */
  home(): void;
  /** Somebody wants to know who is there: no more waiting. */
  wake(): void;
  readonly traffic: { sent: number; sentBytes: number; received: number; receivedBytes: number };
  /** Call it every frame: what has to go out does. `now` is the time the pose is true at. */
  send(pose: Pose, now?: number): void;
  rename(name: string): void;
  relook(look: string): void;
  /** Called when the status, the count, the words, or anybody's name or look changes. Returns its undo. */
  onChange(listener: () => void): () => void;
  close(): void;
}

export interface PeersOptions {
  url: string;
  name: string;
  look: string;
  /** The page's secret; kept for the session when not given, so a reload is the same pilot. */
  key?: string;
}

const PING_MS = 25_000;
/** How often a pilot alone in the sky says it is still flying, ms: well inside the relay's patience. */
const ALONE_MS = 5 * 60_000;
/** Between two changes of name or look, ms. */
const PROFILE_MS = 1_000;
/** The wait before trying again doubles from the first to the second, ms. */
const RETRY_MS = [1_000, 180_000];
/** The first wait when the relay is full or has turned us out. */
const REFUSED_MS = 30_000;
/** Slightly further than the relay's range, so both are lively before they meet. */
const LIVELY = RANGE * 1.2;
/** How long a word waits for the relay's answer, ms, and how many are remembered here. */
const ANSWER_MS = 6_000;
const REMEMBERED = 60;
/** Between two tries asked for by hand, ms. */
const WAKE_MS = 4_000;
const KEY_NAME = 'planeteer-sky-key';

/** This session's key, or a new one. Without a store it lasts the page. */
function sessionKey(fresh = false): string {
  let key: string | null = null;
  try {
    if (!fresh) key = sessionStorage.getItem(KEY_NAME);
    if (isKey(key)) return key;
  } catch { /* No store. */ }
  key = Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, '0')).join('');
  try {
    sessionStorage.setItem(KEY_NAME, key);
  } catch { /* No store. */ }
  return key;
}

const turned = (a: number, b: number) => Math.abs(across(a, b, Math.PI * 2)) > 0.01;
const differs = (a: Pose, b: Pose) => apart(a.x, a.z, b.x, b.z) > 0.05 || Math.abs(a.alt - b.alt) > 0.05
  || turned(a.yaw, b.yaw) || turned(a.pitch, b.pitch) || turned(a.bank, b.bank) || a.afloat !== b.afloat;

class Pilot extends Track implements Peer {
  readonly id: number;
  name = '';
  look = '';
  constructor(id: number) {
    super();
    this.id = id;
  }
}

export function createPeers(options: PeersOptions): Peers {
  const { url } = options;
  let key = options.key ?? sessionKey();
  let name = cleanName(options.name);
  let look = cleanLook(options.look);
  let status: Status = 'away';
  let id = 0;
  let socket: WebSocket | null = null;
  let closed = false;
  /** Turned out for not moving: back on the first movement. */
  let idle = false;
  let failures = 0;
  let onlineAt = 0;
  let answered = true;
  let retry: ReturnType<typeof setTimeout> | undefined;
  let ping: ReturnType<typeof setInterval> | undefined;
  let profile: ReturnType<typeof setTimeout> | undefined;
  let profileAt = -Infinity;

  /** Everybody the relay has named, and those of them with a place. */
  const known = new Map<number, Pilot>();
  const others = new Map<number, Pilot>();
  const listeners = new Set<() => void>();
  let said: readonly Word[] = [];
  /** Words on their way, in order. */
  let asked: { text: string; sent: boolean; done(how: 'said' | 'hushed' | 'lost'): void }[] = [];
  let homed = false;
  let triedAt = -Infinity;
  const traffic = { sent: 0, sentBytes: 0, received: 0, receivedBytes: 0 };

  const mine: Pose = { x: 0, z: 0, alt: 0, yaw: 0, pitch: 0, bank: 0, speed: 0, afloat: false };
  let mineAt = -1;
  let lastSent: Pose | null = null;
  let sentAt = -Infinity;
  /** The last pose sent repeated the one before, so the others know we have stopped. */
  let settled = false;
  let lively = false;
  let livelyAt = -Infinity;
  const buffer = new DataView(new ArrayBuffer(POSE_BYTES));

  const changed = () => listeners.forEach((listener) => listener());

  function setStatus(next: Status): void {
    if (status === next) return;
    status = next;
    changed();
  }

  function transmit(data: string | DataView<ArrayBuffer>): void {
    if (socket?.readyState !== WebSocket.OPEN) return;
    socket.send(data);
    traffic.sent++;
    traffic.sentBytes += typeof data === 'string' ? data.length : data.byteLength;
  }

  function connect(): void {
    clearTimeout(retry);
    if (closed || url === '') return;
    triedAt = performance.now();
    if (failures === 0) setStatus('connecting');
    let next: WebSocket;
    const sentName = name;
    const sentLook = look;
    try {
      const address = new URL('/sky', url.replace(/^http/, 'ws'));
      address.search = new URLSearchParams({ key, name, look }).toString();
      next = new WebSocket(address);
    } catch {
      // Not an address a socket can have; it will not become one.
      setStatus('away');
      return;
    }
    socket = next;
    next.binaryType = 'arraybuffer';
    next.onopen = () => {
      if (name !== sentName || look !== sentLook) announce();
      answered = true;
      clearInterval(ping);
      ping = setInterval(() => {
        if (!answered) return dropped(next, 0);
        answered = false;
        transmit('ping');
      }, PING_MS);
    };
    next.onmessage = ({ data }) => {
      if (socket !== next) return;
      answered = true;
      traffic.received++;
      traffic.receivedBytes += typeof data === 'string' ? data.length : data.byteLength;
      if (typeof data === 'string') hear(data);
      else locate(new DataView(data));
    };
    next.onclose = ({ code }) => dropped(next, code);
  }

  function dropped(which: WebSocket, code: number): void {
    if (socket !== which) return;
    socket = null;
    which.close();
    clearInterval(ping);
    if (closed) return;
    const steady = status === 'online' && performance.now() - onlineAt > 10_000;
    failures = steady ? 0 : failures + 1;
    // Another page has this one's key: a duplicated tab copies it.
    if (code === REPLACED) key = sessionKey(true);
    idle = code === IDLE;
    if (idle && mineAt >= 0) lastSent = { ...mine };
    const refused = code === FULL || code === 1008;
    if (steady && !idle && !refused) setStatus('connecting');
    else {
      known.clear();
      others.clear();
      if (status === 'away') changed();
      setStatus('away');
    }
    if (idle) return;
    const wait = Math.min(RETRY_MS[1], (refused ? REFUSED_MS : RETRY_MS[0]) * 2 ** Math.min(failures, 10));
    retry = setTimeout(connect, wait * (0.5 + Math.random() * 0.5));
  }

  function hear(text: string): void {
    if (text === 'pong') return;
    const news = JSON.parse(text) as
      | { t: 'hi'; id: number; pilots: [number, string, string][]; said?: [number, string, string, string, number][] }
      | { t: 'pilot'; id: number; name: string; look: string }
      | { t: 'said'; id: number; name: string; look: string; text: string }
      | { t: 'hush'; text: string }
      | { t: 'home' | 'out'; id: number };
    const now = performance.now();
    if (news.t === 'hi') {
      id = news.id;
      const here = new Set(news.pilots.map(([other]) => other));
      for (const other of known.keys()) if (!here.has(other)) forget(other);
      for (const row of news.pilots) meet(...row);
      if (news.said) said = news.said.map(([other, called, dressed, words, age]) => wordOf(other, called, dressed, words, now - age));
      onlineAt = now;
      status = 'online';
      if (homed) transmit('{"t":"home"}');
      flush();
      utter();
    } else if (news.t === 'pilot') {
      const met = known.has(news.id);
      meet(news.id, news.name, news.look);
      // Nobody was told anything while we were alone.
      if (!met) flush();
    } else if (news.t === 'said') {
      said = [...said, wordOf(news.id, news.name, news.look, news.text, now)].slice(-REMEMBERED);
      if (news.id === id) answer('said');
    } else if (news.t === 'hush') answer('hushed');
    else if (news.t === 'home') others.delete(news.id);
    else if (news.t === 'out') forget(news.id);
    changed();
  }

  const wordOf = (other: number, called: string, dressed: string, words: string, at: number): Word =>
    ({ id: other, name: cleanName(called) || 'Pilot', look: cleanLook(dressed), text: cleanText(words), at });

  /** Sends the words that wait. */
  function utter(): void {
    if (status !== 'online') return;
    for (const word of asked) {
      if (word.sent) continue;
      word.sent = true;
      transmit(JSON.stringify({ t: 'say', text: word.text }));
    }
  }

  /** What became of the first one sent. */
  function answer(how: 'said' | 'hushed'): void {
    asked.find((word) => word.sent)?.done(how);
  }

  function wake(): void {
    if (socket || closed || performance.now() - triedAt < WAKE_MS) return;
    idle = false;
    failures = 0;
    connect();
  }

  function meet(other: number, called: string, dressed: string): void {
    let pilot = known.get(other);
    if (!pilot) known.set(other, (pilot = new Pilot(other)));
    pilot.name = cleanName(called) || 'Pilot';
    pilot.look = cleanLook(dressed);
  }

  function forget(other: number): void {
    known.delete(other);
    others.delete(other);
  }

  function locate(view: DataView): void {
    const now = performance.now();
    const live = view.getUint8(0) === LIVE;
    let more = false;
    for (let at = 1; at + RECORD_BYTES <= view.byteLength; at += RECORD_BYTES) {
      const pilot = known.get(view.getUint32(at));
      if (!pilot) continue;
      pilot.push(readPose(view, at + 4), readTime(view, at + 4), now, live);
      if (others.has(pilot.id)) continue;
      others.set(pilot.id, pilot);
      more = true;
    }
    if (more) changed();
  }

  /** Sends where we are now, whatever the rate. */
  function flush(): void {
    if (mineAt < 0 || status !== 'online') return;
    settled = lastSent !== null && !differs(mine, lastSent);
    lastSent = { ...mine };
    sentAt = performance.now();
    writePose(buffer, 0, mine, performance.timeOrigin + mineAt);
    transmit(buffer);
  }

  function announce(): void {
    clearTimeout(profile);
    const wait = profileAt + PROFILE_MS - performance.now();
    if (wait > 0) {
      profile = setTimeout(announce, wait);
      return;
    }
    if (socket?.readyState !== WebSocket.OPEN) return;
    profileAt = performance.now();
    transmit(JSON.stringify({ t: 'me', name, look }));
  }

  /** Whether anybody is close enough to want every pose. */
  function company(now: number): boolean {
    if (now - livelyAt < 1_000) return lively;
    livelyAt = now;
    lively = false;
    for (const pilot of others.values()) {
      const pose = pilot.sample(now);
      if (apart(mine.x, mine.z, pose.x, pose.z) < LIVELY) return (lively = true);
    }
    return lively;
  }

  function send(pose: Pose, now = performance.now()): void {
    if (![pose.x, pose.z, pose.alt, pose.yaw, pose.pitch, pose.bank, pose.speed, now].every(Number.isFinite)) return;
    Object.assign(mine, pose);
    mineAt = now;
    homed = false;
    if (idle && (!lastSent || differs(mine, lastSent))) {
      idle = false;
      failures = 0;
      connect();
    }
    if (status !== 'online') return;
    if (now - sentAt < (known.size === 0 ? ALONE_MS : company(now) ? POSE_MS : ROSTER_MS)) return;
    if (settled && lastSent && !differs(mine, lastSent)) return;
    flush();
  }

  /** The network is back: no need to wait out the retry. */
  const awake = (): void => {
    if (socket || idle || closed) return;
    failures = 0;
    connect();
  };
  globalThis.addEventListener?.('online', awake);
  connect();

  return {
    get status() { return status; },
    get id() { return id; },
    get count() { return status === 'online' ? known.size + 1 : 0; },
    others,
    pilots: known,
    get said() { return said; },
    say(raw) {
      const text = cleanText(raw);
      wake();
      return new Promise((done) => {
        const word = { text, sent: false, done(how: 'said' | 'hushed' | 'lost') {
          clearTimeout(timer);
          asked = asked.filter((other) => other !== word);
          done(how);
        } };
        const timer = setTimeout(() => word.done('lost'), ANSWER_MS);
        if (text === '') return word.done('lost');
        asked.push(word);
        utter();
      });
    },
    home() {
      if (mineAt < 0) return;
      homed = true;
      mineAt = -1;
      lastSent = null;
      sentAt = -Infinity;
      if (status === 'online') transmit('{"t":"home"}');
    },
    wake,
    traffic,
    send,
    rename(next) {
      const clean = cleanName(next);
      if (clean === '' || clean === name) return;
      name = clean;
      announce();
    },
    relook(next) {
      const clean = cleanLook(next);
      if (clean === '' || clean === look) return;
      look = clean;
      announce();
    },
    onChange(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    close() {
      closed = true;
      globalThis.removeEventListener?.('online', awake);
      clearTimeout(retry);
      clearTimeout(profile);
      clearInterval(ping);
      socket?.close(1000);
      socket = null;
      known.clear();
      others.clear();
      setStatus('away');
      listeners.clear();
    },
  };
}
