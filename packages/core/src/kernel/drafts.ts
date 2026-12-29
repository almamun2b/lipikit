import type { RichDoc } from '../content';

import type { Adapters } from './types';

export interface Draft {
  html: string;
  json: RichDoc;
  /** When it was written, in milliseconds. */
  at: number;
}

export interface DraftStore {
  read: () => Draft | null;
  write: (draft: Omit<Draft, 'at'>) => void;
  clear: () => void;
}

/** Where `localStorage` is not allowed (private windows, sandboxes) drafts are not kept. */
const fallback: NonNullable<Adapters['storage']> = {
  get: (key) => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set: (key, value) => {
    try {
      if (value) localStorage.setItem(key, value);
      else localStorage.removeItem(key);
    } catch {
      // Full or blocked: the text is still in the editor.
    }
  },
};

/** The unsaved text of one document, kept in the author's browser under your key. */
export function createDraftStore(
  storage: Adapters['storage'],
  key: string,
  now: () => number = Date.now,
): DraftStore {
  const { get, set } = storage ?? fallback;
  const name = `lipikit-draft:${key}`;
  return {
    read: () => {
      try {
        const draft = JSON.parse(get(name) ?? 'null') as Partial<Draft> | null;
        return draft &&
          typeof draft.html === 'string' &&
          typeof draft.at === 'number' &&
          draft.json?.type === 'doc'
          ? (draft as Draft)
          : null;
      } catch {
        return null;
      }
    },
    write: (draft) => {
      set(name, JSON.stringify({ ...draft, at: now() }));
    },
    clear: () => {
      set(name, '');
    },
  };
}
