import { Extension, type Editor, type Range } from '@tiptap/core';
import { PluginKey } from '@tiptap/pm/state';
import Suggestion, { type SuggestionProps } from '@tiptap/suggestion';

import type { SuggestionItem, SuggestionMenuProps, UiExtensions } from './types';

export interface SuggestionOptions<T> {
  name: string;
  char: string;
  ui: UiExtensions;
  label: string;
  emptyText?: string;
  minQuery?: number;
  items: (query: string, editor: Editor, signal: AbortSignal) => T[] | Promise<T[]>;
  toItem: (item: T) => SuggestionItem;
  insert: (editor: Editor, range: Range, item: T) => void;
}

export function suggestionExtension<T>(options: SuggestionOptions<T>) {
  const { name, char, ui, label, emptyText, minQuery = 0, items, toItem, insert } = options;
  return Extension.create({
    name,
    addProseMirrorPlugins() {
      const { editor } = this;
      const draw = ui.suggestionMenu;
      if (!draw) return [];
      return [
        Suggestion<T, T>({
          editor,
          char,
          pluginKey: new PluginKey(name),
          allow: ({ editor: current, state, range }) =>
            !current.isActive('codeBlock') &&
            !current.isActive('code') &&
            state.doc.textBetween(range.from, range.to).length >= char.length + minQuery,
          items: ({ query, signal }) => items(query, editor, signal),
          command: ({ range, props }) => {
            insert(editor, range, props);
          },
          render: () => {
            const menu = draw();
            const toProps = (props: SuggestionProps<T, T>): SuggestionMenuProps => {
              const listed = props.items.map(toItem);
              return {
                editor,
                name: label,
                items: listed,
                ...(emptyText ? { emptyText } : {}),
                command: (chosen) => {
                  const item = props.items[listed.findIndex((entry) => entry.id === chosen.id)];
                  if (item !== undefined) props.command(item);
                },
                mount: props.mount,
              };
            };
            return {
              onStart: (props) => menu.onStart(toProps(props)),
              onUpdate: (props) => menu.onUpdate(toProps(props)),
              onKeyDown: ({ event }) => menu.onKeyDown(event),
              onExit: () => menu.onExit(),
            };
          },
        }),
      ];
    },
  });
}
