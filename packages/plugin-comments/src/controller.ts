import type { CommentStore, CommentThread, Translate } from '@lipikit/core';
import type { Editor } from '@tiptap/core';

import { highlightKey, rangesOf } from './mark';
import { createPanel } from './panel';

const ROOM_BESIDE = 640;

const newId = () => `c-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

/** What one editor knows of its threads, and what its panel and tools ask for. */
export function createController(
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
    reply: (id, text) => save(() => store.reply(id, entry(text))),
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

export type Controller = ReturnType<typeof createController>;
