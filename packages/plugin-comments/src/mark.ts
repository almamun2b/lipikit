import { findByBlock } from '@lipikit/core';
import { Mark } from '@tiptap/core';
import type { Node } from '@tiptap/pm/model';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';

export const CommentMark = Mark.create({
  name: 'comment',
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

export const highlightPlugin = () => {
  // Moving the cursor asks again, and then nothing has changed.
  let drawn: { doc: Node; value: Highlight; set: DecorationSet } | null = null;
  return new Plugin<Highlight>({
    key: highlightKey,
    state: {
      init: () => ({ open: new Set(), active: '' }),
      apply: (tr, value) => (tr.getMeta(highlightKey) as Highlight | undefined) ?? value,
    },
    props: {
      decorations(state) {
        const value = highlightKey.getState(state)!;
        if (drawn?.doc === state.doc && drawn.value === value) return drawn.set;
        const { open, active } = value;
        const decorations: Decoration[] = [];
        for (const [id, ranges] of rangesOf(state.doc)) {
          if (!open.has(id)) continue;
          const name = id === active ? 'comment-open comment-active' : 'comment-open';
          for (const { from, to } of ranges)
            decorations.push(Decoration.inline(from, to, { class: name }));
        }
        drawn = { doc: state.doc, value, set: DecorationSet.create(state.doc, decorations) };
        return drawn.set;
      },
    },
  });
};
