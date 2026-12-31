import type { Tool, ToolContext, ToolOption } from '../../kernel/types';

import { currentSide, selectedMedia, setAlign, type TextSide } from './align';
import {
  baseDirection,
  blockFormat,
  moveIndent,
  setDirection,
  setLineHeight,
} from './block-format';
import { currentTextBlock } from './blocks';
import { canMoveBlock, moveBlock } from './move-block';

const blockSelect: Tool = {
  id: 'block',
  label: 'tool.block',
  icon: 'paragraph',
  control: 'blockSelect',
  group: 'block',
  section: 'text',
  optionsLabel: 'tool.block',
  value: currentTextBlock,
  options: (context) =>
    context.blocks
      .filter((block) => block.textStyle && (block.isAvailable?.(context) ?? true))
      .map((block) => ({
        id: block.id,
        label: context.t(block.label),
        icon: block.icon,
        ...(block.textStyle ? { sample: block.textStyle.tag } : {}),
        active: currentTextBlock(context) === block.id,
        run: () => {
          block.run(context);
        },
      })),
};

const SIDES = [
  { side: 'left', key: 'L' },
  { side: 'center', key: 'E' },
  { side: 'right', key: 'R' },
  { side: 'justify', key: 'J' },
] as const;
const SPARE = { left: 'center', right: 'center', center: 'left' } as const;

/**
 * The icon is always the side the text is on, the one ticked in the list. A press moves the
 * text to the side chosen last, and the next one moves it back.
 */
function alignPlan(context: ToolContext) {
  const { editor, content, memory } = context;
  const media = selectedMedia(editor) !== null;
  const { rtl } = blockFormat(content, editor.state, baseDirection(editor));
  const usual = media ? 'center' : rtl ? 'right' : 'left';
  const current = currentSide(editor) ?? usual;
  const side = memory.get<TextSide>('side', 'center');
  const other = side === usual || (media && side === 'justify');
  const next: TextSide = current !== usual ? usual : other ? SPARE[usual] : side;
  return { media, usual, current, next };
}

const alignTool: Tool = {
  id: 'align',
  label: 'tool.align',
  barLabel: (context) => {
    const { current, next } = alignPlan(context);
    return context.t('tool.align.bar', {
      current: context.t(`align.${current}`),
      next: context.t(`align.${next}`),
    });
  },
  icon: (context) => `align-${alignPlan(context).current}`,
  group: 'paragraph',
  section: 'paragraph',
  optionsLabel: 'tool.align.options',
  run: (context) => setAlign(context.editor, alignPlan(context).next),
  options: (context): ToolOption[] => {
    const { media, usual, current } = alignPlan(context);
    return SIDES.filter(({ side }) => !media || side !== 'justify').map(({ side, key }) => ({
      id: `align-${side}`,
      label: context.t(`align.${side}`),
      icon: `align-${side}`,
      shortcut: `Mod+Shift+${key}`,
      active: side === current,
      run: () => {
        if (side !== usual) context.memory.set('side', side);
        setAlign(context.editor, side);
      },
    }));
  },
};

const lineHeightTool: Tool = {
  id: 'lineHeight',
  label: 'tool.lineHeight',
  icon: 'line-height',
  group: 'paragraph',
  section: 'paragraph',
  late: true,
  listOnly: true,
  optionsLabel: 'tool.lineHeight',
  isActive: ({ content, editor }) => blockFormat(content, editor.state).lineHeight !== null,
  options: (context) => {
    const now = blockFormat(context.content, context.editor.state).lineHeight;
    return [null, ...context.content.lineHeights].map((height) => ({
      id: `line-${height ?? 'default'}`,
      label: height ?? context.t('font.default'),
      active: now === height,
      run: () => {
        setLineHeight(context.editor, height);
      },
    }));
  },
};

const indentTool = (id: 'indent' | 'outdent', by: 1 | -1, shortcut: string): Tool => ({
  id,
  label: `tool.${id}`,
  icon: id,
  group: 'lists',
  section: 'paragraph',
  late: true,
  shortcut,
  isDisabled: ({ content, editor }) => {
    const format = blockFormat(content, editor.state);
    return by === 1 ? !format.canIndent : !format.canOutdent;
  },
  run: ({ content, editor }) => moveIndent(content, editor, by),
});

const moveTool = (id: 'up' | 'down', by: -1 | 1): Tool => ({
  id,
  label: `tool.${id}`,
  icon: `move-${id}`,
  group: 'more',
  section: 'paragraph',
  late: true,
  isDisabled: ({ editor }) => !canMoveBlock(editor, by),
  run: ({ editor }) => moveBlock(editor, by),
});

const directionTool = (dir: 'ltr' | 'rtl'): Tool => ({
  id: dir,
  label: `tool.${dir}`,
  icon: `direction-${dir}`,
  group: 'more',
  section: 'text',
  isActive: ({ content, editor }) =>
    blockFormat(content, editor.state, baseDirection(editor)).rtl === (dir === 'rtl'),
  run: ({ editor }) => setDirection(editor, dir),
});

const blockTool = (block: string, extra: Partial<Tool>): Tool => ({
  id: block,
  label: `block.${block}`,
  icon: block,
  group: 'blocks',
  section: 'text',
  late: true,
  run: (context) => context.blocks.find((b) => b.id === block)?.run(context),
  ...extra,
});

export const blockTools: Tool[] = [
  blockSelect,
  alignTool,
  lineHeightTool,
  indentTool('outdent', -1, 'Mod+['),
  indentTool('indent', 1, 'Mod+]'),
  moveTool('up', -1),
  moveTool('down', 1),
  directionTool('ltr'),
  directionTool('rtl'),
  blockTool('quote', { isActive: ({ editor }) => editor.isActive('blockquote') }),
  blockTool('codeBlock', {
    icon: 'code-block',
    isActive: ({ editor }) => editor.isActive('codeBlock'),
  }),
  blockTool('callout', {
    group: 'insert',
    section: 'insert',
    late: false,
    isActive: ({ editor }) => editor.isActive('callout'),
  }),
  blockTool('divider', { group: 'insert', section: 'insert', late: false }),
];
