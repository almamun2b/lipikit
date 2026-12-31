import { definePlugin, defineTool, LipikitEditor, type LipikitEditorProps } from 'lipikit';
import { Mark } from 'lipikit/core';

const Key = Mark.create({
  name: 'key',
  parseHTML: () => [{ tag: 'kbd' }],
  renderHTML: () => ['kbd', 0],
});

/** `<kbd>` must be allowed on the server too: see `server.ts`. */
const keys = definePlugin({
  name: 'keys',
  extensions: () => [Key],
  tools: [
    defineTool({
      id: 'key',
      label: 'Keyboard key',
      icon: 'key',
      section: 'text',
      shortcut: 'Mod+Shift+K',
      isActive: ({ editor }) => editor.isActive('key'),
      isDisabled: ({ editor }) => !editor.can().toggleMark('key'),
      disabledReason: 'Not inside code',
      run: ({ editor }) => editor.chain().focus().toggleMark('key').run(),
    }),
  ],
});

export function ToggleMarkExample(props: LipikitEditorProps) {
  return (
    <LipikitEditor
      label="Body"
      plugins={[keys]}
      toolbar="bold italic | key"
      icons={{ key: <span aria-hidden="true">⌨️</span> }}
      defaultValue="<p>Enter</p><pre><code>press('Enter');</code></pre>"
      {...props}
    />
  );
}
