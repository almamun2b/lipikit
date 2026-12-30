import { afterEach, describe, expect, it } from 'vitest';

import { textCounts } from './counts';
import { createKit, createLipikitEditor } from './kit';

describe('counting', () => {
  const kit = createKit();
  let editor: ReturnType<typeof createLipikitEditor>;
  afterEach(() => {
    editor.destroy();
  });

  it('counts block by block what the whole text holds', () => {
    editor = createLipikitEditor({
      kit,
      element: document.createElement('div'),
      content:
        '<h2>A title</h2><p>Two <strong>words</strong>,<br>and more.</p><hr>' +
        '<ul><li><p>one</p></li><li><p>বাংলা লেখা</p></li></ul><p></p>',
    });
    const whole = () => ({
      words: editor.storage.characterCount.words(),
      characters: editor.storage.characterCount.characters(),
    });
    expect(textCounts(editor)).toEqual(whole());
    editor.commands.insertContentAt(2, 'new words ');
    expect(textCounts(editor)).toEqual(whole());
  });
});
