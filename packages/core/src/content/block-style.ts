import type { ContentConfig } from './types';

export type TextDir = 'ltr' | 'rtl';

export const dirOf = (value: unknown): TextDir | null =>
  value === 'ltr' || value === 'rtl' ? value : null;

export const lineHeightOf = (content: ContentConfig, value: unknown): string | null =>
  content.lineHeights.find((height) => height === value) ?? null;

/** 1 to `maxIndent`; null is not moved in. */
export function indentOf(content: ContentConfig, value: unknown): number | null {
  const steps = Number(value);
  return Number.isInteger(steps) && steps >= 1 && steps <= content.maxIndent ? steps : null;
}

/** "18px" -> 18; anything that is not a plain px value inside the range is no size at all. */
export function fontSizeOf(content: ContentConfig, value: unknown): number | null {
  const match = typeof value === 'string' ? /^(\d{1,3}(?:\.\d)?)px$/.exec(value) : null;
  const size = match ? Number(match[1]) : NaN;
  return size >= content.fontSize.min && size <= content.fontSize.max ? size : null;
}

export type ListKind = 'bulletList' | 'orderedList';

/** What the old HTML attribute `<ol type="a">` calls them. */
const HTML_TYPES: Record<string, string> = {
  '1': 'decimal',
  a: 'lower-alpha',
  A: 'upper-alpha',
  i: 'lower-roman',
  I: 'upper-roman',
};

export const listStylesOf = (content: ContentConfig, kind: ListKind) =>
  kind === 'bulletList' ? content.bulletStyles : content.numberStyles;

/** The style of a list as stored; null for anything unknown. */
export function listStyleOf(content: ContentConfig, kind: ListKind, value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const name = HTML_TYPES[value] ?? value.replace('-latin', '-alpha');
  return listStylesOf(content, kind).some((style) => style.value === name) ? name : null;
}
