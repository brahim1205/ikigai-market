import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react-swc';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    include: ['src/**/*.a11y.test.ts', 'src/**/*.a11y.test.tsx'],
    exclude: ['node_modules', 'dist'],
  },
});
