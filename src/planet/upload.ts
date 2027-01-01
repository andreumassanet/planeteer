/**
 * Sends squares of data into textures without the frame ever waiting for them. Writing straight into a texture
 * that is being drawn stalls until the card is done with it: each square goes to a small sheet nothing uses,
 * and the card copies it over in its own time.
 */
import type { Texture, WebGLRenderer } from 'three';

export type Kind = 'floats' | 'bytes' | 'numbers';
export type Upload = (data: Float32Array | Uint8Array | Uint32Array, to: Texture, x: number, y: number, layer?: number, rows?: number) => void;

/** `turns` is how many sheets go round. */
export function createUpload(renderer: WebGLRenderer, kind: Kind, wide: number, high: number, turns = 6): Upload {
  const gl = renderer.getContext() as WebGL2RenderingContext, { state } = renderer, frame = gl.createFramebuffer();
  // Without it nothing can be copied out of a sheet of floats, and they are written where they go.
  const direct = kind === 'floats' && !gl.getExtension('EXT_color_buffer_float');
  const [inner, format, type] = kind === 'floats' ? [gl.R32F, gl.RED, gl.FLOAT] : kind === 'bytes' ? [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE] : [gl.RGBA32UI, gl.RGBA_INTEGER, gl.UNSIGNED_INT];
  const sheets = Array.from({ length: direct ? 0 : turns }, () => {
    const sheet = gl.createTexture();
    state.bindTexture(gl.TEXTURE_2D, sheet);
    gl.texStorage2D(gl.TEXTURE_2D, 1, inner, wide, high);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    return sheet;
  });
  let turn = 0;
  return (data, to, x, y, layer = -1, rows = high) => {
    const sheet = direct ? null : sheets[turn++ % turns]!, target = layer < 0 ? gl.TEXTURE_2D : gl.TEXTURE_2D_ARRAY;
    renderer.initTexture(to);
    const home = (renderer.properties.get(to) as { __webglTexture: WebGLTexture }).__webglTexture;
    state.activeTexture(gl.TEXTURE0);
    state.bindTexture(direct ? target : gl.TEXTURE_2D, direct ? home : sheet);
    for (const [key, value] of [[gl.UNPACK_FLIP_Y_WEBGL, 0], [gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 0], [gl.UNPACK_ALIGNMENT, 1], [gl.UNPACK_ROW_LENGTH, 0], [gl.UNPACK_SKIP_PIXELS, 0], [gl.UNPACK_SKIP_ROWS, 0]] as const) gl.pixelStorei(key, value);
    if (direct) { if (layer < 0) gl.texSubImage2D(target, 0, x, y, wide, rows, format, type, data); else gl.texSubImage3D(target, 0, x, y, layer, wide, rows, 1, format, type, data); return; }
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, wide, rows, format, type, data);
    state.bindFramebuffer(gl.READ_FRAMEBUFFER, frame);
    gl.framebufferTexture2D(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sheet, 0);
    state.bindTexture(target, home);
    if (layer < 0) gl.copyTexSubImage2D(target, 0, x, y, 0, 0, wide, rows); else gl.copyTexSubImage3D(target, 0, x, y, layer, 0, 0, wide, rows);
    state.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
  };
}
