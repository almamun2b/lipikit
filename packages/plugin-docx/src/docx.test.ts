import { createKit, createLipikitEditor, storedHTML, type RichNode } from '@lipikit/core';
import { math } from '@lipikit/plugin-math';
import { pages } from '@lipikit/plugin-pages';
import JSZip from 'jszip';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { toDocx } from './export';
import { readPicture } from './image';
import { docxToHtml } from './import';
import { openDocx, word } from './index';

const editors: ReturnType<typeof createLipikitEditor>[] = [];
afterEach(() => {
  for (const editor of editors.splice(0)) editor.destroy();
});

function setup(content = '<p></p>') {
  const kit = createKit({ plugins: [word(), pages(), math()] });
  const editor = createLipikitEditor({ kit, content, element: document.createElement('div') });
  editors.push(editor);
  return { kit, editor, html: () => storedHTML(kit.content, editor) };
}

const PNG = Uint8Array.from(
  atob(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNgYGBgAAAABQABh6FO1AAAAABJRU5ErkJggg==',
  ),
  (c) => c.charCodeAt(0),
);

const read = async (blob: Blob) => {
  const zip = await JSZip.loadAsync(await blob.arrayBuffer());
  const part = async (name: string) => (await zip.file(name)?.async('string')) ?? '';
  return {
    files: Object.keys(zip.files),
    body: await part('word/document.xml'),
    footnotes: await part('word/footnotes.xml'),
    numbering: await part('word/numbering.xml'),
    footer: await part('word/footer1.xml'),
    links: await part('word/_rels/document.xml.rels'),
  };
};

const CONTENT =
  '<h1>Report</h1>' +
  '<p style="text-align: center"><strong>Bold</strong> <em>italic</em> <u>under</u> <s>gone</s> <span style="color: var(--lipikit-ink-red)">red</span> <mark data-color="#000080" style="background-color: #000080">navy</mark> <a href="https://example.com">a <strong>link</strong></a></p>' +
  '<ol start="3" style="list-style-type: lower-roman"><li><p>three</p><ul><li><p>inner</p></li></ul></li></ol>' +
  '<ul data-type="taskList"><li data-type="taskItem" data-checked="true"><p>done</p></li></ul>' +
  '<blockquote><p>quoted</p></blockquote>' +
  '<table><tbody><tr><th colspan="2"><p>Head</p></th></tr><tr><td><p>1</p></td><td><p>2</p></td></tr></tbody></table>' +
  '<pre><code>const a = 1;\nconst b = 2;</code></pre>' +
  '<div class="page-break"></div>' +
  '<p>Noted<sup class="footnote" data-id="n1" data-note="The note.">1</sup> <span data-latex="x^2" data-type="inline-math"></span></p>' +
  '<figure data-kind="mediaImage"><img src="https://cdn.test/a.png" alt="A dot"><figcaption>Caption</figcaption></figure>';

const fetchImage = () => Promise.resolve(new Blob([PNG]));

describe('Word export', () => {
  it('writes the parts of the document', async () => {
    const { editor } = setup(CONTENT);
    const file = await read(
      await toDocx(editor.getJSON() as RichNode, { footer: '{page} / {pages}', fetchImage }),
    );
    expect(file.body).toContain('Heading1');
    expect(file.body).toContain('w:val="b91c1c"');
    expect(file.body).toContain('w:fill="000080"');
    expect(file.body).toContain('w:br w:type="page"');
    expect(file.body).toContain('w:gridSpan w:val="2"');
    expect(file.body).toContain('x^2');
    expect(file.body).toContain('☒');
    expect(file.body).toContain('descr="A dot"');
    expect(file.numbering).toContain('lowerRoman');
    expect(file.numbering).toContain('<w:start w:val="3"/>');
    expect(file.footnotes).toContain('The note.');
    expect(file.footer).toContain('NUMPAGES');
    expect(file.links).toContain('https://example.com');
    expect(file.files.some((name) => name.startsWith('word/media/'))).toBe(true);
  });

  it('keeps suggested changes as Word’s own tracked changes', async () => {
    const by = { author: 'Ana', date: '2026-01-02T03:04:05Z' };
    const blob = await toDocx({
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [
            { type: 'text', text: 'kept ' },
            { type: 'text', text: 'old', marks: [{ type: 'deletion', attrs: by }] },
            { type: 'text', text: 'new', marks: [{ type: 'insertion', attrs: by }] },
          ],
        },
      ],
    });
    const { body } = await read(blob);
    expect(body).toMatch(/<w:del [^>]*w:author="Ana"/);
    expect(body).toMatch(/<w:delText[^>]*>old</);
    expect(body).toMatch(/<w:ins [^>]*w:author="Ana"/);
    expect((await docxToHtml(await blob.arrayBuffer())).replace(/<[^>]+>/g, '')).toBe('kept new');
  });

  it('writes who is mentioned with the sign it was typed with', async () => {
    const mention = { type: 'mention', attrs: { id: '1', label: 'release', char: '#' } };
    const file = await read(
      await toDocx({ type: 'doc', content: [{ type: 'paragraph', content: [mention] }] }),
    );
    expect(file.body).toContain('#release');
  });

  it('keeps the direction of a list, a quote and the whole text', async () => {
    const { editor } = setup(
      '<ul dir="rtl"><li><p>one</p></li></ul><blockquote dir="rtl"><p>two</p></blockquote><p>three</p>',
    );
    const turned = async (options = {}) =>
      (await read(await toDocx(editor.getJSON() as RichNode, options))).body.match(/<w:bidi\/>/g)
        ?.length;
    expect(await turned()).toBe(2);
    // The empty line that every text ends with is one too.
    expect(await turned({ dir: 'rtl' })).toBeGreaterThan(2);
  });

  it('keeps a picture that can’t be fetched as a link', async () => {
    const file = await read(
      await toDocx(
        { type: 'doc', content: [{ type: 'mediaImage', attrs: { src: 'https://x.test/a.png' } }] },
        { fetchImage: () => Promise.reject(new Error('blocked')) },
      ),
    );
    expect(file.links).toContain('https://x.test/a.png');
  });

  it('reads the size of a picture', () => {
    expect(readPicture(PNG)).toMatchObject({ type: 'png', width: 1, height: 1 });
    expect(readPicture(new Uint8Array([1, 2, 3]))).toBeNull();
  });
});

describe('Word import', () => {
  it('reads back what was written', async () => {
    const { editor } = setup(CONTENT);
    const blob = await toDocx(editor.getJSON() as RichNode, { fetchImage });
    const html = await docxToHtml(await blob.arrayBuffer(), { pageBreaks: true, footnotes: true });
    expect(html).toContain('<h1>Report</h1>');
    expect(html).toContain('<strong>Bold</strong>');
    expect(html).toContain('<u>under</u>');
    expect(html).toContain('<ol><li>three<ul><li>inner</li></ul></li></ol>');
    expect(html).toContain('<blockquote><p>quoted</p></blockquote>');
    expect(html).toContain('<li data-type="taskItem" data-checked="true"><p>done</p></li>');
    expect(html).toContain('<tr><td><p>1</p></td>');
    expect(html).toContain('<pre>const a = 1;\nconst b = 2;</pre>');
    expect(html).toContain('class="page-break"');
    expect(html).toContain('data-note="The note."');
    expect(html).toContain('data:image/png;base64,');
  });

  it('puts a file in the editor', async () => {
    const source = setup(
      '<h2>Title</h2><p>Body<sup class="footnote" data-id="a" data-note="N">1</sup></p>',
    );
    const blob = await toDocx(source.editor.getJSON() as RichNode);
    const { editor, html } = setup('<p>old</p>');
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    await openDocx(editor, blob);
    expect(html()).toContain('<h2>Title</h2>');
    expect(html()).toContain('data-note="N"');
    expect(html()).not.toContain('old');
  });
  it('does nothing when the editor was closed while the file was read', async () => {
    const { editor, kit } = setup(CONTENT);
    const file = await toDocx(editor.getJSON() as never, kit.content as never);
    const reading = openDocx(editor, file);
    editor.destroy();
    await expect(reading).resolves.toBeUndefined();
  });
});
