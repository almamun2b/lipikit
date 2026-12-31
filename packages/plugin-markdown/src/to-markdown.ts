import TurndownService from 'turndown';

const address = (src: string) => src.replace(/\s/g, '%20').replace(/[()\\]/g, '\\$&');

const oneLine = (text: string) => text.replace(/\s*\n\s*/g, ' ').trim();

/**
 * The editor's HTML as Markdown. What Markdown can't say (colours, alignment, sizes) is left out;
 * underline, subscript, superscript and collapsible sections stay as the HTML Markdown allows.
 */
export function htmlToMarkdown(html: string) {
  const notes: string[] = [];
  const attr = (node: Node, name: string) => (node as Element).getAttribute(name) ?? '';
  const is = (node: Node, name: string, type?: string) =>
    node.nodeName === name && (type === undefined || attr(node, 'data-type') === type);
  const has = (node: Node, name: string) => attr(node, 'class').split(/\s+/).includes(name);

  const formula = (node: Node) => {
    const latex = attr(node, 'data-latex');
    if (is(node, 'SPAN', 'inline-math')) return `$${latex}$`;
    if (is(node, 'DIV', 'block-math')) return `\n\n$$\n${latex}\n$$\n\n`;
    return null;
  };

  const service = new TurndownService({
    headingStyle: 'atx',
    hr: '---',
    codeBlockStyle: 'fenced',
    bulletListMarker: '-',
    emDelimiter: '*',
  });
  service.keep(['u', 'sub', 'sup', 'mark']);

  service.addRule('formula', {
    filter: (node) => formula(node) !== null,
    replacement: (_, node) => formula(node)!,
  });
  service.addRule('tightParagraph', {
    filter: (node) =>
      node.nodeName === 'P' &&
      /^(?:LI|TD|TH)$/.test(node.parentNode?.nodeName ?? '') &&
      !node.previousSibling &&
      (!node.nextSibling || /^(?:UL|OL)$/.test(node.nextSibling.nodeName)),
    replacement: (content, node) => (node.nextSibling ? `${content}\n` : content),
  });
  service.addRule('listItem', {
    filter: 'li',
    replacement: (content, node) => {
      const list = node.parentNode as Element;
      let marker = '- ';
      if (list.nodeName === 'OL') {
        const start = Number(list.getAttribute('start') ?? 1);
        marker = `${start + Array.prototype.indexOf.call(list.children, node)}. `;
      } else if (is(node, 'LI', 'taskItem')) {
        marker = `- [${attr(node, 'data-checked') === 'true' ? 'x' : ' '}] `;
      }
      const indent = ' '.repeat(list.nodeName === 'OL' ? marker.length : 2);
      const body = content.replace(/^\n+|\n+$/g, '').replace(/\n/g, `\n${indent}`);
      return `${marker}${body}${node.nextSibling ? '\n' : ''}`;
    },
  });
  service.addRule('strike', {
    filter: ['s', 'del'],
    replacement: (content) => `~~${content}~~`,
  });
  // Words whose removal is only suggested are left out: the export reads as if accepted.
  service.addRule('suggestedRemoval', {
    filter: (node) => node.nodeName === 'DEL' && node.hasAttribute('data-change'),
    replacement: () => '',
  });
  service.addRule('callout', {
    filter: (node) => node.nodeName === 'DIV' && has(node, 'callout'),
    replacement: (content) => `\n\n${content.trim().replace(/^/gm, '> ')}\n\n`,
  });
  service.addRule('footnote', {
    filter: (node) => node.nodeName === 'SUP' && has(node, 'footnote'),
    replacement: (_, node) => `[^${notes.push(attr(node, 'data-note'))}]`,
  });
  service.addRule('derived', {
    filter: (node) =>
      (node.nodeName === 'NAV' && has(node, 'toc')) ||
      (node.nodeName === 'SECTION' && has(node, 'footnotes')),
    replacement: () => '',
  });
  service.addRule('details', {
    filter: 'details',
    replacement: (content) => `\n\n<details>\n${content.trim()}\n\n</details>\n\n`,
  });
  service.addRule('summary', {
    filter: 'summary',
    replacement: (content) => `<summary>${oneLine(content)}</summary>\n\n`,
  });
  service.addRule('media', {
    filter: (node) => node.nodeName === 'FIGURE' && node.hasAttribute('data-kind'),
    replacement: (_, node) => {
      const element = node as unknown as Element;
      const media = element.querySelector('img, video, audio, iframe');
      const src = media?.getAttribute('src');
      if (!src) return '';
      const caption = oneLine(element.querySelector('figcaption')?.textContent ?? '');
      if (media!.nodeName === 'IMG') {
        const picture = `![${service.escape(oneLine(media!.getAttribute('alt') ?? ''))}](${address(src)})`;
        return `\n\n${picture}${caption ? `\n*${service.escape(caption)}*` : ''}\n\n`;
      }
      const name = caption || media!.getAttribute('title') || media!.getAttribute('aria-label');
      return `\n\n[${service.escape(oneLine(name || src))}](${address(src)})\n\n`;
    },
  });
  service.addRule('table', {
    filter: 'table',
    replacement: (_, node) => {
      const rows = [...(node as unknown as Element).querySelectorAll('tr')].map((row) =>
        [...row.children].flatMap((cell) => {
          const text = oneLine(service.turndown(cell.innerHTML)).replace(/\|/g, '\\|');
          const span = Math.min(Math.max(Number(cell.getAttribute('colspan')) || 1, 1), 1000);
          return [text, ...Array<string>(span - 1).fill('')];
        }),
      );
      const width = Math.max(...rows.map((row) => row.length), 1);
      const line = (cells: string[]) =>
        `| ${Array.from({ length: width }, (_, i) => cells[i] ?? '').join(' | ')} |`;
      const [head = [], ...body] = rows;
      const rule = line(Array<string>(width).fill('---'));
      return `\n\n${[line(head), rule, ...body.map(line)].join('\n')}\n\n`;
    },
  });

  // Formulas are empty elements, which would be dropped along with the spaces beside them.
  const filled = html.replace(
    /(<(span|div)\b[^>]*\sdata-type="(?:inline|block)-math"[^>]*>)(<\/\2>)/g,
    '$1x$3',
  );
  const markdown = service.turndown(filled).trim();
  const definitions = notes.map((note, i) => `[^${i + 1}]: ${oneLine(note)}`).join('\n');
  return definitions ? `${markdown}\n\n${definitions}` : markdown;
}
