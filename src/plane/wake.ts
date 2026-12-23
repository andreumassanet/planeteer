import { Group, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, CircleGeometry, ShaderMaterial, Vector3 } from 'three';
import { FRAGMENT, shared, VERTEX } from '../render/glsl.ts';
import type { Flight } from './flight.ts';
import { Ribbon } from './trails.ts';

const DROPS = 90;

/** White water: the furrow of the floats, and the spray of a landing. */
export class Wake {
  readonly group = new Group();
  private readonly furrows = [-1.6, 1.6].map(x => ({ x, ribbon: new Ribbon({ points: 70, every: 0.09, width: 0.5, spread: 0.55, flat: true, opacity: 0.85 }) }));
  private readonly drops = Array.from({ length: DROPS }, () => ({ at: new Vector3(), go: new Vector3(), life: 0, size: 1 }));
  private readonly data = new InstancedBufferAttribute(new Float32Array(DROPS * 4), 4);
  private readonly spray: Mesh<InstancedBufferGeometry, ShaderMaterial>;
  private next = 0;
  /** Units the water last touched stands over the sea. */
  private level = 0;

  constructor() {
    const disc = new CircleGeometry(1, 9), g = new InstancedBufferGeometry();
    g.setAttribute('position', disc.getAttribute('position')); g.setIndex(disc.index); g.setAttribute('iDrop', this.data);
    this.spray = new Mesh(g, new ShaderMaterial({
      uniforms: { ...shared },
      vertexShader: `${VERTEX} attribute vec4 iDrop; void main(){ vec3 r = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), u = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]); vNormalW = vec3(0, 1, 0); gl_Position = place(iDrop.xyz + (r * position.x + u * position.y) * iDrop.w); }`,
      fragmentShader: `${FRAGMENT} void main(){ gl_FragColor = vec4(haze(vec3(1., .985, .93) * mix(uShadeTint, uSunTint, .8), vWorld), 1.); }`,
    }));
    this.spray.frustumCulled = false;
    this.group.add(this.spray, ...this.furrows.map(f => f.ribbon.mesh));
  }

  private throw(flight: Flight, power: number, x: number): void {
    const d = this.drops[this.next = (this.next + 1) % DROPS]!, c = Math.cos(flight.yaw), s = Math.sin(flight.yaw);
    const out = Math.sign(x) * (2 + Math.random() * 6) * power, back = Math.random() * 5;
    d.at.set(x * c + back * s, this.level + 0.3, -x * s + back * c);
    d.go.set(out * c - flight.speed * 0.45 * s, (3 + Math.random() * 8) * power, -out * s - flight.speed * 0.45 * c);
    d.life = 0.55 + Math.random() * 0.5; d.size = 0.12 + Math.random() * 0.34 * power;
  }

  update(flight: Flight, eye: Vector3, dt: number): void {
    const fast = flight.afloat ? Math.min(flight.speed / 26, 1) : 0, c = Math.cos(flight.yaw), s = Math.sin(flight.yaw);
    if (flight.afloat) this.level = flight.y - flight.waterline;
    for (const { x, ribbon } of this.furrows) ribbon.update(at.set(x * c + 2 * s, this.level + 0.12, -x * s + 2 * c), fast, eye, flight.moved, dt);
    if (flight.touch === 'splash') for (let i = 0; i < 46; i++) this.throw(flight, 1.25, i % 2 ? 1.6 : -1.6);
    else if (fast > 0.25 && Math.random() < fast * dt * 70) this.throw(flight, 0.3 + fast * 0.5, Math.random() < 0.5 ? 1.6 : -1.6);
    let n = 0;
    for (const d of this.drops) {
      if (d.life <= 0) continue;
      d.life -= dt; d.go.y -= 20 * dt; d.at.addScaledVector(d.go, dt); d.at.x -= flight.moved.x; d.at.z -= flight.moved.z;
      if (d.at.y < this.level) { d.life = 0; continue; }
      this.data.setXYZW(n++, d.at.x, d.at.y, d.at.z, d.size * Math.min(d.life * 4, 1));
    }
    this.spray.geometry.instanceCount = n; this.spray.visible = n > 0; this.data.needsUpdate = true;
  }
}
const at = new Vector3();
