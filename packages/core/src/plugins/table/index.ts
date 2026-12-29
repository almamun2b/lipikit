import { TableKit } from '@tiptap/extension-table';

import { definePlugin } from '../../kernel/define';
import { at } from '../blocks';

export const tablePlugin = definePlugin({
  name: 'table',
  // Fixed column widths: the site lays tables out itself.
  extensions: () => [TableKit.configure({ table: { resizable: false } })],
  blocks: [
    {
      id: 'table',
      label: 'block.table',
      keywords: 'grid rows columns table',
      icon: 'table',
      run: (context, range) =>
        at(context, range).insertTable({ rows: 3, cols: 2, withHeaderRow: true }).run(),
    },
  ],
  tools: [
    {
      id: 'table',
      label: 'block.table',
      icon: 'table',
      group: 'insert',
      section: 'insert',
      late: true,
      panel: 'tableGrid',
      optionsLabel: 'table.size',
      isActive: ({ editor }) => editor.isActive('table'),
      run: (context) => context.blocks.find((b) => b.id === 'table')?.run(context),
    },
  ],
});
