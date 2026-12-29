// Copies the stylesheets to dist and makes the two bundles people import.
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';

const src = new URL('../src/', import.meta.url);
const dist = new URL('../dist/', import.meta.url);
const read = (name) => readFile(new URL(name, src), 'utf8');

const BUNDLES = {
  'tokens.css': ['tokens.css'],
  'behaviour.css': ['behaviour.css'],
  'content.css': ['tokens.css', 'content.css'],
  'styles.css': ['tokens.css', 'content.css', 'behaviour.css', 'editor.css'],
};

await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
for (const [name, parts] of Object.entries(BUNDLES)) {
  const css = await Promise.all(parts.map(read));
  await writeFile(new URL(name, dist), css.join('\n'));
}
