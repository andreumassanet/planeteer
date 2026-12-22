import { BufferAttribute, BufferGeometry, CircleGeometry, Color, CylinderGeometry, DoubleSide, Group, Mesh, ShaderMaterial, Vector3 } from 'three';
import { shared } from '../render/glsl.ts';
import { Model, solid } from '../world/model.ts';

const CREAM = '#fff0cf', RED = '#e4472f', NAVY = '#24335c', GLASS = '#86c5cf', METAL = '#b9bccb';

/** Rings of [z, half width, half height, centre y], skinned into a shell. */
function loft(rings: number[][], sides = 20, power = 2.4): BufferGeometry {
  const points: number[] = [], index: number[] = [];
  rings.forEach(([z, w, h, y]) => {
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), k = (Math.abs(c) ** power + Math.abs(s) ** power) ** (-1 / power);
      points.push(c * k * w!, s * k * h! + y!, z!);
    }
  });
  for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < sides; i++) {
    const a = r * sides + i, b = r * sides + ((i + 1) % sides);
    index.push(a, a + sides, b, b, a + sides, b + sides);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(points), 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** A wing panel along +x: rounded tip, cambered section. Mirrored by `side`. */
function wing(span: number, chord: number, thick: number, sweep: number, rise: number, side: number): BufferGeometry {
  const rings: number[][][] = [], STEPS = 14, SECTION = 14;
  for (let k = 0; k <= STEPS; k++) {
    const t = k / STEPS, c = chord * Math.sqrt(Math.max(1 - Math.max((t - 0.62) / 0.38, 0) ** 2.4, 0.0016)) * (1 - 0.12 * t), x = span * t;
    rings.push(Array.from({ length: SECTION }, (_, i) => {
      const a = (i / SECTION) * Math.PI * 2, u = Math.cos(a), v = Math.sin(a);
      return [side * x, v * thick * (c / chord) * (v > 0 ? 1 : 0.45) * Math.sqrt((1 - u) / 2 + 0.12) + rise * t, u * c * 0.5 + sweep * t];
    }));
  }
  const points = rings.flat(2), index: number[] = [];
  for (let k = 0; k < STEPS; k++) for (let i = 0; i < SECTION; i++) {
    const a = k * SECTION + i, b = k * SECTION + ((i + 1) % SECTION);
    if (side > 0) index.push(a, a + SECTION, b, b, a + SECTION, b + SECTION); else index.push(a, b, a + SECTION, b, b + SECTION, a + SECTION);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(points), 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

function body(): BufferGeometry {
  const m = new Model();
  m.add(loft([[-3.9, 0.05, 0.05, 0], [-3.9, 0.82, 0.82, 0], [-3.6, 1.0, 1.0, 0], [-2.7, 1.04, 1.04, 0], [-2.65, 0.9, 0.95, 0]]), RED);
  m.add(loft([[-2.7, 0.92, 0.98, 0], [-1.6, 1.0, 1.12, 0.1], [0.6, 1.0, 1.12, 0.12], [2.4, 0.74, 0.82, 0.2], [4.4, 0.36, 0.46, 0.4], [5.7, 0.1, 0.22, 0.55]], 24, 3), CREAM);
  m.add(loft([[-2.68, 0.98, 0.17, -0.2], [0.6, 1.06, 0.17, -0.12], [2.4, 0.79, 0.14, 0.02], [4.4, 0.4, 0.1, 0.28], [5.6, 0.12, 0.05, 0.5]], 24, 4), RED);
  m.add(loft([[-1.95, 0.72, 0.05, 1.05], [-1.35, 0.86, 0.42, 1.3], [0.7, 0.86, 0.44, 1.3], [1.9, 0.5, 0.1, 1.0]], 20, 4), GLASS);
  for (const z of [-1.32, -0.3, 0.68]) m.add(loft([[z - 0.07, 0.9, 0.46, 1.3], [z + 0.07, 0.9, 0.46, 1.3]], 20, 4), CREAM);
  for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; m.add(new CylinderGeometry(0.17, 0.17, 0.5, 8), NAVY, Math.sin(a) * 0.55, Math.cos(a) * 0.55, -3.92, { z: -a }); }
  m.add(new CylinderGeometry(0.26, 0.36, 0.4, 16), METAL, 0, 0, -4.05, { x: -Math.PI / 2 });
  for (const s of [-1, 1]) {
    m.add(wing(6.9, 1.95, 0.24, 0.12, 0.32, s), RED, s * 0.2, 1.78, -0.35);
    m.add(wing(1.25, 2.0, 0.27, 0.02, 0.05, s), CREAM, s * 0.2, 1.79, -0.35);
    m.add(wing(2.35, 1.15, 0.1, 0.2, 0.05, s), RED, s * 0.1, 0.72, 5.05);
    // Wing strut, float and its legs.
    const strut = new Vector3(s * 3.5, 1.93, -0.3).sub(new Vector3(s * 0.95, -0.45, -0.3));
    m.add(new CylinderGeometry(0.075, 0.075, strut.length(), 6).translate(0, strut.length() / 2, 0), CREAM, s * 0.95, -0.45, -0.3, { z: -Math.atan2(strut.x, strut.y) });
    m.add(loft([[-4.5, 0.05, 0.08, -2.35], [-3.9, 0.36, 0.34, -2.5], [-1.8, 0.5, 0.48, -2.62], [0.6, 0.48, 0.46, -2.6], [0.7, 0.44, 0.36, -2.5], [3.4, 0.1, 0.14, -2.28]], 16, 2.8), CREAM, s * 1.55, 0, 0);
    m.add(loft([[-3.95, 0.38, 0.1, -2.5], [-1.8, 0.53, 0.11, -2.6], [0.6, 0.51, 0.11, -2.58], [3.2, 0.14, 0.05, -2.3]], 16, 4), RED, s * 1.55, 0, 0);
    for (const z of [-2.2, 0.5]) m.add(new CylinderGeometry(0.07, 0.07, 1.75, 6), NAVY, s * 1.2, -1.45, z, { z: s * 0.42 });
  }
  m.add(new CylinderGeometry(0.06, 0.06, 3.1, 6), NAVY, 0, -2.15, -2.2, { z: Math.PI / 2 }).add(new CylinderGeometry(0.06, 0.06, 3.1, 6), NAVY, 0, -2.15, 0.5, { z: Math.PI / 2 });
  m.add(wing(2.1, 1.7, 0.1, 0.55, 0, 1).rotateZ(Math.PI / 2), RED, 0, 0.55, 4.95);
  m.add(wing(2.12, 0.5, 0.115, 0.55, 0, 1).rotateZ(Math.PI / 2), CREAM, 0, 0.55, 5.2);
  return m.build();
}

export interface Plane { group: Group; blades: Mesh; disc: Mesh; tips: [Vector3, Vector3]; spin(seconds: number): void }

export function createPlane(): Plane {
  const group = new Group(), shell = new Mesh(body(), solid());
  const blades = new Mesh(new Model().box('#3a3f56', 0.26, 1.75, 0.08, 0, 0.1, 0).box('#3a3f56', 0.26, 1.75, 0.08, 0, -1.85, 0).box('#ffc84d', 0.27, 0.3, 0.09, 0, 1.6, 0).box('#ffc84d', 0.27, 0.3, 0.09, 0, -1.87, 0).build(), solid());
  blades.position.z = -4.2;
  const disc = new Mesh(new CircleGeometry(1.9, 40), new ShaderMaterial({
    uniforms: { uTone: { value: new Color('#fff3d6') }, uTime: shared.uTime }, transparent: true, depthWrite: false, side: DoubleSide,
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy / 1.9; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform vec3 uTone; uniform float uTime; varying vec2 vP; void main(){ float a = atan(vP.y, vP.x) * 2. - uTime * 9., r = length(vP); gl_FragColor = vec4(uTone, (.12 + .2 * smoothstep(.55, .9, sin(a))) * step(.16, r) + .3 * step(.9, r)); }',
  }));
  disc.position.z = -4.25;
  group.add(shell, blades, disc);
  for (const o of group.children) o.frustumCulled = false;
  return { group, blades, disc, tips: [new Vector3(-7, 2.1, 0.2), new Vector3(7, 2.1, 0.2)], spin: t => void (blades.rotation.z += t * 31) };
}
