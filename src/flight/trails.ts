import { BufferAttribute, BufferGeometry, DoubleSide, Mesh, ShaderMaterial, Vector3 } from 'three';
import { shared } from '../render/glsl.ts';

const POINTS = 90;

/** The two white strokes a hard turn draws off the wing tips. */
export class Trails {
  readonly mesh: Mesh;
  private readonly past: { at: Vector3; strength: number }[][] = [[], []];
  private readonly position = new BufferAttribute(new Float32Array(POINTS * 2 * 2 * 3), 3);
  private readonly alpha = new BufferAttribute(new Float32Array(POINTS * 2 * 2), 1);
  private wait = 0;

  constructor() {
    const g = new BufferGeometry(), index: number[] = [];
    for (let t = 0; t < 2; t++) for (let i = 0; i < POINTS - 1; i++) { const a = (t * POINTS + i) * 2; index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    g.setAttribute('position', this.position); g.setAttribute('strength', this.alpha); g.setIndex(index);
    this.mesh = new Mesh(g, new ShaderMaterial({
      uniforms: { uEye: shared.uEye }, transparent: true, depthWrite: false, side: DoubleSide,
      vertexShader: 'uniform vec3 uEye; attribute float strength; varying float vA; void main(){ vA = strength; vec3 w = position; vec2 d = w.xz - uEye.xz; w.y -= dot(d, d) / 130000.; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }',
      fragmentShader: 'varying float vA; void main(){ gl_FragColor = vec4(1., .98, .92, vA); }',
    }));
    this.mesh.frustumCulled = false;
  }

  update(tips: Vector3[], strength: number, eye: Vector3, dt: number): void {
    this.wait -= dt;
    const fresh = this.wait <= 0;
    if (fresh) this.wait = 0.028;
    const way = new Vector3(), side = new Vector3();
    this.past.forEach((list, t) => {
      if (fresh || !list.length) { list.unshift({ at: tips[t]!.clone(), strength }); if (list.length > POINTS) list.pop(); }
      list[0]!.at.copy(tips[t]!);
      for (let i = 0; i < POINTS; i++) {
        const p = list[Math.min(i, list.length - 1)]!, q = list[Math.min(i + 1, list.length - 1)]!;
        way.subVectors(p.at, q.at); side.subVectors(eye, p.at).cross(way).normalize().multiplyScalar(0.05 + i * 0.0035);
        const k = (t * POINTS + i) * 2;
        this.position.setXYZ(k, p.at.x + side.x, p.at.y + side.y, p.at.z + side.z);
        this.position.setXYZ(k + 1, p.at.x - side.x, p.at.y - side.y, p.at.z - side.z);
        const a = p.strength * (1 - i / POINTS) * 0.8;
        this.alpha.setX(k, a); this.alpha.setX(k + 1, a);
      }
    });
    this.position.needsUpdate = this.alpha.needsUpdate = true;
  }
}
