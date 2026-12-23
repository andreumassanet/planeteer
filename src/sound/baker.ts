/** The worker that bakes the samples: 0 asks for all of them, a sample rate for the room at that rate. */
import { instruments, room } from './instruments.ts';
import { nature } from './nature.ts';
import type { Take } from './synth.ts';

self.onmessage = ({ data }: MessageEvent<number>) => {
  const takes: Record<string, Take> = data ? { room: room(data) } : { ...nature(), ...instruments() };
  postMessage(takes, { transfer: Object.values(takes).flatMap(take => take.map(c => c.buffer)) });
};
