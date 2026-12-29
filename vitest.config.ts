import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { conditions: ['@kolom-editor/source'] },
  test: {
    environment: 'jsdom',
    include: ['packages/*/src/**/*.test.{ts,tsx}'],
    setupFiles: ['./vitest.setup.ts'],
    coverage: {
      provider: 'v8',
      include: ['packages/*/src/**/*.{ts,tsx}'],
      exclude: ['**/*.test.{ts,tsx}', '**/index.ts'],
      reporter: ['text', 'lcov'],
    },
  },
});
