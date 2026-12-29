import { mergeAttributes, Node } from '@tiptap/core';

import { definePlugin } from '../../kernel/define';
import { suggestionExtension } from '../../kernel/suggest';
import type { Adapters, MentionItem, MentionSource } from '../../kernel/types';

const SHOWN = 8;

const sourcesOf = ({ mentions }: Adapters): readonly MentionSource[] =>
  mentions ? (Array.isArray(mentions) ? mentions : [mentions as MentionSource]) : [];

const data = (name: string, attribute: string, fallback: string) => ({
  default: fallback,
  parseHTML: (element: HTMLElement) => element.getAttribute(attribute) ?? fallback,
  renderHTML: (attrs: Record<string, unknown>) => ({ [attribute]: attrs[name] as string }),
});

/**
 * A mention is one piece: `<span class="mention" data-type="mention" data-id="…">@Name</span>`.
 * It is kept and shown even where no source is set up.
 */
export const Mention = Node.create({
  name: 'mention',
  group: 'inline',
  inline: true,
  atom: true,
  addAttributes: () => ({
    id: data('id', 'data-id', ''),
    label: data('label', 'data-label', ''),
    char: data('char', 'data-char', '@'),
  }),
  parseHTML: () => [{ tag: 'span[data-type="mention"]', priority: 60 }],
  renderHTML: ({ node, HTMLAttributes }) => [
    'span',
    mergeAttributes(HTMLAttributes, { class: 'mention', 'data-type': 'mention' }),
    `${node.attrs.char as string}${node.attrs.label as string}`,
  ],
  renderText: ({ node }) => `${node.attrs.char as string}${node.attrs.label as string}`,
});

export const mentionPlugin = definePlugin({
  name: 'mention',
  extensions: ({ ui, t, adapters }) => [
    Mention,
    ...sourcesOf(adapters).map((source) => {
      const char = source.char ?? '@';
      return suggestionExtension<MentionItem>({
        name: `mentionSuggestion${char.codePointAt(0)}`,
        char,
        ui,
        label: t('mention.list'),
        emptyText: t('mention.noMatch'),
        items: async (query, _editor, signal) => {
          try {
            return (await source.search(query, { signal })).slice(0, SHOWN);
          } catch (error) {
            // Typing on aborts the older search; anything else is the source's to report.
            if (!signal.aborted) console.warn('Lipikit: the mention search failed.', error);
            return [];
          }
        },
        toItem: ({ id, label, detail }) => ({ id, label, ...(detail ? { detail } : {}) }),
        insert: (editor, range, { id, label }) => {
          editor
            .chain()
            .focus()
            .insertContentAt(range, [
              { type: 'mention', attrs: { id, label, char } },
              { type: 'text', text: ' ' },
            ])
            .run();
        },
      });
    }),
  ],
});
