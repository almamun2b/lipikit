import { afterEach, describe, expect, it } from 'vitest';

import { resolveContent, validateDocument, type RichDoc } from '../../content';
import { createLipikitEditor } from '../../index';
import { createKit, type LipikitOptions } from '../../kernel/kit';
import { storedHTML } from '../../kernel/output';

const editors: ReturnType<typeof createLipikitEditor>[] = [];
afterEach(() => {
  for (const editor of editors.splice(0)) editor.destroy();
});

/** What the editor keeps of `content`. */
function kept(content: string | RichDoc, options: LipikitOptions = {}) {
  const kit = createKit(options);
  const editor = createLipikitEditor({ kit, content, element: document.createElement('div') });
  editors.push(editor);
  return storedHTML(kit.content, editor);
}

const YT = 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ';

describe('media written by another editor', () => {
  it('keeps pictures of the same site', () => {
    for (const src of ['/uploads/a.png', 'uploads/a.png', '../a.png'])
      expect(kept(`<p>x</p><img src="${src}" alt="A">`)).toContain(`<img src="${src}" alt="A">`);
  });

  it('keeps a figure with its caption', () => {
    const html = kept(
      '<figure><img src="https://a.com/x.png" alt="A"><figcaption>C</figcaption></figure>',
    );
    expect(html).toContain('data-kind="mediaImage"');
    expect(html).toContain('<figcaption>C</figcaption></figure>');
    expect(html).not.toContain('<p>C</p>');
  });

  it('reads a figure around a table part by part', () => {
    const html = kept('<figure><table><tbody><tr><td>1</td></tr></tbody></table></figure>');
    expect(html).toContain('<table');
  });

  it('keeps bare players, also with a <source>', () => {
    expect(kept('<video src="/a.mp4" controls></video>')).toContain('<video src="/a.mp4"');
    expect(kept('<video><source src="https://a.com/a.mp4"></video>')).toContain(
      '<video src="https://a.com/a.mp4"',
    );
    expect(kept('<audio src="/a.mp3" aria-label="Song"></audio>')).toMatch(
      /<audio src="\/a\.mp3"[^>]*aria-label="Song"/,
    );
  });

  it('keeps the frame of a known provider in its own form, and no other', () => {
    for (const src of [
      YT,
      'https://www.youtube.com/embed/dQw4w9WgXcQ',
      '//www.youtube.com/embed/dQw4w9WgXcQ',
    ])
      expect(kept(`<iframe src="${src}" title="T"></iframe>`)).toContain(`<iframe src="${YT}"`);
    expect(kept('<p>x</p><iframe src="https://evil.test/x"></iframe>')).toBe('<p>x</p>');
  });

  it('takes http only when the rules say so', () => {
    const html = '<p>x</p><img src="http://a.com/x.png">';
    expect(kept(html)).toBe('<p>x</p>');
    const content = { media: { protocols: ['https', 'http'] } };
    expect(kept(html, { content })).toContain('http://a.com/x.png');
  });

  it('never shows a frame from a document that names another address', () => {
    const doc = {
      type: 'doc',
      content: [{ type: 'videoEmbed', attrs: { src: 'javascript:alert(1)' } }],
    } as RichDoc;
    expect(kept(doc)).not.toContain('javascript:');
    expect(validateDocument(resolveContent(), doc)).toEqual([
      'doc.content[0]: address not allowed',
    ]);
  });
});
