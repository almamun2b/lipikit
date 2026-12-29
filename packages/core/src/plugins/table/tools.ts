import type { ChainedCommands } from '@tiptap/core';

import type { Tool, ToolContext } from '../../kernel/types';

import { setCells, setColumnWidth, setTableStyle } from './commands';
import { CELL_ALIGNS, TABLE_STYLES } from './nodes';

const COLUMN_WIDTHS = [
  ['auto', null],
  ['narrow', 120],
  ['medium', 200],
  ['wide', 320],
] as const;

const outside = ({ editor }: ToolContext) => !editor.isActive('table');

const tableTool = (id: string, label: string, icon: string, extra: Partial<Tool>): Tool => ({
  id,
  label,
  icon,
  group: 'table',
  section: 'insert',
  isDisabled: outside,
  ...extra,
});

const command = (
  id: string,
  label: string,
  icon: string,
  run: (chain: ChainedCommands) => ChainedCommands,
  extra: Partial<Tool> = {},
) =>
  tableTool(id, label, icon, {
    run: ({ editor }) => run(editor.chain().focus()).run(),
    ...extra,
  });

/** The attribute of the cell with the cursor. */
const cellValue = ({ editor }: ToolContext, name: string) =>
  (editor.getAttributes('tableCell')[name] ??
    editor.getAttributes('tableHeader')[name] ??
    null) as unknown;

const choices = (
  id: string,
  label: string,
  icon: string,
  options: NonNullable<Tool['options']>,
  extra: Partial<Tool> = {},
) =>
  tableTool(id, label, icon, {
    listOnly: true,
    // Outside a table there is nothing to choose for.
    options: (context) =>
      options(context).map((option) => ({ ...option, disabled: outside(context) })),
    ...extra,
  });

export const tableTools: readonly Tool[] = [
  command('tableRowBefore', 'table.addRowBefore', 'row-add-before', (c) => c.addRowBefore()),
  command('tableRowAfter', 'table.addRowAfter', 'row-add-after', (c) => c.addRowAfter()),
  command('tableColumnBefore', 'table.addColumnBefore', 'column-add-before', (c) =>
    c.addColumnBefore(),
  ),
  command('tableColumnAfter', 'table.addColumnAfter', 'column-add-after', (c) =>
    c.addColumnAfter(),
  ),
  command('tableMerge', 'table.merge', 'merge-cells', (c) => c.mergeCells(), {
    isDisabled: ({ editor }) => !editor.can().mergeCells(),
    disabledReason: 'table.mergeHint',
  }),
  command('tableSplit', 'table.split', 'split-cell', (c) => c.splitCell(), {
    isDisabled: ({ editor }) => !editor.can().splitCell(),
  }),
  command('tableHeaderRow', 'table.headerRow', 'header-row', (c) => c.toggleHeaderRow()),
  command('tableHeaderColumn', 'table.headerColumn', 'header-column', (c) =>
    c.toggleHeaderColumn(),
  ),
  choices('tableCellColor', 'table.cellColor', 'cell-color', (context) => {
    const { editor, content, t } = context;
    const current = cellValue(context, 'background');
    return [
      {
        id: 'none',
        label: t('table.noColor'),
        active: !current,
        run: () => setCells(editor, 'background', null),
      },
      ...content.highlightColors.map((swatch) => ({
        id: swatch.value,
        label: t(swatch.name),
        color: swatch.value,
        active: current === swatch.value,
        run: () => setCells(editor, 'background', swatch.value),
      })),
    ];
  }),
  choices('tableCellAlign', 'table.cellAlign', 'cell-align', (context) => {
    const { editor, t } = context;
    const current = cellValue(context, 'valign');
    return [null, ...CELL_ALIGNS].map((value) => ({
      id: value ?? 'top',
      label: t(`table.align.${value ?? 'top'}`),
      active: (current ?? null) === value,
      run: () => setCells(editor, 'valign', value),
    }));
  }),
  // Dragging a column's edge does the same for the mouse.
  choices(
    'tableColumnWidth',
    'table.columnWidth',
    'column-width',
    ({ editor, t }) =>
      COLUMN_WIDTHS.map(([id, width]) => ({
        id,
        label: t(`table.width.${id}`),
        run: () => setColumnWidth(editor, width),
      })),
    { isAvailable: ({ content }) => content.tableColumnResize },
  ),
  choices('tableStyle', 'table.style', 'table-style', ({ editor, t }) => {
    const current = (editor.getAttributes('table').tableStyle ?? null) as string | null;
    return [null, ...TABLE_STYLES].map((value) => ({
      id: value ?? 'striped',
      label: t(`table.look.${value ?? 'striped'}`),
      active: current === value,
      run: () => setTableStyle(editor, value),
    }));
  }),
  command('tableRowDelete', 'table.deleteRow', 'row-delete', (c) => c.deleteRow()),
  command('tableColumnDelete', 'table.deleteColumn', 'column-delete', (c) => c.deleteColumn()),
  command('tableDelete', 'table.delete', 'table-delete', (c) => c.deleteTable()),
];

/** What the menu over a table holds, in order. */
export const TABLE_TOOL_IDS = tableTools.map((tool) => tool.id);
