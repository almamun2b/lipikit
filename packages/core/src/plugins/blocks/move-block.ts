import type { Editor } from '@tiptap/core';
import { TextSelection } from '@tiptap/pm/state';

/** Swaps the top-level block holding the cursor with its neighbour: reordering without dragging. */
export function moveBlock(editor: Editor, direction: -1 | 1) {
  const { state, view } = editor;
  const { $from } = state.selection;
  const index = $from.index(0);
  const target = index + direction;
  if (target < 0 || target >= state.doc.childCount) return false;
  const node = state.doc.child(index);
  const other = state.doc.child(target);
  const start = $from.posAtIndex(index, 0);
  const to = direction === -1 ? start - other.nodeSize : start + other.nodeSize;
  const offset = state.selection.from - start;
  const tr = state.tr.delete(start, start + node.nodeSize).insert(to, node);
  tr.setSelection(TextSelection.near(tr.doc.resolve(Math.min(to + offset, tr.doc.content.size))));
  view.dispatch(tr.scrollIntoView());
  view.focus();
  return true;
}
