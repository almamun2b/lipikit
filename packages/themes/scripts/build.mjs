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
  await writeFile(new URL(name, dist), css.join('\n'));
}
