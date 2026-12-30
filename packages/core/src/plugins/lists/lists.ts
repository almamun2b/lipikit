import { getStyleProperty, type Command, type Editor } from '@tiptap/core';
import { BulletList, OrderedList } from '@tiptap/extension-list';
import type { ResolvedPos } from '@tiptap/pm/model';
import { TextSelection, type EditorState } from '@tiptap/pm/state';
import { CellSelection } from '@tiptap/pm/tables';

import { listStyleOf, type ContentConfig, type ListKind } from '../../content';
import { selectedRanges, textStart } from '../../kernel/ranges';

const styleOfList = (content: ContentConfig, kind: ListKind) => ({
  default: null,
  parseHTML: (element: HTMLElement) =>
    listStyleOf(
      content,
      kind,
      getStyleProperty(element, 'list-style-type') ?? element.getAttribute('type'),
    ),
  renderHTML: ({ type }: Record<string, unknown>) =>
    typeof type === 'string' ? { style: `list-style-type: ${type}` } : {},
});

export const bullets = (content: ContentConfig) =>
  BulletList.extend({
    addAttributes: () => ({ type: styleOfList(content, 'bulletList') }),
  });

export const numbers = (content: ContentConfig) =>
  OrderedList.extend({
    addAttributes() {
      return { ...this.parent?.(), type: styleOfList(content, 'orderedList') };
    },
    renderHTML: ({ HTMLAttributes: { start, ...rest } }) => [
      'ol',
      { ...rest, ...(start === 1 ? {} : { start: start as number }) },
      0,
    ],
  });

const LISTS = ['bulletList', 'orderedList', 'taskList'];

interface ListAt {
  pos: number;
  level: number;
  kind: string;
  type: string | null;
}

function listAt($pos: ResolvedPos): ListAt | null {
  let found: ListAt | null = null;
  for (let depth = $pos.depth; depth > 0; depth -= 1) {
    const node = $pos.node(depth);
    if (!LISTS.includes(node.type.name)) continue;
    if (found) found.level += 1;
    else
      found = {
        pos: $pos.before(depth),
        level: 0,
        kind: node.type.name,
        type: (node.attrs.type as string | null | undefined) ?? null,
      };
  }
  return found;
}

const PLAIN_BULLETS = ['disc', 'circle', 'square'] as const;

/** The kind and the style of the list the cursor is in. */
export function currentList(state: EditorState) {
  const list = listAt(textStart(state.selection));
  if (!list) return { list: null, listStyle: null };
  const plain =
    list.kind === 'bulletList' ? (PLAIN_BULLETS[Math.min(list.level, 2)] ?? 'disc') : 'decimal';
  return { list: list.kind, listStyle: list.type ?? plain };
}

export type AnyList = ListKind | 'taskList';

const TOGGLE = {
  bulletList: 'toggleBulletList',
  orderedList: 'toggleOrderedList',
  taskList: 'toggleTaskList',
} as const satisfies Record<AnyList, string>;

/** Turns the selected blocks into this list or back; in selected cells, all to the same. */
const toggled =
  (kind: AnyList): Command =>
  ({ state, tr, commands }) => {
    const { selection } = tr;
    const toggle = commands[TOGGLE[kind]];
    if (!(selection instanceof CellSelection)) return toggle();
    const isList = (pos: number) =>
      listAt(textStart(TextSelection.near(tr.doc.resolve(pos))))?.kind === kind;
    const ranges = selectedRanges(selection);
    const wanted = !isList(ranges[0]!.from);
    const bookmark = selection.getBookmark();
    const steps = tr.steps.length;
    for (const { from, to } of ranges.reverse()) {
      if (isList(from) === wanted) continue;
      tr.setSelection(TextSelection.between(tr.doc.resolve(from), tr.doc.resolve(to)));
      // Reading it tells the command where the selection is now.
      void state.tr;
      toggle();
    }
    tr.setSelection(bookmark.map(tr.mapping.slice(steps)).resolve(tr.doc));
    return true;
  };

export const toggleList = (editor: Editor, kind: AnyList) =>
  editor.chain().focus().command(toggled(kind)).run();

/** Gives the innermost lists of the selection this style, making them first if there are none. */
export function setListStyle(editor: Editor, kind: ListKind, style: string) {
  const chain = editor.chain().focus();
  if (currentList(editor.state).list !== kind) chain.command(toggled(kind));
  return chain
    .command(({ tr }) => {
      for (const { from, to } of selectedRanges(tr.selection))
        tr.doc.nodesBetween(from, to, (node, pos) => {
          if (!node.isTextblock) return;
          const list = listAt(tr.doc.resolve(pos + 1));
          if (list?.kind === kind) tr.setNodeAttribute(list.pos, 'type', style);
        });
      return true;
    })
    .run();
}
