import { getHTMLFromFragment, type Editor } from '@tiptap/core';

import { cleanDoc, type ContentConfig, type RichDoc } from '../content';

/** The document as it should be stored: without files that are still on their way. */
export const storedJSON = (content: ContentConfig, editor: Editor): RichDoc =>
  cleanDoc(content, editor.getJSON() as RichDoc);

/** The same as HTML; `""` for a text with nothing in it. */
export function storedHTML(content: ContentConfig, editor: Editor): string {
  const doc = editor.schema.nodeFromJSON(storedJSON(content, editor));
  const empty =
    doc.childCount === 0 ||
    (doc.childCount === 1 &&
      doc.firstChild!.type.name === 'paragraph' &&
      !doc.firstChild!.childCount);
  return empty ? '' : getHTMLFromFragment(doc.content, editor.schema);
}
