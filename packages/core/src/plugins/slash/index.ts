import { Extension } from '@tiptap/core';
import Suggestion, { type SuggestionProps } from '@tiptap/suggestion';

import { definePlugin } from '../../kernel/define';
import type { Block, PluginContext, SlashMenuProps } from '../../kernel/types';

type Props = SuggestionProps<Block, Block>;

/** Typing "/" at the start of a word opens the block menu, when the UI draws one. */
const slashCommand = ({ ui, context, t }: PluginContext) =>
  Extension.create({
    name: 'slashCommand',
    addProseMirrorPlugins() {
      const { editor } = this;
      const draw = ui.slashMenu;
      if (!draw) return [];
      return [
        Suggestion<Block, Block>({
          editor,
          char: '/',
          allow: ({ editor: current }) => !current.isActive('codeBlock'),
          items: ({ query }) => {
            const wanted = query.toLowerCase();
            const tool = context(editor);
            return tool.blocks.filter(
              (block) =>
                (block.isAvailable?.(tool) ?? true) &&
                `${t(block.label)} ${block.keywords}`.toLowerCase().includes(wanted),
            );
          },
          command: ({ range, props }) => {
            props.run(context(editor), range);
          },
          render: () => {
            const menu = draw();
            const toProps = ({ items, command, mount }: Props): SlashMenuProps => ({
              editor,
              items,
              command,
              mount,
              labelOf: (block) => t(block.label),
            });
            return {
              onStart: (props: Props) => menu.onStart(toProps(props)),
              onUpdate: (props: Props) => menu.onUpdate(toProps(props)),
              onKeyDown: ({ event }: { event: KeyboardEvent }) => menu.onKeyDown(event),
              onExit: () => menu.onExit(),
            };
          },
        }),
      ];
    },
  });

export const slashPlugin = definePlugin({
  name: 'slash',
  extensions: (context) => [slashCommand(context)],
});
