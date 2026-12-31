import { textOn, type RichMark, type RichNode } from '@lipikit/core';
import { ShadingType, UnderlineType, type IRunOptions } from 'docx';

import type { DocxOptions } from './options';

export const text = (value: unknown) => (typeof value === 'string' ? value : '');
export const children = (node: RichNode) => node.content ?? [];
export const plain = (node: RichNode): string => node.text ?? children(node).map(plain).join('');

export const MONO = 'Courier New';
// The light theme's colours: a Word page is white.
const PALETTE: Record<string, string> = {
  'ink-gray': '#5f5a6e',
  'ink-red': '#b91c1c',
  'ink-orange': '#b93c0a',
  'ink-yellow': '#854d0e',
  'ink-green': '#166534',
  'ink-blue': '#1d4ed8',
  'ink-purple': '#7e22ce',
  'ink-pink': '#be185d',
  'mark-gray': '#e2dfea',
  'mark-red': '#fecaca',
  'mark-orange': '#fed7aa',
  'mark-yellow': '#fef08a',
  'mark-green': '#bbf7d0',
  'mark-blue': '#bfdbfe',
  'mark-purple': '#e9d5ff',
  'mark-pink': '#fbcfe8',
};

/** The look of words and cells: the document's colours and marks as Word writes them. */
export function createStyles({ colors }: Pick<DocxOptions, 'colors'>) {
  const color = (value: unknown) => {
    const written = text(value);
    const named = /^var\(--[\w-]*?((?:ink|mark)-[a-z]+)\)$/.exec(written)?.[1];
    const hex = named ? (colors?.[named] ?? PALETTE[named]) : (colors?.[written] ?? written);
    return hex && /^#[\da-f]{6}$/i.test(hex) ? hex : undefined;
  };
  const shading = (hex: string) => ({
    type: ShadingType.CLEAR,
    color: 'auto',
    fill: hex.slice(1),
  });

  const runStyle = (marks: readonly RichMark[] = []) => {
    const style: { -readonly [K in keyof IRunOptions]: IRunOptions[K] } = {};
    for (const { type, attrs = {} } of marks) {
      if (type === 'bold') style.bold = true;
      else if (type === 'italic') style.italics = true;
      else if (type === 'underline') style.underline = { type: UnderlineType.SINGLE };
      else if (type === 'strike') style.strike = true;
      else if (type === 'code') style.font = MONO;
      else if (type === 'subscript') style.subScript = true;
      else if (type === 'superscript') style.superScript = true;
      else if (type === 'highlight') {
        const fill = color(attrs.color) ?? PALETTE['mark-yellow']!;
        style.shading = shading(fill);
        if (textOn(fill) === '#ffffff') style.color ??= 'FFFFFF';
      } else if (type === 'textStyle') {
        const ink = color(attrs.color);
        if (ink) style.color = ink.slice(1);
        const family = text(attrs.fontFamily).split(',')[0]?.replace(/["']/g, '').trim();
        // `ui-serif` and the like are names only a browser knows.
        if (family && !/^(?:ui-|system-ui|sans-serif|serif|monospace)/.test(family))
          style.font = family;
        const size = parseFloat(text(attrs.fontSize));
        // Word counts in half points: a pixel is three quarters of a point.
        if (size > 0) style.size = Math.round(size * 1.5);
      }
    }
    return style;
  };

  return { color, shading, runStyle };
}

export type Styles = ReturnType<typeof createStyles>;
