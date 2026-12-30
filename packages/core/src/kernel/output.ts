import { getHTMLFromFragment, type Editor } from '@tiptap/core';
import { DOMParser as SchemaParser, Fragment, type Node, type Schema } from '@tiptap/pm/model';

import { cleanDoc, type ContentConfig, type RichDoc, type RichNode } from '../content';

/** The document as it should be stored: without files that are still on their way. */
export const storedJSON = (content: ContentConfig, editor: Editor): RichDoc =>
  cleanDoc(content, editor.getJSON() as RichDoc);

/** The whole text for an editor that takes over from this one, with the files that still wait. */
export function handOver(editor: Editor): RichDoc {
  const walk = (node: RichNode): RichNode => ({
    ...node,
    // The new editor sends them again.
    ...(node.attrs?.pending ? { attrs: { ...node.attrs, progress: '' } } : {}),
    ...(node.content ? { content: node.content.map(walk) } : {}),
  });
  return walk(editor.getJSON() as RichDoc) as RichDoc;
}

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

const parse = (html: string) => new DOMParser().parseFromString(html, 'text/html').body;

/**
 * HTML from outside written again by the rules of this editor: what it doesn't know, such as
 * scripts and handlers, is not in it, so it is safe to show.
 */
export const asEditorHtml = (editor: Editor, html: string): string =>
  getHTMLFromFragment(
    SchemaParser.fromSchema(editor.schema).parse(parse(html)).content,
    editor.schema,
  );

/** The HTML of a part of the text, with the blocks it lies in only when it holds several. */
export const htmlBetween = (editor: Editor, from: number, to: number): string =>
  getHTMLFromFragment(editor.state.doc.slice(from, to).content, editor.schema);

/** Puts HTML in place of a part of the text, read by the rules of this editor. */
export function replaceWithHtml(editor: Editor, from: number, to: number, html: string) {
  const slice = SchemaParser.fromSchema(editor.schema).parseSlice(parse(html));
  editor.view.dispatch(editor.state.tr.replaceRange(from, to, slice).scrollIntoView());
}
