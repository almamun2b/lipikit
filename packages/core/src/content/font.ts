import type { ContentConfig, TextFont } from './types';

const NAME = '[\\p{L}\\p{N}][\\p{L}\\p{N} ._+-]{0,59}';
const NAMED = new RegExp(`^${NAME}$`, 'u');
const MONO = /mono|code|console|consolas|courier|terminal|typewriter|menlo/i;
const SERIF =
  /(?<!sans[- ]?)serif|times|georgia|garamond|palatino|baskerville|cambria|bodoni|didot|book|roman|song|ming|mincho|p052|c059|century schoolbook/i;

/** A font installed on the author's device; null for a name that isn't safe to write into a style. */
export function deviceFont(content: ContentConfig, name: string): TextFont | null {
  if (!content.deviceFonts || !NAMED.test(name)) return null;
  const like = MONO.test(name) ? 'mono' : SERIF.test(name) ? 'serif' : 'sans';
  return { name, stack: `'${name}', ${content.fontFallbacks[like]}` };
}

/** Browsers rewrite quotes and spacing when they read a style back. */
const normal = (stack: string) =>
  stack
    .replaceAll('"', "'")
    .replace(/\s*,\s*/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();

/** The font of a stored `font-family`; null unless the content rules allow exactly that. */
export function fontOf(content: ContentConfig, value: unknown): TextFont | null {
  if (typeof value !== 'string') return null;
  const stack = normal(value);
  const listed = content.fonts.find((font) => normal(font.stack) === stack);
  if (listed) return listed;
  const name = /^'([^']+)'/.exec(stack)?.[1];
  if (!name) return null;
  const device = deviceFont(content, name);
  return device && normal(device.stack) === stack ? device : null;
}
