import { defineConfig } from 'tsdown';

export default defineConfig({
  entry: { index: 'src/index.ts', render: 'src/render.ts' },
  format: 'esm',
  platform: 'neutral',
  fixedExtension: false,
  dts: true,
  sourcemap: true,
  clean: true,
});
