import type { ChainedCommands } from '@tiptap/core';

import { useKolom } from '../editor/context';
import { Button } from '../ui/button';

type Action = [icon: string, key: string, run: (chain: ChainedCommands) => ChainedCommands];

const ADD: Action[] = [
  ['row-add-before', 'table.addRowBefore', (c) => c.addRowBefore()],
  ['row-add-after', 'table.addRowAfter', (c) => c.addRowAfter()],
  ['column-add-before', 'table.addColumnBefore', (c) => c.addColumnBefore()],
  ['column-add-after', 'table.addColumnAfter', (c) => c.addColumnAfter()],
];
const REST: Action[] = [
  ['header-row', 'table.headerRow', (c) => c.toggleHeaderRow()],
  ['header-column', 'table.headerColumn', (c) => c.toggleHeaderColumn()],
  ['row-delete', 'table.deleteRow', (c) => c.deleteRow()],
  ['column-delete', 'table.deleteColumn', (c) => c.deleteColumn()],
  ['table-delete', 'table.delete', (c) => c.deleteTable()],
];

/** Shown only while the cursor is in a table. */
export function TableButtons() {
  const { editor, t } = useKolom();
  const merge = editor.can().mergeCells();
  const split = editor.can().splitCell();
  const buttons = (actions: Action[]) =>
    actions.map(([icon, key, run]) => (
      <Button
        key={key}
        icon={icon}
        label={t(key)}
        onClick={() => run(editor.chain().focus()).run()}
      />
    ));
  return (
    <>
      {buttons(ADD)}
      <Button
        icon="merge-cells"
        label={t('table.merge')}
        disabled={!merge}
        title={t(merge ? 'table.merge' : 'table.mergeHint')}
        onClick={() => editor.chain().focus().mergeCells().run()}
      />
      <Button
        icon="split-cell"
        label={t('table.split')}
        disabled={!split}
        onClick={() => editor.chain().focus().splitCell().run()}
      />
      {buttons(REST)}
    </>
  );
}
