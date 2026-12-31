import { describe, expect, it } from 'vitest';

import { applyLink, linkAtCursor } from '../../index';
import { make } from '../../test-editor';

describe('links', () => {
  it('puts a link on words and reads it back', () => {
    const editor = make('<p>Read this now</p>');
    editor.commands.setTextSelection({ from: 6, to: 10 });
    const at = linkAtCursor(editor);
    expect(at.text).toBe('this');
    applyLink(editor, { href: 'https://a.com', text: 'that', title: 'T', newWindow: true }, at);
    expect(editor.getHTML()).toBe(
      '<p>Read <a target="_blank" href="https://a.com" title="T">that</a> now</p>',
    );
    editor.commands.setTextSelection(7);
    expect(linkAtCursor(editor)).toMatchObject({
      href: 'https://a.com',
      text: 'that',
      newWindow: true,
    });
  });
  it('leaves the words alone when a mention is among them', () => {
    const editor = make(
      '<p>ask <span data-type="mention" data-id="1" data-label="Ana">@Ana</span> now</p>',
    );
    editor.commands.setTextSelection({ from: 1, to: 9 });
    const at = linkAtCursor(editor);
    expect(at.fixedText).toBe(true);
    applyLink(editor, { ...at, href: 'https://a.com', text: 'other words' }, at);
    expect(editor.getHTML()).toContain('@Ana');
  });
});
