/**
 * The relay: every pilot's socket in one Durable Object, `Sky`.
 *
 * Poses are kept as they arrive and go out together on a tick, live to those in
 * range and every few seconds to the rest. The tick is armed by a pose, so a sky
 * where nobody moves has no timer and hibernates with its sockets open; what a wake
 * needs is in each socket's attachment. Nothing is written to storage.
 */
import { DurableObject } from 'cloudflare:workers';
import {
  FULL, IDLE, LIVE, RANGE, RECORD_BYTES, REPLACED, ROSTER, ROSTER_MS,
  apart, cleanLook, cleanName, isKey, isPose, readX, readZ,
} from './wire.ts';

interface Env { SKY: DurableObjectNamespace }

const MAX_PILOTS = 250;
/** Of those, the most from one address, so that nobody fills the sky alone. */
const MAX_FROM_ONE = 24;
/** The most neighbours one pilot sees live, nearest first. */
const MAX_LIVE = 48;
/** Poses gather this long before they go out. */
const TICK_MS = 80;
/** Longer than any valid message. */
const MAX_MESSAGE = 512;
/** Messages a second one socket may send, and how many at once. */
const RATE = 12;
const BURST = 24;
/** Bad or excess messages before a socket is closed; good poses pay them back. */
const MAX_STRIKES = 60;
/** A socket that has not even pinged for this long is dead (hidden tabs ping once a minute). */
const SILENT_MS = 150_000;
/** A pilot who has not moved for this long gives up the place. */
const IDLE_MS = 30 * 60_000;

/** What a socket's attachment holds. */
interface Card {
  id: number;
  key: string;
  /** A hash of the address it came from. */
  from: number;
  name: string;
  look: string;
  /** The last pose as it came. */
  pose: Uint8Array<ArrayBuffer> | null;
  /** When it came. */
  at: number;
}

interface Pilot extends Card {
  socket: WebSocket;
  x: number;
  z: number;
  /** Has a pose the neighbours have not been sent. */
  fresh: boolean;
  /** Has a pose the attachment does not hold. */
  unsaved: boolean;
  tokens: number;
  spentAt: number;
  strikes: number;
}

const viewOf = (bytes: Uint8Array) => new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

function pilotOf(socket: WebSocket, card: Card): Pilot {
  const view = card.pose && viewOf(card.pose);
  return {
    ...card, socket, x: view ? readX(view, 0) : 0, z: view ? readZ(view, 0) : 0,
    fresh: false, unsaved: false, tokens: BURST, spentAt: Date.now(), strikes: 0,
  };
}

/** FNV-1a: the public id of a key, and an address without keeping it. */
function hashOf(key: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < key.length; i++) hash = Math.imul(hash ^ key.charCodeAt(i), 0x01000193);
  return hash >>> 0;
}

function frameOf(kind: number, pilots: Pilot[]): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(1 + pilots.length * RECORD_BYTES);
  const view = viewOf(bytes);
  bytes[0] = kind;
  pilots.forEach((pilot, i) => {
    const at = 1 + i * RECORD_BYTES;
    view.setUint32(at, pilot.id);
    bytes.set(pilot.pose!, at + 4);
  });
  return bytes;
}

export class Sky extends DurableObject<Env> {
  private readonly pilots = new Map<WebSocket, Pilot>();
  private timer: ReturnType<typeof setTimeout> | null = null;
  private due = 0;
  private rosterAt = 0;
  /** Something moved since the last roster. */
  private moved = false;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    for (const socket of ctx.getWebSockets()) {
      const card = socket.deserializeAttachment() as Card | null;
      if (card) this.pilots.set(socket, pilotOf(socket, card));
    }
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    this.sweep();
    if (url.pathname === '/count') return Response.json({ online: this.pilots.size });

    const query = url.searchParams;
    const key = query.get('key');
    if (!isKey(key)) return new Response('Bad key', { status: 400 });
    const { 0: client, 1: socket } = new WebSocketPair();
    // The same page on a new socket takes the old one's place.
    const old = [...this.pilots.values()].find((pilot) => pilot.key === key);
    const from = hashOf(request.headers.get('CF-Connecting-IP') ?? '');
    if (!old && (this.pilots.size >= MAX_PILOTS || [...this.pilots.values()].filter((pilot) => pilot.from === from).length >= MAX_FROM_ONE)) {
      socket.accept();
      socket.close(FULL, 'Full');
      return new Response(null, { status: 101, webSocket: client });
    }
    if (old) this.release(old, REPLACED, 'Replaced');

    let id = hashOf(key);
    while ([...this.pilots.values()].some((pilot) => pilot.id === id)) id = (id + 1) >>> 0;
    const name = cleanName(query.get('name')) || `Pilot ${100 + (id % 900)}`;
    const pilot = pilotOf(socket, { id, key, from, name, look: cleanLook(query.get('look')), pose: old?.pose ?? null, at: Date.now() });
    this.ctx.acceptWebSocket(socket);
    const others = [...this.pilots.values()];
    this.pilots.set(socket, pilot);
    this.save(pilot);
    this.tell(pilot, JSON.stringify({ t: 'hi', id, pilots: others.map((p) => [p.id, p.name, p.look]) }));
    this.tell(pilot, frameOf(ROSTER, others.filter((p) => p.pose)));
    this.introduce(pilot);
    return new Response(null, { status: 101, webSocket: client });
  }

  webSocketMessage(socket: WebSocket, message: string | ArrayBuffer): void {
    const pilot = this.pilots.get(socket);
    if (!pilot) return;
    const size = typeof message === 'string' ? message.length : message.byteLength;
    if (size > MAX_MESSAGE) return this.leave(pilot, 1009, 'Too big');
    const now = Date.now();
    pilot.tokens = Math.min(BURST, pilot.tokens + ((now - pilot.spentAt) / 1000) * RATE);
    pilot.spentAt = now;
    if (pilot.tokens < 1) return this.strike(pilot, 1);
    pilot.tokens--;
    if (typeof message === 'string') this.rename(pilot, message);
    else this.move(pilot, message, now);
  }

  webSocketClose(socket: WebSocket): void {
    const pilot = this.pilots.get(socket);
    if (pilot) this.leave(pilot, 1000, 'Bye');
  }

  webSocketError(socket: WebSocket): void {
    this.webSocketClose(socket);
  }

  private move(pilot: Pilot, message: ArrayBuffer, now: number): void {
    const view = new DataView(message);
    if (!isPose(view)) return this.strike(pilot, 5);
    pilot.strikes = Math.max(0, pilot.strikes - 0.5);
    pilot.pose = new Uint8Array(message);
    pilot.at = now;
    pilot.x = readX(view, 0);
    pilot.z = readZ(view, 0);
    pilot.fresh = pilot.unsaved = this.moved = true;
    if (this.pilots.size > 1) this.arm(now + TICK_MS);
    else this.save(pilot);
  }

  private rename(pilot: Pilot, text: string): void {
    let said: { t?: unknown; name?: unknown; look?: unknown } | null = null;
    try {
      said = JSON.parse(text);
    } catch {
      // Counted below.
    }
    if (said?.t !== 'me') return this.strike(pilot, 5);
    // Every change goes to everybody, so it costs as much as several poses.
    pilot.tokens -= 5;
    const name = cleanName(said.name) || pilot.name;
    const look = cleanLook(said.look) || pilot.look;
    if (name === pilot.name && look === pilot.look) return;
    pilot.name = name;
    pilot.look = look;
    this.save(pilot);
    this.introduce(pilot);
  }

  private strike(pilot: Pilot, cost: number): void {
    pilot.strikes += cost;
    if (pilot.strikes >= MAX_STRIKES) this.leave(pilot, 1008, 'Bad messages');
  }

  /** Runs the tick at `due`, or sooner if one is already set. */
  private arm(due: number): void {
    if (this.timer !== null) {
      if (this.due <= due) return;
      clearTimeout(this.timer);
    }
    this.due = due;
    this.timer = setTimeout(() => {
      this.timer = null;
      this.tick(Date.now());
    }, Math.max(0, due - Date.now()));
  }

  private tick(now: number): void {
    const roster = now - this.rosterAt >= ROSTER_MS;
    if (roster) this.sweep();
    const placed = [...this.pilots.values()].filter((pilot) => pilot.pose);
    for (const me of [...this.pilots.values()]) {
      let near: { pilot: Pilot; far: number }[] = [];
      const rest: Pilot[] = [];
      for (const pilot of placed) {
        if (pilot === me) continue;
        const far = me.pose ? apart(me.x, me.z, pilot.x, pilot.z) : Infinity;
        if (far <= RANGE) near.push({ pilot, far });
        else rest.push(pilot);
      }
      if (near.length > MAX_LIVE) {
        near.sort((a, b) => a.far - b.far);
        rest.push(...near.splice(MAX_LIVE).map((entry) => entry.pilot));
      }
      // With the roster everybody goes out once, so who is live is always settled.
      if (!roster) near = near.filter((entry) => entry.pilot.fresh);
      if (near.length > 0) this.tell(me, frameOf(LIVE, near.map((entry) => entry.pilot)));
      if (roster && rest.length > 0) this.tell(me, frameOf(ROSTER, rest));
    }
    for (const pilot of placed) pilot.fresh = false;
    if (roster) {
      this.rosterAt = now;
      this.moved = false;
      for (const pilot of placed) if (pilot.unsaved) this.save(pilot);
    } else if (this.moved) this.arm(this.rosterAt + ROSTER_MS);
  }

  private save(pilot: Pilot): void {
    const { id, key, from, name, look, pose, at } = pilot;
    pilot.unsaved = false;
    pilot.socket.serializeAttachment({ id, key, from, name, look, pose, at } satisfies Card);
  }

  private introduce(pilot: Pilot): void {
    const text = JSON.stringify({ t: 'pilot', id: pilot.id, name: pilot.name, look: pilot.look });
    for (const other of [...this.pilots.values()]) if (other !== pilot) this.tell(other, text);
  }

  private tell(pilot: Pilot, message: string | Uint8Array<ArrayBuffer>): void {
    try {
      pilot.socket.send(message);
    } catch {
      this.leave(pilot, 1011, 'Broken');
    }
  }

  /** Forgets a socket without a word to the others. */
  private release(pilot: Pilot, code: number, reason: string): boolean {
    if (!this.pilots.delete(pilot.socket)) return false;
    try {
      pilot.socket.serializeAttachment(null);
      pilot.socket.close(code, reason);
    } catch {
      // Already closed.
    }
    return true;
  }

  private leave(pilot: Pilot, code: number, reason: string): void {
    if (!this.release(pilot, code, reason)) return;
    const text = JSON.stringify({ t: 'out', id: pilot.id });
    for (const other of [...this.pilots.values()]) this.tell(other, text);
  }

  /** Drops the sockets that have gone quiet. */
  private sweep(): void {
    const now = Date.now();
    for (const pilot of [...this.pilots.values()]) {
      const ping = this.ctx.getWebSocketAutoResponseTimestamp(pilot.socket)?.getTime() ?? 0;
      if (now - Math.max(ping, pilot.at) > SILENT_MS) this.leave(pilot, 1001, 'Silent');
      else if (now - pilot.at > IDLE_MS) this.leave(pilot, IDLE, 'Idle');
    }
  }
}

/** The last count, so that a busy title screen does not reach the object each time. */
let counted = { at: 0, text: '' };

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);
    const sky = env.SKY.getByName('sky');
    if (pathname === '/sky') {
      if (request.headers.get('Upgrade') !== 'websocket') return new Response('Expected a WebSocket', { status: 426 });
      return sky.fetch(request);
    }
    if (pathname === '/count') {
      if (Date.now() - counted.at > 5_000) counted = { at: Date.now(), text: await (await sky.fetch('https://sky/count')).text() };
      return new Response(counted.text, {
        headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'cache-control': 'max-age=5' },
      });
    }
    return new Response('planeteer sky\n', { status: pathname === '/' ? 200 : 404 });
  },
};
