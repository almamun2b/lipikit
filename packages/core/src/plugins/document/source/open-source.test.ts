import { afterEach, describe, expect, it } from 'vitest';

import { createKit, createLipikitEditor, openSource, type Editor } from '../../../index';

let editor: Editor;
const open = (content: string) => {
  editor = createLipikitEditor({
    kit: createKit(),
    content,
    element: document.createElement('div'),
  });
  return openSource(editor);
};
afterEach(() => {
  editor.destroy();
});

describe('the text as HTML to change by hand', () => {
  it.each([
    ['a word', '<p>One</p><p>Two</p>', 'Two', '2'],
    ['a new block at the end', '<p>One</p>', '<p>One</p>', '<p>One</p><h2>New</h2>'],
    ['a new block at the start', '<p>One</p>', '<p>One</p>', '<h2>New</h2><p>One</p>'],
    ['a block that is taken out', '<p>One</p><p>One</p><p>Two</p>', '<p>One</p>', ''],
    ['everything', '<p>One</p><ul><li><p>a</p></li></ul>', /[^]*/, '<p>Other</p>'],
    ['code with its spaces', '<pre><code>a\n  b</code></pre><p>One</p>', 'One', '1'],
  ])('writes %s', (_, content, from, to) => {
    const source = open(content);
    const next = source.html.replace(from, to);
    source.apply(next);
    const written = editor.getHTML();
    editor.commands.setContent(next);
    expect(written).toBe(editor.getHTML());
  });

  it('leaves the blocks alone that were not changed, and is one step to undo', () => {
    const source = open('<p>One</p><p>Two</p>');
    const first = editor.state.doc.child(0);
    source.apply(source.html.replace('Two', '2'));
    expect(editor.state.doc.child(0)).toBe(first);
    editor.commands.undo();
    expect(editor.getHTML()).toBe('<p>One</p><p>Two</p>');
  });

  it('can empty the text', () => {
    open('<p>One</p>').apply('');
    expect(editor.isEmpty).toBe(true);
  });
});
