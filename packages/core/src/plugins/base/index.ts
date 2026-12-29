import { Link } from '@tiptap/extension-link';
import { CharacterCount, Placeholder } from '@tiptap/extensions';
import StarterKit from '@tiptap/starter-kit';

import { isSafeHref } from '../../content';
import { definePlugin } from '../../kernel/define';

/** `rel` is for the server to write when it cleans the HTML; the document does not keep it. */
const link = Link.extend({
  addAttributes() {
    return { ...this.parent?.(), rel: { default: null, rendered: false, parseHTML: () => null } };
  },
});

/** The document itself: lines, the basic marks, undo and the word count. */
export const basePlugin = definePlugin({
  name: 'base',
  extensions: ({ content, placeholder, shared }) => [
    StarterKit.configure({
      // A shared text has its own history, which undoes only what you did.
      ...(shared ? { undoRedo: false as const } : {}),
      heading: { levels: [...content.headingLevels] },
      codeBlock: false,
      bulletList: false,
      orderedList: false,
      link: false,
    }),
    link.configure({
      openOnClick: false,
      defaultProtocol: 'https',
      isAllowedUri: (url) => isSafeHref(content, url),
      // A link opens in the same window unless the author chooses otherwise.
      HTMLAttributes: { target: null, rel: null },
    }),
    CharacterCount.configure({ limit: content.limits.characters }),
    Placeholder.configure({ placeholder }),
  ],
  tools: [
    {
      id: 'undo',
      label: 'tool.undo',
      icon: 'undo',
      group: 'history',
      section: 'tools',
      shortcut: 'Mod+Z',
      isDisabled: ({ editor }) => !editor.can().undo(),
      run: ({ editor }) => editor.chain().focus().undo().run(),
    },
    {
      id: 'redo',
      label: 'tool.redo',
      icon: 'redo',
      group: 'history',
      section: 'tools',
      shortcut: 'Mod+Shift+Z',
      isDisabled: ({ editor }) => !editor.can().redo(),
      run: ({ editor }) => editor.chain().focus().redo().run(),
    },
  ],
});
