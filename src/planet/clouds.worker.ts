import { GRAINS, sculpt, SHAPES, type Skin } from './cloud-shapes.ts';

export interface Sculpted { shape: number; grain: number; skin: Skin }

// The coarse ones first: a sky full of simple clouds, then their detail.
for (let grain = GRAINS.length - 1; grain >= 0; grain--) SHAPES.forEach(([kind, seed], shape) => {
  const skin = sculpt(kind, seed, GRAINS[grain]!);
  (postMessage as (message: Sculpted, transfer: Transferable[]) => void)({ shape, grain, skin }, [skin.position.buffer, skin.normal.buffer, skin.broad.buffer, skin.index.buffer] as ArrayBuffer[]);
});
