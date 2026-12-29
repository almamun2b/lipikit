import type { Editor } from '@tiptap/core';
import { selectedRect } from '@tiptap/pm/tables';

/** Sets an attribute on the selected cells, or the one with the cursor. */
export function setCells(editor: Editor, name: 'background' | 'valign', value: string | null) {
  editor.chain().focus().setCellAttribute(name, value).run();
}

/** Gives the columns of the selection one width in pixels; `null` lets them fit their text. */
export function setColumnWidth(editor: Editor, width: number | null) {
  editor
    .chain()
    .focus()
    .command(({ state, tr }) => {
      const { map, table, tableStart, left, right } = selectedRect(state);
      for (let column = left; column < right; column += 1) {
        for (let row = 0; row < map.height; row += 1) {
          const at = map.map[row * map.width + column]!;
          // A cell that spans rows is met more than once.
          if (row && map.map[(row - 1) * map.width + column] === at) continue;
          const cell = tr.doc.nodeAt(tableStart + at) ?? table.nodeAt(at)!;
          const { colspan, colwidth } = cell.attrs as {
            colspan: number;
            colwidth: number[] | null;
          };
          const next = colwidth ? [...colwidth] : Array<number>(colspan).fill(0);
          next[column - map.colCount(at)] = width ?? 0;
          tr.setNodeAttribute(tableStart + at, 'colwidth', next.some(Boolean) ? next : null);
        }
      }
      return true;
    })
    .run();
}

/** The look of the table around the cursor. */
export function setTableStyle(editor: Editor, style: string | null) {
  editor.chain().focus().updateAttributes('table', { tableStyle: style }).run();
}
