import type { Range } from '@tiptap/core';

import type { ToolContext } from '../../kernel/types';

/** Starts a command chain, first removing the typed "/…" if there is one. */
export const at = ({ editor }: ToolContext, range?: Range) => {
  const chain = editor.chain().focus();
  return range ? chain.deleteRange(range) : chain;
};
