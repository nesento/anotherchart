import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import dts from 'vite-plugin-dts';

// Dual purpose:
//  - `vite`        -> dev server for the demo (index.html at root)
//  - `vite build`  -> library build to dist/ (ESM + UMD + bundled .d.ts)
export default defineConfig({
  build: {
    lib: {
      entry: resolve(__dirname, 'src/index.ts'),
      name: 'AnotherChart',          // UMD global
      fileName: 'anotherchart',
      formats: ['es', 'umd'],
    },
    rollupOptions: {
      // chart.js is a peer dependency — consumers provide it, we don't bundle it.
      external: ['chart.js'],
      output: { globals: { 'chart.js': 'Chart' } },
    },
  },
  plugins: [dts({ rollupTypes: true })],
  test: {
    environment: 'node',
  },
});
