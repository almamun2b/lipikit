import { Fragment, Slice, type Mark, type Node } from '@tiptap/pm/model';
import { TextSelection, type EditorState, type Transaction, PluginKey } from '@tiptap/pm/state';
import { AddMarkStep, Mapping, RemoveMarkStep, ReplaceStep } from '@tiptap/pm/transform';

import { CHANGE_MARKS } from './marks';

export const trackKey = new PluginKey('lipikitTrack');

export interface Author {
  name: string;
}

/** Whether a change is one the writer made: not undo, another person or the editor itself. */
const made = (tr: Transaction) =>
  tr.docChanged &&
  !tr.getMeta(trackKey) &&
  !tr.getMeta('history$') &&
  !tr.getMeta('y-sync$') &&
  // Loading a text (`setContent`) is not writing it.
  tr.getMeta('preventUpdate') === undefined &&
  !tr.getMeta('appendedTransaction') &&
  tr.getMeta('addToHistory') !== false;

const hasInline = (slice: Slice) => {
  let found = false;
  slice.content.descendants((node) => {
    if (node.isInline) found = true;
    return !found;
  });
  return found;
};

/** The content without what `drop` says, keeping the blocks around it. */
function without(fragment: Fragment, drop: (node: Node) => boolean): Fragment {
  const kept: Node[] = [];
  fragment.forEach((node) => {
    if (drop(node)) return;
    kept.push(node.isLeaf ? node : node.copy(without(node.content, drop)));
  });
  return Fragment.fromArray(kept);
}

const byMe = (node: Node, name: string, type: string) =>
  node.marks.some((mark) => mark.type.name === type && mark.attrs.author === name);

/**
 * The attributes of a change beside these words that this one goes on with, so that typing is one
 * change; a new change otherwise.
 */
function changeFor(doc: Node, from: number, to: number, type: string, author: string) {
  const beside = [doc.resolve(from).nodeBefore, doc.resolve(to).nodeAfter];
  for (const node of beside) {
    const mark = node?.marks.find((m) => m.type.name === type && m.attrs.author === author);
    if (mark) return mark.attrs as { id: string; author: string; date: string };
  }
  const id = `t-${Math.random().toString(36).slice(2, 10)}`;
  return { id, author, date: new Date().toISOString() };
}

const formatOf = (marks: readonly Mark[]) =>
  JSON.stringify(
    marks
      .filter((mark) => !CHANGE_MARKS.includes(mark.type.name) && mark.type.name !== 'comment')
      .map((mark) => mark.toJSON() as unknown),
  );

/** Marks what the writer just did: nothing they take out is lost until it is accepted. */
export function track(
  transactions: readonly Transaction[],
  before: EditorState,
  after: EditorState,
  author: Author,
): Transaction | null {
  const { insertion, deletion, formatChange } = after.schema.marks;
  if (!insertion || !deletion || !formatChange) return null;
  const tr = after.tr.setMeta(trackKey, true);
  let cursor: number | null = null;

  transactions.forEach((transaction, t) => {
    if (!made(transaction)) return;
    transaction.steps.forEach((step, i) => {
      // From just after this step to the document as it is now.
      const later = new Mapping();
      later.appendMapping(transaction.mapping.slice(i + 1));
      for (const next of transactions.slice(t + 1)) later.appendMapping(next.mapping);
      const at = (pos: number, side: -1 | 1) => tr.mapping.map(later.map(pos, side), side);
      const doc = transaction.docs[i]!;

      if (step instanceof ReplaceStep) {
        const { from, to, slice } = step;
        const start = at(from, -1);
        const end = at(from + slice.size, 1);
        if (end > start && hasInline(slice)) {
          const change = changeFor(tr.doc, start, end, 'insertion', author.name);
          for (const type of CHANGE_MARKS) tr.removeMark(start, end, after.schema.marks[type]);
          tr.addMark(start, end, insertion.create(change));
        }
        const removed = doc.slice(from, to);
        if (to === from || !hasInline(removed)) return;
        // What the writer added and now takes out is simply gone. So is a block without text,
        // such as a picture: its removal is not tracked.
        const content = without(removed.content, (node) =>
          node.isInline ? byMe(node, author.name, 'insertion') : node.isLeaf,
        );
        const kept = new Slice(content, removed.openStart, removed.openEnd);
        if (!hasInline(kept)) return;
        const size = tr.doc.content.size;
        tr.replace(start, start, kept);
        const added = tr.doc.content.size - size;
        const change = changeFor(tr.doc, start, start + added, 'deletion', author.name);
        const mark = deletion.create(change);
        tr.doc.nodesBetween(start, start + added, (node, pos) => {
          // What someone already suggested removing stays theirs.
          if (node.isInline && !deletion.isInSet(node.marks))
            tr.addMark(Math.max(pos, start), Math.min(pos + node.nodeSize, start + added), mark);
        });
        // Backspace goes on leftwards, Delete rightwards.
        if (slice.size === 0 && before.selection.empty)
          cursor = before.selection.from >= to ? start : start + added;
      } else if (step instanceof AddMarkStep || step instanceof RemoveMarkStep) {
        const { from, to, mark } = step;
        if (CHANGE_MARKS.includes(mark.type.name) || mark.type.name === 'comment') return;
        doc.nodesBetween(from, to, (node, pos) => {
          if (!node.isText || byMe(node, author.name, 'insertion')) return;
          if (node.marks.some((m) => m.type === formatChange)) return;
          const start = at(Math.max(pos, from), 1);
          const end = at(Math.min(pos + node.nodeSize, to), -1);
          // The first change of its look is the one to go back from.
          if (end <= start || tr.doc.rangeHasMark(start, end, formatChange)) return;
          const change = changeFor(tr.doc, start, end, 'formatChange', author.name);
          const was = formatOf(node.marks);
          tr.addMark(start, end, formatChange.create({ ...change, before: was }));
        });
      }
    });
  });

  if (cursor !== null) tr.setSelection(TextSelection.near(tr.doc.resolve(cursor)));
  return tr.docChanged ? tr : null;
}
