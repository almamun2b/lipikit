/**
 * The public API of each package as a file in etc/, so that a change to it is seen in review.
 * `node scripts/api-report.mjs` fails when the API differs from the file;
 * `--update` writes the files anew. Run after `pnpm build`.
 */
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const bin = join(root, 'node_modules/@microsoft/api-extractor/bin/api-extractor');
const update = process.argv.includes('--update');
let failed = false;

for (const name of [
  'core',
  'react',
  'element',
  'server',
  'plugin-math',
  'plugin-markdown',
  'plugin-pages',
  'plugin-docx',
  'plugin-comments',
  'plugin-collaboration',
  'plugin-ai',
  'plugin-track-changes',
]) {
  // Without this a missing report would be written and pass.
  if (!update && !existsSync(join(root, 'etc', `${name}.api.md`))) {
    console.error(`etc/${name}.api.md is missing: run "pnpm api:update".`);
    failed = true;
    continue;
  }
  try {
    execFileSync(process.execPath, [bin, 'run', ...(update ? ['--local'] : [])], {
      cwd: join(root, 'packages', name),
      stdio: 'inherit',
    });
  } catch {
    failed = true;
  }
}

if (failed) {
  console.error(
    '\nThe public API changed. If that is meant: "pnpm api:update", and say it in the commit.',
  );
  process.exit(1);
}
