import { definePlugin, defineTool, LipikitEditor, type OwnToolOption } from 'lipikit';

import type { DemoProps } from './demo';

const REPLIES = [
  { id: 'thanks', label: 'Thank you', text: 'Thank you for writing to us.' },
  { id: 'wait', label: 'We are looking', text: 'We are looking into it and will write again.' },
  { id: 'done', label: 'Solved', text: 'This is solved now. Please try again.' },
];

/** A button that is only a list. Without `listOnly`, and with `run`, the list sits behind a ▾. */
const replies = definePlugin({
  name: 'replies',
  tools: [
    defineTool({
      id: 'replies',
      label: 'Ready answers',
      icon: 'replies',
      listOnly: true,
      options: ({ editor }) =>
        REPLIES.map(({ id, label, text }) => ({
          id,
          label,
          run: () => editor.chain().focus().insertContent({ type: 'text', text }).run(),
        })),
    }),
  ],
});

/** Your own row under a button the editor has already. */
const helpPage: OwnToolOption = {
  id: 'help-page',
  label: 'Link to our help page',
  slash: true,
  keywords: 'support faq',
  run: ({ editor }) =>
    editor
      .chain()
      .focus()
      .insertContent({
        type: 'text',
        text: 'our help page',
        marks: [{ type: 'link', attrs: { href: '/help' } }],
      })
      .run(),
};

export function DropdownExample({ locale, onChange }: DemoProps) {
  return (
    <LipikitEditor
      label="Body"
      locale={locale}
      plugins={[replies]}
      toolbar="bold italic | link replies"
      toolOptions={{ link: [helpPage] }}
      icons={{ replies: <span aria-hidden="true">💬</span> }}
      defaultValue="<p></p>"
      onChange={onChange}
    />
  );
}
