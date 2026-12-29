import type { Editor } from '@tiptap/core';
import { NodeSelection } from '@tiptap/pm/state';

import { ANCHOR_NAME } from '../../content';

/** The selected node, when it is of this type. */
export function selectedNode(editor: Editor, type: 'anchor' | 'footnote') {
  const { selection } = editor.state;
  return selection instanceof NodeSelection && selection.node.type.name === type
    ? selection.node
    : null;
}

/** Writes `attrs` on the selected anchor or footnote, or puts a new one at the cursor. */
function put(editor: Editor, type: 'anchor' | 'footnote', attrs: Record<string, unknown>) {
  const chain = editor.chain().focus();
  if (selectedNode(editor, type)) return chain.updateAttributes(type, attrs).run();
  // At the end of a selection: the words it marks stay.
  return chain.insertContentAt(editor.state.selection.to, { type, attrs }).run();
}

export function setAnchor(editor: Editor, name: string) {
  return ANCHOR_NAME.test(name) ? put(editor, 'anchor', { name }) : false;
}

export function setFootnote(editor: Editor, note: string) {
  const text = note.replace(/\s+/g, ' ').trim();
  return text ? put(editor, 'footnote', { note: text }) : false;
}
