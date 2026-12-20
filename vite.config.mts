import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// The PixiJS migration lab is deliberately built as a separate entry.
// The existing GitHub Pages game (index.html) remains untouched.
export default defineConfig({
  base: './',
  build: {
    outDir: 'engine-lab',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        index: resolve(import.meta.dirname, 'engine-lab.html'),
      },
    },
  },
});
