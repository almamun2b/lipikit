// Run by `release:version`: takes out the "not published yet" notes, so the first release
// doesn't say it of itself. Running it again changes nothing.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');

/** A quoted or boxed note, with the blank line after it. */
const RULES = [
  [/^> \*\*In development:\*\*.*\n(?:>.*\n)*\n/m, ''],
  [
    /^> \*\*Status: in development\.\*\*.*\n(?:>.*\n)*\n/m,
    '> [FEATURES.md](FEATURES.md) says what works today and what is planned.\n\n',
  ],
  [/^:::caution In development\n[\s\S]*?^:::\n\n/m, ''],
  [
    /'Not yet\. It is in active development[^']*'/,
    "'Yes. Install it with npm install lipikit, or load the web component from a CDN.'",
  ],
];

export const files = () =>
  [
    'README.md',
    'apps/docs/docs/introduction.md',
    'apps/docs/src/pages/index.tsx',
    ...readdirSync(join(ROOT, 'packages')).map((name) => `packages/${name}/README.md`),
  ]
    .map((path) => join(ROOT, path))
    .filter((path) => existsSync(path));

export const drop = (text) => RULES.reduce((out, [find, put]) => out.replace(find, put), text);

if (process.argv[1] === import.meta.filename)
  for (const path of files()) {
    const before = readFileSync(path, 'utf8');
    const after = drop(before);
    if (after !== before) writeFileSync(path, after);
  }
