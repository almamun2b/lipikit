import { colorOf } from './color';
import { fontSizeOf } from './block-style';
import { fontOf } from './font';
import type { ContentConfig } from './types';
import { isEmbedSrc, isMediaSrc, isSafeHref } from './url';

/** The shape of a stored document: ProseMirror JSON. */
export interface RichMark {
  type: string;
  attrs?: Record<string, unknown>;
}

export interface RichNode {
  type: string;
  attrs?: Record<string, unknown>;
  content?: RichNode[];
  text?: string;
  marks?: RichMark[];
}

export interface RichDoc extends RichNode {
  type: 'doc';
  content: RichNode[];
}

/** The nodes and marks Lipikit's built-in plugins write. */
export const NODE_TYPES = [
  'doc',
  'paragraph',
  'lede',
  'heading',
  'text',
  'bulletList',
  'orderedList',
  'listItem',
  'taskList',
  'taskItem',
  'blockquote',
  'callout',
  'codeBlock',
  'horizontalRule',
  'hardBreak',
  'table',
  'tableRow',
  'tableHeader',
  'tableCell',
  'mediaImage',
  'mediaVideo',
  'videoEmbed',
  'audioFile',
  'details',
  'detailsSummary',
  'detailsContent',
  'anchor',
  'toc',
  'footnote',
  'footnotes',
  'mention',
  // Written by `@lipikit/plugin-math`.
  'inlineMath',
  'blockMath',
  // Written by `@lipikit/plugin-pages`.
  'pageBreak',
] as const;

export const MARK_TYPES = [
  'bold',
  'italic',
  'underline',
  'strike',
  'code',
  'subscript',
  'superscript',
  'textStyle',
  'highlight',
  'link',
  // Written by `@lipikit/plugin-comments`.
  'comment',
  // Written by `@lipikit/plugin-track-changes`.
  'insertion',
  'deletion',
  'formatChange',
] as const;

export interface ValidateOptions {
  /** Node and mark names your own plugins add. */
  nodes?: readonly string[];
  marks?: readonly string[];
}

/**
 * Checks a JSON document that came from a browser against the content rules. Returns what is
 * wrong, or an empty list. Use it on the server when you store JSON rather than HTML.
 */
export function validateDocument(
  content: ContentConfig,
  value: unknown,
  { nodes = [], marks = [] }: ValidateOptions = {},
): string[] {
  const problems: string[] = [];
  const allowedNodes = new Set<string>([...NODE_TYPES, ...nodes]);
  const allowedMarks = new Set<string>([...MARK_TYPES, ...marks]);
  const object = (x: unknown): x is Record<string, unknown> =>
    typeof x === 'object' && x !== null && !Array.isArray(x);

  /** What is no text becomes text that no rule allows. */
  const words = (x: unknown) => (typeof (x ?? '') === 'string' ? ((x ?? '') as string) : '\0');

  const mark = (value: unknown, path: string) => {
    if (!object(value) || typeof value.type !== 'string' || !allowedMarks.has(value.type))
      return problems.push(`${path}: unknown mark`);
    const attrs = object(value.attrs) ? value.attrs : {};
    if (value.type === 'link' && !isSafeHref(content, words(attrs.href)))
      problems.push(`${path}: unsafe link`);
    if (value.type === 'highlight' && attrs.color && !colorOf(content, 'mark', attrs.color))
      problems.push(`${path}: colour not allowed`);
    if (value.type === 'textStyle') {
      if (attrs.color && !colorOf(content, 'ink', attrs.color))
        problems.push(`${path}: colour not allowed`);
      if (attrs.fontSize && !fontSizeOf(content, attrs.fontSize))
        problems.push(`${path}: font size not allowed`);
      if (attrs.fontFamily && !fontOf(content, attrs.fontFamily))
        problems.push(`${path}: font not allowed`);
    }
    return undefined;
  };

  const node = (value: unknown, path: string, depth: number) => {
    if (depth > 30) return problems.push(`${path}: nested too deeply`);
    if (!object(value) || typeof value.type !== 'string' || !allowedNodes.has(value.type))
      return problems.push(`${path}: unknown node`);
    if (value.text !== undefined && typeof value.text !== 'string')
      problems.push(`${path}: text is not a string`);
    const src = object(value.attrs) ? words(value.attrs.src) : '';
    if (value.type === 'videoEmbed' ? !isEmbedSrc(content, src) : src && !isMediaSrc(content, src))
      problems.push(`${path}: address not allowed`);
    if (Array.isArray(value.marks)) value.marks.forEach((m, i) => mark(m, `${path}.marks[${i}]`));
    if (Array.isArray(value.content))
      value.content.forEach((child, i) => node(child, `${path}.content[${i}]`, depth + 1));
    return undefined;
  };

  if (!object(value) || value.type !== 'doc') return ['doc: not a document'];
  try {
    if (new TextEncoder().encode(JSON.stringify(value)).length > content.limits.documentBytes)
      return ['doc: too large'];
  } catch {
    // It can't be written: it is nested thousands deep.
    return ['doc: too large'];
  }
  node(value, 'doc', 0);
  return problems;
}
