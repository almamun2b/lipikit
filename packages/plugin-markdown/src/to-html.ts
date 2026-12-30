import { Marked, type Tokens } from 'marked';

export interface ToHtmlOptions {
  /** Reads `$…$` and `$$…$$` as formulas; only for editors that have the math plugin. */
  math?: boolean;
  /** Reads `[^1]` footnotes; only for editors that have footnotes. */
  footnotes?: boolean;
}

const escape = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// A block of code is matched first, whole, so what looks like a note in it stays.
const DEFINITION =
  /^ {0,3}(`{3,}|~{3,})[^\n]*\n[\s\S]*?(?:^ {0,3}\1[`~]*[ \t]*$|(?![\s\S]))|^\[\^([^\]\s]+)\]:[ \t]*(.*)(?:\n|$)/gm;
const BLOCK_MATH = /^\$\$[ \t]*\n?([\s\S]+?)\n?[ \t]*\$\$(?:\n|$)/;
// No space just inside the signs and no digit after, so prices stay prices.
const INLINE_MATH = /^\$(?!\s)((?:\\\$|[^$\n])+?)(?<!\s)\$(?!\d)/;

function footnoteId(name: string) {
  return `n${[...name].map((letter) => letter.codePointAt(0)!.toString(36)).join('')}`.slice(0, 32);
}

/**
 * Markdown (with GitHub's tables, checklists and strikethrough) as the HTML the editor reads.
 * HTML written inside it is kept for the editor to judge: it only ever takes what it knows.
 */
export function markdownToHtml(markdown: string, { math, footnotes }: ToHtmlOptions = {}) {
  let text = markdown.replace(/\r\n?/g, '\n');
  const notes = new Map<string, string>();
  if (footnotes) {
    text = text.replace(DEFINITION, (all: string, _fence, name?: string, note = '') => {
      if (!name) return all;
      notes.set(name, note.trim());
      return '';
    });
  }

  const marked = new Marked({ gfm: true });
  marked.use({
    renderer: {
      list(token: Tokens.List) {
        if (!token.items.every(({ task }) => task)) return false;
        const items = token.items.map(({ checked, tokens }) => {
          const body = this.parser.parse(tokens.filter(({ type }) => type !== 'checkbox')).trim();
          const inside = /^<(?:p|ul|ol|pre|blockquote)\b/.test(body) ? body : `<p>${body}</p>`;
          return `<li data-type="taskItem" data-checked="${String(Boolean(checked))}">${inside}</li>`;
        });
        return `<ul data-type="taskList">${items.join('')}</ul>\n`;
      },
    },
  });
  if (notes.size) {
    marked.use({
      extensions: [
        {
          name: 'footnote',
          level: 'inline',
          start: (source) => source.indexOf('[^'),
          tokenizer(source) {
            const found = /^\[\^([^\]\s]+)\]/.exec(source);
            if (!found || !notes.has(found[1]!)) return undefined;
            return { type: 'footnote', raw: found[0], name: found[1]! };
          },
          renderer: ({ name }: Tokens.Generic) =>
            `<sup class="footnote" data-id="${footnoteId(String(name))}" data-note="${escape(notes.get(String(name))!)}">*</sup>`,
        },
      ],
    });
  }
  if (math) {
    marked.use({
      extensions: [
        {
          name: 'blockMath',
          level: 'block',
          start: (source) => source.indexOf('$$'),
          tokenizer(source) {
            const found = BLOCK_MATH.exec(source);
            if (!found) return undefined;
            return { type: 'blockMath', raw: found[0], latex: found[1]!.trim() };
          },
          renderer: ({ latex }: Tokens.Generic) =>
            `<div data-type="block-math" data-latex="${escape(String(latex))}"></div>\n`,
        },
        {
          name: 'inlineMath',
          level: 'inline',
          start: (source) => source.indexOf('$'),
          tokenizer(source) {
            const found = INLINE_MATH.exec(source);
            if (!found) return undefined;
            return { type: 'inlineMath', raw: found[0], latex: found[1]! };
          },
          renderer: ({ latex }: Tokens.Generic) =>
            `<span data-type="inline-math" data-latex="${escape(String(latex))}"></span>`,
        },
      ],
    });
  }
  return marked.parse(text, { async: false }).trim();
}

const SIGNS = [
  /^#{1,6} \S/m,
  /^```/m,
  /\[[^\]\n]+\]\((?:https?:|mailto:|\/|#)[^)\s]*\)/,
  /^\|.+\|[ \t]*\n\|?[ \t]*:?-{3,}/m,
  /^(?:[-*+]|\d+\.) .+\n(?:[-*+]|\d+\.) /m,
  /^> .+\n> /m,
  /\*\*[^*\n]+\*\*/,
];

/** Whether plain text was surely meant as Markdown, so ordinary text is never rewritten. */
export const looksLikeMarkdown = (text: string) => SIGNS.some((sign) => sign.test(text));
