import { definePlugin } from '../../kernel/define';

export interface Template {
  id: string;
  /** A message key, or the text itself. */
  label: string;
  /** What is put at the cursor. It is read by the editor's own rules, like pasted text. */
  html: string;
}

/**
 * Ready-made pieces of text behind a `template` tool.
 *
 * ```ts
 * plugins: [templates([{ id: 'reply', label: 'Reply', html: '<p>Hello,</p>' }])]
 * ```
 */
export const templates = (items: readonly Template[]) =>
  definePlugin({
    name: 'templates',
    tools: [
      {
        id: 'template',
        label: 'tool.template',
        icon: 'template',
        group: 'insert',
        section: 'insert',
        listOnly: true,
        inMenu: true,
        isAvailable: () => items.length > 0,
        options: ({ editor, t }) =>
          items.map(({ id, label, html }) => ({
            id,
            label: t(label),
            run: () => editor.chain().focus().insertContent(html).run(),
          })),
      },
    ],
  });
