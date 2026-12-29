import { afterEach, describe, expect, it } from 'vitest';

import { createKit, createLipikitEditor } from '../../kernel/kit';
import { storedHTML } from '../../kernel/output';

import { isOfficeHtml } from './office';

const editors: ReturnType<typeof createLipikitEditor>[] = [];
afterEach(() => {
  for (const editor of editors.splice(0)) editor.destroy();
});

/** Pastes as a browser would, and returns what would be stored. */
function pasted(html: string) {
  const kit = createKit();
  const editor = createLipikitEditor({ kit, element: document.createElement('div') });
  editors.push(editor);
  editor.view.pasteHTML(html, new Event('paste') as ClipboardEvent);
  return storedHTML(kit.content, editor);
}

const line = (level: number, sign: string, text: string) =>
  `<p class="MsoListParagraph" style="text-indent:-.25in;mso-list:l0 level${level} lfo1"><![if !supportLists]><span style="font-family:Symbol"><span style="mso-list:Ignore">${sign}<span style="font:7.0pt 'Times New Roman'">&nbsp;&nbsp; </span></span></span><![endif]><span style="font-size:12.0pt;font-family:Calibri">${text}<o:p></o:p></span></p>`;

describe('paste from Word', () => {
  it('makes real lists of its drawn ones, nested by level', () => {
    const out = pasted(
      line(1, '·', 'one') +
        line(2, 'a)', 'inner') +
        line(1, '·', 'two') +
        '<p class="MsoNormal">after</p>',
    );
    expect(out).toBe(
      '<ul><li><p>one</p><ol style="list-style-type: lower-alpha;"><li><p>inner</p></li></ol></li><li><p>two</p></li></ul><p>after</p>',
    );
  });

  it('keeps the number a list starts at, and splits bullets from numbers', () => {
    const out = pasted(line(1, '3.', 'c') + line(1, '4.', 'd') + line(1, '·', 'e'));
    expect(out).toBe(
      // A list at the end has a line after it to go on writing in.
      '<ol start="3"><li><p>c</p></li><li><p>d</p></li></ol><ul><li><p>e</p></li></ul><p></p>',
    );
  });

  it('turns its footnotes into footnotes', () => {
    const out = pasted(
      '<p class="MsoNormal">Ink<a style="mso-footnote-id:ftn1" href="#_ftn1" name="_ftnref1"><span class="MsoFootnoteReference">[1]</span></a></p>' +
        '<div style="mso-element:footnote-list"><hr><div style="mso-element:footnote" id="ftn1"><p class="MsoFootnoteText"><a style="mso-footnote-id:ftn1" href="#_ftnref1" name="_ftn1">[1]</a> Black, mostly.</p></div></div>',
    );
    expect(out).toContain('data-note="Black, mostly."');
    expect(out).toMatch(/<li id="fn-\w+"><p>Black, mostly\. /);
    expect(out).not.toContain('<hr>');
  });

  it('keeps titles and bold, and drops fonts, sizes and pictures on the author’s disk', () => {
    const out = pasted(
      '<p class="MsoTitle">Report</p><p class="MsoNormal"><b><span style="font-size:20.0pt;font-family:Arial">Big</span></b><img src="file:///C:/a.png" width="40" height="40"></p>',
    );
    expect(out).toBe('<h1>Report</h1><p><strong>Big</strong></p>');
  });
});

describe('paste from Google Docs', () => {
  const DOC = (body: string) =>
    `<b style="font-weight:normal" id="docs-internal-guid-1a2b">${body}</b>`;

  it('keeps what is meant and nothing of its page', () => {
    const out = pasted(
      DOC(
        '<p dir="ltr" style="line-height:1.38"><span style="font-size:11pt;font-family:Arial;font-weight:700">Bold</span><span style="font-size:11pt;font-family:Arial;font-weight:400"> plain</span></p>',
      ),
    );
    expect(out).toBe('<p><strong>Bold</strong> plain</p>');
  });

  it('keeps its checklists', () => {
    const out = pasted(
      DOC(
        '<ul><li role="checkbox" aria-checked="true"><img src="data:image/png;base64,AA=="><p><span>done</span></p></li><li role="checkbox" aria-checked="false"><p>not yet</p></li></ul>',
      ),
    );
    expect(out).toContain('data-type="taskList"');
    expect(out).toContain('data-checked="true"');
    expect(out).toContain('data-checked="false"');
    expect(out).not.toContain('<img');
  });
});

it('leaves other pages to the usual cleaning', () => {
  expect(isOfficeHtml('<p style="font-family: serif">a</p>')).toBe(false);
});
