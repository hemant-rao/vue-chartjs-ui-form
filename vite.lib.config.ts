import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

const root = import.meta.dirname;

// Library build: ES + UMD bundles, extracted CSS and declaration files.
export default defineConfig({
  plugins: [vue()],
  build: {
    outDir: 'dist-lib',
    emptyOutDir: true,
    sourcemap: true,
    lib: {
      entry: resolve(root, 'src/index.ts'),
      name: 'VueChartJsUiForm',
      formats: ['es', 'umd'],
      fileName: (format) =>
        format === 'es'
          ? 'vue-chartjs-ui-form.js'
          : 'vue-chartjs-ui-form.umd.cjs',
      cssFileName: 'style',
    },
    rollupOptions: {
      external: ['vue', 'chart.js', 'vue-chartjs'],
      output: {
        exports: 'named',
        globals: {
          vue: 'Vue',
          'chart.js': 'Chart',
          'vue-chartjs': 'VueChartJs',
        },
      },
    },
  },
});
