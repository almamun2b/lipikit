import { Extension } from '@tiptap/core';
import { NodeSelection, Plugin } from '@tiptap/pm/state';

import { definePlugin } from '../../kernel/define';
import { at } from '../blocks';

import { derivePlugin } from './derive';
import { Anchor, Footnote, Footnotes, HeadingId, TableOfContents } from './nodes';

/** Anchors, footnotes and the table of contents: what a long text is found by. */
export const outlinePlugin = definePlugin({
  name: 'outline',
  extensions: ({ content, t, context }) => [
    HeadingId,
    Anchor,
    TableOfContents(t('toc.label')),
    Footnote,
    Footnotes(t('footnotes.label'), t('footnotes.back')),
    Extension.create({
      name: 'lipikitOutline',
      addProseMirrorPlugins() {
        const { editor } = this;
        return [
          derivePlugin(content.headingLevels),
          new Plugin({
            props: {
              handleDoubleClickOn: (view, _pos, node, at, event) => {
                const name = node.type.name;
                if (name !== 'footnote' && name !== 'anchor') return false;
                // Instead of the browser selecting the word beside it.
                event.preventDefault();
                view.dispatch(view.state.tr.setSelection(NodeSelection.create(view.state.doc, at)));
                context(editor).ui.openDialog(name);
                return true;
              },
            },
          }),
        ];
      },
    }),
  ],
  blocks: [
    {
      id: 'toc',
      label: 'block.toc',
      keywords: 'table of contents toc outline',
      icon: 'toc',
      run: (context, range) => at(context, range).insertContent({ type: 'toc' }).run(),
    },
  ],
  tools: [
    {
      id: 'toc',
      label: 'block.toc',
      icon: 'toc',
      group: 'insert',
      section: 'insert',
      run: (context) => context.blocks.find((block) => block.id === 'toc')?.run(context),
    },
    {
      id: 'footnote',
      label: 'tool.footnote',
      icon: 'footnote',
      group: 'insert',
      section: 'insert',
      isActive: ({ editor }) => editor.isActive('footnote'),
      run: ({ ui }) => ui.openDialog('footnote'),
    },
    {
      id: 'anchor',
      label: 'tool.anchor',
      icon: 'anchor',
      group: 'insert',
      section: 'insert',
      isActive: ({ editor }) => editor.isActive('anchor'),
      run: ({ ui }) => ui.openDialog('anchor'),
    },
  ],
});

export { selectedNode, setAnchor, setFootnote } from './commands';
export type { NoteItem, TocItem } from './nodes';
