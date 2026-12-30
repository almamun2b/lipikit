import { describe, expect, it } from 'vitest';

import { applyCase, changeCase, clearFormat } from '../../index';
import { make } from '../../test-editor';

describe('text', () => {
  it('changes case and keeps the marks, with words split by bold as one', () => {
    expect(changeCase('lo wORLD', 'title', 'hel')).toBe('lo World');
    expect(changeCase('one. two', 'sentence')).toBe('One. Two');
    const editor = make('<p>hel<strong>lo</strong> world</p>');
    editor.commands.selectAll();
    applyCase(editor, 'title');
    expect(editor.getHTML()).toBe('<p>Hel<strong>lo</strong> World</p>');
  });

  it('clears the look and keeps what things are', () => {
    const editor = make(
      '<h2 style="text-align: center"><a href="https://a.com"><strong>Head</strong></a></h2>',
    );
    editor.commands.selectAll();
    clearFormat(editor);
    expect(editor.getHTML()).toContain('<h2><a');
    expect(editor.getHTML()).not.toContain('<strong>');
    expect(editor.getHTML()).not.toContain('text-align');
  });
});
