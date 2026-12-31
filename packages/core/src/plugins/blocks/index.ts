import { TextAlign } from '@tiptap/extension-text-align';

import { definePlugin } from '../../kernel/define';

import { MediaAlign } from './align';
import { BackspaceToText } from './backspace';
import { BlockFormat } from './block-format';
import { blocks } from './blocks';
import { LipikitCodeBlock } from './code-block';
import { Callout, Lede } from './nodes';
import { blockTools } from './tools';

export const blocksPlugin = definePlugin({
  name: 'blocks',
  extensions: ({ content }) => [
    LipikitCodeBlock,
    TextAlign.configure({ types: ['heading', 'paragraph', 'lede'] }),
    Lede,
    Callout,
    BackspaceToText,
    BlockFormat.configure({ content }),
    MediaAlign,
  ],
  blocks,
  tools: blockTools,
});

export { currentSide, selectedMedia, setAlign, type AlignSide, type TextSide } from './align';
export { at } from './at';
export {
  baseDirection,
  blockFormat,
  moveIndent,
  setDirection,
  setLineHeight,
} from './block-format';
export { currentTextBlock } from './blocks';
export { moveBlock } from './move-block';
