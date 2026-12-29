import { InvisibleCharacters } from '@tiptap/extension-invisible-characters';

import { definePlugin } from '../../kernel/define';

/** Shows spaces, line breaks and paragraph ends, as a word processor does. */
export const invisiblePlugin = definePlugin({
  name: 'invisible',
  // The marks are styled by the themes stylesheet, not by an injected one.
  extensions: () => [InvisibleCharacters.configure({ visible: false, injectCSS: false })],
  tools: [
    {
      id: 'invisible',
      label: 'tool.invisible',
      icon: 'pilcrow',
      group: 'work',
      section: 'tools',
      isActive: ({ editor }) => editor.storage.invisibleCharacters.visibility(),
      run: ({ editor }) => editor.chain().focus().toggleInvisibleCharacters().run(),
    },
  ],
});
