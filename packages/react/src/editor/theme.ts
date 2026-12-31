import type { ThemeBackgrounds } from '@lipikit/core';

type Step = 'sm' | 'md' | 'lg';
type Hue = 'gray' | 'red' | 'orange' | 'yellow' | 'green' | 'blue' | 'purple' | 'pink';

/** The tokens that hold a colour. */
export type ColorToken =
  | 'background'
  | 'foreground'
  | 'primary'
  | 'primary-foreground'
  | 'border'
  | 'color-surface'
  | 'color-surface-raised'
  | 'color-surface-sunken'
  | 'color-text'
  | 'color-text-muted'
  | 'color-border'
  | 'color-border-strong'
  | 'color-accent'
  | 'color-accent-text'
  | 'color-accent-contrast'
  | 'color-accent-hover'
  | 'color-danger'
  | 'color-danger-contrast'
  | 'color-warning'
  | 'color-success'
  | 'color-selection'
  | 'color-hover'
  | 'color-focus'
  | 'color-scrim'
  | 'color-shade'
  | 'color-handle'
  | 'color-handle-ring'
  | 'root-border'
  | 'toolbar-bg'
  | 'toolbar-text'
  | 'toolbar-border'
  | 'menubar-bg'
  | 'menubar-text'
  | 'button-hover-bg'
  | 'button-hover-text'
  | 'button-active-bg'
  | 'button-active-text'
  | 'content-bg'
  | 'input-bg'
  | 'popover-bg'
  | 'popover-border'
  | 'dialog-bg'
  | 'status-bg'
  | 'status-text'
  | `violet-${300 | 600 | 700 | 800}`
  | `ink-${Hue}`
  | `mark-${Hue}`;

/** Every token of the editor, without its `--lipikit-`. */
export type ThemeToken =
  | ColorToken
  | `radius-${Step}`
  | `space-${1 | 2 | 3 | 4 | 5 | 6}`
  | `font-${'ui' | 'content' | 'heading' | 'mono'}`
  | `text-${'xs' | 'sm' | 'md'}`
  | `z-${'toolbar' | 'popover' | 'dialog' | 'toast'}`
  | 'shadow-popover'
  | 'duration-fast'
  | 'root-radius'
  | 'toolbar-padding'
  | 'toolbar-offset'
  | 'button-size'
  | 'button-radius'
  | 'content-padding'
  | 'content-size'
  | 'content-leading'
  | 'callout-padding'
  | 'popover-radius'
  | 'comments-width'
  | 'editor-min-height'
  | 'editor-max-height';

/** One CSS colour for both, or one for a light page and one for a dark page. */
export type ThemeColor = string | { light: string; dark: string };

/** The colours the others are made from. Those you leave out stay as they are. */
export interface ThemeColors {
  /** Behind the text. The toolbar, the panels and the borders get shades of it. */
  background?: ThemeColor;
  /** The text. */
  foreground?: ThemeColor;
  /** Main buttons, links and what is on. */
  primary?: ThemeColor;
  /** The text on a main button; by default black or white, whichever reads better. */
  primaryForeground?: ThemeColor;
  border?: ThemeColor;
  /** Behind the toolbar and the menu bar. */
  toolbar?: ThemeColor;
}

export type ThemeTokens = Readonly<
  { [Token in ColorToken]?: ThemeColor } & { [Token in Exclude<ThemeToken, ColorToken>]?: string }
>;

export const COLOR_TOKENS = {
  background: 'background',
  foreground: 'foreground',
  primary: 'primary',
  primaryForeground: 'primary-foreground',
  border: 'border',
  toolbar: 'toolbar-bg',
} as const satisfies Record<keyof ThemeColors, ColorToken>;

export const cssColor = (color: ThemeColor) =>
  typeof color === 'string' ? color : `light-dark(${color.light}, ${color.dark})`;

const DEFAULT_BACKGROUNDS: ThemeBackgrounds = { dark: '#13111b', light: '#ffffff' };

/** A computed colour as `rgb()` or `#rrggbb`: only a canvas can turn `oklch()` into one. */
function toRgb(color: string): string | null {
  if (color.startsWith('rgb(')) return color;
  if (!color || color === 'rgba(0, 0, 0, 0)') return null;
  const context = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  if (!context) return null;
  context.fillStyle = color;
  context.fillRect(0, 0, 1, 1);
  const [red = 0, green = 0, blue = 0, alpha = 0] = context.getImageData(0, 0, 1, 1).data;
  if (alpha < 255) return null;
  return `#${[red, green, blue].map((part) => part.toString(16).padStart(2, '0')).join('')}`;
}

/**
 * What is behind the text of an editor on a light and on a dark page. A page that swaps its
 * colours with a class shows only one of the two at a time; the other one is then the usual one.
 */
export function backgroundsOf(root: HTMLElement | null): ThemeBackgrounds {
  if (!root) return DEFAULT_BACKGROUNDS;
  const probe = document.createElement('span');
  probe.hidden = true;
  root.append(probe);
  const read = (scheme: 'light' | 'dark' | 'inherit', color: string) => {
    probe.style.colorScheme = scheme;
    probe.style.backgroundColor = color;
    return toRgb(getComputedStyle(probe).backgroundColor);
  };
  const surface = 'var(--lipikit-content-bg, var(--lipikit-color-surface))';
  const light = read('light', surface);
  const dark = read('dark', surface);
  const now = read('inherit', 'light-dark(#ffffff, #000000)') === 'rgb(0, 0, 0)' ? 'dark' : 'light';
  probe.remove();
  if (light && light === dark) return { ...DEFAULT_BACKGROUNDS, [now]: light };
  return { light: light ?? DEFAULT_BACKGROUNDS.light, dark: dark ?? DEFAULT_BACKGROUNDS.dark };
}
