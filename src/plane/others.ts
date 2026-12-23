import { Color, Euler, Group, type PerspectiveCamera, Vector3 } from 'three';
import type { Peer, Peers } from '../net/peers.ts';
import { across, scaleAt } from '../planet/chart.ts';
import { createPlane, type Plane } from './body.ts';
import type { Flight } from './flight.ts';
import { COLOURS, decodeLook } from './look.ts';
import { Ribbon } from './trails.ts';

/** Planes drawn at once, and how far. */
const MOST = 10, REACH = 14000;

export interface Label { id: number; name: string; x: number; y: number; distance: number }
interface Seen { plane: Plane; ribbon: Ribbon; look: string; at: Vector3; last: Vector3; speed: number; far: number; name: string }

/** The other pilots near this one: their planes, and the long stroke of colour each leaves in the sky. */
export class Others {
  readonly group = new Group();
  readonly labels: Label[] = [];
  private readonly seen = new Map<number, Seen>();
  private readonly peers: Peers;
  private readonly shown: Seen[] = [];

  constructor(peers: Peers) { this.peers = peers; }

  update(flight: Flight, camera: PerspectiveCamera, now: number, dt: number): void {
    const scale = scaleAt(flight.z), near: { peer: Peer; far: number }[] = [];
    this.labels.length = 0;
    for (const peer of this.peers.others.values()) {
      if (!peer.live) continue;
      const p = peer.sample(now), far = Math.hypot(across(p.x, flight.x), p.z - flight.z) * scale;
      if (far < REACH) near.push({ peer, far });
    }
    near.sort((a, b) => a.far - b.far).length = Math.min(near.length, MOST);
    const kept = new Set(near.map(n => n.peer.id));
    for (const [id, s] of this.seen) if (!kept.has(id)) { s.plane.dispose(); s.ribbon.dispose(); this.seen.delete(id); }
    this.shown.length = 0;
    for (const { peer, far } of near) {
      const p = peer.sample(now), at = new Vector3(across(p.x, flight.x) * scale, p.alt, (p.z - flight.z) * scale);
      let s = this.seen.get(peer.id);
      if (!s) {
        s = { plane: createPlane(decodeLook(peer.look)), ribbon: new Ribbon({ points: 110, every: 0.22, width: 0.5, spread: 0.16, opacity: 0.6 }), look: peer.look, at, last: at.clone(), speed: 0, far, name: peer.name };
        s.ribbon.colour.set(this.accent(peer.look)).lerp(new Color('#fff6e0'), 0.62);
        this.group.add(s.plane.group, s.ribbon.mesh); this.seen.set(peer.id, s);
      }
      if (s.look !== peer.look) { s.look = peer.look; s.plane.setLook(decodeLook(peer.look)); s.ribbon.colour.set(this.accent(peer.look)).lerp(new Color('#fff6e0'), 0.62); }
      s.at.copy(at); s.far = far; s.speed = p.speed; s.name = peer.name; this.shown.push(s);
      const { group } = s.plane;
      group.position.copy(at); group.quaternion.setFromEuler(turn.set(p.pitch, p.yaw, -p.bank));
      // Drawn larger than it is from afar, or nobody would ever be found.
      group.scale.setScalar(Math.min(Math.max(far / 420, 1), 5));
      s.plane.animate({ aileron: 0, elevator: 0, rudder: 0, throttle: p.speed > 2 ? 0.6 : 0.05 }, dt);
      s.ribbon.update(at, p.afloat ? 0 : Math.min(far / 200, 1), camera.position, flight.moved, dt);
      point.copy(at); point.y += 5 * group.scale.x - ((at.x - camera.position.x) ** 2 + (at.z - camera.position.z) ** 2) / 130000; point.project(camera);
      if (point.z < 1 && Math.abs(point.x) < 1.05 && Math.abs(point.y) < 1.05) this.labels.push({ id: peer.id, name: peer.name, x: (point.x + 1) / 2, y: (1 - point.y) / 2, distance: far });
    }
  }

  /** The nearest few, for the ear. */
  heard(camera: PerspectiveCamera): { distance: number; pan: number; speed: number }[] {
    return this.shown.slice(0, 4).map(s => { point.copy(s.at).sub(camera.position); const d = point.length(); point.normalize(); return { distance: d, pan: point.dot(right.setFromMatrixColumn(camera.matrixWorld, 0)), speed: Math.min(s.speed / 118, 1) }; });
  }
  private accent(look: string): string { return COLOURS[decodeLook(look).colours[2]]!.hex; }
}
const turn = new Euler(0, 0, 0, 'YXZ'), point = new Vector3(), right = new Vector3();
