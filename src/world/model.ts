import { BoxGeometry, BufferAttribute, BufferGeometry, Color, ConeGeometry, CylinderGeometry, DoubleSide, Mesh, ShaderMaterial, SphereGeometry } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { FRAGMENT, shared, VERTEX } from '../render/glsl.ts';

export interface Turn { x?: number; y?: number; z?: number }

/** Coloured pieces welded into one buffer. A box and a cylinder stand on their `y`. */
export class Model {
  private readonly pieces: BufferGeometry[] = [];

  add(geometry: BufferGeometry, colour: string, x = 0, y = 0, z = 0, turn: Turn = {}): this {
    const g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    if (turn.x) g.rotateX(turn.x);
    if (turn.z) g.rotateZ(turn.z);
    if (turn.y) g.rotateY(turn.y);
    g.translate(x, y, z);
    const n = g.getAttribute('position').count, c = new Color(colour), data = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) data.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new BufferAttribute(data, 3));
    g.deleteAttribute('uv');
    this.pieces.push(g);
    return this;
  }
  box(colour: string, w: number, h: number, d: number, x = 0, y = 0, z = 0, turn?: Turn): this {
    return this.add(new BoxGeometry(w, h, d).translate(0, h / 2, 0), colour, x, y, z, turn);
  }
  post(colour: string, low: number, high: number, h: number, x = 0, y = 0, z = 0, sides = 12, turn?: Turn): this {
    return this.add(new CylinderGeometry(high, low, h, sides).translate(0, h / 2, 0), colour, x, y, z, turn);
  }
  spire(colour: string, r: number, h: number, x = 0, y = 0, z = 0, sides = 8, turn?: Turn): this {
    return this.add(new ConeGeometry(r, h, sides).translate(0, h / 2, 0), colour, x, y, z, turn);
  }
  ball(colour: string, r: number, x = 0, y = 0, z = 0, squash: [number, number, number] = [1, 1, 1], turn?: Turn): this {
    return this.add(new SphereGeometry(r, 20, 14).scale(...squash), colour, x, y, z, turn);
  }
  /** A gabled prism, its ridge along x. */
  gable(colour: string, w: number, h: number, d: number, x = 0, y = 0, z = 0, turn?: Turn): this {
    const a = w / 2, b = d / 2, g = new BufferGeometry();
    const q = [[-a, 0, b], [a, 0, b], [a, h, 0], [-a, h, 0], [a, 0, -b], [-a, 0, -b]] as const;
    const faces = [[0, 1, 2], [0, 2, 3], [4, 5, 3], [4, 3, 2], [1, 4, 2], [5, 0, 3]];
    g.setAttribute('position', new BufferAttribute(new Float32Array(faces.flat().flatMap(i => [...q[i]!])), 3));
    g.computeVertexNormals();
    return this.add(g, colour, x, y, z, turn);
  }
  build(): BufferGeometry { return mergeGeometries(this.pieces)!; }
}

/** The one material of everything modelled: vertex colour under the poster's light. */
export function solid(): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: { ...shared }, side: DoubleSide, vertexColors: true,
    vertexShader: /* glsl */ `
      ${VERTEX} varying vec3 vTint;
      void main(){
        mat4 m = modelMatrix;
        #ifdef USE_INSTANCING
          m = m * instanceMatrix;
        #endif
        vTint = color; vNormalW = normalize(mat3(m) * normal);
        gl_Position = place((m * vec4(position, 1.)).xyz);
      }`,
    fragmentShader: /* glsl */ `
      ${FRAGMENT} varying vec3 vTint;
      void main(){
        if (uCasting > .5) { gl_FragColor = vec4(1.); return; }
        vec3 n = normalize(vNormalW); if (!gl_FrontFacing) n = -n;
        float brush = noise(vWorld.xz * .35 + vWorld.y * .3) - .5;
        float open = landShade(vWorld + uSun * 4.) * castShade(vWorld + n * .5);
        gl_FragColor = vec4(haze(paint(vTint, n, open, brush * .08), vWorld), 1.);
      }`,
  });
}

export function place(geometry: BufferGeometry, material: ShaderMaterial, x: number, y: number, z: number, turn = 0): Mesh {
  const mesh = new Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.rotation.y = turn;
  return mesh;
}
