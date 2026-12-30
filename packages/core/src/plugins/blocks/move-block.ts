import type { Editor } from '@tiptap/core';
import type { EditorState } from '@tiptap/pm/state';

/** The first and the last top-level block that is selected. */
function selectedBlocks({ doc, selection: { $from, $to } }: EditorState) {
  const first = $from.index(0);
  const last = $to.depth ? $to.index(0) : $to.indexAfter(0) - 1;
  return { first, last: Math.min(Math.max(first, last), doc.childCount - 1) };
}

export function canMoveBlock({ state }: Editor, direction: -1 | 1) {
  const { first, last } = selectedBlocks(state);
  return direction === -1 ? first > 0 : last < state.doc.childCount - 1;
}

/** Moves the selected top-level blocks past their neighbour: reordering without dragging. */
export function moveBlock(editor: Editor, direction: -1 | 1) {
  if (!canMoveBlock(editor, direction)) return false;
  const { state, view } = editor;
  const { first, last } = selectedBlocks(state);
  let start = 0;
  for (let index = 0; index < first; index += 1) start += state.doc.child(index).nodeSize;
  let end = start;
  for (let index = first; index <= last; index += 1) end += state.doc.child(index).nodeSize;
  // The neighbour is what moves, so the selection and what is drawn in these blocks stay.
  const other = state.doc.child(direction === -1 ? first - 1 : last + 1);
  const { tr } = state;
  if (direction === -1) tr.insert(end, other).delete(start - other.nodeSize, start);
  else tr.delete(end, end + other.nodeSize).insert(start, other);
  view.dispatch(tr.scrollIntoView());
  view.focus();
  return true;
}
