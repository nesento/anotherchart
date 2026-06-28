import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// Builds the multi-page demo SITE (site/) — separate from the library build in
// vite.config.ts. `base: './'` emits relative asset paths so the site works
// under any GitHub Pages base path without configuration.
export default defineConfig({
  root: 'site',
  base: './',
  resolve: {
    alias: { anotherchart: resolve(__dirname, 'src/index.ts') },
  },
  server: {
    fs: { allow: [resolve(__dirname)] }, // allow importing ../src and ../examples
  },
  build: {
    outDir: resolve(__dirname, 'site-dist'),
    emptyOutDir: true,
    rollupOptions: {
      input: {
        home: resolve(__dirname, 'site/index.html'),
        timeline: resolve(__dirname, 'site/timeline/index.html'),
      },
    },
  },
});
