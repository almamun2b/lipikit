import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { drop, files } from './drop-development-notes.mjs';

test('no file says it is unpublished after a release, however many there have been', () => {
  for (const path of files()) {
    const released = drop(readFileSync(path, 'utf8'));
    assert.doesNotMatch(
      released,
      /in (?:active )?development|not published|not yet\. it is|first npm release/i,
      path,
    );
    assert.equal(drop(released), released, path);
  }
});
