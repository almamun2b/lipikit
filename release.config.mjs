// How a commit becomes a release: docs/RELEASE.md. npm is not here on purpose, see release.yml.
import { fileURLToPath } from 'node:url';

// By its path: the plugins would otherwise take the newer copy that commitlint brings along, which
// they can't use. Their own default does not know `feat!`.
const config = fileURLToPath(import.meta.resolve('conventional-changelog-conventionalcommits'));

export default {
  branches: ['main', { name: 'next', prerelease: true }],
  plugins: [
    [
      '@semantic-release/commit-analyzer',
      // Until 1.0. Take this rule out, and the next breaking change is 1.0.0.
      { config, releaseRules: [{ breaking: true, release: 'minor' }] },
    ],
    ['@semantic-release/release-notes-generator', { config }],
    [
      '@semantic-release/github',
      { successCommentCondition: false, failCommentCondition: false, releasedLabels: false },
    ],
  ],
};
