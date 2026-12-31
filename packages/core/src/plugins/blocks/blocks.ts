import type { Block, ToolContext } from '../../kernel/types';

import { at } from './at';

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

/** What the `/` menu offers of this plugin. */
export const blocks: Block[] = [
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
];
