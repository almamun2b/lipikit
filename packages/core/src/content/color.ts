import { parseRgb } from './contrast';
import type { ContentConfig } from './types';

/** `ink` colours the text, `mark` the space behind it. */
export type ColorUse = 'ink' | 'mark';

export const swatchesOf = (content: ContentConfig, use: ColorUse) =>
  use === 'ink' ? content.textColors : content.highlightColors;

const hex = (parts: number[]) =>
  `#${parts.map((part) => part.toString(16).padStart(2, '0')).join('')}`;

/** A colour as it is stored, or null when the content rules do not allow it. */
export function colorOf(content: ContentConfig, use: ColorUse, value: unknown): string | null {
  const text = typeof value === 'string' ? value.trim() : '';
  if (!text) return null;
  if (swatchesOf(content, use).some((swatch) => swatch.value === text)) return text;
  if (!content.customColors) return null;
  if (/^#[\da-f]{6}$/i.test(text)) return text;
  // Browsers write `#101010` as `rgb(16, 16, 16)` when they turn a page into HTML.
  if (/^rgb\(\d{1,3}, ?\d{1,3}, ?\d{1,3}\)$/.test(text)) return hex(parseRgb(text) ?? [0, 0, 0]);
  return null;
}

export const isCustomColor = (value: string | null | undefined) => value?.startsWith('#') ?? false;
