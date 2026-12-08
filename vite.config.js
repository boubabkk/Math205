import { defineConfig } from 'vite';

export default defineConfig({
  base: '/math205/',
  build: { outDir: 'dist', chunkSizeWarningLimit: 900 },
  test: { include: ['tests/**/*.test.js'], environment: 'node' },
});
