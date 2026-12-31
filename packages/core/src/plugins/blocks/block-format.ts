import { Extension, getStyleProperty, type Editor } from '@tiptap/core';
import type { Node } from '@tiptap/pm/model';
import type { EditorState, Transaction } from '@tiptap/pm/state';

import { dirOf, indentOf, lineHeightOf, type ContentConfig, type TextDir } from '../../content';
import { selectedRanges, textStart } from '../../kernel/ranges';

const TEXT = ['paragraph', 'heading', 'lede'];
const DIRECTED = [...TEXT, 'blockquote', 'bulletList', 'orderedList', 'taskList'];

const itemAt = ({ selection }: EditorState) => {
  const $from = textStart(selection);
  for (let depth = $from.depth; depth > 0; depth -= 1) {
    const { name } = $from.node(depth).type;
    if (name === 'listItem' || name === 'taskItem') return name;
  }
  return null;
};

function eachText(tr: Transaction, change: (node: Node, pos: number) => void): boolean {
  let found = false;
  for (const { from, to } of selectedRanges(tr.selection))
    tr.doc.nodesBetween(from, to, (node, pos) => {
      if (!TEXT.includes(node.type.name)) return;
      found = true;
      change(node, pos);
    });
  return found;
}

export function setLineHeight(editor: Editor, height: string | null) {
  return editor
    .chain()
    .focus()
    .command(({ tr }) =>
      eachText(tr, (_node, pos) => {
        tr.setNodeAttribute(pos, 'lineHeight', height);
      }),
    )
    .run();
}

/** Moves the selected list items or paragraphs one step in (1) or out (-1). */
export function moveIndent(content: ContentConfig, editor: Editor, by: 1 | -1) {
  const item = itemAt(editor.state);
  const chain = editor.chain().focus();
  if (item) return (by === 1 ? chain.sinkListItem(item) : chain.liftListItem(item)).run();
  return chain
    .command(({ tr }) => {
      let moved = false;
      eachText(tr, (node, pos) => {
        const now = indentOf(content, node.attrs.indent) ?? 0;
        const next = Math.min(content.maxIndent, Math.max(0, now + by));
        if (next === now) return;
        tr.setNodeAttribute(pos, 'indent', next || null);
        moved = true;
      });
      return moved;
    })
    .run();
}

/** The direction of the text around the blocks: `dir` of the editor, or of the page around it. */
export const baseDirection = (editor: Editor): TextDir =>
  !editor.isDestroyed && getComputedStyle(editor.view.dom).direction === 'rtl' ? 'rtl' : 'ltr';

/**
 * The reading direction of the selected blocks. It goes on the outermost block that can carry
 * it, so a whole list or quote turns with its markers. A block that runs as the text around it
 * carries none.
 */
export function setDirection(editor: Editor, dir: TextDir) {
  const own = dir === baseDirection(editor) ? null : dir;
  return editor
    .chain()
    .focus()
    .command(({ tr }) => {
      const clear = (node: Node, pos: number) => {
        if (node.attrs.dir) tr.setNodeAttribute(pos, 'dir', null);
      };
      for (const { from, to } of selectedRanges(tr.selection))
        tr.doc.nodesBetween(from, to, (node, pos) => {
          if (!DIRECTED.includes(node.type.name)) return true;
          tr.setNodeAttribute(pos, 'dir', own);
          node.descendants((child, offset) => {
            clear(child, pos + 1 + offset);
          });
          return false;
        });
      return true;
    })
    .run();
}

/** What the toolbar shows for the block at the cursor. `base` is `baseDirection(editor)`. */
export function blockFormat(content: ContentConfig, state: EditorState, base: TextDir = 'ltr') {
  const $from = textStart(state.selection);
  const { attrs } = $from.parent;
  let dir: TextDir | null = null;
  for (let depth = $from.depth; depth > 0; depth -= 1) dir ??= dirOf($from.node(depth).attrs.dir);
  const inItem = itemAt(state) !== null;
  const text = TEXT.includes($from.parent.type.name);
  const indent = indentOf(content, attrs.indent) ?? 0;
  return {
    lineHeight: lineHeightOf(content, attrs.lineHeight),
    rtl: (dir ?? base) === 'rtl',
    canIndent: inItem || (text && indent < content.maxIndent),
    canOutdent: inItem || indent > 0,
  };
}

export const BlockFormat = Extension.create<{ content: ContentConfig }>({
  name: 'blockFormat',
  // Backspace here goes before the one that joins blocks.
  priority: 1100,
  addGlobalAttributes() {
    const { content } = this.options;
    return [
      {
        types: TEXT,
        attributes: {
          lineHeight: {
            default: null,
            parseHTML: (element) => lineHeightOf(content, getStyleProperty(element, 'line-height')),
            renderHTML: ({ lineHeight }) =>
              lineHeight ? { style: `line-height: ${String(lineHeight)}` } : {},
          },
          indent: {
            default: null,
            parseHTML: (element) => indentOf(content, element.getAttribute('data-indent')),
            renderHTML: ({ indent }) => (indent ? { 'data-indent': String(indent) } : {}),
          },
        },
      },
      {
        types: DIRECTED,
        attributes: {
          dir: {
            default: null,
            parseHTML: (element) => dirOf(element.getAttribute('dir')),
            renderHTML: ({ dir }) => (dir ? { dir: String(dir) } : {}),
          },
        },
      },
    ];
  },
  addKeyboardShortcuts() {
    const { content } = this.options;
    return {
      'Mod-]': () => {
        moveIndent(content, this.editor, 1);
        return true;
      },
      'Mod-[': () => {
        moveIndent(content, this.editor, -1);
        return true;
      },
      Backspace: () => {
        const { selection } = this.editor.state;
        const { $from } = selection;
        if (!selection.empty || $from.parentOffset !== 0 || !$from.parent.attrs.indent)
          return false;
        return moveIndent(content, this.editor, -1);
      },
    };
  },
});
