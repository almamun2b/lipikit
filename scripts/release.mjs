#!/usr/bin/env node
// The npm half of a release; semantic-release makes the version, the tag and the notes.
// See docs/RELEASE.md. No dependencies, so the workflow can ask before it installs anything.
//
//   release.mjs last <branch>       the newest version of main or next, and what npm lacks of it
//   release.mjs version <version>   writes the version into every package
//   release.mjs publish <version>   sends to npm what it does not have yet
//   release.mjs first [--dry-run]   the very first release, from the owner's computer
import { execFileSync } from 'node:child_process';
import { appendFileSync, existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { drop, files } from './drop-development-notes.mjs';

const ROOT = join(import.meta.dirname, '..');
const FIRST = '0.1.0';
const VERSION = /^\d+\.\d+\.\d+(?:-[a-z]+\.\d+)?$/;
const REGISTRY = (process.env.npm_config_registry ?? 'https://registry.npmjs.org').replace(
  /\/$/,
  '',
);

const read = (file) => JSON.parse(readFileSync(file, 'utf8'));

export const manifests = (root = ROOT) =>
  readdirSync(join(root, 'packages'))
    .map((name) => join(root, 'packages', name, 'package.json'))
    .filter((file) => existsSync(file) && !read(file).private);

const checked = (version) => {
  if (!VERSION.test(version ?? '')) throw new Error(`not a version: ${String(version)}`);
  return version;
};

export function setVersion(version, root = ROOT) {
  checked(version);
  for (const file of manifests(root))
    writeFileSync(file, `${JSON.stringify({ ...read(file), version }, null, 2)}\n`);
}

/** `latest` is what `npm install` gives, so a pre-release never takes it. */
export const distTag = (version) => /-([a-z]+)\./.exec(version)?.[1] ?? 'latest';

/** The newest version of a branch. `tags` are newest first. */
export const lastVersion = (tags, branch) =>
  tags
    .map((tag) => tag.replace(/^v/, ''))
    .find(
      (version) =>
        VERSION.test(version) && distTag(version) === (branch === 'main' ? 'latest' : branch),
    );

export async function missingOnNpm(version, names, ask = fetch) {
  const found = await Promise.all(
    names.map(async (name) => {
      const answer = await ask(`${REGISTRY}/${name.replaceAll('/', '%2f')}/${version}`);
      if (answer.ok) return true;
      if (answer.status === 404) return false;
      throw new Error(`${REGISTRY} answered ${String(answer.status)} for ${name}`);
    }),
  );
  return names.filter((_, index) => !found[index]);
}

const names = () => manifests().map((file) => read(file).name);
const run = (command, ...args) => {
  execFileSync(command, args, { cwd: ROOT, stdio: 'inherit' });
};
const ask = (command, ...args) =>
  execFileSync(command, args, { cwd: ROOT, encoding: 'utf8' }).trim();

function publish(version, ...options) {
  // Dependencies go first, and a version npm already has is passed over: safe to run again.
  run(
    'pnpm',
    ...['-r', '--filter', './packages/*', 'publish', '--access', 'public', '--no-git-checks'],
    ...['--tag', distTag(checked(version)), ...options],
  );
}

async function last(branch) {
  // Of the whole repository: an old run that is started again must not publish an old version.
  const tags = ask('git', 'tag', '--list', 'v*', '--sort=-v:refname');
  const version = lastVersion(tags.split('\n'), branch);
  if (!version) throw new Error('No version is released yet. Run "pnpm release:first" once.');
  const missing = await missingOnNpm(version, names());
  console.log(`${version}: npm lacks ${missing.length === 0 ? 'nothing' : missing.join(', ')}`);
  if (process.env.GITHUB_OUTPUT)
    appendFileSync(
      process.env.GITHUB_OUTPUT,
      `version=${version}\nmissing=${String(missing.length)}\n`,
    );
}

function first(rehearsal) {
  const problems = [
    [ask('git', 'status', '--porcelain') !== '', 'There are changes that are not committed.'],
    [ask('git', 'tag', '--list', 'v*') !== '', 'There is a release already: the workflow does it.'],
  ];
  if (!rehearsal) {
    run('git', 'fetch', 'origin', 'main');
    problems.push(
      [
        ask('git', 'rev-parse', 'HEAD') !== ask('git', 'rev-parse', 'origin/main'),
        'This is not the newest commit of main.',
      ],
      [
        files().some((file) => {
          const text = readFileSync(file, 'utf8');
          return drop(text) !== text;
        }),
        'The docs still say "not on npm yet": run "node scripts/drop-development-notes.mjs" and merge that first.',
      ],
    );
  }
  const found = problems.filter(([wrong]) => wrong).map(([, why]) => why);
  if (found.length > 0) throw new Error(found.join('\n'));

  try {
    setVersion(FIRST);
    run('pnpm', 'build');
    publish(FIRST, ...(rehearsal ? ['--dry-run'] : []));
  } finally {
    run('git', 'restore', 'packages/*/package.json');
  }
  if (rehearsal) return;
  run('git', 'tag', `v${FIRST}`);
  run('git', 'push', 'origin', `v${FIRST}`);
  console.log(`\n${FIRST} is on npm. Next: trusted publishing, in docs/RELEASE.md.`);
}

if (process.argv[1] === import.meta.filename) {
  const [mode, argument] = process.argv.slice(2);
  try {
    if (mode === 'last') await last(argument);
    else if (mode === 'version') setVersion(argument);
    else if (mode === 'publish') publish(argument);
    else if (mode === 'first') first(argument === '--dry-run');
    else throw new Error(`unknown mode: ${String(mode)}`);
  } catch (error) {
    console.error(`✖ ${error.message}`);
    process.exit(1);
  }
}
