import type { Range } from '@tiptap/core';
import { CodeBlockLowlight } from '@tiptap/extension-code-block-lowlight';
import { TextAlign } from '@tiptap/extension-text-align';

import { definePlugin } from '../../kernel/define';
import type { Block, Tool, ToolContext, ToolOption } from '../../kernel/types';

import { currentSide, selectedMedia, setAlign, type TextSide } from './align';
import { MediaAlign } from './align';
import { BackspaceToText } from './backspace';
import { blockFormat, BlockFormat, moveIndent, setDirection, setLineHeight } from './block-format';
import { lowlight } from '../../highlight';
import { moveBlock } from './move-block';
import { Callout, Lede } from './nodes';

/** Starts a command chain, first removing the typed "/…" if there is one. */
export const at = ({ editor }: ToolContext, range?: Range) => {
  const chain = editor.chain().focus();
  return range ? chain.deleteRange(range) : chain;
};

const textLine = (
  id: string,
  icon: string,
  tag: string,
  keywords: string,
  isActive: (context: ToolContext) => boolean,
  run: Block['run'],
  isAvailable?: Block['isAvailable'],
): Block => ({
  id,
  label: `block.${id}`,
  icon,
  keywords,
  textStyle: { tag, isActive },
  run,
  ...(isAvailable ? { isAvailable } : {}),
});

const heading = (level: 1 | 2 | 3 | 4 | 5 | 6, keywords: string) =>
  textLine(
    `heading${level}`,
    `heading-${level}`,
    `<h${level}>`,
    keywords,
    ({ editor }) => editor.isActive('heading', { level }),
    (context, range) => at(context, range).setNode('heading', { level }).run(),
    ({ content }) => content.headingLevels.includes(level),
  );

const simple = (id: string, keywords: string, icon: string, run: Block['run']): Block => ({
  id,
  label: `block.${id}`,
  keywords,
  icon,
  run,
});

const textBlocks: Block[] = [
  textLine(
    'paragraph',
    'paragraph',
    '<p>',
    'paragraph text',
    ({ editor }) => editor.isActive('paragraph'),
    (context, range) => at(context, range).setNode('paragraph').run(),
  ),
  textLine(
    'lede',
    'lede',
    '<p.lede>',
    'lede lead standfirst intro',
    ({ editor }) => editor.isActive('lede'),
    (context, range) => at(context, range).setNode('lede').run(),
  ),
  heading(1, 'h1 main big title'),
  heading(2, 'h2 section'),
  heading(3, 'h3'),
  heading(4, 'h4'),
  heading(5, 'h5'),
  heading(6, 'h6'),
];

/** The text line the cursor is in, for the block select. */
export const currentTextBlock = (context: ToolContext) =>
  textBlocks.find((block) => block.id !== 'paragraph' && block.textStyle?.isActive(context))?.id ??
  'paragraph';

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
/** Where the button moves a block whose usual side was the last one chosen. */
const SPARE = { left: 'center', right: 'center', center: 'left' } as const;

/**
 * The icon is always the side the text is on, the one ticked in the list. A press moves the
 * text to the side chosen last, and the next one moves it back.
 */
function alignPlan(context: ToolContext) {
  const { editor, content, memory } = context;
  const media = selectedMedia(editor) !== null;
  const usual = media ? 'center' : blockFormat(content, editor.state).rtl ? 'right' : 'left';
  const current = currentSide(editor) ?? usual;
  const side = memory.get<TextSide>('side', 'center');
  // The last side chosen, unless this block is there already or can't go there.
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
  run: ({ editor }) => moveBlock(editor, by),
});

const directionTool = (dir: 'ltr' | 'rtl'): Tool => ({
  id: dir,
  label: `tool.${dir}`,
  icon: `direction-${dir}`,
  group: 'more',
  section: 'text',
  isActive: ({ content, editor }) => blockFormat(content, editor.state).rtl === (dir === 'rtl'),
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

export const blocksPlugin = definePlugin({
  name: 'blocks',
  extensions: ({ content }) => [
    // Without a language nothing is guessed, matching the published page.
    CodeBlockLowlight.configure({ lowlight, defaultLanguage: 'plaintext' }),
    TextAlign.configure({ types: ['heading', 'paragraph', 'lede'] }),
    Lede,
    Callout,
    BackspaceToText,
    BlockFormat.configure({ content }),
    MediaAlign,
  ],
  blocks: [
    ...textBlocks,
    simple('quote', 'blockquote quote', 'quote', (context, range) =>
      at(context, range).toggleBlockquote().run(),
    ),
    simple('callout', 'note tip info box', 'callout', (context, range) =>
      at(context, range).toggleWrap('callout').run(),
    ),
    simple('codeBlock', 'pre snippet code', 'code-block', (context, range) =>
      at(context, range).toggleCodeBlock().run(),
    ),
    simple('divider', 'line rule separator', 'divider', (context, range) =>
      at(context, range).setHorizontalRule().run(),
    ),
  ],
  tools: [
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
  ],
});

export { currentSide, selectedMedia, setAlign, type AlignSide, type TextSide } from './align';
export { blockFormat, moveIndent, setDirection, setLineHeight } from './block-format';
export { moveBlock } from './move-block';
