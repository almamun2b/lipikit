import { defineConfig } from 'tsdown';

export default defineConfig({
  entry: { index: 'src/index.ts', tabs: 'src/tabs.ts' },
  format: 'esm',
  platform: 'neutral',
  fixedExtension: false,
  dts: true,
  sourcemap: true,
  clean: true,
});
