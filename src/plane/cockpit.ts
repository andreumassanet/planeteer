import { CircleGeometry, Group, Mesh, ShaderMaterial, type BufferGeometry } from 'three';
import { FRAGMENT, shared, VERTEX } from '../render/glsl.ts';
import { cardSpot, dialSpot, SWEEP, type Dial } from './cockpit-dials.ts';
import type { Paintwork } from './liveries.ts';
import { Kit, lathe, sheet, steps, type Point, type Slot } from './parts.ts';
import { BRASS, DARK, IRON, LEATHER, STEEL } from './parts-details.ts';

export interface Cockpit {
  frame: number; group: Group;
  stick(held: { aileron: number; elevator: number; rudder: number }, rpm: number): void;
  gauges(speed: number, altitude: number, heading: number, pitch: number, bank: number): void;
  dispose(): void;
}
/** The seat of an airframe: half the panel's width, and the section of the deck the scuttle runs down to. */
export interface Seat { half: number; edge: number; deck: { z: number; w: number; y: number; top: number }; panel: 'metal' | 'wood' | 'turned'; wheel: boolean }

/** The panel stands this far ahead of the eye, and its top this far under it. */
const AHEAD = 1.02, TOP = -0.2;
const built = new Map<number, { still: BufferGeometry; stick: BufferGeometry; needle: BufferGeometry; small: BufferGeometry; card: BufferGeometry; lever: BufferGeometry }>();
interface Place { dial: Dial | 'horizon'; x: number; y: number; r: number }
const places = (half: number): Place[] => {
  const wide = half > 0.65, side: Place[] = wide ? [{ dial: 'turn', x: -0.665, y: -0.45, r: 0.072 }, { dial: 'clock', x: 0.665, y: -0.45, r: 0.072 }] : [{ dial: 'turn', x: -0.118, y: -0.555, r: 0.05 }, { dial: 'clock', x: 0.118, y: -0.555, r: 0.05 }];
  return [{ dial: 'speed', x: -0.455, y: -0.405, r: 0.092 }, { dial: 'height', x: -0.235, y: -0.375, r: 0.1 }, { dial: 'horizon', x: 0, y: -0.36, r: 0.112 }, { dial: 'climb', x: 0.235, y: -0.375, r: 0.1 }, { dial: 'engine', x: 0.455, y: -0.405, r: 0.092 }, ...side];
};

function build(seat: Seat, eye: Point): NonNullable<ReturnType<typeof built.get>> {
  const still = new Kit(), { half, edge, deck } = seat, across = steps(-1, 1, 24), arch = (u: number): number => TOP + (edge - TOP) * Math.abs(u) ** 2.4;
  const slot: Slot = seat.panel === 'metal' ? 'body' : seat.panel, tint = seat.panel === 'wood' ? '#a8623a' : '#b4bac8';
  still.add(sheet((u, t) => [u * half, arch(u) + (-1.15 - arch(u)) * t, -AHEAD], across, [0, 0.2, 1], { face: [0, 0, 1] }), slot, 0, 0, 0, {}, tint);
  // The scuttle: from the panel's arch down to the deck ahead of it.
  still.add(sheet((u, t) => {
    const a = (1 - (u + 1) / 2) * Math.PI, w = deck.w * Math.cos(a), y = deck.y + deck.top * Math.sin(a) ** 0.8 - eye[1], z = deck.z - eye[2], k = t * t * (3 - 2 * t);
    return [u * half + (w - u * half) * k, arch(u) + 0.02 + (y - 0.03 - arch(u)) * k, -AHEAD + 0.01 + (z + AHEAD) * t];
  }, across, steps(0, 1, 6), { face: [0, 1, 0] }), 'body');
  // Leather over the edge, and the sills that run back past the elbows.
  const roll = across.map((u): Point => [u * half, arch(u) + 0.012, -AHEAD + 0.03]);
  still.pipe(LEATHER, [[-half - 0.03, arch(1) - 0.02, 0.6], [-half - 0.02, arch(1), -0.6], ...roll, [half + 0.02, arch(1), -0.6], [half + 0.03, arch(1) - 0.02, 0.6]], 0.034, 10, false, 2);
  for (const s of [-1, 1]) still.add(sheet((z, t) => [s * half, arch(1) - t * 0.8, z], [-AHEAD, -0.2, 0.6], [0, 1], { face: [-s, 0, 0] }), '#b98a58');

  for (const { dial, x, y, r } of places(half)) {
    const z = -AHEAD + 0.004;
    for (const g of lathe([[0.022, r * 0.98], [0.03, r * 1.04], [0.022, r * 1.13], [0, r * 1.16]], 36, true)) still.add(g, seat.panel === 'wood' ? BRASS : dial === 'horizon' ? BRASS : IRON, x, y, z);
    for (let i = 0; i < 4; i++) { const a = (i + 0.5) * (Math.PI / 2); still.ball(STEEL, r * 0.07, x + Math.cos(a) * r * 1.34, y + Math.sin(a) * r * 1.34, z, [1, 1, 0.4], undefined, 6); }
    if (dial !== 'horizon') still.add(sheet((a, t) => [x + Math.sin(a) * t * r, y + Math.cos(a) * t * r, z + 0.002], steps(0, Math.PI * 2, 36), [0, 1], { face: [0, 0, 1], spot: (a, t) => dialSpot(dial, Math.sin(a) * t, Math.cos(a) * t) }), 'dial');
    else still.lit(0.8, () => {
      // The little aeroplane that never moves.
      for (const s of [-1, 1]) still.add(sheet((u, t) => [x + s * r * (0.2 + 0.42 * u), y + (t - 0.5) * r * 0.09, z + 0.02], [0, 1], [0, 1], { face: [0, 0, 1] }), '#f8b03a');
      still.ball('#f8b03a', r * 0.075, x, y, z + 0.02, [1, 1, 0.3], undefined, 10);
    });
  }
  // The compass on the coaming.
  for (const g of lathe([[-0.062, 0.05], [-0.062, 0.066], [-0.04, 0.074], [0.03, 0.074], [0.05, 0.05], [0.055, 0]], 24, true)) still.add(g, DARK, 0, TOP + 0.075, -AHEAD - 0.06, { y: Math.PI });
  still.strut(DARK, [0, TOP - 0.01, -AHEAD - 0.05], [0, TOP + 0.03, -AHEAD - 0.05], 0.09, 0.1);
  still.lit(1, () => { still.add(sheet((u, t) => [(u - 0.5) * 0.005, TOP + 0.032 + t * 0.03, -AHEAD + 0.024], [0, 1], [0, 1], { face: [0, 0, 1] }), '#ee5a3c'); });
  // Switches, the throttle's slot, and a card with the day's heading.
  for (const x of half > 0.65 ? [-0.78, -0.74, -0.7, 0.7, 0.74, 0.78] : [-0.29, -0.25, 0.25, 0.29]) still.ball(STEEL, 0.011, x, -0.545, -AHEAD + 0.004, [1, 1, 0.4], undefined, 6).rod(BRASS, [x, -0.545, -AHEAD], [x, -0.525, -AHEAD + 0.03], 0.005, 6);
  still.strut(IRON, [-half + 0.07, -0.8, -0.86], [-half + 0.07, -0.53, -0.86], 0.16, 0.05);

  const stick = new Kit();
  if (seat.wheel) {
    stick.pipe(LEATHER, steps(-0.62, Math.PI + 0.62, 16).map((a): Point => [Math.cos(a) * 0.19, Math.sin(a) * 0.17 + 0.62, 0]), 0.019, 9, false, 2);
    stick.rod(STEEL, [-0.17, 0.6, 0], [0.17, 0.6, 0], 0.013).rod(STEEL, [0, 0.62, 0], [0, 0.6, -0.22], 0.022, 10).ball('accent', 0.036, 0, 0.6, 0.004, [1, 1, 0.5]);
  } else {
    stick.pipe(STEEL, [[0, 0, 0.02], [0, 0.35, -0.02], [0, 0.6, 0]], 0.016, 8).pipe(LEATHER, [[0, 0.56, -0.004], [0, 0.64, 0.004], [0, 0.72, 0.006]], 0.027, 10).ball('accent', 0.03, 0, 0.725, 0.006, [1, 0.8, 1], undefined, 14).hoop(BRASS, 0.026, 0.006, 0, 0.6, 0, { x: Math.PI / 2 }, 16);
  }
  const pointer = (wide: number): BufferGeometry => {
    const k = new Kit();
    k.lit(1, () => { k.add(sheet((u, t) => [(u - 0.5) * wide * (1 - 0.75 * t), -0.2 + t * 0.96, 0], [0, 1], [0, 1], { face: [0, 0, 1] }), '#ff9f3d'); });
    return k.ball('#ff9f3d', 0.11, 0, 0, 0, [1, 1, 0.12], undefined, 12).build();
  };
  const card = new Kit().add(sheet((u, t) => [Math.sin(u * Math.PI * 2) * 0.064, (t - 0.5) * 0.062, Math.cos(u * Math.PI * 2) * 0.064], steps(0, 1, 40), [0, 1], { spot: (u, t) => cardSpot(u, t) }), 'dial').build();
  const lever = new Kit().rod(STEEL, [0, 0, 0], [0, 0.3, 0], 0.011).ball('accent', 0.032, 0, 0.31, 0, undefined, undefined, 14).build();
  return { still: still.build(), stick: stick.build(), needle: pointer(0.13), small: pointer(0.2), card, lever };
}

/** Sky over earth behind a round glass, tilted by the plane. */
const createHorizon = (): ShaderMaterial => new ShaderMaterial({
  uniforms: { ...shared, uPitch: { value: 0 }, uBank: { value: 0 } },
  vertexShader: `${VERTEX} varying vec2 vP; void main(){ vP = position.xy; vNormalW = normalize(mat3(modelMatrix) * vec3(0., 0., 1.)); gl_Position = place((modelMatrix * vec4(position, 1.)).xyz); }`,
  fragmentShader: /* glsl */ `
    ${FRAGMENT} uniform float uPitch, uBank; varying vec2 vP;
    float line(float d, float w){ float f = fwidth(d) * .7; return smoothstep(w + f, w - f, abs(d)); }
    void main(){
      if (uCasting > .5) discard;
      float c = cos(uBank), s = sin(uBank); vec2 p = mat2(c, -s, s, c) * vP; float up = p.y + clamp(uPitch * 1.5, -.62, .62), w = fwidth(up);
      vec3 col = mix(vec3(.72, .43, .27), vec3(.45, .73, .8), smoothstep(-w, w, up));
      col = mix(col, vec3(1., .94, .81), line(up, .022));
      for (int i = -2; i <= 2; i++) if (i != 0) col = mix(col, vec3(1., .94, .81), line(up - float(i) * .26, .014) * step(abs(p.x), i % 2 == 0 ? .26 : .15));
      float r = length(vP), a = atan(p.x, p.y), t = abs(fract(a / .5236 + .5) - .5) * .5236;
      col = mix(col, vec3(1., .94, .81), step(.84, r) * step(t, .035) * step(abs(a), 1.7));
      col = mix(col, vec3(.97, .69, .23), step(abs(vP.x), (vP.y - .72) * .5) * step(vP.y, .84));
      gl_FragColor = vec4(col * mix(mix(uShadeTint, uSunTint, .72), vec3(.95, .82, .62), uNight), 1.);
    }`,
});

export function createCockpit(frame: number, eye: Point, seat: Seat, paint: Paintwork): Cockpit {
  if (!built.has(frame)) built.set(frame, build(seat, eye));
  const g = built.get(frame)!, group = new Group(), glass = createHorizon(), disc = new CircleGeometry(1, 40), needles = {} as Record<Dial, Mesh>;
  const put = (geometry: BufferGeometry, x = 0, y = 0, z = 0, size = 1): Mesh => { const m = new Mesh(geometry, paint.material); m.position.set(x, y, z); m.scale.setScalar(size); m.frustumCulled = false; group.add(m); return m; };
  group.position.set(...eye);
  put(g.still);
  for (const { dial, x, y, r } of places(seat.half)) {
    if (dial === 'horizon') { const m = put(disc, x, y, -AHEAD + 0.008, r); m.material = glass; }
    else needles[dial] = put(r < 0.08 ? g.small : g.needle, x, y, -AHEAD + 0.016, r * 0.98);
  }
  const card = put(g.card, 0, TOP + 0.075, -AHEAD - 0.055), stick = put(g.stick, 0, seat.wheel ? -1.16 : -1.1, seat.wheel ? -0.82 : -0.72), lever = put(g.lever, -seat.half + 0.07, -0.72, -0.86), hour = put(g.small, needles.clock.position.x, needles.clock.position.y, -AHEAD + 0.014, needles.clock.scale.x * 0.62);
  let climb = 0;
  return {
    frame, group,
    stick(held, rpm) {
      if (seat.wheel) { stick.position.z = -0.82 + held.elevator * 0.05; turnAbout(stick, -held.aileron * 0.7, 0.6); }
      else stick.rotation.set(held.elevator * 0.13, 0, -held.aileron * 0.2);
      needles.engine.rotation.z = SWEEP - rpm * SWEEP * 1.7; lever.rotation.x = 0.35 - rpm * 0.75;
    },
    gauges(speed, altitude, heading, pitch, bank) {
      const sweep = (v: number): number => SWEEP - Math.min(Math.max(v, 0), 1) * SWEEP * 2;
      needles.speed.rotation.z = sweep(speed); needles.height.rotation.z = sweep(altitude);
      climb += (Math.sin(pitch) * speed - climb) * 0.08; needles.climb.rotation.z = Math.PI / 2 - Math.max(Math.min(climb * 5, 2.3), -2.3);
      needles.turn.rotation.z = -Math.max(Math.min(bank, 0.95), -0.95);
      const now = new Date(), minutes = now.getMinutes() + now.getSeconds() / 60;
      needles.clock.rotation.z = (-minutes / 60) * Math.PI * 2; hour.rotation.z = (-(now.getHours() + minutes / 60) / 12) * Math.PI * 2;
      card.rotation.y = -heading; glass.uniforms.uPitch!.value = pitch; glass.uniforms.uBank!.value = bank;
    },
    dispose() { glass.dispose(); disc.dispose(); },
  };
}

/** Turns a wheel about its own hub, `up` over its origin. */
function turnAbout(mesh: Mesh, angle: number, up: number): void {
  mesh.rotation.z = angle; mesh.position.x = Math.sin(angle) * up; mesh.position.y = -1.16 + up - Math.cos(angle) * up;
}
