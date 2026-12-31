import { afterEach, describe, expect, it, vi } from 'vitest';

import { createLipikitEditor, lowlight, type Editor } from '../../index';

let editor: Editor;
afterEach(() => {
  editor.destroy();
});
const open = (content: string) => {
  editor = createLipikitEditor({ content, element: document.createElement('div') });
  return editor.view.dom;
};

describe('code blocks', () => {
  it('fetches the grammars only once a text has code, and then colours it', async () => {
    const plain = open('<p>x</p><pre><code>if (a) {}</code></pre>');
    await new Promise((done) => setTimeout(done, 20));
    expect(lowlight.registered('javascript')).toBe(false);
    expect(plain.querySelector('[class^="hljs"]')).toBeNull();

    editor.commands.setContent(
      '<p>x</p><pre><code class="language-javascript">if (a) {}</code></pre>',
    );
    await vi.waitFor(() => expect(plain.querySelector('.hljs-keyword')?.textContent).toBe('if'));
    expect(editor.getHTML()).not.toContain('hljs');
  });

  it('follows typing, another language, and leaves an unknown one plain', async () => {
    const dom = open('<pre><code class="language-python">x = 1</code></pre>');
    await vi.waitFor(() => expect(dom.querySelector('.hljs-number')?.textContent).toBe('1'));
    editor.commands.insertContentAt(6, '2');
    expect(dom.querySelector('.hljs-number')?.textContent).toBe('12');
    editor.commands.updateAttributes('codeBlock', { language: 'cobol' });
    expect(dom.querySelector('[class^="hljs"]')).toBeNull();
  });
});
