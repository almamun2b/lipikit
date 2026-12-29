import { defineConfig } from 'tsdown';

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    element: 'src/element.ts',
    server: 'src/server.ts',
    core: 'src/core.ts',
  },
  format: 'esm',
  platform: 'neutral',
  fixedExtension: false,
  dts: true,
  clean: true,
  // One import gives the styles too: lipikit/styles.css.
  copy: ['styles', 'content', 'behaviour', 'tokens'].map((name) => ({
    from: `../themes/dist/${name}.css`,
  })),
});
