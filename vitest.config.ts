import { defineConfig } from 'vitest/config';
import { resolve } from 'node:path';

export default defineConfig({
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
  },
  resolve: {
    alias: {
      '@': resolve(__dirname, './src'),
      components: resolve(__dirname, './src/components'),
      pages: resolve(__dirname, './src/pages'),
      lib: resolve(__dirname, './src/lib'),
      store: resolve(__dirname, './src/store'),
      i18n: resolve(__dirname, './src/i18n'),
      router: resolve(__dirname, './src/router'),
    },
  },
});