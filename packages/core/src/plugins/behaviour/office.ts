/**
 * What Word and Google Docs put on the clipboard, turned into the plain HTML they meant. Word
 * writes lists as paragraphs with a drawn bullet, and footnotes as links to a part at the end;
 * both add a font and a size to every run of text.
 */

const WORD = /class="?Mso|urn:schemas-microsoft-com|content="?Microsoft Word|mso-list:/i;
const GOOGLE = /id="?docs-internal-guid-/i;

export const isOfficeHtml = (html: string) => WORD.test(html) || GOOGLE.test(html);

export interface OfficeOptions {
  /** Whether footnotes can be written as footnotes, or must stay ordinary text. */
  footnotes?: boolean;
}

// `element.style` forgets the `mso-` properties, so the attribute is read as it is written.
const styleText = (element: Element) => element.getAttribute('style') ?? '';

const replaceWithChildren = (element: Element) => {
  element.replaceWith(...element.childNodes);
};

const hasText = (element: Element) => (element.textContent ?? '').replace(/\s/g, '') !== '';

function newNoteId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(6)), (byte) =>
    byte.toString(36).padStart(2, '0'),
  ).join('');
}

function footnotes(doc: Document) {
  const notes = new Map<string, string>();
  for (const note of doc.querySelectorAll('[style]')) {
    if (!/mso-element:\s*(?:foot|end)note(?!-)/i.test(styleText(note))) continue;
    const text = note.cloneNode(true) as Element;
    // The note's own number, which the editor writes itself.
    text.querySelectorAll('a[style*="note-id"]').forEach((mark) => {
      mark.remove();
    });
    notes.set(note.id, (text.textContent ?? '').replace(/\s+/g, ' ').trim());
  }
  for (const mark of doc.querySelectorAll('a[style*="note-id"]')) {
    const id = /mso-(?:foot|end)note-id:\s*([\w-]+)/i.exec(styleText(mark))?.[1];
    const note = id ? notes.get(id) : undefined;
    if (!note || mark.closest('[style*="mso-element"]')) continue;
    const sup = doc.createElement('sup');
    sup.className = 'footnote';
    sup.dataset.id = newNoteId();
    sup.dataset.note = note;
    sup.textContent = '*';
    mark.replaceWith(sup);
  }
  doc.querySelectorAll('[style]').forEach((element) => {
    if (/mso-element:\s*(?:foot|end)note-list/i.test(styleText(element))) element.remove();
  });
}

interface ListLine {
  level: number;
  ordered: boolean;
  /** `lower-alpha` and the like; empty for the usual one. */
  type: string;
  start: number;
}

const NUMBERED = /^\(?(\d+|[a-z]|[ivxl]{1,6})[.)]$/i;

function listLine(element: Element): ListLine | null {
  if (!/^(?:P|H[1-6])$/.test(element.tagName)) return null;
  const level = /mso-list:[^;]*\blevel(\d+)/i.exec(styleText(element))?.[1];
  if (!level) return null;
  const marker = [...element.querySelectorAll('[style]')].find((child) =>
    /mso-list:\s*Ignore/i.test(styleText(child)),
  );
  const sign = (marker?.textContent ?? '').replace(/\s/g, '');
  marker?.remove();
  const counted = NUMBERED.exec(sign)?.[1];
  const line = { level: Number(level), ordered: counted !== undefined, type: '', start: 1 };
  if (!counted) return line;
  if (/^\d+$/.test(counted)) return { ...line, start: Number(counted) };
  const upper = counted === counted.toUpperCase();
  // A lone `i`, `v` or `x` starts a roman list; other letters are an alphabetic one.
  const roman = /^[ivx]+$/i.test(counted);
  return { ...line, type: `${upper ? 'upper' : 'lower'}-${roman ? 'roman' : 'alpha'}` };
}

/** Builds real lists out of Word's marked paragraphs, within one parent. */
function lists(parent: Element) {
  const open: { level: number; list: HTMLElement }[] = [];
  const doc = parent.ownerDocument;
  for (const child of [...parent.children]) {
    const line = listLine(child);
    if (!line) {
      open.length = 0;
      lists(child);
      continue;
    }
    const tag = line.ordered ? 'OL' : 'UL';
    while (open.length && open.at(-1)!.level > line.level) open.pop();
    const top = open.at(-1);
    if (top && top.level === line.level && top.list.tagName !== tag) open.pop();
    if (open.at(-1)?.level !== line.level) {
      const list = doc.createElement(tag);
      if (line.type) list.style.listStyleType = line.type;
      if (line.start > 1) list.setAttribute('start', String(line.start));
      const above = open.at(-1)?.list.lastElementChild;
      if (above) above.append(list);
      else child.before(list);
      open.push({ level: line.level, list });
    }
    const item = doc.createElement('li');
    const text = doc.createElement(child.tagName === 'P' ? 'p' : child.tagName);
    const align = (child as HTMLElement).style.textAlign;
    if (align) text.style.textAlign = align;
    text.append(...child.childNodes);
    item.append(text);
    open.at(-1)!.list.append(item);
    child.remove();
  }
}

function checklists(doc: Document) {
  for (const item of doc.querySelectorAll('li[role="checkbox"]')) {
    item.parentElement?.setAttribute('data-type', 'taskList');
    item.setAttribute('data-type', 'taskItem');
    item.setAttribute('data-checked', String(item.getAttribute('aria-checked') === 'true'));
    // Google draws the box as a picture.
    item.querySelectorAll('img').forEach((img) => {
      img.remove();
    });
  }
}

export function cleanOfficeHtml(
  html: string,
  { footnotes: withNotes = false }: OfficeOptions = {},
) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const comments = doc.createTreeWalker(doc, NodeFilter.SHOW_COMMENT);
  const gone: Node[] = [];
  while (comments.nextNode()) gone.push(comments.currentNode);
  gone.forEach((comment) => {
    comment.parentNode?.removeChild(comment);
  });

  doc.querySelectorAll('[style]').forEach((element) => {
    if (/mso-element:\s*comment/i.test(styleText(element))) element.remove();
  });
  if (withNotes) footnotes(doc);
  lists(doc.body);
  checklists(doc);

  for (const element of doc.body.querySelectorAll<HTMLElement>('*')) {
    // Word's own tags: `o:p`, `v:shape`, `w:sdt`, formulas.
    if (element.tagName.includes(':')) {
      if (hasText(element)) replaceWithChildren(element);
      else element.remove();
      continue;
    }
    if (element.id.startsWith('docs-internal-guid-')) {
      replaceWithChildren(element);
      continue;
    }
    // A picture that lives on the author's own disk can't be read from here.
    if (element.tagName === 'IMG' && element.getAttribute('src')?.startsWith('file:')) {
      element.remove();
      continue;
    }
    if (element.hasAttribute('style')) {
      // The document's font and size are wanted here, not those of the other program.
      element.style.removeProperty('font-family');
      element.style.removeProperty('font-size');
      if (!element.getAttribute('style')) element.removeAttribute('style');
    }
    if (element.tagName === 'P' && element.classList.contains('MsoTitle')) {
      const title = doc.createElement('h1');
      title.append(...element.childNodes);
      element.replaceWith(title);
      continue;
    }
    if (/\bMso/.test(element.className)) element.removeAttribute('class');
  }
  return doc.body.innerHTML;
}
