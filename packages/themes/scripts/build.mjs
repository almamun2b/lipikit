import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';

const src = new URL('../src/', import.meta.url);
const dist = new URL('../dist/', import.meta.url);
const read = (name) => readFile(new URL(name, src), 'utf8');

/** In the order of the cascade: a later part wins over an earlier one. */
const EDITOR = [
  'root',
  'toolbar',
  'menu',
  'controls',
  'form',
  'dialogs',
  'find',
  'text',
  'comments',
  'collaboration',
  'pages',
  'bubble',
  'status-bar',
  'menubar',
  'shortcuts',
  'shared',
].map((part) => `editor/${part}.css`);

/**
 * Vite, Next.js and Tailwind can rewrite `light-dark()` for older browsers. The result has no
 * value on a page that says nothing about `color-scheme`, and the editor would lose its colours.
 * A registered property has its light value then.
 */
function register(css) {
  const declared = new Map(
    [...css.matchAll(/(--lipikit-[\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [name, value]),
  );
  const first = new Map(
    [...css.matchAll(/(--lipikit-(?:color|ink|mark)-[\w-]+):\s*([^;]+);/g)]
      .reverse()
      .map(([, name, value]) => [name, value]),
  );
  return [...first]
    .filter(([, value]) => value.includes('light-dark('))
    .map(([name, value]) => {
      const light = value.match(/light-dark\(\s*(?:var\((--[\w-]+)\)|(#\w+))/);
      const color = light[2] ?? declared.get(light[1]);
      return `@property ${name} {\n  syntax: '<color>';\n  inherits: true;\n  initial-value: ${color};\n}`;
    })
    .join('\n');
}

const BUNDLES = {
  'tokens.css': ['tokens.css'],
  'behaviour.css': ['behaviour.css'],
  'content.css': ['tokens.css', 'content.css'],
  'styles.css': ['tokens.css', 'content.css', 'behaviour.css', ...EDITOR],
};

await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
for (const [name, parts] of Object.entries(BUNDLES)) {
  const css = await Promise.all(parts.map(read));
  if (parts.includes('tokens.css')) css.push(register(css[0]));
  await writeFile(new URL(name, dist), css.join('\n'));
}
