import { describe, expect, it } from 'vitest';

import { find, findMatches, replaceMatches } from '../../../index';
import { make } from '../../../test-editor';

describe('find and replace', () => {
  it('finds across marks, whole words in any script', () => {
    const editor = make('<p>ca<strong>t</strong> category লিপি লিপিতে</p>');
    const query = { text: 'cat', matchCase: false, wholeWord: false };
    expect(findMatches(editor.state.doc, query)).toHaveLength(2);
    expect(findMatches(editor.state.doc, { ...query, wholeWord: true })).toHaveLength(1);
    expect(
      findMatches(editor.state.doc, { text: 'লিপি', matchCase: false, wholeWord: true }),
    ).toHaveLength(1);
  });

  it('replaces all as one step to undo', () => {
    const editor = make('<p>a a a</p>');
    find(editor, { text: 'a', matchCase: false, wholeWord: false });
    expect(replaceMatches(editor, 'bb', true)).toBe(3);
    expect(editor.getText()).toBe('bb bb bb');
    editor.commands.undo();
    expect(editor.getText()).toBe('a a a');
  });
});
