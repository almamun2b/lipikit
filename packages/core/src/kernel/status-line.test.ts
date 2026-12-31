import { describe, expect, it } from 'vitest';

import { createKit } from '../index';
import { setup } from '../test-editor';

describe('the status line', () => {
  it('follows the preset, a text of your own, and a character limit', () => {
    expect(createKit().statusBar).toBe('path | words readingTime autosave');
    expect(createKit({ preset: 'basic' }).statusBar).toBe('words readingTime autosave');
    expect(createKit({ content: { limits: { characters: 10 } } }).statusBar).toContain(
      'characters',
    );
    expect(createKit({ statusBar: 'words' }).statusBar).toBe('words');
    expect(createKit({ statusBar: false }).statusBar).toBe('');
  });

  it('counts no further than the limit', () => {
    const { editor } = setup('<p></p>', { content: { limits: { characters: 5 } } });
    editor.commands.insertContent('abcdefgh');
    expect(editor.getText().length).toBeLessThanOrEqual(5);
  });
});
