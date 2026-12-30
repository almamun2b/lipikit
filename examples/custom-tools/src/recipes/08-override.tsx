import { definePlugin, defineTool, LipikitEditor } from 'lipikit';
import type { FormRequest } from 'lipikit/core';

import type { DemoProps } from './demo';

/** A tool with the id of a built-in one replaces it: here links may only point to our own pages. */
const ownLinks = definePlugin({
  name: 'ownLinks',
  tools: [
    defineTool({
      id: 'link',
      label: 'Link to a page of ours',
      icon: 'link',
      isActive: ({ editor }) => editor.isActive('link'),
      isDisabled: ({ editor }) => editor.state.selection.empty && !editor.isActive('link'),
      disabledReason: 'Select the words first',
      run: ({ editor, ui }) => {
        ui.openDialog('form', {
          title: 'Link to a page of ours',
          submitLabel: 'Link',
          fields: [
            {
              name: 'href',
              label: 'Page',
              value: String(editor.getAttributes('link').href ?? '/'),
            },
          ],
          validate: ({ href = '' }) =>
            /^\/(?!\/)[\w/-]*$/.test(href) ? null : 'Start with /, such as /about.',
          onSubmit: ({ href = '' }) => {
            editor.chain().extendMarkRange('link').setMark('link', { href }).run();
          },
        } satisfies FormRequest);
      },
    }),
  ],
});

export function OverrideExample({ locale, onChange }: DemoProps) {
  return (
    <LipikitEditor
      label="Body"
      locale={locale}
      plugins={[ownLinks]}
      toolbar="bold italic | link"
      // Other keys for a tool, or none.
      shortcuts={{ bold: 'Mod+Shift+B', italic: false }}
      // Other words for anything the editor says.
      messages={{ en: { 'tool.bold': 'Strong' }, bn: { 'tool.bold': 'মোটা' } }}
      defaultValue="<p>About us</p>"
      onChange={onChange}
    />
  );
}
