import { findByBlock } from '@lipikit/core';
import { Mark } from '@tiptap/core';
import type { Node } from '@tiptap/pm/model';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';

/** The words a thread is about, carrying its id. Threads may overlap. */
export const CommentMark = Mark.create({
  name: 'comment',
  // Typing at its end is not part of what was commented on.
  inclusive: false,
  excludes: '',
  addAttributes: () => ({
    id: {
      default: '',
      parseHTML: (element: HTMLElement) => element.getAttribute('data-comment'),
      renderHTML: ({ id }: { id?: unknown }) => ({ 'data-comment': String(id) }),
    },
  }),
  parseHTML: () => [{ tag: 'span[data-comment]', priority: 60 }],
  renderHTML: ({ HTMLAttributes }) => ['span', { class: 'comment', ...HTMLAttributes }, 0],
});

const commented = findByBlock((node) => node.marks.some(({ type }) => type.name === 'comment'));

/** Where each thread's words are now. */
export function rangesOf(doc: Node) {
  const ranges = new Map<string, { from: number; to: number }[]>();
  for (const { node, pos } of commented(doc)) {
    for (const mark of node.marks) {
      if (mark.type.name !== 'comment') continue;
      const id = String(mark.attrs.id);
      const list = ranges.get(id) ?? [];
      const last = list.at(-1);
      if (last?.to === pos) last.to = pos + node.nodeSize;
      else list.push({ from: pos, to: pos + node.nodeSize });
      ranges.set(id, list);
    }
  }
  return ranges;
}

export interface Highlight {
  open: ReadonlySet<string>;
  active: string;
}

export const highlightKey = new PluginKey<Highlight>('lipikitComments');

/** Colours the words of open threads, and more those of the thread being read. */
export const highlightPlugin = () =>
  new Plugin<Highlight>({
    key: highlightKey,
    state: {
      init: () => ({ open: new Set(), active: '' }),
      apply: (tr, value) => (tr.getMeta(highlightKey) as Highlight | undefined) ?? value,
    },
    props: {
      decorations(state) {
        const { open, active } = highlightKey.getState(state)!;
        const decorations: Decoration[] = [];
        for (const [id, ranges] of rangesOf(state.doc)) {
          if (!open.has(id)) continue;
          const name = id === active ? 'comment-open comment-active' : 'comment-open';
          for (const { from, to } of ranges)
            decorations.push(Decoration.inline(from, to, { class: name }));
        }
        return DecorationSet.create(state.doc, decorations);
      },
    },
  });
