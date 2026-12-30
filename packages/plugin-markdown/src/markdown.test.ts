import {
  connectUi,
  createKit,
  createLipikitEditor,
  headlessBridge,
  storedHTML,
  type FormRequest,
} from '@lipikit/core';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { htmlToMarkdown, looksLikeMarkdown, markdown, markdownToHtml } from './index';

const editors: ReturnType<typeof createLipikitEditor>[] = [];
afterEach(() => {
  for (const editor of editors.splice(0)) editor.destroy();
});

function setup(content = '<p></p>') {
  const openDialog = vi.fn();
  const kit = createKit({ plugins: [markdown()] });
  const editor = createLipikitEditor({ kit, content, element: document.createElement('div') });
  connectUi(editor, { ...headlessBridge(), openDialog });
  editors.push(editor);
  return { kit, editor, openDialog, html: () => storedHTML(kit.content, editor) };
}

const paste = (editor: ReturnType<typeof createLipikitEditor>, data: Record<string, string>) => {
  const event = Object.assign(new Event('paste'), {
    clipboardData: { getData: (type: string) => data[type] ?? '', files: [], types: [] },
  });
  return editor.view.someProp('handlePaste', (handler) => {
    const run = handler as unknown as (view: typeof editor.view, event: Event) => unknown;
    return run(editor.view, event);
  });
};

const DOCUMENT = `# Title

Some **bold**, *italic*, ~~gone~~ and \`code\` with a [link](https://example.com).

- one
- two
  - inner

1. first
2. second

- [x] done
- [ ] not yet

> quoted

| A | B |
| --- | --- |
| 1 | 2 |

\`\`\`ts
const a = 1;
\`\`\`

---

A note.[^1]

[^1]: At the end.`;

describe('markdown', () => {
  it('goes into the editor and comes out the same', () => {
    const { editor, html } = setup();
    paste(editor, { 'text/plain': DOCUMENT });
    expect(html()).toContain('<h1>Title</h1>');
    expect(html()).toContain('data-type="taskList"');
    expect(html()).toContain('data-note="At the end."');
    expect(htmlToMarkdown(html())).toBe(DOCUMENT);
  });

  it('leaves what looks like a footnote inside code', () => {
    const html = markdownToHtml('```\n[^1]: code\n```\n\nA note.[^1]\n\n[^1]: Real.', {
      footnotes: true,
    });
    expect(html).toContain('[^1]: code');
    expect(html).toContain('data-note="Real."');
  });

  it('leaves ordinary text and pasted pages alone', () => {
    const { editor } = setup();
    expect(looksLikeMarkdown('Costs 5 * 3 = 15.\nSee you - later.')).toBe(false);
    expect(paste(editor, { 'text/plain': 'just words' })).toBeFalsy();
    expect(paste(editor, { 'text/plain': '# T', 'text/html': '<p># T</p>' })).toBeFalsy();
  });

  it('inserts from its window, and drops what the editor does not allow', () => {
    const { kit, editor, openDialog, html } = setup();
    expect(kit.moreMenu).toContain('markdown');
    kit.toolState('markdown', editor)!.options![0]!.run();
    const [, request] = openDialog.mock.calls[0] as [string, FormRequest];
    expect(request.validate!({ text: ' ' })).toBe('markdown.empty');
    request.onSubmit({
      text: '## Hi\n\n<script>alert(1)</script>\n\n[x](javascript:alert(1)) <u>u</u>',
    });
    expect(html()).toBe('<h2>Hi</h2><p>x <u>u</u></p>');
  });

  it('writes what Markdown can’t say as little as it can', () => {
    expect(
      htmlToMarkdown(
        '<p class="lede">Intro <span style="color: red">red</span> H<sub>2</sub>O</p><div class="callout" data-icon="info"><div><p>Note</p></div></div>' +
          '<figure data-kind="mediaImage"><img src="https://x.y/a.png" alt="A"><figcaption>Cap</figcaption></figure>' +
          '<details open=""><summary>More</summary><div data-type="detailsContent"><p>in</p></div></details>' +
          '<p>Sum <span data-type="inline-math" data-latex="a+b"></span></p><div data-type="block-math" data-latex="E"></div>',
      ),
    ).toBe(
      'Intro red H<sub>2</sub>O\n\n> Note\n\n![A](https://x.y/a.png)\n*Cap*\n\n<details>\n<summary>More</summary>\n\nin\n\n</details>\n\nSum $a+b$\n\n$$\nE\n$$',
    );
  });

  it('reads formulas only where there is math, and leaves prices', () => {
    expect(markdownToHtml('$a+b$')).toBe('<p>$a+b$</p>');
    expect(markdownToHtml('$a<b$ costs $5 and $10', { math: true })).toBe(
      '<p><span data-type="inline-math" data-latex="a&lt;b"></span> costs $5 and $10</p>',
    );
    expect(markdownToHtml('$$\nx\n$$', { math: true })).toBe(
      '<div data-type="block-math" data-latex="x"></div>',
    );
  });
  it('writes odd names, addresses and tables so that they are read back', () => {
    const picture = htmlToMarkdown(
      '<figure data-kind="mediaImage"><img src="/a (1).png" alt="a ] b"><figcaption>2 * 3 * 4</figcaption></figure>',
    );
    expect(picture).toBe('![a \\] b](/a%20\\(1\\).png)\n*2 \\* 3 \\* 4*');
    const html = markdownToHtml(picture);
    expect(html).toContain('src="/a%20(1).png"');
    expect(html).toContain('alt="a ] b"');
    expect(
      htmlToMarkdown('<table><tr><td colspan="0">a</td><td colspan="x">b</td></tr></table>'),
    ).toContain('| a | b |');
  });
});
