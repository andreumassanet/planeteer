import { BoxGeometry, BufferAttribute, BufferGeometry, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, ShaderMaterial } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { FRAGMENT, shared, VERTEX } from '../render/glsl.ts';
import { stream } from './random.ts';
import type { Region } from './region.ts';

const PITCH = 13.5;

/** Unit house: walls 0..1 high, and a roof whose height is its own unit (`part` 1 pitched, 2 flat). */
function house(flat: boolean): BufferGeometry {
  const tag = (g: BufferGeometry, part: number): BufferGeometry => {
    const out = g.index ? g.toNonIndexed() : g;
    if (out.hasAttribute('uv')) out.deleteAttribute('uv');
    return out.setAttribute('part', new BufferAttribute(new Float32Array(out.getAttribute('position').count).fill(part), 1));
  };
  const walls = tag(new BoxGeometry(1, 1, 1).translate(0, 0.5, 0), 0);
  if (flat) return mergeGeometries([walls, tag(new BoxGeometry(1.05, 0.05, 1.05).translate(0, 1.0, 0), 2), tag(new BoxGeometry(0.34, 0.14, 0.34).translate(0.2, 1.08, -0.18), 2)])!;
  const roof = new BufferGeometry(), a = 0.55, q = [[-a, 0, a], [a, 0, a], [a, 1, 0], [-a, 1, 0], [a, 0, -a], [-a, 0, -a]];
  roof.setAttribute('position', new BufferAttribute(new Float32Array([[0, 1, 2], [0, 2, 3], [4, 5, 3], [4, 3, 2], [1, 4, 2], [5, 0, 3]].flat().flatMap(i => q[i]!)), 3));
  roof.computeVertexNormals();
  return mergeGeometries([walls, tag(roof, 1)])!;
}

const material = (): ShaderMaterial => new ShaderMaterial({
  uniforms: { ...shared },
  vertexShader: /* glsl */ `
    ${VERTEX} attribute vec3 iAt; attribute vec3 iSize; attribute vec2 iLook; attribute float part;
    varying vec3 vLocal, vFace; varying float vPart, vTone; varying float vTall;
    void main(){
      vec3 p = position;
      if (part == 1.) p = vec3(p.x * iSize.x, iSize.y + p.y * iSize.z * .3, p.z * iSize.z); else p *= iSize;
      vec3 n = normalize(part == 1. ? vec3(normal.x, normal.y / .3, normal.z) : normal);
      float c = cos(iLook.x), s = sin(iLook.x); mat3 m = mat3(c, 0., -s, 0., 1., 0., s, 0., c);
      vLocal = p; vFace = normal; vPart = part; vTone = iLook.y; vTall = iSize.y;
      vNormalW = m * n; gl_Position = place(m * p + iAt);
    }`,
  fragmentShader: /* glsl */ `
    ${FRAGMENT} varying vec3 vLocal, vFace; varying float vPart, vTone; varying float vTall;
    void main(){
      if (uCasting > .5) { gl_FragColor = vec4(1.); return; }
      vec3 wall = vTone < .3 ? vec3(.98, .91, .76) : vTone < .5 ? vec3(.95, .78, .52) : vTone < .65 ? vec3(.93, .67, .50) : vTone < .85 ? vec3(1., .96, .87) : vec3(.90, .72, .62);
      vec3 c = wall; float r = distance(uEye, vWorld);
      if (vPart == 1.) c = mix(vec3(.83, .41, .26), vec3(.93, .54, .32), fract(vTone * 7.)) * (1. - .1 * step(.5, fract(vLocal.x * .9)) * step(r, 420.));
      else if (vPart == 2.) c = mix(wall, vec3(.93, .80, .66), .5);
      else if (abs(vFace.y) < .5) {
        float along = abs(vFace.x) > .5 ? vLocal.z : vLocal.x;
        vec2 f = abs(fract(vec2(along / 2.7 + .5, vLocal.y / 3.)) - .5);
        float glass = step(f.x, .17) * step(f.y, .27), blind = step(f.x, .31) * step(f.y, .29);
        vec3 shutter = fract(vTone * 13.) < .6 ? vec3(.20, .46, .38) : vec3(.52, .33, .25);
        vec3 seen = mix(c, shutter, blind); seen = mix(seen, vec3(.24, .29, .42), glass);
        seen = mix(seen, c * .9, step(vTall - .7, vLocal.y));
        c = mix(seen, mix(c, shutter, .2), smoothstep(380., 900., r));
      }
      vec3 n = normalize(vNormalW);
      float open = landShade(vWorld) * castShade(vWorld + n * .6);
      gl_FragColor = vec4(haze(paint(c, n, open, (noise(vWorld.xz * .3) - .5) * .06), vWorld), 1.);
    }`,
});

export function createTowns(region: Region, taken: (x: number, z: number) => boolean): { meshes: Mesh[]; count: number } {
  const next = stream(23), [px, pz] = region.toXZ(39.5712, 2.6467);
  const lists = [false, true].map(() => ({ at: [] as number[], size: [] as number[], look: [] as number[] }));
  let count = 0;
  for (let z = -region.depth / 2; z < region.depth / 2; z += PITCH) for (let x = -region.width / 2; x < region.width / 2; x += PITCH) {
    const block = Math.sin(Math.floor(x / 190) * 12.9 + Math.floor(z / 190) * 78.2) * 0.5, inPalma = Math.hypot(x - px, z - pz);
    const wx = x + (next() - 0.5) * 2.5, wz = z + (next() - 0.5) * 2.5, dice = next(), pick = next(), look = next(), tall = next(), broad = next();
    const built = region.built(wx, wz), lone = built < 0.45 && region.fields(wx, wz) > 0.5 && dice < 0.006;
    if (!lone && (built < 0.45 || dice > 0.95)) continue;
    if (region.coastAt(wx, wz) < 9 || taken(wx, wz)) continue;
    // Streets: every fifth row and column of the grid stays open.
    if (!lone && (Math.round(x / PITCH) % 6 === 0 || Math.round(z / PITCH) % 5 === 0)) continue;
    const reach = 8, hs = [region.heightAt(wx - reach, wz), region.heightAt(wx + reach, wz), region.heightAt(wx, wz - reach), region.heightAt(wx, wz + reach)];
    const low = Math.min(...hs);
    if (low < 0.3 || Math.max(...hs) - low > 9) continue;
    const city = Math.max(0, 1 - inPalma / 620), flat = pick < 0.12 + city * 0.35 && !lone;
    const h = lone ? 5 : 6 + tall * 4 + (flat ? 4 + tall * 9 * (0.4 + city) : 0) + (Math.max(...hs) - low);
    const list = lists[flat ? 1 : 0]!;
    list.at.push(wx, low - 0.5, wz);
    list.size.push(9.5 + broad * 3.4, h, 8.8 + look * 3);
    list.look.push(block * 0.35 + (pick > 0.55 ? Math.PI / 2 : 0), look);
    count++;
  }
  const shader = material();
  const meshes = lists.map(({ at, size, look }, i) => {
    const base = house(i === 1), g = new InstancedBufferGeometry();
    for (const name of ['position', 'normal', 'part']) g.setAttribute(name, base.getAttribute(name));
    g.setAttribute('iAt', new InstancedBufferAttribute(new Float32Array(at), 3));
    g.setAttribute('iSize', new InstancedBufferAttribute(new Float32Array(size), 3));
    g.setAttribute('iLook', new InstancedBufferAttribute(new Float32Array(look), 2));
    const mesh = new Mesh(g, shader);
    mesh.frustumCulled = false;
    return mesh;
  });
  return { meshes, count };
}
