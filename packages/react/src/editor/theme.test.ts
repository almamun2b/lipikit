/// <reference types="node" />
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { rootStyle } from './root-style';
import type { ColorToken, ThemeToken } from './theme';

const ours = (theme: Parameters<typeof rootStyle>[0]) =>
  Object.fromEntries(
    Object.entries(rootStyle(theme, (key) => key)).filter(
      ([name]) => !name.startsWith('--lipikit-label'),
    ),
  );

describe('the theme of one editor', () => {
  it('writes colours for both schemes, or one for each', () => {
    expect(
      ours({
        colors: {
          primary: '#0f766e',
          primaryForeground: 'white',
          background: { light: '#fffdf7', dark: 'oklch(0.2 0 0)' },
          toolbar: '#eee',
        },
        tokens: { 'button-radius': '999px', 'input-bg': { light: '#fff', dark: '#000' } },
      }),
    ).toEqual({
      '--lipikit-primary': '#0f766e',
      '--lipikit-primary-foreground': 'white',
      '--lipikit-background': 'light-dark(#fffdf7, oklch(0.2 0 0))',
      '--lipikit-toolbar-bg': '#eee',
      '--lipikit-button-radius': '999px',
      '--lipikit-input-bg': 'light-dark(#fff, #000)',
    });
    expect(ours({})).toEqual({});
  });

  it('knows every token that the stylesheet reads, and no other', () => {
    const steps: Record<'sm' | 'md' | 'lg', 1> = { sm: 1, md: 1, lg: 1 };
    const hues: Record<string, 1> = {
      gray: 1,
      red: 1,
      orange: 1,
      yellow: 1,
      green: 1,
      blue: 1,
      purple: 1,
      pink: 1,
    };
    const each = <Key extends string>(of: string, keys: Record<Key, 1>) =>
      Object.keys(keys).map((key) => `${of}-${key}`);
    // The type makes this list complete, so a token added to it has to be added here.
    const colors: Record<Exclude<ColorToken, `${'ink' | 'mark' | 'violet'}-${string}`>, 1> = {
      background: 1,
      foreground: 1,
      primary: 1,
      'primary-foreground': 1,
      border: 1,
      'color-surface': 1,
      'color-surface-raised': 1,
      'color-surface-sunken': 1,
      'color-text': 1,
      'color-text-muted': 1,
      'color-border': 1,
      'color-border-strong': 1,
      'color-accent': 1,
      'color-accent-text': 1,
      'color-accent-contrast': 1,
      'color-accent-hover': 1,
      'color-danger': 1,
      'color-danger-contrast': 1,
      'color-warning': 1,
      'color-success': 1,
      'color-selection': 1,
      'color-hover': 1,
      'color-focus': 1,
      'color-scrim': 1,
      'color-shade': 1,
      'color-handle': 1,
      'color-handle-ring': 1,
      'root-border': 1,
      'toolbar-bg': 1,
      'toolbar-text': 1,
      'toolbar-border': 1,
      'menubar-bg': 1,
      'menubar-text': 1,
      'button-hover-bg': 1,
      'button-hover-text': 1,
      'button-active-bg': 1,
      'button-active-text': 1,
      'content-bg': 1,
      'input-bg': 1,
      'popover-bg': 1,
      'popover-border': 1,
      'dialog-bg': 1,
      'status-bg': 1,
      'status-text': 1,
    };
    const rest: Record<
      Exclude<
        ThemeToken,
        ColorToken | `${'radius' | 'space' | 'font' | 'text'}-${string}` | `z-${string}`
      >,
      1
    > = {
      'shadow-popover': 1,
      'duration-fast': 1,
      'toolbar-padding': 1,
      'toolbar-offset': 1,
      'button-size': 1,
      'button-radius': 1,
      'content-padding': 1,
      'content-size': 1,
      'content-leading': 1,
      'callout-padding': 1,
      'popover-radius': 1,
      'root-radius': 1,
      'comments-width': 1,
      'editor-min-height': 1,
      'editor-max-height': 1,
    };
    const known = [
      ...Object.keys(colors),
      ...Object.keys(rest),
      ...each('radius', steps),
      ...each('text', { xs: 1, sm: 1, md: 1 }),
      ...each('space', { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1 }),
      ...each('font', { ui: 1, content: 1, heading: 1, mono: 1 }),
      ...each('z', { toolbar: 1, popover: 1, dialog: 1, toast: 1 }),
      ...each('violet', { 300: 1, 600: 1, 700: 1, 800: 1 }),
      ...each('ink', hues),
      ...each('mark', hues),
    ];

    const src = 'packages/themes/src';
    const css = readdirSync(src, { recursive: true, encoding: 'utf8' })
      .filter((file) => file.endsWith('.css'))
      .map((file) => readFileSync(join(src, file), 'utf8'))
      .join('\n');
    // Written by the editor's own code or by a plugin, never by a theme.
    const internal = /^(?:label-|page-|person$|hue$|menu-room$|steps$|scheme$)/;
    const inCss = new Set(
      [...css.matchAll(/--lipikit-([a-z\d-]+)/g)]
        .map(([, token]) => token!)
        .filter((token) => !internal.test(token)),
    );
    expect([...inCss].sort()).toEqual(known.sort());
  });
});
