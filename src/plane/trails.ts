import { BufferAttribute, BufferGeometry, Color, DoubleSide, Mesh, ShaderMaterial, Vector3 } from 'three';
import { FRAGMENT, shared, VERTEX } from '../render/glsl.ts';

export interface Stroke {
  points: number;
  /** Seconds between points. */
  every: number;
  /** Half the width at the brush, and how much it spreads a second. */
  width: number; spread: number;
  /** Lies on the water instead of facing the eye. */
  flat?: boolean;
  colour?: string;
  opacity: number;
}

/** One brush stroke left behind by something that moves, fading along its length. */
export class Ribbon {
  readonly mesh: Mesh;
  readonly colour: Color;
  private readonly past: { at: Vector3; strength: number; age: number }[] = [];
  private readonly position: BufferAttribute;
  private readonly alpha: BufferAttribute;
  private wait = 0;
  private readonly stroke: Stroke;

  constructor(stroke: Stroke) {
    this.stroke = stroke;
    const n = stroke.points, g = new BufferGeometry(), index: number[] = [];
    for (let i = 0; i < n - 1; i++) { const a = i * 2; index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    this.position = new BufferAttribute(new Float32Array(n * 6), 3); this.alpha = new BufferAttribute(new Float32Array(n * 4), 2);
    g.setAttribute('position', this.position); g.setAttribute('strength', this.alpha); g.setIndex(index);
    this.colour = new Color(stroke.colour ?? '#fffaeb');
    this.mesh = new Mesh(g, new ShaderMaterial({
      uniforms: { ...shared, uColour: { value: this.colour } }, transparent: true, depthWrite: false, side: DoubleSide,
      vertexShader: `${VERTEX} attribute vec2 strength; varying vec2 vA; void main(){ vA = strength; vNormalW = vec3(0, 1, 0); gl_Position = place(position); }`,
      fragmentShader: /* glsl */ `
        ${FRAGMENT} uniform vec3 uColour; varying vec2 vA;
        void main(){
          // A dry brush: the edges and the tail break up into bristles.
          float dry = noise(vec2(vA.y * 7. + 3., vInk.x * .2 + vInk.y * .2)), edge = 1. - abs(vA.y);
          float a = vA.x * smoothstep(.0, .35, edge + (dry - .5) * .5);
          if (a < .01) discard;
          gl_FragColor = vec4(haze(uColour * mix(uShadeTint, uSunTint, .8), vWorld), a);
        }`,
    }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 1;
  }

  clear(): void { this.past.length = 0; this.mesh.visible = false; }
  dispose(): void { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); (this.mesh.material as ShaderMaterial).dispose(); }

  /** `moved` is how far the drawn frame went since the last call: what was left behind stays where it was. */
  update(at: Vector3, strength: number, eye: Vector3, moved: Vector3, dt: number): void {
    const { past, stroke } = this, { points } = stroke;
    for (const p of past) { p.at.x -= moved.x; p.at.z -= moved.z; p.age += dt; }
    if ((this.wait -= dt) <= 0 || !past.length) {
      this.wait = stroke.every;
      const spare = past.length >= points ? past.pop()! : { at: new Vector3(), strength: 0, age: 0 };
      spare.at.copy(at); past.unshift(spare);
    }
    past[0]!.at.copy(at); past[0]!.strength = strength; past[0]!.age = 0;
    this.mesh.visible = past.some(p => p.strength > 0.01);
    if (!this.mesh.visible) return;
    for (let i = 0; i < points; i++) {
      const p = past[Math.min(i, past.length - 1)]!, q = past[Math.min(i + 1, past.length - 1)]!, o = past[Math.max(Math.min(i, past.length - 1) - 1, 0)]!;
      way.subVectors(o.at, q.at);
      if (stroke.flat) side.set(-way.z, 0, way.x); else side.subVectors(eye, p.at).cross(way);
      side.normalize().multiplyScalar(stroke.width + p.age * stroke.spread);
      const a = p.strength * (1 - i / (points - 1)) * stroke.opacity, k = i * 2;
      this.position.setXYZ(k, p.at.x + side.x, p.at.y + side.y, p.at.z + side.z);
      this.position.setXYZ(k + 1, p.at.x - side.x, p.at.y - side.y, p.at.z - side.z);
      this.alpha.setXY(k, a, 1); this.alpha.setXY(k + 1, a, -1);
    }
    this.position.needsUpdate = this.alpha.needsUpdate = true;
  }
}
const way = new Vector3(), side = new Vector3();
