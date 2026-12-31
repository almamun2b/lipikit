import type { RichMark, RichNode } from '@lipikit/core';
import {
  Bookmark,
  DeletedTextRun,
  ExternalHyperlink,
  FootnoteReferenceRun,
  InsertedTextRun,
  InternalHyperlink,
  Paragraph,
  TextRun,
  type IRunOptions,
  type ParagraphChild,
} from 'docx';

import { MONO, text, type Styles } from './styles';

/** The words of a line: runs, links, footnotes and tracked changes. */
export function createInline({ runStyle }: Styles) {
  const footnotes: Record<string, { children: Paragraph[] }> = {};
  let changes = 0;

  const inline = (nodes: readonly RichNode[], rtl: boolean): ParagraphChild[] => {
    const out: ParagraphChild[] = [];
    // The runs of one link are gathered, so it is one link in the file too.
    const link = { href: '', runs: [] as ParagraphChild[] };
    const closeLink = () => {
      const { href, runs } = link;
      if (!href) return;
      out.push(
        href.startsWith('#')
          ? new InternalHyperlink({ anchor: href.slice(1), children: runs })
          : new ExternalHyperlink({ link: href, children: runs }),
      );
      link.href = '';
      link.runs = [];
    };
    const run = (value: string, style: IRunOptions = {}, marks: readonly RichMark[] = []) => {
      const options = { ...style, text: value, ...(rtl ? { rightToLeft: true } : {}) };
      const change = marks.find(({ type }) => type === 'deletion' || type === 'insertion');
      if (!change) return new TextRun(options);
      changes += 1;
      const by = {
        id: changes,
        author: text(change.attrs?.author) || 'Unknown',
        date: text(change.attrs?.date) || new Date(0).toISOString(),
      };
      return change.type === 'deletion'
        ? new DeletedTextRun({ ...options, ...by })
        : new InsertedTextRun({ ...options, ...by });
    };

    for (const node of nodes) {
      const attrs = node.attrs ?? {};
      const style = runStyle(node.marks);
      const href = text(node.marks?.find(({ type }) => type === 'link')?.attrs?.href);
      if (node.type === 'text' && href) {
        if (link.href !== href) closeLink();
        link.href = href;
        link.runs.push(run(node.text ?? '', { ...style, style: 'Hyperlink' }, node.marks));
        continue;
      }
      closeLink();
      if (node.type === 'text') out.push(run(node.text ?? '', style, node.marks));
      else if (node.type === 'hardBreak') out.push(new TextRun({ break: 1 }));
      else if (node.type === 'mention') {
        const label = text(attrs.label) || text(attrs.id);
        out.push(run(`${text(attrs.char) || '@'}${label}`, style));
      } else if (node.type === 'inlineMath')
        out.push(run(text(attrs.latex), { ...style, font: MONO }));
      else if (node.type === 'footnote') {
        const id = Object.keys(footnotes).length + 1;
        footnotes[id] = { children: [new Paragraph(text(attrs.note))] };
        out.push(new FootnoteReferenceRun(id));
      } else if (node.type === 'anchor')
        out.push(new Bookmark({ id: text(attrs.name), children: [] }));
    }
    closeLink();
    return out;
  };

  return { inline, footnotes };
}
