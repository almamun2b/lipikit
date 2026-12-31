import type { Editor } from '@tiptap/core';

import { selectedRanges } from '../../kernel/ranges';

import { isStyling } from './styling';

/**
 * Takes the styling off the selected text and its blocks. What it is stays: a link stays a
 * link, a heading a heading, a list a list. With nothing selected it clears the whole block
 * the cursor is in.
 */
export function clearFormat(editor: Editor) {
  return editor
    .chain()
    .focus()
    .command(({ tr, state }) => {
      const { empty, $from } = tr.selection;
      const ranges = empty
        ? [{ from: $from.start(), to: $from.end() }]
        : selectedRanges(tr.selection);
      for (const { from, to } of ranges) {
        for (const mark of Object.values(state.schema.marks))
          if (isStyling(mark.name)) tr.removeMark(from, to, mark);
        tr.doc.nodesBetween(from, to, (node, pos) => {
          if (!node.isTextblock) return;
          for (const name of ['textAlign', 'lineHeight', 'indent'])
            if (node.attrs[name] !== undefined && node.attrs[name] !== null)
              tr.setNodeAttribute(pos, name, null);
        });
      }
      tr.setStoredMarks([]);
      return true;
    })
    .run();
}
