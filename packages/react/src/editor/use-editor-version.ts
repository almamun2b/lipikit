import type { Editor } from '@tiptap/core';
import { useEditorState } from '@tiptap/react';

/** Draws the caller again after every change of the editor: text, selection or tool memory. */
export function useEditorVersion(editor: Editor) {
  return useEditorState({ editor, selector: ({ transactionNumber }) => transactionNumber });
}
