import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

import { analyzeCommits } from '@semantic-release/commit-analyzer';
import { generateNotes } from '@semantic-release/release-notes-generator';

import config from '../release.config.mjs';
import { distTag, lastVersion, manifests, missingOnNpm, setVersion } from './release.mjs';

const optionsOf = (name) => config.plugins.find(([plugin]) => plugin === name)[1];
const commits = (...messages) =>
  messages.map((message, index) => ({ hash: `${index}`.repeat(40), message }));
const context = (...messages) => ({
  cwd: process.cwd(),
  commits: commits(...messages),
  logger: { log() {} },
  options: { repositoryUrl: 'https://github.com/almamun2b/lipikit' },
  lastRelease: { gitTag: 'v0.1.0' },
  nextRelease: { gitTag: 'v0.2.0', version: '0.2.0' },
});
const release = (...messages) =>
  analyzeCommits(optionsOf('@semantic-release/commit-analyzer'), context(...messages));

test('a commit decides the version', async () => {
  assert.equal(await release('fix(react): keep the cursor'), 'patch');
  assert.equal(await release('perf(core): count words quicker'), 'patch');
  assert.equal(await release('feat(core): add a ruler'), 'minor');
  assert.equal(await release('fix: a', 'feat: b', 'docs: c'), 'minor');
});

test('nothing is released for work that users do not notice', async () => {
  for (const type of ['docs', 'chore', 'ci', 'test', 'refactor', 'build', 'style'])
    assert.equal(await release(`${type}: tidy`), null, type);
});

test('before 1.0 a breaking change is a minor, never 1.0.0', async () => {
  assert.equal(await release('feat!: rename menu to moreMenu'), 'minor');
  assert.equal(await release('fix(core)!: drop an option'), 'minor');
  assert.equal(await release('chore: tidy\n\nBREAKING CHANGE: Node 20 is gone.'), 'minor');
});

test('the notes say what changed, and how to follow a breaking change', async () => {
  const notes = await generateNotes(
    optionsOf('@semantic-release/release-notes-generator'),
    context(
      'feat(react)!: rename menu\n\nBREAKING CHANGE: write moreMenu for menu.',
      'fix(core): keep the cursor',
      'fix!: leave old browsers behind',
      'docs: a word',
    ),
  );
  assert.match(notes, /BREAKING CHANGES[\s\S]*write moreMenu for menu/);
  assert.match(notes, /BREAKING CHANGES[\s\S]*leave old browsers behind/);
  assert.match(notes, /### Features[\s\S]*rename menu/);
  assert.match(notes, /### Bug Fixes[\s\S]*keep the cursor/);
  assert.doesNotMatch(notes, /a word/);
});

test('one version for every public package, and nothing else changes', () => {
  const root = mkdtempSync(join(tmpdir(), 'release-'));
  const write = (name, manifest) => {
    mkdirSync(join(root, 'packages', name), { recursive: true });
    writeFileSync(
      join(root, 'packages', name, 'package.json'),
      `${JSON.stringify(manifest, null, 2)}\n`,
    );
  };
  const read = (name) => readFileSync(join(root, 'packages', name, 'package.json'), 'utf8');
  write('a', { name: 'a', version: '0.0.0', dependencies: { b: 'workspace:*' } });
  write('b', { name: 'b', version: '0.0.0' });
  write('c', { name: 'c', version: '0.0.0', private: true });
  const before = read('a');

  setVersion('0.2.0', root);

  assert.equal(read('a'), before.replace('0.0.0', '0.2.0'));
  assert.match(read('b'), /0\.2\.0/);
  assert.match(read('c'), /0\.0\.0/);
  assert.throws(() => setVersion('v0.2.0', root), /not a version/);
  assert.throws(() => setVersion(undefined, root), /not a version/);
});

test('writing a version keeps the look of our own files', () => {
  assert.equal(manifests().length, 14);
  for (const file of manifests()) {
    const text = readFileSync(file, 'utf8');
    assert.equal(text, `${JSON.stringify(JSON.parse(text), null, 2)}\n`, file);
  }
});

test('a pre-release never becomes what "npm install" gives', () => {
  assert.equal(distTag('0.2.0'), 'latest');
  assert.equal(distTag('0.2.0-next.10'), 'next');
});

test('each branch publishes its own last version', () => {
  const tags = ['v0.3.0-next.2', 'v0.3.0-next.1', 'v0.2.0', 'v0.1.0', 'vague'];
  assert.equal(lastVersion(tags, 'main'), '0.2.0');
  assert.equal(lastVersion(tags, 'next'), '0.3.0-next.2');
  assert.equal(lastVersion([''], 'main'), undefined);
});

test('only what npm lacks is sent, and a registry in trouble is not taken for "missing"', async () => {
  const answers = { 'a/0.2.0': 200, '@s%2fb/0.2.0': 404 };
  const ask = async (url) => {
    const status = answers[url.replace('https://registry.npmjs.org/', '')];
    return { ok: status === 200, status };
  };
  assert.deepEqual(await missingOnNpm('0.2.0', ['a', '@s/b'], ask), ['@s/b']);
  await assert.rejects(
    missingOnNpm('0.2.0', ['a'], async () => ({ ok: false, status: 503 })),
    /503/,
  );
});
