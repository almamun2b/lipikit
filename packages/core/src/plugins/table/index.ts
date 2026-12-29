import { definePlugin } from '../../kernel/define';
import { at } from '../blocks';

import { tableNodes } from './nodes';
import { tableTools } from './tools';

export const tablePlugin = definePlugin({
  name: 'table',
  extensions: ({ content }) => tableNodes(content),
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
    ...tableTools,
  ],
});

export * from './commands';
export { CELL_ALIGNS, TABLE_STYLES } from './nodes';
export { TABLE_TOOL_IDS } from './tools';
