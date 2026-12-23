import { CircleGeometry, Color, DoubleSide, Group, Mesh, ShaderMaterial, Vector3, type BufferGeometry } from 'three';
import { FRAGMENT, shared, VERTEX } from '../render/glsl.ts';
import { gull } from './body-gull.ts';
import { pelican } from './body-pelican.ts';
import { swallow } from './body-swallow.ts';
import { dialSheet } from './cockpit-dials.ts';
import { createCockpit, type Cockpit } from './cockpit.ts';
import { createPaintwork } from './liveries.ts';
import { COLOURS, type PlaneLook } from './look.ts';
import { propeller, type Airframe, type Moving } from './parts-details.ts';

/** The stick from -1 to 1: right roll, nose up, nose right. Throttle 0 idles, below 0 the engine is stopped. */
export interface Controls { aileron: number; elevator: number; rudder: number; throttle: number }

export interface Plane {
  group: Group;
  setLook(look: PlaneLook): void;
  animate(controls: Controls, dt: number): void;
  /** Wing tips and the pilot's eye, in the plane's own frame. They follow the frame of the look. */
  tips: [Vector3, Vector3];
  eye: Vector3;
  /** The y of the plane's frame that rests on the water. */
  readonly waterline: number;
  /** From the middle to each float; 0 for a boat hull. */
  readonly beam: number;
  /** How much of the hangar's lamps falls on it, 0 to 1. */
  lamplit: number;
  /** The view from the seat: what blocks the eye goes, the cockpit comes. */
  inside(on: boolean): void;
  /** Speed and altitude from 0 to 1 of their dials; heading (clockwise from north), pitch (nose up) and bank (right wing down) in radians. */
  gauges(speed: number, altitude: number, heading: number, pitch: number, bank: number): void;
  dispose(): void;
}

const BUILD: (() => Airframe)[] = [gull, swallow, pelican], frames: Airframe[] = [], props = new Map<string, BufferGeometry>();
/** Built once and kept: a change of look only swaps them. */
export const airframe = (index: number): Airframe => (frames[index] ??= (BUILD[index] ?? gull)());
/** Builds the airframes ahead of the hangar, one a call, so that a change of frame never waits. */
export const warmPlanes = (): boolean => { const i = [0, 1, 2].find(n => !frames[n]); if (i !== undefined) airframe(i); return i !== undefined; };
const propOf = (frame: number, style: number): BufferGeometry => {
  const key = `${frame}${style}`, { radius, spinner } = airframe(frame).prop;
  if (!props.has(key)) props.set(key, propeller(style, radius, spinner));
  return props.get(key)!;
};
const circle = new CircleGeometry(1, 48), AXIS = new Vector3(0, 0, -1);

/** The blades at speed: a pale wash with two soft arms and a ring of tip colour. */
const createDisc = (): ShaderMaterial => new ShaderMaterial({
  uniforms: { ...shared, uTone: { value: new Color() }, uSpin: { value: 0 }, uTurn: { value: 0 } }, transparent: true, depthWrite: false, side: DoubleSide,
  vertexShader: `${VERTEX} varying vec2 vP; void main(){ vP = position.xy; vNormalW = vec3(0.); gl_Position = place((modelMatrix * vec4(position, 1.)).xyz); }`,
  fragmentShader: /* glsl */ `
    ${FRAGMENT} uniform vec3 uTone; uniform float uSpin, uTurn; varying vec2 vP;
    void main(){
      if (uCasting > .5) discard;
      float r = length(vP), arms = sin(atan(vP.y, vP.x) * 2. - uTurn), w = fwidth(r);
      float a = .1 + .16 * smoothstep(.45, .85, arms), ring = smoothstep(.86 - w, .86, r);
      vec3 c = mix(vec3(1., .95, .84), uTone, ring) * mix(uShadeTint, uSunTint, .8);
      a = mix(a * smoothstep(.12, .3, r), .26 + .16 * smoothstep(.45, .85, arms), ring) * smoothstep(1., 1. - w * 1.5, r);
      gl_FragColor = vec4(haze(c, vWorld), a * uSpin);
    }`,
});


export function createPlane(first: PlaneLook): Plane {
  const paint = createPaintwork(dialSheet()), washed = createDisc(), group = new Group(), body = new Group();
  const make = (): Mesh => { const m = new Mesh(circle, paint.material); m.frustumCulled = false; body.add(m); return m; };
  const outer = make(), near = make(), glass = make(), screen = make(), blades = make(), port = make(), starboard = make(), elevator = make(), rudder = make(), disc = make();
  glass.material = screen.material = paint.glass; glass.renderOrder = 2; screen.renderOrder = 3; disc.material = washed; disc.renderOrder = 4;
  group.add(body);
  const tips: [Vector3, Vector3] = [new Vector3(), new Vector3()], eye = new Vector3();
  let frame = airframe(0), look = first, cockpit: Cockpit | undefined, within = false, turn = 0, rate = 0, held = { aileron: 0, elevator: 0, rudder: 0 };

  const hinge = (mesh: Mesh, piece: Moving, angle: number): void => {
    mesh.quaternion.setFromAxisAngle(piece.hinge.axis, angle);
    mesh.position.copy(piece.hinge.at).applyQuaternion(mesh.quaternion).negate().add(piece.hinge.at);
  };
  const pose = (): void => {
    // Both axes run outwards, so the two ailerons turn against each other by turning the same way.
    hinge(port, frame.ailerons[0], -held.aileron * 0.38); hinge(starboard, frame.ailerons[1], -held.aileron * 0.38);
    hinge(elevator, frame.elevator, -held.elevator * 0.42); hinge(rudder, frame.rudder, held.rudder * 0.45);
  };
  const seat = (): void => {
    near.visible = !within; paint.glass.uniforms.uClear!.value = within ? 0.4 : 1; glass.visible = !within && !!frame.glass;
    if (!within && !cockpit) return;
    if (cockpit?.frame !== look.frame) { cockpit?.dispose(); if (cockpit) group.remove(cockpit.group); cockpit = undefined; }
    if (within && !cockpit) { cockpit = createCockpit(look.frame, frame.eye, frame.seat, paint); group.add(cockpit.group); }
    if (cockpit) cockpit.group.visible = within;
  };

  const plane: Plane = {
    group, tips, eye,
    get lamplit() { return paint.material.uniforms.uLamps!.value as number; }, set lamplit(v) { paint.material.uniforms.uLamps!.value = v; },
    get waterline() { return frame.waterline; },
    get beam() { return frame.beam; },
    setLook(next) {
      look = next; frame = airframe(next.frame);
      outer.geometry = frame.outer; near.geometry = frame.near; glass.geometry = frame.glass ?? circle; screen.geometry = frame.screen;
      port.geometry = frame.ailerons[0].geometry; starboard.geometry = frame.ailerons[1].geometry; elevator.geometry = frame.elevator.geometry; rudder.geometry = frame.rudder.geometry;
      blades.geometry = propOf(next.frame, next.prop);
      blades.position.set(...frame.prop.at); disc.position.set(...frame.prop.at); disc.position.z -= 0.02; disc.scale.setScalar(frame.prop.radius);
      paint.plan(frame.plan); paint.dress(next);
      washed.uniforms.uTone!.value.set(next.prop === 2 ? '#f9c54d' : (COLOURS[next.colours[2]] ?? COLOURS[0]).hex);
      tips.forEach((t, i) => t.set(...frame.tips[i]!)); eye.set(...frame.eye);
      pose(); seat();
    },
    animate(c, dt) {
      const ease = 1 - Math.exp(-dt * 9), want = c.throttle < 0 ? 0 : 7 + 30 * Math.min(c.throttle, 1);
      held = { aileron: held.aileron + (c.aileron - held.aileron) * ease, elevator: held.elevator + (c.elevator - held.elevator) * ease, rudder: held.rudder + (c.rudder - held.rudder) * ease };
      rate += (want - rate) * (1 - Math.exp(-dt * 1.6)); turn = (turn + rate * dt) % (Math.PI * 200);
      blades.setRotationFromAxisAngle(AXIS, turn);
      const spin = Math.min(Math.max((rate - 5) / 14, 0), 1);
      washed.uniforms.uSpin!.value = spin; washed.uniforms.uTurn!.value = -turn * 0.31; disc.visible = spin > 0.01;
      pose(); cockpit?.stick(held, Math.max(rate / 37, 0));
    },
    inside(on) { within = on; seat(); },
    gauges(...values) { cockpit?.gauges(...values); },
    dispose() { cockpit?.dispose(); paint.dispose(); washed.dispose(); group.removeFromParent(); },
  };
  plane.setLook(first);
  return plane;
}
