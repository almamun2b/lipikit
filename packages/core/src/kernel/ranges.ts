import { Selection, NodeSelection } from '@tiptap/pm/state';

/**
 * What is selected, piece by piece and in order. Selected table cells are one piece each: from the
 * first to the last there can be cells that are not selected.
 */
export const selectedRanges = ({ ranges }: Selection): { from: number; to: number }[] =>
  ranges
    .map(({ $from, $to }) => ({ from: $from.pos, to: $to.pos }))
    .sort((a, b) => a.from - b.from);

/** Where the first selected text starts, also when cells or the whole text are selected. */
export function textStart(selection: Selection) {
  const { $from } = selection;
  if ($from.parent.isTextblock || selection instanceof NodeSelection) return $from;
  const [first] = selectedRanges(selection);
  const at = selection.$from.doc.resolve(first?.from ?? $from.pos);
  return Selection.findFrom(at, 1, true)?.$from ?? $from;
}
