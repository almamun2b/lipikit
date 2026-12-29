/**
 * Installs the packed packages into a fresh app, as a user would, with React 18 and strict type
 * checking of the declarations. Run after `pnpm build`.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const work = mkdtempSync(join(tmpdir(), 'lipikit-smoke-'));
const tarballs = join(work, 'tarballs');
const app = join(work, 'app');
mkdirSync(tarballs);
mkdirSync(join(app, 'src'), { recursive: true });

const run = (command, args, cwd) => execFileSync(command, args, { cwd, stdio: 'inherit' });
const write = (path, text) => writeFileSync(join(app, path), text);

const packed = {};
for (const folder of readdirSync(join(root, 'packages'))) {
  const { name } = JSON.parse(readFileSync(join(root, 'packages', folder, 'package.json')));
  const before = new Set(readdirSync(tarballs));
  run('pnpm', ['pack', '--pack-destination', tarballs], join(root, 'packages', folder));
  const file = readdirSync(tarballs).find((each) => !before.has(each));
  packed[name] = `file:${join(tarballs, file)}`;
}

const { lipikit, ...scoped } = packed;
write(
  'package.json',
  JSON.stringify({
    name: 'lipikit-smoke',
    private: true,
    type: 'module',
    dependencies: { ...scoped, lipikit, react: '18.3.1', 'react-dom': '18.3.1' },
    devDependencies: {
      '@types/react': '^18.3.0',
      '@types/react-dom': '^18.3.0',
      typescript: '~6.0.3',
      vite: '^8.4.6',
    },
    // The packages depend on each other by a version that isn't on the registry yet.
    overrides: scoped,
  }),
);
write(
  'tsconfig.json',
  JSON.stringify({
    compilerOptions: {
      target: 'es2023',
      module: 'esnext',
      moduleResolution: 'bundler',
      jsx: 'react-jsx',
      strict: true,
      noEmit: true,
      skipLibCheck: false,
      types: [],
      lib: ['es2023', 'dom', 'dom.iterable'],
    },
    include: ['src'],
  }),
);
write('index.html', '<div id="root"></div><script type="module" src="/src/main.tsx"></script>');
write('src/css.d.ts', "declare module '*.css';\n");
write(
  'src/main.tsx',
  `import { LipikitEditor } from 'lipikit';
import 'lipikit/element';
import 'lipikit/styles.css';
import { createRoot } from 'react-dom/client';

createRoot(document.getElementById('root')!).render(<LipikitEditor preset="full" />);
`,
);
write(
  'server.mjs',
  `import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { LipikitEditor } from 'lipikit';
import { sanitize } from 'lipikit/server';
import 'lipikit/element';

// A server renders the placeholder and never touches the DOM.
assert.match(renderToString(createElement(LipikitEditor)), /aria-busy="true"/);
assert.equal(sanitize('<p onclick="x()">ok</p><script>x()</script>'), '<p>ok</p>');
`,
);

run('npm', ['install', '--no-audit', '--no-fund'], app);
run('npx', ['tsc', '-p', '.'], app);
run('node', ['server.mjs'], app);
run('npx', ['vite', 'build', '--logLevel', 'error'], app);
rmSync(work, { recursive: true, force: true });
console.log('The packed packages install, type-check, render on a server and build.');
