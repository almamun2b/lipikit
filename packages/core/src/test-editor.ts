import { CellSelection, TableMap } from '@tiptap/pm/tables';
import { afterEach } from 'vitest';

import { createKit, createLipikitEditor, type LipikitOptions } from './kernel/kit';

const open: ReturnType<typeof createLipikitEditor>[] = [];
afterEach(() => {
  for (const editor of open.splice(0)) editor.destroy();
});

/** An editor for one test; it is closed when the test ends. */
export function setup(content = '', options: LipikitOptions = {}) {
  const kit = createKit(options);
  const editor = createLipikitEditor({ kit, content, element: document.createElement('div') });
  open.push(editor);
  return { kit, editor };
}

export const make = (content?: string, options?: LipikitOptions) => setup(content, options).editor;

/** Selects cells of the first table, counted from 0 along its rows. */
export function selectCells(editor: ReturnType<typeof make>, first: number, last: number) {
  const { state, view } = editor;
  let start = -1;
  state.doc.descendants((node, pos) => {
    if (start < 0 && node.type.name === 'table') start = pos + 1;
    return start < 0;
  });
  const { map } = TableMap.get(state.doc.nodeAt(start - 1)!);
  view.dispatch(
    state.tr.setSelection(CellSelection.create(state.doc, start + map[first]!, start + map[last]!)),
  );
}

/** A table of one row with a paragraph in each cell. */
export const rowOf = (...cells: string[]) =>
  `<table><tbody><tr>${cells.map((cell) => `<td>${cell}</td>`).join('')}</tr></tbody></table>`;

/** What each cell of the text holds. */
export const cellsOf = (editor: ReturnType<typeof make>) =>
  [...new DOMParser().parseFromString(editor.getHTML(), 'text/html').querySelectorAll('td')].map(
    (cell) => cell.innerHTML,
  );
