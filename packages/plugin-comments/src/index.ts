import {
  definePlugin,
  type CommentStore,
  type CommentThread,
  type LipikitPlugin,
  type ToolContext,
  type Translate,
} from '@lipikit/core';
import { Extension, type Editor } from '@tiptap/core';

import { CommentMark, highlightKey, highlightPlugin, rangesOf } from './mark';
import { createPanel } from './panel';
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

const MESSAGES = {
  en: {
    'comments.add': 'Comment',
    'comments.title': 'Comments',
    'comments.text': 'Your comment',
    'comments.save': 'Add comment',
    'comments.empty': 'Write the comment first.',
    'comments.reply': 'Reply',
    'comments.send': 'Send',
    'comments.resolve': 'Resolve',
    'comments.reopen': 'Reopen',
    'comments.delete': 'Delete',
    'comments.deleteAsk': 'Delete this conversation for everyone?',
    'comments.keep': 'Keep',
    'comments.close': 'Close comments',
    'comments.none': 'No comments yet. Select some words and add one.',
    'comments.lost': 'The words this was about were removed.',
    'comments.showResolved': 'Show resolved comments',
    'comments.anonymous': 'Someone',
    'comments.failed': 'The comment could not be saved.',
  },
  bn: {
    'comments.add': 'মন্তব্য করুন',
    'comments.title': 'মন্তব্য',
    'comments.text': 'আপনার মন্তব্য',
    'comments.save': 'মন্তব্য যোগ করুন',
    'comments.empty': 'আগে মন্তব্যটি লিখুন।',
    'comments.reply': 'উত্তর',
    'comments.send': 'পাঠান',
    'comments.resolve': 'মীমাংসা করুন',
    'comments.reopen': 'আবার খুলুন',
    'comments.delete': 'মুছুন',
    'comments.deleteAsk': 'এই আলোচনা সবার জন্য মুছে ফেলবেন?',
    'comments.keep': 'রেখে দিন',
    'comments.close': 'মন্তব্য বন্ধ করুন',
    'comments.none': 'এখনো কোনো মন্তব্য নেই। কিছু লেখা সিলেক্ট করে যোগ করুন।',
    'comments.lost': 'যে লেখা নিয়ে এই মন্তব্য, সেটি মুছে ফেলা হয়েছে।',
    'comments.showResolved': 'মীমাংসিত মন্তব্য দেখান',
    'comments.anonymous': 'কেউ একজন',
    'comments.failed': 'মন্তব্যটি সংরক্ষণ করা যায়নি।',
  },
};

/** An editor narrower than this, in px, has its comments over the text. */
const ROOM_BESIDE = 640;

const newId = () => `c-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

/** The panel and the threads of one editor. */
function createController(
  editor: Editor,
  store: CommentStore,
  author: string,
  canWrite: () => boolean,
  t: Translate,
  locale: string,
) {
  let threads: CommentThread[] = [];
  let active = '';
  let open = false;
  let showResolved = false;
  let loads = 0;

  const fail = () => {
    editor.storage.lipikit.bridge.notify(t('comments.failed'), 'error');
  };

  const highlight = () => {
    if (editor.isDestroyed) return;
    const ids = threads.filter(({ resolved }) => !resolved).map(({ id }) => id);
    editor.view.dispatch(editor.state.tr.setMeta(highlightKey, { open: new Set(ids), active }));
  };

  /** Beside the text where there is room, else over the lower part of it. */
  const fit = () => {
    const width = panel.element.parentElement?.clientWidth ?? 0;
    panel.element.toggleAttribute('data-narrow', width > 0 && width < ROOM_BESIDE);
  };
  const sized = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(fit);
  sized?.observe(editor.view.dom);

  const render = () => {
    if (!open || editor.isDestroyed) return;
    const ranges = rangesOf(editor.state.doc);
    const frame = editor.view.dom.closest('.lipikit-frame') ?? editor.view.dom.parentElement;
    if (frame && panel.element.parentElement !== frame) frame.append(panel.element);
    fit();
    // In the order of the text.
    const at = (id: string) => ranges.get(id)?.[0]?.from ?? Infinity;
    panel.render({
      threads: [...threads].sort((a, b) => at(a.id) - at(b.id)),
      active,
      lost: new Set(threads.filter(({ id }) => !ranges.has(id)).map(({ id }) => id)),
      showResolved,
      canWrite: canWrite(),
    });
  };

  const refresh = async () => {
    const load = ++loads;
    try {
      const list = await store.list();
      // A later load has the newer list.
      if (load !== loads) return;
      threads = list;
      highlight();
      render();
    } catch {
      fail();
    }
  };

  /** Does one thing with the store, then reads it again. Tells whether the store did it. */
  const save = async (work: () => void | Promise<void>) => {
    let done = true;
    try {
      await work();
    } catch {
      done = false;
      fail();
    }
    await refresh();
    return done && !editor.isDestroyed;
  };

  const entry = (text: string) => ({
    id: newId(),
    author: author || t('comments.anonymous'),
    text,
    createdAt: new Date().toISOString(),
  });

  const close = () => {
    open = false;
    active = '';
    panel.element.remove();
    highlight();
    if (!editor.isDestroyed) editor.view.focus();
  };

  const show = (id: string) => {
    active = id;
    const range = rangesOf(editor.state.doc).get(id)?.[0];
    if (range) editor.chain().setTextSelection(range.from).scrollIntoView().run();
    highlight();
    render();
  };

  const panel = createPanel(t, locale, {
    close,
    show,
    reply: (id, text) => void save(() => store.reply(id, entry(text))),
    setResolved: (id, resolved) => void save(() => store.setResolved(id, resolved)),
    remove: async (id) => {
      if (!(await save(() => store.remove(id)))) return;
      const type = editor.schema.marks.comment!;
      const { tr } = editor.state;
      for (const { from, to } of rangesOf(tr.doc).get(id) ?? [])
        tr.removeMark(from, to, type.create({ id }));
      editor.view.dispatch(tr);
    },
  });

  const stop = store.subscribe?.(() => void refresh());
  queueMicrotask(() => void refresh());

  return {
    get open() {
      return open;
    },
    get showResolved() {
      return showResolved;
    },
    render,
    toggle() {
      if (open) return close();
      open = true;
      render();
      panel.element.focus();
      void refresh();
    },
    toggleResolved() {
      showResolved = !showResolved;
      open = true;
      render();
      highlight();
    },
    /** The cursor moved into words with a thread: it is the one being read. */
    follow() {
      const mark = editor.state.selection.$from.marks().find(({ type }) => type.name === 'comment');
      const id = mark ? String(mark.attrs.id) : '';
      if (!id || id === active) return;
      active = id;
      // After the change that moved the cursor.
      queueMicrotask(() => {
        highlight();
        render();
      });
    },
    /** Marks the words once the thread is kept, and tells whether it is. */
    async add(range: { from: number; to: number }, text: string) {
      const id = newId();
      const quote = editor.state.doc.textBetween(range.from, range.to, ' ').slice(0, 200);
      const thread = { id, quote, resolved: false, comments: [entry(text)] };
      if (!(await save(() => store.create(thread)))) return false;
      const type = editor.schema.marks.comment!;
      active = id;
      open = true;
      editor.view.dispatch(editor.state.tr.addMark(range.from, range.to, type.create({ id })));
      highlight();
      render();
      return true;
    },
    destroy() {
      stop?.();
      sized?.disconnect();
      panel.element.remove();
    },
  };
}

/** Comments on the text, listed beside it: `plugins={[comments({ store, user })]}`. */
export function comments({
  store,
  user,
  whileReadOnly = false,
}: CommentsOptions = {}): LipikitPlugin {
  // Without a store of yours, one that lasts as long as this plugin.
  const kept = store ?? memoryCommentStore();
  const controllers = new WeakMap<Editor, ReturnType<typeof createController>>();
  const of = ({ editor }: ToolContext) => controllers.get(editor);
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
        text.trim() ? null : t('comments.empty'),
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
          // What was written is not lost when it could not be kept.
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
    messages: MESSAGES,
    extensions: ({ t, locale }) => [
      CommentMark,
      Extension.create({
        name: 'commentThreads',
        addProseMirrorPlugins: () => [highlightPlugin()],
        onCreate() {
          const { editor } = this;
          controllers.set(
            editor,
            createController(editor, kept, user?.name ?? '', () => canWrite(editor), t, locale),
          );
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
