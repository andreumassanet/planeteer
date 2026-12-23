/** Where the relay is; empty means the sky is ours alone. */
export const SKY_URL: string = import.meta.env.VITE_SKY_URL ?? (import.meta.env.DEV ? 'ws://localhost:8787' : '');
