import { defineConfig } from 'tsdown';

const shared = { format: 'esm', fixedExtension: false, sourcemap: true } as const;

export default defineConfig([
  // For bundlers: dependencies stay imports.
  {
    ...shared,
    entry: { index: 'src/index.ts', auto: 'src/auto.ts' },
    platform: 'neutral',
    dts: true,
    clean: true,
  },
  // For a <script type="module"> from a CDN: everything inside, with the stylesheet beside it.
  {
    ...shared,
    entry: { 'lipikit-editor': 'src/auto.ts' },
    outDir: 'dist/cdn',
    platform: 'browser',
    dts: false,
    sourcemap: false,
    clean: false,
    minify: true,
    deps: { alwaysBundle: [/.*/], onlyBundle: false },
    define: { 'process.env.NODE_ENV': '"production"' },
    copy: [{ from: '../themes/dist/styles.css', rename: 'lipikit-editor.css' }],
  },
]);
