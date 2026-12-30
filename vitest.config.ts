import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { conditions: ['@lipikit/source'] },
  test: {
    environment: 'jsdom',
    include: ['{packages,examples}/*/src/**/*.test.{ts,tsx}'],
    setupFiles: ['./vitest.setup.ts'],
    coverage: {
      provider: 'v8',
      include: ['packages/*/src/**/*.{ts,tsx}'],
      exclude: ['**/*.test.{ts,tsx}', '**/test-*.ts{,x}', '**/index.ts'],
      reporter: ['text', 'lcov'],
      thresholds: { statements: 80, branches: 70, functions: 80, lines: 81 },
    },
  },
});
