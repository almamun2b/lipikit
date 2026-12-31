import { findByBlock, type RichDoc, type RichNode } from '@lipikit/core';
import { DOMParser, DOMSerializer, Fragment, Mark, type Node, type Schema } from '@tiptap/pm/model';
import type { EditorState, Transaction } from '@tiptap/pm/state';

import { CHANGE_MARKS } from './marks';
import { trackKey } from './track';

export interface Change {
  id: string;
  type: 'insertion' | 'deletion' | 'formatChange';
  author: string;
  date: string;
  ranges: { from: number; to: number; mark: Mark }[];
}

const changed = findByBlock((node) =>
  node.marks.some(({ type }) => CHANGE_MARKS.includes(type.name)),
);

/** The changes waiting in the text, in the order they begin. */
export function changesOf(doc: Node): Change[] {
  const changes = new Map<string, Change>();
  for (const { node, pos } of changed(doc)) {
    for (const mark of node.marks) {
      if (!CHANGE_MARKS.includes(mark.type.name)) continue;
      const { id, author, date } = mark.attrs as Record<string, string>;
      const type = mark.type.name as Change['type'];
      const key = `${type}:${id}`;
      const change = changes.get(key) ?? {
        id: id!,
        type,
        author: author!,
        date: date!,
        ranges: [],
      };
      change.ranges.push({ from: pos, to: pos + node.nodeSize, mark });
      changes.set(key, change);
    }
  }
  return [...changes.values()];
}

interface Format {
  type: string;
  attrs?: Record<string, unknown>;
}

/**
 * The whole stretch of a change over several blocks, when there is nothing else in it, so that
 * taking it out joins the blocks again as deleting them would have.
 */
function stretch(doc: Node, { id, type, ranges }: Change) {
  const { from, mark } = ranges[0]!;
  const { to } = ranges.at(-1)!;
  let only = true;
  doc.nodesBetween(from, to, (node) => {
    if (node.isInline) only &&= node.marks.some((m) => m.type.name === type && m.attrs.id === id);
    return only;
  });
  return only ? [{ from, to, mark }] : ranges;
}

/** The marks as they come back from HTML, where each attribute is checked by the editor's rules. */
function readAgain(schema: Schema, formats: readonly Format[]) {
  const marks = formats.flatMap(({ type, attrs }) => schema.marks[type]?.create(attrs) ?? []);
  const words = schema.text('x', Mark.setFrom(marks));
  const html = DOMSerializer.fromSchema(schema).serializeFragment(Fragment.from(words));
  const element = document.createElement('div');
  element.append(html);
  const read = DOMParser.fromSchema(schema).parseSlice(element).content.firstChild?.marks ?? [];
  // A style of which nothing was allowed says nothing.
  return read.filter(
    ({ type, attrs }) => type.name !== 'textStyle' || Object.values(attrs).some(Boolean),
  );
}

export function resolve(state: EditorState, changes: readonly Change[], accept: boolean) {
  const tr: Transaction = state.tr.setMeta(trackKey, true);
  const { schema } = state;
  const takesOut = ({ type }: Change) => type === (accept ? 'deletion' : 'insertion');
  const ranges = changes
    .flatMap((change) =>
      (takesOut(change) ? stretch(state.doc, change) : change.ranges).map((range) => ({
        ...range,
        type: change.type,
      })),
    )
    // From the end, so earlier places stay where they are.
    .sort((a, b) => b.from - a.from);

  for (const { from, to, mark, type } of ranges) {
    const start = tr.mapping.map(from);
    const end = tr.mapping.map(to);
    if (end <= start) continue;
    if (type === (accept ? 'deletion' : 'insertion')) {
      tr.delete(start, end);
      continue;
    }
    if (type === 'formatChange' && !accept) {
      for (const other of Object.values(schema.marks))
        if (!CHANGE_MARKS.includes(other.name) && other.name !== 'comment')
          tr.removeMark(start, end, other);
      let old: Format[] = [];
      try {
        const before: unknown = JSON.parse(String(mark.attrs.before));
        // It comes from the HTML, so it can be anything.
        if (Array.isArray(before)) old = before.filter((format) => format?.type) as Format[];
      } catch {
        // Nothing can be told about how it was: it is left plain.
      }
      for (const format of readAgain(schema, old)) tr.addMark(start, end, format);
    }
    tr.removeMark(start, end, mark);
  }
  return tr;
}

function settle(node: RichNode, drop: string): RichNode | null {
  if (node.marks?.some(({ type }) => type === drop)) return null;
  const marks = node.marks?.filter(({ type }) => !CHANGE_MARKS.includes(type));
  const { marks: _marks, content, ...rest } = node;
  return {
    ...rest,
    ...(marks?.length ? { marks } : {}),
    ...(content ? { content: content.flatMap((child) => settle(child, drop) ?? []) } : {}),
  };
}

/** A saved document as it reads with every change accepted, such as for publishing. */
export const acceptedDoc = (doc: RichDoc) => settle(doc, 'deletion') as RichDoc;

/** The same without the insertions and with the deleted words: the text as it was. */
export const originalDoc = (doc: RichDoc) => settle(doc, 'insertion') as RichDoc;
