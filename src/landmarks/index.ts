import type { Landmark } from './landmark.ts';

const files = import.meta.glob<{ default: Landmark }>(['./*.ts', '!./index.ts', '!./stand.ts', '!./landmark.ts', '!./parts.ts', '!./build.worker.ts'], { eager: true });

/** Every landmark there is, by the name of its file. */
export const LANDMARKS: ReadonlyMap<string, Landmark> = new Map(Object.entries(files).map(([path, file]) => [path.slice(2, -3), file.default]));
