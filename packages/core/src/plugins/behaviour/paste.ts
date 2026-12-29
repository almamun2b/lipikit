import { Extension } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import type { EditorView } from '@tiptap/pm/view';

import { cleanOfficeHtml, isOfficeHtml } from './office';

/** The look of the page the text comes from, which would not fit this one. */
const FOREIGN = ['color', 'background', 'background-color', 'line-height'];

/**
 * Text copied in this editor keeps all of its styling; text from anywhere else leaves its
 * colours and line heights behind.
 */
export function dropForeignStyles(html: string) {
  if (html.includes('data-pm-slice')) return html;
  const doc = new DOMParser().parseFromString(html, 'text/html');
  for (const element of doc.querySelectorAll<HTMLElement>('[style]')) {
    for (const name of FOREIGN) element.style.removeProperty(name);
    if (!element.getAttribute('style')) element.removeAttribute('style');
  }
  return doc.body.innerHTML;
}

export const CleanPaste = Extension.create({
  name: 'cleanPaste',
  // Before the media plugin turns pictures into blocks.
  priority: 1000,
  addProseMirrorPlugins() {
    const footnotes = 'footnote' in this.editor.schema.nodes;
    return [
      new Plugin({
        props: {
          transformPastedHTML: (html) => {
            const own = html.includes('data-pm-slice');
            return dropForeignStyles(
              !own && isOfficeHtml(html) ? cleanOfficeHtml(html, { footnotes }) : html,
            );
          },
        },
      }),
    ];
  },
});

/** Where the last paste began; null once anything else has happened. */
const key = new PluginKey<number | null>('longPaste');

/** Above the first pasted line, so it is clear what it follows. In px. */
const ROOM = 24;

const scrollerOf = (view: EditorView) => view.dom.closest<HTMLElement>('[data-part="scroller"]');

/**
 * The editor follows the cursor, which is at the end of what was pasted. After a whole article
 * that is far away from where the author was looking. So a paste taller than the window stays at
 * its beginning; the cursor is at its end as always, and typing goes on there.
 */
export const LongPaste = Extension.create({
  name: 'longPaste',
  addProseMirrorPlugins: () => [
    new Plugin<number | null>({
      key,
      state: {
        init: () => null,
        apply: (tr, began, before) => {
          if (tr.getMeta('paste')) return before.selection.from;
          // What another extension adds to the paste belongs to it.
          return tr.getMeta('appendedTransaction') && began !== null
            ? tr.mapping.map(began, -1)
            : null;
        },
      },
      props: {
        handleScrollToSelection: (view) => {
          const began = key.getState(view.state) ?? null;
          const scroller = scrollerOf(view);
          if (began === null || !scroller) return false;
          const { top } = view.coordsAtPos(began);
          const { bottom } = view.coordsAtPos(view.state.selection.head);
          if (bottom - top <= scroller.clientHeight) return false;
          const box = scroller.getBoundingClientRect();
          if (top < box.top || top > box.bottom - ROOM) scroller.scrollTop += top - box.top - ROOM;
          return true;
        },
      },
    }),
  ],
});
