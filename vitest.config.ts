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
      // A floor, raised as tests are added. Pointer interactions are covered by the e2e tests.
      thresholds: { statements: 70, branches: 55, functions: 70, lines: 70 },
    },
  },
});
