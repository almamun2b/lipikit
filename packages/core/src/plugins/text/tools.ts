import { fontOf, fontSizeOf } from '../../content';
import type { Tool, ToolContext, ToolOption } from '../../kernel/types';

import { applyCase, CASES, type LetterCase } from './change-case';
import { clearFormat } from './clear-format';
import { fontSizeAtCursor, lastInk, lastMark, setFont, setFontSize } from './commands';
import { isPainting, togglePainter } from './format-painter';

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

export const textTools: Tool[] = [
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
];
