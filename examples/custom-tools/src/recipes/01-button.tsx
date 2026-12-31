import { definePlugin, defineTool, LipikitEditor } from 'lipikit';
import { dateFormat } from 'lipikit/core';

import type { DemoProps } from './demo';

const stamp = definePlugin({
  name: 'stamp',
  tools: [
    defineTool({
      id: 'stamp',
      label: 'Insert today’s date',
      icon: 'stamp',
      section: 'insert',
      shortcut: 'Mod+Shift+D',
      run: ({ editor, locale }) => {
        const today = dateFormat(locale, { dateStyle: 'long' }).format(new Date());
        // A text node, so nothing in it is read as HTML.
        editor.chain().focus().insertContent({ type: 'text', text: today }).run();
      },
    }),
  ],
});

export function ButtonExample({ locale, onChange }: DemoProps) {
  return (
    <LipikitEditor
      label="Body"
      locale={locale}
      plugins={[stamp]}
      toolbar="bold italic | stamp"
      icons={{ stamp: <span aria-hidden="true">📅</span> }}
      defaultValue="<p></p>"
      onChange={onChange}
    />
  );
}
