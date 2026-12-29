import {
  createAutosaver,
  createDraftStore,
  storedHTML,
  storedJSON,
  type Adapters,
  type AutosaveOptions,
  type ContentConfig,
  type Draft,
  type Editor,
  type SaveState,
} from '@kolom-editor/core';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

export interface Autosave {
  /** `null` when autosave is not set up. */
  state: SaveState | null;
  /** An unsaved text from before, waiting for the author to say what to do with it. */
  draft: Draft | null;
  restore: () => void;
  discard: () => void;
  clear: () => void;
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
    () => (key === undefined ? null : createDraftStore(storage, key)),
    [storage, key],
  );
  const [state, setState] = useState<SaveState>('idle');
  const [draft, setDraft] = useState<Draft | null>(null);
  /** While the author has not decided about the old draft, nothing is written over it. */
  const held = useRef(false);

  // Looked for once for each document, against the text the editor starts with.
  const looked = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!editor || !store || looked.current === key) return;
    looked.current = key;
    const found = store.read();
    const fresh = found && found.html !== storedHTML(content, editor) ? found : null;
    held.current = Boolean(fresh);
    setDraft(fresh);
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
    const changed = () => {
      if (!held.current) saver.changed();
    };
    const leave = () => {
      saver.flush();
    };
    editor.on('update', changed);
    window.addEventListener('pagehide', leave);
    return () => {
      editor.off('update', changed);
      window.removeEventListener('pagehide', leave);
      saver.dispose();
    };
  }, [editor, store, content, delay, saves]);

  const decide = useCallback(() => {
    held.current = false;
    setDraft(null);
  }, []);
  return {
    state: key === undefined ? null : state,
    draft,
    restore: () => {
      if (!draft || !editor) return;
      decide();
      editor.chain().setContent(draft.json, { emitUpdate: true }).focus().run();
    },
    discard: () => {
      store?.clear();
      decide();
    },
    clear: () => {
      store?.clear();
      decide();
    },
  };
}
