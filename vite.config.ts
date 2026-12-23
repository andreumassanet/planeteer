import { defineConfig } from 'vite';

// The land cover bucket sends no CORS header, so it is asked for through this origin;
// `vercel.json` does the same in production.
const worldcover = {
  '/worldcover': {
    target: 'https://esa-worldcover.s3.eu-central-1.amazonaws.com', changeOrigin: true,
    rewrite: (path: string) => path.replace(/^\/worldcover/, '/v200/2021/map'),
  },
};

export default defineConfig({
  // three changes far less often than the game: apart, it stays in the browser from one release to the next.
  build: { target: 'es2022', chunkSizeWarningLimit: 900, rollupOptions: { output: { manualChunks: { three: ['three'] } } } },
  worker: { format: 'es' },
  server: { proxy: worldcover, hmr: process.env['STILL'] ? false : undefined },
  preview: { proxy: worldcover },
});
