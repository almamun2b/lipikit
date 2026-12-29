import type { Editor } from '@tiptap/core';
import { Subscript } from '@tiptap/extension-subscript';
import { Superscript } from '@tiptap/extension-superscript';
import { FontSize, TextStyle } from '@tiptap/extension-text-style';
import { Typography } from '@tiptap/extension-typography';

import { colorOf, fontOf, fontSizeOf, type ContentConfig } from '../../content';
import { definePlugin } from '../../kernel/define';
import type { Tool, ToolContext, ToolOption } from '../../kernel/types';

import { applyCase, CASES, type LetterCase } from './change-case';
import { clearFormat } from './clear-format';
import { textColor, textHighlight } from './colors';
import { fontFamily } from './font';
import { FormatPainter, isPainting, togglePainter } from './format-painter';

const mark = (id: string, icon: string, shortcut: string, extra: Partial<Tool> = {}): Tool => ({
  id,
  label: `tool.${id}`,
  icon,
  shortcut,
  group: 'text',
  section: 'text',
  isActive: ({ editor }) => editor.isActive(id),
  run: ({ editor }) => editor.chain().focus().toggleMark(id).run(),
  ...extra,
});

/** The text colour the button puts on: the last one chosen. */
export const lastInk = ({ memory, content }: ToolContext) =>
  memory.get('ink', content.textColors[1]?.value ?? content.textColors[0]?.value ?? '#d9363e');
/** The highlight the button puts on; null is the site's own. */
export const lastMark = ({ memory }: ToolContext) => memory.get<string | null>('mark', null);

export function setTextColor(context: ToolContext, color: string | null) {
  const chain = context.editor.chain().focus();
  if (color === null) return chain.unsetColor().run();
  context.memory.set('ink', color);
  return chain.setColor(color).run();
}

/** `""` is the site's own highlight and `null` takes it off. */
export function setHighlight(context: ToolContext, color: string | null) {
  const chain = context.editor.chain().focus();
  if (color === null) return chain.unsetHighlight().run();
  context.memory.set('mark', color || null);
  return chain.setMark('highlight', { color: color || null }).run();
}

export const colorAtCursor = (content: ContentConfig, editor: Editor, use: 'ink' | 'mark') =>
  colorOf(content, use, editor.getAttributes(use === 'ink' ? 'textStyle' : 'highlight').color);

/** The size at the cursor: the one set on the text, else the size of the block it is in. */
export function fontSizeAtCursor(content: ContentConfig, editor: Editor): number | null {
  const set = fontSizeOf(content, editor.getAttributes('textStyle').fontSize);
  if (set !== null) return set;
  try {
    const { node } = editor.view.domAtPos(editor.state.selection.from);
    const element = node instanceof Element ? node : node.parentElement;
    const px = element ? Number.parseFloat(getComputedStyle(element).fontSize) : Number.NaN;
    return Number.isNaN(px) ? null : Math.round(px * 10) / 10;
  } catch {
    return null;
  }
}

/** Sets the size on the selection, or removes it (`null`) so the block's own size applies again. */
export function setFontSize(context: ToolContext, size: number | null, focus = true) {
  const { min, max } = context.content.fontSize;
  const chain = focus ? context.editor.chain().focus() : context.editor.chain();
  if (size === null) return chain.unsetFontSize().run();
  const fitted = Math.min(max, Math.max(min, Math.round(size * 10) / 10));
  return chain.setFontSize(`${fitted}px`).run();
}

/** Sets the font on the selected text (or what is typed next); `""` takes it off. */
export function setFont({ editor }: ToolContext, stack: string) {
  const chain = editor.chain().focus();
  return stack ? chain.setFontFamily(stack).run() : chain.unsetFontFamily().run();
}

const lastCase = ({ memory }: ToolContext) => memory.get<LetterCase>('case', 'upper');

const caseTool: Tool = {
  id: 'case',
  label: 'tool.case',
  barLabel: (context) => context.t(`case.to.${lastCase(context)}`),
  icon: (context) => `case-${lastCase(context)}`,
  group: 'more',
  section: 'text',
  late: true,
  optionsLabel: 'tool.case.options',
  disabledReason: 'reason.selectText',
  isDisabled: ({ editor }) => editor.state.selection.empty,
  run: (context) => applyCase(context.editor, lastCase(context)),
  options: (context): ToolOption[] =>
    CASES.map((to) => ({
      id: `case-${to}`,
      label: context.t(`case.${to}`),
      icon: `case-${to}`,
      disabled: context.editor.state.selection.empty,
      run: () => {
        context.memory.set('case', to);
        applyCase(context.editor, to);
      },
    })),
};

const controls: Tool[] = [
  {
    id: 'fontFamily',
    label: 'tool.fontFamily',
    icon: 'font',
    control: 'fontFamily',
    group: 'font',
    section: 'text',
    value: ({ content, editor }) =>
      fontOf(content, editor.getAttributes('textStyle').fontFamily)?.stack ?? '',
    optionsLabel: 'tool.fontFamily',
    options: (context) =>
      [{ name: context.t('font.default'), stack: '' }, ...context.content.fonts].map(
        ({ name, stack }) => ({
          id: `font-${name}`,
          label: name,
          ...(stack ? { fontFamily: stack } : {}),
          active: (context.editor.getAttributes('textStyle').fontFamily ?? '') === stack,
          run: () => {
            setFont(context, stack);
          },
        }),
      ),
  },
  {
    id: 'fontSize',
    label: 'tool.fontSize',
    icon: 'font-size',
    control: 'fontSize',
    group: 'font',
    section: 'text',
    optionsLabel: 'tool.fontSize',
    value: ({ content, editor }) => fontSizeAtCursor(content, editor),
    options: (context) => {
      const now = fontSizeOf(context.content, context.editor.getAttributes('textStyle').fontSize);
      return [null, ...context.content.fontSize.presets].map((size) => ({
        id: `size-${size ?? 'default'}`,
        label: size === null ? context.t('font.default') : String(size),
        active: now === size,
        run: () => {
          setFontSize(context, size);
        },
      }));
    },
  },
];

const colorTools: Tool[] = [
  {
    id: 'color',
    label: 'tool.color',
    icon: 'text-color',
    group: 'color',
    section: 'text',
    panel: 'ink',
    optionsLabel: 'color.ink',
    color: lastInk,
    run: (context) => context.editor.chain().focus().setColor(lastInk(context)).run(),
  },
  mark('highlight', 'highlight', 'Mod+Shift+H', {
    group: 'color',
    panel: 'mark',
    optionsLabel: 'color.mark',
    color: (context) => lastMark(context) ?? 'var(--lipikit-color-accent)',
    run: (context) => {
      const color = lastMark(context);
      context.editor
        .chain()
        .focus()
        .toggleHighlight(color ? { color } : undefined)
        .run();
    },
  }),
];

export const textPlugin = definePlugin({
  name: 'text',
  extensions: ({ content }) => [
    textHighlight(content),
    TextStyle,
    textColor(content),
    FontSize,
    fontFamily(content),
    // Text is raised or lowered, never both: each takes the place of the other.
    Subscript.extend({ excludes: 'subscript superscript' }),
    Superscript.extend({ excludes: 'subscript superscript' }),
    Typography,
    FormatPainter,
  ],
  tools: [
    ...controls,
    mark('bold', 'bold', 'Mod+B', { pinned: true }),
    mark('italic', 'italic', 'Mod+I', { pinned: true }),
    mark('underline', 'underline', 'Mod+U'),
    mark('strike', 'strike', 'Mod+Shift+S'),
    ...colorTools,
    mark('code', 'code', 'Mod+E', { group: 'blocks', late: true }),
    mark('subscript', 'subscript', 'Mod+,', { group: 'more', late: true }),
    mark('superscript', 'superscript', 'Mod+.', { group: 'more', late: true }),
    caseTool,
    {
      id: 'clear',
      label: 'tool.clear',
      icon: 'clear-format',
      group: 'blocks',
      section: 'text',
      late: true,
      shortcut: 'Mod+\\',
      run: ({ editor }) => clearFormat(editor),
    },
    {
      id: 'painter',
      label: 'tool.painter',
      icon: 'painter',
      group: 'more',
      section: 'text',
      isActive: ({ editor }) => isPainting(editor),
      run: ({ editor }) => {
        togglePainter(editor);
      },
    },
  ],
});

export { applyCase, CASES, changeCase, type LetterCase } from './change-case';
export { clearFormat } from './clear-format';
export { markStyle } from './colors';
export { isPainting, togglePainter } from './format-painter';
