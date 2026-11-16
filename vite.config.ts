import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

// Demo site build. The publishable library lives in vite.lib.config.ts.
export default defineConfig({
  plugins: [vue()],
  base: './',
  server: {
    port: 5173,
    open: false,
  },
  preview: {
    port: 4173,
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    target: 'es2020',
  },
});
