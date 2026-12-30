import { afterEach, describe, expect, it } from 'vitest';

import { createKit, createLipikitEditor } from './kit';
import { storedHTML, storedJSON } from './output';

describe('stored output', () => {
  const kit = createKit();
  const editors: ReturnType<typeof createLipikitEditor>[] = [];
  const editorWith = (content: string) => {
    const editor = createLipikitEditor({ kit, content, element: document.createElement('div') });
    editors.push(editor);
    return editor;
  };
  // An editor left alive runs a timer after the test's page is gone.
  afterEach(() => {
    for (const editor of editors.splice(0)) editor.destroy();
  });

  it('is empty for a text with nothing in it', () => {
    expect(storedHTML(kit.content, editorWith(''))).toBe('');
  });

  it('leaves out files that are not stored yet, and their bookkeeping', () => {
    const editor = editorWith('<p>a</p>');
    editor.commands.insertContent([
      { type: 'mediaImage', attrs: { src: 'blob:x', alt: 'waiting', pending: '1' } },
      { type: 'mediaImage', attrs: { src: 'https://example.com/a.jpg', alt: 'kept', name: 'a' } },
    ]);
    const html = storedHTML(kit.content, editor);
    expect(html).toContain('alt="kept"');
    expect(html).not.toContain('waiting');
    const json = JSON.stringify(storedJSON(kit.content, editor));
    expect(json).not.toContain('pending');
    expect(json).not.toContain('"name"');
  });

  it('drops text styles the content rules do not allow', () => {
    const editor = editorWith('<p>a</p>');
    editor.commands.setContent({
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [
            {
              type: 'text',
              text: 'big',
              marks: [{ type: 'textStyle', attrs: { fontSize: '900px', color: 'url(x)' } }],
            },
          ],
        },
      ],
    });
    expect(storedHTML(kit.content, editor)).toBe('<p>big</p>');
  });

  it('writes the whole text after a change to one part of it', () => {
    const editor = editorWith('<h2>Title</h2><p>one</p><p>two</p>');
    const first = storedHTML(kit.content, editor);
    editor.commands.insertContentAt(8, 'a ');
    expect(storedHTML(kit.content, editor)).toBe(first.replace('<p>one', '<p>a one'));
    editor.commands.undo();
    expect(storedHTML(kit.content, editor)).toBe(first);
    editor.commands.setContent('<p style="text-align: center"></p>');
    expect(storedHTML(kit.content, editor)).toBe('');
  });
});
