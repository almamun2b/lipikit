import { Subscript } from '@tiptap/extension-subscript';
import { Superscript } from '@tiptap/extension-superscript';
import { FontSize, TextStyle } from '@tiptap/extension-text-style';
import { Typography } from '@tiptap/extension-typography';

import { definePlugin } from '../../kernel/define';

import { textColor, textHighlight } from './colors';
import { fontFamily } from './font';
import { FormatPainter } from './format-painter';
import { textTools } from './tools';

export const textPlugin = definePlugin({
  name: 'text',
  extensions: ({ content }) => [
    textHighlight(content),
    TextStyle,
    textColor(content),
    FontSize,
    fontFamily(content),
    Subscript.extend({ excludes: 'subscript superscript' }),
    Superscript.extend({ excludes: 'subscript superscript' }),
    Typography,
    FormatPainter,
  ],
  tools: textTools,
});

export { applyCase, CASES, changeCase, type LetterCase } from './change-case';
export { clearFormat } from './clear-format';
export * from './commands';
export { markStyle } from './colors';
export { STARTING_COLOR } from './colors';
export { hardToRead, type ThemeBackgrounds } from './hard-to-read';
export { isPainting, togglePainter } from './format-painter';
