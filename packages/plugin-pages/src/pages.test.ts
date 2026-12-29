import { createKit, createLipikitEditor, storedHTML, validateDocument } from '@lipikit/core';
import { sanitize } from '@lipikit/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { pageCss, pages, pageStarts, printPage, resolvePage } from './index';

const editors: ReturnType<typeof createLipikitEditor>[] = [];
afterEach(() => {
  for (const editor of editors.splice(0)) editor.destroy();
  document.body.innerHTML = '';
});

describe('page layout', () => {
  it('has sizes, orientation and margins', () => {
    expect(resolvePage()).toEqual({
      width: 210,
      height: 297,
      margin: { top: 20, right: 20, bottom: 20, left: 20 },
    });
    expect(resolvePage({ size: 'Letter', orientation: 'landscape' }).width).toBe(279.4);
    expect(resolvePage({ margin: { top: 5 } }).margin).toMatchObject({ top: 5, left: 20 });
  });

  it('writes the header and footer as CSS that text can’t break out of', () => {
    const css = pageCss({ header: 'A "quote" </style>', footer: '{page} / {pages}' });
    expect(css).toContain('size: 210mm 297mm; margin: 20mm 20mm 20mm 20mm;');
    expect(css).toContain('@top-center { content: "A \\22 quote\\22  \\3c /style\\3e "; }');
    expect(css).toContain('@bottom-center { content: counter(page) " / " counter(pages); }');
    expect(css).not.toContain('</style>');
  });

  it('starts pages before what doesn’t fit, after breaks and inside long blocks', () => {
    const block = (top: number, bottom: number, breaks = false) => ({ top, bottom, breaks });
    expect(pageStarts([block(0, 40), block(40, 90), block(90, 130)], 100)).toEqual([90]);
    expect(pageStarts([block(0, 10), block(10, 10, true), block(20, 40)], 100)).toEqual([20]);
    expect(pageStarts([block(0, 250)], 100)).toEqual([100, 200]);
    expect(pageStarts([], 100)).toEqual([]);
  });
});

describe('the pages plugin', () => {
  it('writes page breaks the server keeps', () => {
    const kit = createKit({ plugins: [pages()] });
    const html = '<p>a</p><div class="page-break"></div><p>b</p>';
    const editor = createLipikitEditor({
      kit,
      content: html,
      element: document.createElement('div'),
    });
    editors.push(editor);
    expect(storedHTML(kit.content, editor)).toBe(html);
    expect(sanitize(html)).toBe(html);
    expect(validateDocument(kit.content, editor.getJSON())).toEqual([]);
    for (const id of ['pageBreak', 'pageView', 'print']) expect(kit.moreMenu).toContain(id);
  });

  it('turns the page view on and off', async () => {
    const kit = createKit({ plugins: [pages({ view: true })] });
    const element = document.body.appendChild(document.createElement('div'));
    const editor = createLipikitEditor({ kit, content: '<p>a</p>', element });
    editors.push(editor);
    await Promise.resolve();
    expect(editor.view.dom.hasAttribute('data-page-view')).toBe(true);
    expect(editor.view.dom.style.getPropertyValue('--lipikit-page-width')).toBe('210mm');
    expect(kit.toolState('pageView', editor)?.active).toBe(true);
    kit.toolState('pageView', editor)!.run();
    expect(editor.view.dom.hasAttribute('data-page-view')).toBe(false);
  });

  it('prints the text with the styles of the page, in a frame without scripts', () => {
    const style = document.head.appendChild(document.createElement('style'));
    style.textContent = 'p { color: black }';
    const page = printPage('<details><summary>S</summary></details>', {
      title: '<Report>',
      render: (html) => `${html}<p>drawn</p>`,
    });
    expect(page).toContain('p { color: black; }');
    expect(page).toContain('<title>&lt;Report></title>');
    expect(page).toContain('<details open><summary>S</summary></details><p>drawn</p>');
    style.remove();

    const kit = createKit({ plugins: [pages()] });
    const editor = createLipikitEditor({
      kit,
      content: '<p>a</p>',
      element: document.createElement('div'),
    });
    editors.push(editor);
    const append = vi.spyOn(document.body, 'append');
    kit.toolState('print', editor)!.run();
    const frame = append.mock.calls[0]?.[0] as HTMLIFrameElement;
    expect(frame.getAttribute('sandbox')).not.toContain('allow-scripts');
    expect(frame.srcdoc).toContain('<div class="lipikit-content" dir="auto"><p>a</p></div>');
  });
});
