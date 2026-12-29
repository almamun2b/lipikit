import { contrast, parseRgb } from './contrast';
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

export interface ThemeBackgrounds {
  dark: string;
  light: string;
}

/**
 * No single colour reaches the 4.5 of WCAG AA on both a dark and a light page: the best one
 * gets about 4.3. So this asks for 4, which can be met.
 */
const READABLE_IN_BOTH = 4;

/** The themes a custom text colour is hard to read in. */
export function hardToRead(
  color: string,
  backgrounds: ThemeBackgrounds,
): (keyof ThemeBackgrounds)[] {
  if (!isCustomColor(color)) return [];
  return (['dark', 'light'] as const).filter(
    (theme) => contrast(color, backgrounds[theme]) < READABLE_IN_BOTH,
  );
}
