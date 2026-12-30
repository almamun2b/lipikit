import type { RichDoc } from '../content';

import type { Adapters } from '../kernel/types';

export interface Draft {
  html: string;
  /** Missing when the browser had no room for both. */
  json?: RichDoc;
  /** When it was written, in milliseconds. */
  at: number;
}

export interface DraftStore {
  read: () => Draft | null;
  /** Whether it was kept: the storage can be full or blocked. */
  write: (draft: Omit<Draft, 'at'>) => boolean;
  clear: () => void;
}

const fallback: NonNullable<Adapters['storage']> = {
  get: (key) => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set: (key, value) => {
    if (value) localStorage.setItem(key, value);
    else localStorage.removeItem(key);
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
  const kept = (value: string) => {
    try {
      set(name, value);
      return true;
    } catch {
      return false;
    }
  };
  return {
    read: () => {
      try {
        const draft = JSON.parse(get(name) ?? 'null') as Partial<Draft> | null;
        return draft &&
          typeof draft.html === 'string' &&
          typeof draft.at === 'number' &&
          (draft.json === undefined || draft.json.type === 'doc')
          ? (draft as Draft)
          : null;
      } catch {
        return null;
      }
    },
    write: (draft) => {
      const at = now();
      return (
        kept(JSON.stringify({ ...draft, at })) || kept(JSON.stringify({ html: draft.html, at }))
      );
    },
    clear: () => {
      kept('');
    },
  };
}
