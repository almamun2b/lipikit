import {
  createAutosaver,
  createDraftStore,
  storedHTML,
  storedJSON,
  type Adapters,
  type AutosaveOptions,
  type ContentConfig,
  type Draft,
  type DraftStore,
  type Editor,
  type SaveState,
} from '@lipikit/core';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

export interface Autosave {
  /** `null` when autosave is not set up. */
  state: SaveState | null;
  /** An unsaved text from before, waiting for the author to say what to do with it. */
  draft: Draft | null;
  /** Tries again at once after saving failed. */
  retry: () => void;
  restore: () => void;
  discard: () => void;
  clear: () => void;
}

/**
 * Where the drafts of one text lie. While an old one waits for the author's decision, what is
 * written now goes to the other place, so neither is lost.
 */
function createSlots(storage: Adapters['storage'], key: string) {
  const places = [createDraftStore(storage, key), createDraftStore(storage, `${key}~2`)];
  let waiting: { draft: Draft; place: DraftStore }[] = [];
  let last: Omit<Draft, 'at'> | null = null;
  const free = () => places.find((place) => !waiting.some((old) => old.place === place));
  const write: DraftStore['write'] = (text) => {
    last = text;
    return (free() ?? waiting[0]!.place).write(text);
  };
  return {
    read: () => null,
    write,
    clear: () => {
      last = null;
      free()?.clear();
    },
    /** The newest draft that differs from the text, if there is one. */
    look: (html: string) => {
      waiting = places
        .flatMap((place) => {
          const draft = place.read();
          return draft && draft.html !== html ? [{ draft, place }] : [];
        })
        .sort((a, b) => b.draft.at - a.draft.at);
      return waiting[0]?.draft ?? null;
    },
    /** Drops the draft that is offered, and gives the next one. */
    discard: () => {
      waiting.shift()?.place.clear();
      for (const place of places) if (!waiting.some((old) => old.place === place)) place.clear();
      if (last) write(last);
      return waiting[0]?.draft ?? null;
    },
    clearAll: () => {
      waiting = [];
      last = null;
      for (const place of places) place.clear();
    },
  };
}

export function useAutosave(
  editor: Editor | null,
  content: ContentConfig,
  storage: Adapters['storage'],
  options: AutosaveOptions | undefined,
): Autosave {
  const key = options?.key;
  const delay = options?.delay;
  const save = useRef(options?.save);
  save.current = options?.save;
  const saves = Boolean(options?.save);
  const store = useMemo(
    () => (key === undefined ? null : createSlots(storage, key)),
    [storage, key],
  );
  const [state, setState] = useState<SaveState>('idle');
  const [draft, setDraft] = useState<Draft | null>(null);

  const flushNow = useRef(() => undefined as void);
  const looked = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!editor || !store || looked.current === key) return;
    looked.current = key;
    setDraft(store.look(storedHTML(content, editor)));
    setState('idle');
  }, [editor, store, key, content]);

  useEffect(() => {
    if (!editor || !store) return;
    const saver = createAutosaver({
      store,
      onState: setState,
      ...(delay === undefined ? {} : { delay }),
      ...(saves ? { save: (html, json) => save.current!(html, json) } : {}),
      read: () =>
        editor.isDestroyed
          ? null
          : { html: storedHTML(content, editor), json: storedJSON(content, editor) },
    });
    const { changed, flush } = saver;
    flushNow.current = flush;
    editor.on('update', changed);
    window.addEventListener('pagehide', flush);
    window.addEventListener('online', flush);
    return () => {
      editor.off('update', changed);
      window.removeEventListener('pagehide', flush);
      window.removeEventListener('online', flush);
      saver.dispose();
    };
  }, [editor, store, content, delay, saves]);

  const clear = useCallback(() => {
    store?.clearAll();
    setDraft(null);
  }, [store]);
  return {
    state: key === undefined ? null : state,
    draft,
    retry: () => {
      setState('saving');
      flushNow.current();
    },
    restore: () => {
      if (!draft || !editor) return;
      clear();
      editor
        .chain()
        .setContent(draft.json ?? draft.html, { emitUpdate: true })
        .focus()
        .run();
    },
    discard: () => {
      setDraft(store?.discard() ?? null);
    },
    clear,
  };
}
