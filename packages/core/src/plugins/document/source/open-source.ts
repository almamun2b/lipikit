import { createDocument, type Editor } from '@tiptap/core';
import type { Node } from '@tiptap/pm/model';

import { placesIn } from '../../../kernel/follow';

import { formatHtml } from './format-html';

/** The first and the last block that differ, as [first, after the last of `a`, … of `b`]. */
function changedBlocks(a: Node, b: Node) {
  let first = 0;
  while (first < a.childCount && first < b.childCount && a.child(first).eq(b.child(first)))
    first += 1;
  let endA = a.childCount;
  let endB = b.childCount;
  while (endA > first && endB > first && a.child(endA - 1).eq(b.child(endB - 1))) {
    endA -= 1;
    endB -= 1;
  }
  return [first, endA, endB] as const;
}

/**
 * The text as HTML to change by hand. `apply` writes only the blocks that were changed, so what
 * someone else wrote in the others meanwhile stays, as long as `follow` is on.
 */
export function openSource(editor: Editor) {
  const before = editor.state.doc;
  const html = formatHtml(editor.getHTML());
  const starts = [0];
  before.forEach((node, offset) => starts.push(offset + node.nodeSize));
  const places = placesIn(editor, starts);
  return {
    html,
    apply: (next: string) => {
      const now = places.now();
      const parse = (source: string) => createDocument(source, editor.schema) as Node;
      const after = parse(next);
      if (!parse(html).eq(before)) {
        editor.chain().setContent(next, { emitUpdate: true }).focus('start').run();
        return;
      }
      const [first, endBefore, endAfter] = changedBlocks(before, after);
      const blocks: Node[] = [];
      for (let index = first; index < endAfter; index += 1) blocks.push(after.child(index));
      const { tr } = editor.state;
      const from = now[first]!;
      tr.replaceWith(from, Math.max(from, now[endBefore]!), blocks);
      if (tr.docChanged) editor.view.dispatch(tr);
      editor.commands.focus('start');
    },
    follow: places.follow,
  };
}
