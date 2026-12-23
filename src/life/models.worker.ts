/** Builds every model that moves, away from the frame. */
import { type BufferAttribute, ColorManagement } from 'three';
import { BEASTS } from './beasts.ts';
import { BOATS } from './boats.ts';
import { FLYERS } from './flyers.ts';
import { Yard } from './shapes.ts';

ColorManagement.enabled = false;
export interface Shaped { kind: string; position: Float32Array; normal: Float32Array; tint: Float32Array }
self.onmessage = () => {
  for (const [kind, draw] of Object.entries({ ...BOATS, ...FLYERS, ...BEASTS })) {
    const yard = new Yard(); draw(yard);
    const geometry = yard.build(), get = (n: string): Float32Array<ArrayBuffer> => new Float32Array((geometry.getAttribute(n) as BufferAttribute).array);
    const position = get('position'), normal = get('normal'), tint = get('tint'), shaped: Shaped = { kind, position, normal, tint };
    (self as unknown as Worker).postMessage(shaped, [position.buffer, normal.buffer, tint.buffer]);
  }
};
