import { findParentNode, type Editor } from '@tiptap/core';
import { Details, DetailsContent, DetailsSummary } from '@tiptap/extension-details';
import { TextSelection } from '@tiptap/pm/state';

import { definePlugin } from '../../kernel/define';
import { at } from '../blocks';

/**
 * Wraps the current lines in a section that opens and closes. It starts open, so nothing just
 * written disappears, with a heading to type over.
 */
export function wrapInDetails(editor: Editor, summary: string) {
  return editor
    .chain()
    .focus()
    .setDetails()
    .command(({ tr }) => {
      const details = findParentNode((node) => node.type.name === 'details')(tr.selection);
      if (!details) return false;
      const { from } = tr.selection;
      tr.setNodeAttribute(details.pos, 'open', true);
      tr.insertText(summary, from);
      tr.setSelection(TextSelection.create(tr.doc, from, from + summary.length));
      return true;
    })
    .run();
}

/** A section the reader opens and closes: `<details>` and `<summary>`. */
export const detailsPlugin = definePlugin({
  name: 'details',
  extensions: ({ t }) => [
    // Whether it is open is stored: the reader sees it as the author left it.
    Details.configure({
      persist: true,
      openWithoutDelay: true,
      renderToggleButton: ({ element, isOpen }) => {
        element.setAttribute('aria-label', t(isOpen ? 'details.collapse' : 'details.expand'));
        element.setAttribute('aria-expanded', String(isOpen));
      },
    }),
    DetailsSummary,
    DetailsContent,
  ],
  blocks: [
    {
      id: 'details',
      label: 'block.details',
      keywords: 'details summary toggle collapse accordion',
      icon: 'details',
      run: (context, range) => {
        if (range) at(context, range).run();
        wrapInDetails(context.editor, context.t('details.summary'));
      },
    },
  ],
  tools: [
    {
      id: 'details',
      label: 'block.details',
      icon: 'details',
      group: 'insert',
      section: 'insert',
      isActive: ({ editor }) => editor.isActive('details'),
      run: ({ editor, t }) => {
        if (editor.isActive('details')) editor.chain().focus().unsetDetails().run();
        else wrapInDetails(editor, t('details.summary'));
      },
    },
  ],
});
