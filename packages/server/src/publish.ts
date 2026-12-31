/*
 * Helpers for showing a stored text on a page. They run when it is shown, so older texts get
 * them too and nothing extra is stored. All expect sanitized HTML: there every "<" that starts
 * a tag really is one, because text and attribute values are escaped.
 */
import { slugOf } from '@lipikit/core/content';
import { lowlight } from '@lipikit/core/highlight';

import { decodeEntities, textOf } from './text';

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
  /** Plain text: escape it where you write HTML yourself. */
  text: string;
  level: number;
}

export interface HeadingOptions {
  /** Which headings get an id and are listed. */
  levels?: readonly number[];
  /** Ids the page around the text already uses. */
  reserved?: readonly string[];
}

/**
 * The ids `uniqueId` of core gives, but counting goes on from the last one of the same words:
 * a text of thousands of equal headings would otherwise keep the server busy.
 */
function nextId(slug: string, used: Set<string>, last: Map<string, number>) {
  const base = slug || 'section';
  let n = last.get(base) ?? 1;
  let id = base;
  while (used.has(id)) id = `${base}-${++n}`;
  last.set(base, n);
  used.add(id);
  return id;
}

const HEADING = /<(\/?)h([1-6])(\s[^<>]*)?>/g;
const ID = /\sid="([^"]*)"/;

/** Gives headings an id to link to, and lists them for a table of contents. */
export function withHeadingIds(
  html: string,
  { levels = [2], reserved = [] }: HeadingOptions = {},
): { html: string; headings: Heading[] } {
  const headings: Heading[] = [];
  // Ids written by the editor (or by you) stay, so no other heading may take one of them.
  const used = new Set(reserved);
  const last = new Map<string, number>();
  for (const [, slash, , attributes = ''] of html.matchAll(HEADING)) {
    const id = slash ? undefined : ID.exec(attributes)?.[1];
    if (id !== undefined) used.add(id);
  }
  // A heading that is never closed is not one.
  const lastEnd = [1, 2, 3, 4, 5, 6].map((level) => html.lastIndexOf(`</h${level}>`));
  let out = '';
  let from = 0;
  let open: { level: number; attributes: string; start: number; inner: number } | null = null;
  for (const { 0: tag, 1: slash, 2: digit, 3: attributes = '', index } of html.matchAll(HEADING)) {
    const level = Number(digit);
    if (!slash) {
      if (!open && lastEnd[level - 1]! > index)
        open = { level, attributes, start: index, inner: index + tag.length };
      continue;
    }
    if (open?.level !== level) continue;
    const heading = open;
    open = null;
    const text = textOf(html.slice(heading.inner, index)).replace(/\s+/g, ' ').trim();
    if (!text || !levels.includes(level)) continue;
    const own = ID.exec(heading.attributes)?.[1];
    const id = own ?? nextId(slugOf(text), used, last);
    headings.push({ id, text, level });
    if (own !== undefined) continue;
    const name = heading.start + '<h2'.length;
    out += `${html.slice(from, name)} id="${id}"`;
    from = name;
  }
  out += html.slice(from);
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

const MARKUP = /<(\/?)(ins|del|span)\b([^<>]*)>/g;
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
