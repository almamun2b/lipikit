import { definePlugin } from '../../kernel/define';
import { suggestionExtension } from '../../kernel/suggest';
import type { Block } from '../../kernel/types';

/** Typing "/" at the start of a word opens the block menu. */
export const slashPlugin = definePlugin({
  name: 'slash',
  extensions: ({ ui, context, t }) => [
    suggestionExtension<Block>({
      name: 'slashCommand',
      char: '/',
      ui,
      label: t('block.insert'),
      emptyText: t('block.noMatch'),
      items: (query, editor) => {
        const wanted = query.toLowerCase();
        const tool = context(editor);
        return tool.blocks.filter(
          (block) =>
            (block.isAvailable?.(tool) ?? true) &&
            `${t(block.label)} ${block.keywords}`.toLowerCase().includes(wanted),
        );
      },
      toItem: (block) => ({ id: block.id, label: t(block.label), icon: block.icon }),
      insert: (editor, range, block) => {
        block.run(context(editor), range);
      },
    }),
  ],
});
