import { definePlugin } from '../../kernel/define';

/** The list of keys. */
export const helpPlugin = definePlugin({
  name: 'help',
  tools: [
    {
      id: 'help',
      label: 'tool.help',
      icon: 'keyboard',
      group: 'work',
      section: 'tools',
      shortcut: 'Mod+/',
      run: ({ ui }) => {
        ui.openDialog('shortcuts');
      },
    },
  ],
});
