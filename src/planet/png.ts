/**
 * Reads the numbers out of a PNG of 8 bits a channel, the only kind asked for here. A canvas would do it too, but a
 * phone keeps its canvases with the card, and a worker that reads one waits for the picture on the screen.
 */
export interface Numbers { width: number; /** Bytes a pixel. */ step: number; bytes: Uint8Array }

export async function numbersOf(file: ArrayBuffer): Promise<Numbers> {
  const view = new DataView(file), parts: BlobPart[] = [];
  let width = 0, height = 0, step = 0;
  for (let at = 8; at < file.byteLength;) {
    const long = view.getUint32(at), kind = view.getUint32(at + 4);
    if (kind === 0x49484452) {
      width = view.getUint32(at + 8); height = view.getUint32(at + 12);
      step = [1, 0, 3, 0, 2, 0, 4][view.getUint8(at + 17)] ?? 0;
      if (view.getUint8(at + 16) !== 8 || !step || view.getUint8(at + 20)) throw new Error('not that kind of PNG');
    }
    if (kind === 0x49444154) parts.push(new Uint8Array(file, at + 8, long));
    at += long + 12;
  }
  const raw = new Uint8Array(await new Response(new Blob(parts).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
  const row = width * step, bytes = new Uint8Array(row * height);
  for (let y = 0, from = 0, to = 0; y < height; y++) {
    const filter = raw[from++]!;
    for (let i = 0; i < row; i++, to++) {
      const left = i >= step ? bytes[to - step]! : 0, up = y ? bytes[to - row]! : 0;
      let guess = 0;
      if (filter === 1) guess = left;
      else if (filter === 2) guess = up;
      else if (filter === 3) guess = (left + up) >> 1;
      else if (filter === 4) {
        const corner = y && i >= step ? bytes[to - row - step]! : 0, a = Math.abs(up - corner), b = Math.abs(left - corner), c = Math.abs(left + up - corner * 2);
        guess = a <= b && a <= c ? left : b <= c ? up : corner;
      }
      bytes[to] = raw[from++]! + guess;
    }
  }
  return { width, step, bytes };
}

/** The metres in a terrarium tile of 256 pixels. */
export async function metresIn(file: ArrayBuffer): Promise<Float32Array> {
  const { bytes, step } = await numbersOf(file), out = new Float32Array(65536);
  for (let i = 0, k = 0; i < out.length; i++, k += step) out[i] = bytes[k]! * 256 + bytes[k + 1]! + bytes[k + 2]! / 256 - 32768;
  return out;
}
