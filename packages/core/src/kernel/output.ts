import { getHTMLFromFragment, type Editor } from '@tiptap/core';
import { Fragment, type Node, type Schema } from '@tiptap/pm/model';

import { cleanDoc, type ContentConfig, type RichDoc } from '../content';

/** The document as it should be stored: without files that are still on their way. */
export const storedJSON = (content: ContentConfig, editor: Editor): RichDoc =>
  cleanDoc(content, editor.getJSON() as RichDoc);

/**
 * The HTML of each block already written. A block that didn't change is the same object, so
 * typing in a long text writes one block again, not all of them.
 */
const written = new WeakMap<ContentConfig, WeakMap<Node, string>>();

function blockHTML(content: ContentConfig, schema: Schema, block: Node) {
  let blocks = written.get(content);
  if (!blocks) written.set(content, (blocks = new WeakMap()));
  let html = blocks.get(block);
  if (html === undefined) {
    const doc = { type: 'doc', content: [block.toJSON()] } as RichDoc;
    const kept = cleanDoc(content, doc).content.map((node) => schema.nodeFromJSON(node));
    html = getHTMLFromFragment(Fragment.fromArray(kept), schema);
    blocks.set(block, html);
  }
  return html;
}

const EMPTY_PARAGRAPH = /^<p(\s[^>]*)?><\/p>$/;

/** The same as HTML; `""` for a text with nothing in it. */
export function storedHTML(content: ContentConfig, editor: Editor): string {
  const blocks: string[] = [];
  editor.state.doc.forEach((block) => {
    const html = blockHTML(content, editor.schema, block);
    if (html) blocks.push(html);
  });
  return blocks.length === 1 && EMPTY_PARAGRAPH.test(blocks[0]!) ? '' : blocks.join('');
}
