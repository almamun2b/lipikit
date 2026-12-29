import { definePlugin } from '../../kernel/define';

export const linkPlugin = definePlugin({
  name: 'link',
  tools: [
    {
      id: 'link',
      label: 'tool.link',
      icon: 'link',
      group: 'insert',
      section: 'insert',
      shortcut: 'Mod+K',
      pinned: true,
      isActive: ({ editor }) => editor.isActive('link'),
      run: ({ ui }) => {
        ui.openDialog('link');
      },
    },
  ],
});

export { applyLink, linkAtCursor, removeLink, type LinkAt, type LinkValues } from './link';
