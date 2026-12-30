/*
 * Helpers for showing a stored text on a page. They run when it is shown, so older texts get
 * them too and nothing extra is stored. All expect sanitized HTML: there every "<" that starts
 * a tag really is one, because text and attribute values are escaped.
 */
import { slugOf, uniqueId } from '@lipikit/core/content';
import { lowlight } from '@lipikit/core/highlight';

import { decodeEntities } from './text';

type Nodes = ReturnType<typeof lowlight.highlight>['children'];

const escaped = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

const toHtml = (nodes: Nodes): string =>
  nodes
    .map((node) => {
      if (node.type === 'text') return escaped(node.value);
      if (node.type !== 'element') return '';
      const names = node.properties.className;
      return `<span class="${Array.isArray(names) ? names.join(' ') : ''}">${toHtml(node.children)}</span>`;
    })
    .join('');

/**
 * Colours code blocks with the grammars and class names the editor uses. A block without a
 * language we know, or with tags of its own inside, stays as it is.
 */
export function highlightCode(html: string): string {
  return html.replace(
    /(<pre\b[^>]*><code class="language-([\w-]+)">)([^<]*)(?=<\/code>)/g,
    (whole: string, open: string, language: string, code: string) =>
      language !== 'plaintext' && lowlight.registered(language)
        ? open + toHtml(lowlight.highlight(language, decodeEntities(code)).children)
        : whole,
  );
}

export interface Heading {
  id: string;
  text: string;
  level: number;
}

export interface HeadingOptions {
  /** Which headings get an id and are listed. */
  levels?: readonly number[];
  /** Ids the page around the text already uses. */
  reserved?: readonly string[];
}

/** Gives headings an id to link to, and lists them for a table of contents. */
export function withHeadingIds(
  html: string,
  { levels = [2], reserved = [] }: HeadingOptions = {},
): { html: string; headings: Heading[] } {
  const headings: Heading[] = [];
  // Ids written by the editor (or by you) stay, so no other heading may take one of them.
  const used = new Set(reserved);
  for (const [, id] of html.matchAll(/<h[1-6]\s[^>]*?\bid="([^"]*)"/g)) used.add(id!);
  const out = html.replace(
    /<h([1-6])(\s[^>]*)?>([\s\S]*?)<\/h\1>/g,
    (whole: string, level: string, attributes: string | undefined, inner: string) => {
      const text = decodeEntities(inner.replace(/<[^>]*>/g, ''))
        .replace(/\s+/g, ' ')
        .trim();
      if (!text || !levels.includes(Number(level))) return whole;
      const own = /\bid="([^"]*)"/.exec(attributes ?? '')?.[1];
      const id = own ?? uniqueId(slugOf(text), used);
      headings.push({ id, text, level: Number(level) });
      if (own !== undefined) return whole;
      return `<h${level} id="${id}"${attributes ?? ''}>${inner}</h${level}>`;
    },
  );
  return { html: out, headings };
}

/**
 * Puts each table in a box that scrolls sideways, so a wide table never widens the page on a
 * phone. The box can be focused, so the keyboard can scroll it too.
 */
export function wrapTables(html: string, label = 'Table'): string {
  const name = escaped(label).replaceAll('"', '&quot;');
  return html
    .replace(
      /<table(?=[\s>])/g,
      `<div class="lipikit-table-scroll" role="region" aria-label="${name}" tabindex="0"><table`,
    )
    .replace(/<\/table>/g, '</table></div>');
}

const MARKUP = /<(\/?)(ins|del|span)\b([^>]*)>/g;
const ATTRIBUTES = /\s(?:data-(?:change|author|date|before|comment)|class)="[^"]*"/g;

/**
 * The text for readers: suggested changes as if they were accepted, and no trace of the comments.
 * Without this, a page made from a text under review shows removed words and who wrote what to
 * anyone who looks at its source.
 */
export function publishable(html: string): string {
  let out = '';
  let from = 0;
  /** For each open element of these names, whether its own tags stay. */
  const open: { keep: boolean; removed: boolean }[] = [];
  let removed = 0;
  for (const match of html.matchAll(MARKUP)) {
    const [tag, slash, name, attributes = ''] = match;
    if (!removed) out += html.slice(from, match.index);
    from = match.index + tag.length;
    if (slash) {
      const last = open.pop() ?? { keep: true, removed: false };
      if (last.removed) removed -= 1;
      else if (last.keep && !removed) out += tag;
      continue;
    }
    const change = attributes.includes(' data-change="');
    const review = change || attributes.includes(' data-comment="');
    // What is left belongs to something else on the same element.
    const rest = review ? attributes.replace(ATTRIBUTES, '') : attributes;
    const gone = change && name === 'del';
    const keep = !review || (name === 'span' && rest.trim() !== '');
    open.push({ keep, removed: gone });
    if (gone) removed += 1;
    else if (keep && !removed) out += `<${name}${rest}>`;
  }
  return out + html.slice(from);
}
