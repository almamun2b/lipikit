import {
  definePlugin,
  type CommentStore,
  type LipikitPlugin,
  type ToolContext,
} from '@lipikit/core';
import { Extension, type Editor } from '@tiptap/core';

import { createController, type Controller } from './controller';
import { CommentMark, highlightPlugin } from './mark';
import { messages } from './messages';
import { memoryCommentStore } from './store';

export type { CommentEntry, CommentStore, CommentThread } from '@lipikit/core';
export { memoryCommentStore } from './store';

export interface CommentsOptions {
  /** Where the threads are kept. Without one they last as long as the page. */
  store?: CommentStore;
  /** Who is writing. */
  user?: { name: string };
  /**
   * Lets people who may only read the text comment on it. `onChange` is then called for the mark
   * a comment leaves on its words, so save the text as well.
   */
  whileReadOnly?: boolean;
}

/** Comments on the text, listed beside it: `plugins={[comments({ store, user })]}`. */
export function comments({
  store,
  user,
  whileReadOnly = false,
}: CommentsOptions = {}): LipikitPlugin {
  const kept = store ?? memoryCommentStore();
  const makers = new WeakMap<Editor, () => Controller>();
  const controllers = new WeakMap<Editor, Controller>();
  // Made when first needed: `create` comes a moment after the editor can already be used.
  const of = ({ editor }: Pick<ToolContext, 'editor'>) => {
    const made = controllers.get(editor) ?? makers.get(editor)?.();
    if (made) controllers.set(editor, made);
    return made;
  };
  const canWrite = (editor: Editor) => editor.isEditable || whileReadOnly;

  const add = (
    context: ToolContext,
    written = '',
    range: { from: number; to: number } = context.editor.state.selection,
  ) => {
    const { editor, ui, t } = context;
    let { from, to } = range;
    if (from === to) return;
    // The words move while the comment is written.
    const follow = ({
      transaction,
    }: {
      transaction: { mapping: { map: (p: number) => number } };
    }) => {
      from = transaction.mapping.map(from);
      to = transaction.mapping.map(to);
    };
    editor.on('transaction', follow);
    ui.openDialog('form', {
      title: 'comments.add',
      submitLabel: 'comments.save',
      fields: [{ name: 'text', label: 'comments.text', multiline: true, value: written }],
      validate: ({ text = '' }: Record<string, string>) =>
        text.trim() ? (from < to ? null : t('comments.gone')) : t('comments.empty'),
      onSubmit: ({ text = '' }: Record<string, string>) => {
        const range = {
          get from() {
            return from;
          },
          get to() {
            return to;
          },
        };
        const kept = from < to ? of(context)?.add(range, text.trim()) : undefined;
        void Promise.resolve(kept).then((saved) => {
          editor.off('transaction', follow);
          if (saved === false && !editor.isDestroyed) add(context, text, range);
        });
      },
      onCancel: () => {
        editor.off('transaction', follow);
      },
    });
  };

  return definePlugin({
    name: 'comments',
    key: JSON.stringify([user?.name, whileReadOnly]),
    messages,
    extensions: ({ t, locale }) => [
      CommentMark,
      Extension.create({
        name: 'commentThreads',
        addProseMirrorPlugins: () => [highlightPlugin()],
        onBeforeCreate() {
          const { editor } = this;
          makers.set(editor, () =>
            createController(editor, kept, user?.name ?? '', () => canWrite(editor), t, locale),
          );
        },
        onCreate() {
          of(this);
        },
        onSelectionUpdate() {
          controllers.get(this.editor)?.follow();
        },
        onUpdate() {
          controllers.get(this.editor)?.render();
        },
        onDestroy() {
          controllers.get(this.editor)?.destroy();
        },
      }),
    ],
    tools: [
      {
        id: 'comment',
        label: 'comments.add',
        whileReadOnly,
        icon: 'comment',
        group: 'insert',
        section: 'insert',
        inMenu: true,
        shortcut: 'Mod+Alt+M',
        isDisabled: ({ editor }) => editor.state.selection.empty || !canWrite(editor),
        run: (context) => {
          add(context);
        },
      },
      {
        id: 'comments',
        label: 'comments.title',
        whileReadOnly,
        icon: 'comments',
        section: 'tools',
        inMenu: true,
        isActive: (context) => of(context)?.open ?? false,
        run: (context) => {
          of(context)?.toggle();
          context.editor.view.dispatch(context.editor.state.tr.setMeta('comments', true));
        },
      },
      {
        id: 'resolvedComments',
        label: 'comments.showResolved',
        whileReadOnly,
        icon: 'comments-resolved',
        section: 'tools',
        inMenu: true,
        isActive: (context) => of(context)?.showResolved ?? false,
        run: (context) => {
          of(context)?.toggleResolved();
        },
      },
    ],
  });
}
