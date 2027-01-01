/** What the graphics card of a phone may lack. */
import { handheld } from '../plane/touch.ts';

/** Whether it blends between the points of a map of floats by itself. */
export const BLENDS = !handheld || ((): boolean => {
  const gl = document.createElement('canvas').getContext('webgl2'), able = Boolean(gl?.getExtension('OES_texture_float_linear'));
  gl?.getExtension('WEBGL_lose_context')?.loseContext();
  return able;
})();

/** Units above the sea at a point of a layer of `uHeights`, which is `wide` texels across. */
export const tallGlsl = (wide: number): string => BLENDS ? 'float tallAt(vec3 at){ return textureLod(uHeights, at, 0.).r; }' : /* glsl */ `
float tallAt(vec3 at){
  vec2 p = at.xy * ${wide}. - .5, i = floor(p), f = p - i; ivec2 a = ivec2(i) & ${wide - 1}, b = (a + 1) & ${wide - 1}; int l = int(at.z);
  return mix(mix(texelFetch(uHeights, ivec3(a, l), 0).r, texelFetch(uHeights, ivec3(b.x, a.y, l), 0).r, f.x), mix(texelFetch(uHeights, ivec3(a.x, b.y, l), 0).r, texelFetch(uHeights, ivec3(b, l), 0).r, f.x), f.y);
}`;
