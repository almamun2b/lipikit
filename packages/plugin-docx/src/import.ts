import mammoth from 'mammoth';

export interface ImportOptions {
  /** Keeps Word's page breaks, for editors that have them. */
  pageBreaks?: boolean;
  /** Keeps footnotes as footnotes, for editors that have them. */
  footnotes?: boolean;
  /** More of mammoth's style rules, such as `p[style-name='Lead'] => p.lede:fresh`. */
  styleMap?: string[];
}

const STYLES = [
  "p[style-name='Title'] => h1:fresh",
  "p[style-name='Quote'] => blockquote > p:fresh",
  "p[style-name='Intense Quote'] => blockquote > p:fresh",
  "p[style-name='Code'] => pre:separator('\\n')",
  "p[style-name='Lede'] => p.lede:fresh",
  "p[style-name='Callout'] => div.callout > p:fresh",
  "p[style-name='Caption'] => p:fresh > em",
  'u => u',
];

// Footnotes arrive as links to a list at the end; the editor keeps each note at its mark.
function footnotesOf(doc: Document) {
  const links = doc.querySelectorAll('sup > a[href^="#footnote-"], sup > a[href^="#endnote-"]');
  for (const link of links) {
    const target = link.getAttribute('href')!.slice(1);
    const item = doc.getElementById(target);
    if (!item) continue;
    item.querySelector('a[href*="-ref-"]')?.remove();
    const mark = doc.createElement('sup');
    mark.className = 'footnote';
    mark.dataset.id = `word-${target}`.slice(0, 32);
    mark.dataset.note = item.textContent.replace(/\s+/g, ' ').trim();
    mark.textContent = '*';
    link.parentElement!.replaceWith(mark);
    const list = item.parentElement;
    item.remove();
    if (list && !list.children.length) list.remove();
  }
}

// A page break is read as a rule of its own kind, as an empty element would be dropped.
function pageBreaksOf(doc: Document) {
  for (const rule of doc.querySelectorAll('hr.page-break')) {
    const mark = doc.createElement('div');
    mark.className = 'page-break';
    const parent = rule.parentElement!;
    const alone = parent.tagName === 'P' && parent.childNodes.length === 1;
    (alone ? parent : rule).replaceWith(mark);
  }
}

// Paragraphs that start with a box, as the export writes a checklist, are one again.
function checklistsOf(doc: Document) {
  let list: Element | null = null;
  for (const paragraph of doc.querySelectorAll('p')) {
    const first = paragraph.firstChild;
    const box = first?.nodeType === 3 ? /^([☐☒])\s/.exec(first.textContent ?? '') : null;
    if (!box) continue;
    first!.textContent = first!.textContent!.slice(box[0].length);
    if (!list || list.nextElementSibling !== paragraph) {
      list = doc.createElement('ul');
      list.setAttribute('data-type', 'taskList');
      paragraph.before(list);
    }
    const item = doc.createElement('li');
    item.setAttribute('data-type', 'taskItem');
    item.setAttribute('data-checked', String(box[1] === '☒'));
    item.append(paragraph);
    list.append(item);
  }
}

/**
 * A Word file as HTML for the editor: headings, lists, tables, pictures, links and the basic
 * styles of text. Colours, fonts and alignment are not read. Needs a browser (or a
 * `DOMParser`). Sanitize it before showing it anywhere else.
 */
export async function docxToHtml(data: ArrayBuffer, options: ImportOptions = {}) {
  const styleMap = [
    ...(options.styleMap ?? []),
    ...STYLES,
    ...(options.pageBreaks ? ["br[type='page'] => hr.page-break:fresh"] : []),
  ];
  // Browsers take `arrayBuffer`, Node takes `buffer`.
  const input = { arrayBuffer: data, buffer: data as unknown as Buffer };
  const { value } = await mammoth.convertToHtml(input, { styleMap, ignoreEmptyParagraphs: true });
  const doc = new DOMParser().parseFromString(value, 'text/html');
  if (options.footnotes) footnotesOf(doc);
  pageBreaksOf(doc);
  checklistsOf(doc);
  return doc.body.innerHTML;
}
