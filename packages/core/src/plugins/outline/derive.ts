import type { Node } from '@tiptap/pm/model';
import { Plugin, PluginKey, type EditorState, type Transaction } from '@tiptap/pm/state';

import { slugOf, uniqueId } from '../../content';
import { findByBlock } from '../../kernel/by-block';

import type { NoteItem, TocItem } from './nodes';

interface Found {
  pos: number;
  node: Node;
}

const NAMES = new Set(['heading', 'toc', 'footnote', 'footnotes']);
const made = findByBlock((node) => NAMES.has(node.type.name));

const collect = (doc: Node) => {
  const found: Record<'heading' | 'toc' | 'footnote' | 'footnotes', Found[]> = {
    heading: [],
    toc: [],
    footnote: [],
    footnotes: [],
  };
  for (const each of made(doc)) found[each.node.type.name as keyof typeof found].push(each);
  return found;
};

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

const newNoteId = (taken: Set<string>) => {
  let id = '';
  while (!id || taken.has(id)) id = Math.random().toString(36).slice(2, 8);
  return id;
};

/**
 * Brings what is made from the text in line with it: the numbers and the list of the footnotes,
 * and the ids and entries of the table of contents. Returns null when nothing has to change.
 */
export function derive(state: EditorState, levels: readonly number[]): Transaction | null {
  const { heading, toc, footnote, footnotes } = collect(state.doc);
  const { tr } = state;
  const set = ({ pos, node }: Found, name: string, value: unknown) => {
    if (!same(node.attrs[name], value)) tr.setNodeAttribute(pos, name, value);
  };

  // A copied mark gets an id of its own.
  const ids = new Set<string>();
  const notes: NoteItem[] = footnote.map((ref, i) => {
    const { id, note } = ref.node.attrs as NoteItem;
    const own = id && !ids.has(id) ? id : newNoteId(ids);
    ids.add(own);
    set(ref, 'id', own);
    set(ref, 'number', i + 1);
    return { id: own, note };
  });

  if (toc.length) {
    const taken = new Set<string>();
    const items: TocItem[] = [];
    for (const found of heading) {
      const text = found.node.textContent.replace(/\s+/g, ' ').trim();
      const level = Number(found.node.attrs.level);
      if (!text || !levels.includes(level)) continue;
      const id = uniqueId(slugOf(text), taken);
      set(found, 'id', id);
      items.push({ id, text, level });
    }
    for (const found of toc) set(found, 'items', items);
  }

  // One list of notes while there are marks, none without them. Attributes don't move anything,
  // so the places found above still hold; the changes below go from the end to the start.
  const [list, ...extra] = footnotes;
  if (list && notes.length) set(list, 'items', notes);
  const remove = notes.length ? extra : footnotes;
  for (const { pos, node } of [...remove].reverse()) tr.delete(pos, pos + node.nodeSize);
  const type = state.schema.nodes.footnotes;
  if (notes.length && !list && type) {
    const last = tr.doc.lastChild;
    const empty = last?.type.name === 'paragraph' && !last.content.size;
    const end = tr.doc.content.size - (empty ? last.nodeSize : 0);
    tr.insert(end, type.create({ items: notes }));
  }
  return tr.docChanged ? tr : null;
}

export const derivePlugin = (levels: readonly number[]) =>
  new Plugin({
    key: new PluginKey('lipikitDerived'),
    appendTransaction: (transactions, _before, state) =>
      transactions.some((tr) => tr.docChanged) ? derive(state, levels) : null,
  });
