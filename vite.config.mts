import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// Keep both PixiJS lab entries isolated from the production GitHub Pages game.
export default defineConfig({
  base: './',
  build: {
    outDir: 'engine-lab',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        index: resolve(import.meta.dirname, 'engine-lab.html'),
        equipmentUi: resolve(import.meta.dirname, 'equipment-ui-lab.html'),
      },
    },
  },
});