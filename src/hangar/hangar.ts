import { BufferAttribute, BufferGeometry, Group, MathUtils, Matrix4, Mesh, PerspectiveCamera, Quaternion, Vector3 } from 'three';
import { handheld } from '../plane/touch.ts';
import { mouldsOf } from '../planet/mould.ts';
import { airframe } from '../plane/body.ts';
import { Chase } from '../plane/chase.ts';
import type { Controls } from '../plane/controls.ts';
import type { Flight } from '../plane/flight.ts';
import { Kit } from '../plane/parts.ts';
import { hall } from './hall.ts';
import { createHallLight } from './light.ts';
import { BACK, bayAt, BAYS, BED, deckAt, FLOOR, FOOT, FRONT, HALF, LIGHT_FROM, LIGHT_LONG, LIGHT_TO, roofAt } from './plan.ts';
import { createPrints } from './prints.ts';
import { chocks, furniture, marker, shore, skiff, sock, table, trolley } from './props.ts';

const { clamp, damp, lerp, smoothstep } = MathUtils;

/** The start scene: a seaplane base on the San Francisco waterfront, the plane on its slip, the doors open on the Golden Gate. */
export const HANGAR = { lat: 37.8072, lon: -122.433, heading: 289 };
/** The bank is higher than its floor: it is dug away under the building and before its doors. */
export const DUG = mouldsOf({ ...HANGAR, turn: HANGAR.heading, ground: { base: 0, beds: [{ line: [[0, 0.7, -12], [0, 0.7, 14]], flat: 16, skirt: 16, dug: true }] } });
/** Seconds from the turn of the engine to the open water. */
export const LEAVING = 8.5;

/** Where the aircraft is while the hangar has it. */
export interface Pose { ahead: number; y: number; yaw: number; pitch: number; speed: number; afloat: boolean }

export interface Hangar {
  /** In the drawn frame, where the plane is over the origin; `main` moves it as the plane leaves. */
  group: Group;
  /** Which aircraft stands on the trolley. */
  receive(frame: number): void;
  /** The aircraft at `out`, from 0 on the trolley to 1 on open water. */
  pose(out: number): Pose;
  /** Frames the plane; `out` goes from 0 in the hangar to 1 behind the plane on the water. */
  frame(camera: PerspectiveCamera, out: number, look: { yaw: number; pitch: number }, zoom: number, dt: number): void;
  /** Units the building stands over the sea at a place of the drawn frame; 0 off it. */
  top(x: number, z: number): number;
  update(dt: number): void;
}

const PARKED = 2.7, SLIP = 47, WAY = (-HANGAR.heading * Math.PI) / 180;
/** The share of the leaving that the table takes, and where the roll begins. */
const TURNED = 0.42, ROLLS = 0.36, GAINS = 0.6;

export function createHangar(): Hangar {
  const group = new Group(), inner = new Group(), light = createHallLight(createPrints()), { uniforms } = light;
  inner.rotation.y = WAY; group.add(inner);
  const put = (geometry: BufferGeometry, parent: Group = inner): Mesh => { const m = new Mesh(geometry, light.material); m.frustumCulled = false; parent.add(m); return m; };
  put(hall()); put(furniture()); put(shore());
  const turning = put(table()), rolling = new Group(), blocks = [0, 1, 2].map(i => { const kit = new Kit(), { beam } = airframe(i); if (beam) for (const s of [-1, 1]) chocks(kit, s * beam, 0.36); else chocks(kit, 0, 0.62); return put(kit.build(), rolling); });
  put(trolley(), rolling); inner.add(rolling); turning.position.y = FLOOR;
  const boat = put(skiff()), buoys = [[7, -46], [-7.5, -58], [9, -72]].map(([x, z]) => { const m = put(marker()); m.position.set(x!, 0, z!); return m; }), flag = put(sock());
  boat.position.set(-9.3, 0, -31); flag.position.set(15.6, FLOOR + 7.7, -16.1);
  const shafts = new Mesh(createShafts(), light.shafts); shafts.frustumCulled = false; shafts.renderOrder = 5; inner.add(shafts);

  const follow = new Chase(), rider = { turn: new Quaternion(), y: 0, yaw: WAY, pitch: 0, bank: 0, boost: 0, speed: 0, afloat: false, stick: { pitch: 0, roll: 0, yaw: 0 } };
  const from = new Vector3(), aim = new Vector3(), goal = new Vector3(), at = new Vector3(), up = new Vector3(0, 1, 0), hallOf = new Matrix4();
  let frame = 0, clock = 0, height = 0, far = 17, seen = 0, wind = 0;

  const rest = (ahead: number): { y: number; afloat: boolean } => {
    const { keel, waterline } = airframe(frame), dry = deckAt(ahead) + 0.07 + BED - keel, wet = -waterline;
    // The floats take over from the trolley without a knock.
    const k = clamp(0.5 + (dry - wet) / 0.36, 0, 1);
    return { y: lerp(wet, dry, k) + 0.09 * k * (1 - k), afloat: dry < wet };
  };
  const pose = (out: number): Pose => {
    const u = clamp((out - ROLLS) / (1 - ROLLS), 0, 1), whole = 1 - GAINS / 2, run = u < GAINS ? (u * u) / (2 * GAINS) : u - GAINS / 2, ahead = (SLIP * run) / whole;
    const { y, afloat } = rest(ahead), turn = smoothstep(out, 0.05, TURNED);
    return { ahead, y, afloat, yaw: WAY + PARKED * (1 - turn), pitch: Math.atan2(rest(ahead + 1.1).y - rest(ahead - 1.1).y, 2.2), speed: (SLIP / whole / ((1 - ROLLS) * LEAVING)) * Math.min(u / GAINS, 1) };
  };

  return {
    group, pose,
    receive(index) {
      frame = index; blocks.forEach((b, i) => (b.visible = i === index));
      const { plan, beam, keel } = airframe(index), [y, z0, z1, span] = plan.eaves[0]!;
      uniforms.uWingAt.value.set(y, z0, z1, span); uniforms.uFloatAt.value.set(beam, beam ? keel + 0.6 : -0.3, 0, 0);
    },
    frame(camera, out, look, zoom, dt) {
      seen = 2; clock += dt;
      const now = pose(out), stand = rest(0).y, tall = airframe(frame).prop.at[1] > 1 ? 1.5 : 0.15;
      height = height ? damp(height, stand + tall, 3, dt) : stand + tall;
      // The eye drifts across the good angles; the hand may take it further, never through a wall or a wing.
      const sway = Math.sin(clock * 0.09) * 0.2 + 0.1;
      if (out > 0) { look.yaw = damp(look.yaw, 0, 2.2, dt); look.pitch = damp(look.pitch, 0, 2.2, dt); }
      look.yaw = clamp(look.yaw, -0.62 - sway, 0.62 - sway); look.pitch = clamp(look.pitch, -0.3, 0.12);
      far = damp(far, clamp(17.2 * zoom ** 0.6, 13.5, 17.8), 4, dt);
      const side = sway + look.yaw, tilt = 0.155 - look.pitch, flat = Math.cos(tilt) * far;
      from.set(clamp(Math.sin(side) * flat, 1 - HALF, HALF - 1), Math.max(height + Math.sin(tilt) * far, FLOOR + 1.2), Math.min(Math.cos(side) * flat, BACK - 1.2));
      inner.updateWorldMatrix(true, false);
      from.applyMatrix4(inner.matrixWorld); aim.set(0, height + 0.35, 0);

      // Where the eye that follows in flight would be, had the plane left already.
      rider.turn.setFromAxisAngle(up, WAY); rider.y = now.y;
      follow.snap(rider as unknown as Flight); follow.update(rider as unknown as Flight, { look: { yaw: look.yaw, pitch: look.pitch }, zoom, still: 0 } as unknown as Controls, up, () => 0, 0);
      const k = smoothstep(out, 0.26, 1), { view } = camera;
      goal.setFromMatrixColumn(follow.camera.matrixWorld, 2).multiplyScalar(-lerp(far, 50, k)).add(follow.camera.position);
      if (out > 0) aim.y = lerp(aim.y, now.y + 1, smoothstep(out, 0, 0.3));
      at.lerpVectors(from, follow.camera.position, k);
      // Out through the doors, not the wall behind.
      const inside = at.applyMatrix4(hallOf.copy(inner.matrixWorld).invert()); if (inside.z > 0) inside.z = Math.min(inside.z, BACK - 1.2);
      at.applyMatrix4(inner.matrixWorld);
      camera.position.copy(at); camera.up.copy(up); camera.lookAt(aim.lerp(goal, k)); camera.fov = lerp(45, follow.camera.fov, k);
      // The order form lies over the left of the picture, so its middle moves to the right.
      const shift = (handheld ? 0.2 : 0.15) * (1 - smoothstep(out, 0, 0.5));
      if (shift > 1e-4) camera.setViewOffset(1000 * camera.aspect, 1000, -shift * 1000 * camera.aspect, 0, 1000 * camera.aspect, 1000); else if (view?.enabled) camera.clearViewOffset();
      camera.updateProjectionMatrix(); camera.updateMatrixWorld();

      turning.rotation.y = now.yaw - WAY; rolling.rotation.set(0, now.yaw - WAY, 0, 'YXZ');
      const reach = Math.min(now.ahead, FOOT - 1.4), slope = Math.atan2(deckAt(reach + 1) - deckAt(reach - 1), 2);
      rolling.position.set(0, deckAt(reach) + 0.02, -reach); rolling.rotation.x = slope;
      uniforms.uCraft.value.set(0, -now.ahead, now.yaw - WAY, now.y);
    },
    top(x, z) {
      at.set(x - group.position.x, 0, z - group.position.z).applyAxisAngle(up, -WAY);
      return Math.abs(at.x) < HALF + 1 && at.z > FRONT - 1 && at.z < BACK + 1 ? roofAt(Math.min(Math.abs(at.x), HALF)) : 0;
    },
    update(dt) {
      wind += dt; uniforms.uSeen.value = seen > 0 ? 1 : 0; shafts.visible = seen > 0;
      if (--seen < 0) { rolling.position.set(0, FLOOR, 0); rolling.rotation.set(0, 0, 0); turning.rotation.y = 0; uniforms.uCraft.value.set(0, 1e4, 0, 0); }
      flag.rotation.set(0, 0.75 + Math.sin(wind * 0.7) * 0.16 + Math.sin(wind * 1.9) * 0.05, -0.12 + Math.sin(wind * 1.3) * 0.06);
      boat.position.y = Math.sin(wind * 1.1) * 0.07; boat.rotation.set(Math.sin(wind * 0.8) * 0.03, 0.25 + Math.sin(wind * 0.3) * 0.05, Math.sin(wind * 1.2) * 0.05);
      buoys.forEach((b, i) => { b.position.y = Math.sin(wind * 1.3 + i * 2) * 0.12; b.rotation.set(Math.sin(wind * 1.1 + i) * 0.12, i, Math.cos(wind * 0.9 + i) * 0.12); });
      inner.updateWorldMatrix(true, false); uniforms.uHall.value.copy(inner.matrixWorld).invert();
    },
  };
}

/** One upright sheet of light a roof light, let fall along the sun by the shader. */
function createShafts(): BufferGeometry {
  const position: number[] = [], pane: number[] = [], index: number[] = [];
  for (let i = 0; i < BAYS; i++) for (const s of [-1, 1]) for (const dz of [-LIGHT_LONG * 0.67, 0, LIGHT_LONG * 0.67]) {
    const first = position.length / 3, slope = s * 0.34;
    for (const falls of [0, 0.5, 1]) for (const u of [0, 0.5, 1]) { const x = LIGHT_FROM + (LIGHT_TO - LIGHT_FROM) * u; position.push(s * x, roofAt(x), bayAt(i) + dz); pane.push(falls, slope, u); }
    for (const r of [0, 1]) for (const c of [0, 1]) { const a = first + r * 3 + c; index.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(position), 3)); g.setAttribute('pane', new BufferAttribute(new Float32Array(pane), 3)); g.setIndex(index);
  return g;
}
