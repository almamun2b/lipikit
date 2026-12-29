import type { RichDoc } from '../content';

import type { DraftStore } from './drafts';

export type SaveState = 'idle' | 'saving' | 'saved' | 'failed';

export interface AutosaveOptions {
  /** One per document, such as `post-42`. The draft is kept in the browser under it. */
  key: string;
  /** Also sends the text to your server. The draft is let go once this succeeds. */
  save?: (html: string, json: RichDoc) => Promise<void>;
  /** Quiet time after typing before saving, in milliseconds. Default 1000. */
  delay?: number;
}

interface Text {
  html: string;
  json: RichDoc;
}

export interface Autosaver {
  /** The text has changed. */
  changed: () => void;
  /** Saves what waits now, as when the page is being closed. */
  flush: () => void;
  /** Saves what waits and stops. */
  dispose: () => void;
}

export function createAutosaver({
  read,
  store,
  save,
  delay = 1000,
  onState,
}: Omit<AutosaveOptions, 'key'> & {
  /** The text now, or null when there is no editor any more. */
  read: () => Text | null;
  store: DraftStore;
  onState?: (state: SaveState) => void;
}): Autosaver {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let dirty = false;
  /** One save at a time, so an older text can't arrive after a newer one. */
  let sending = false;

  const run = () => {
    clearTimeout(timer);
    timer = undefined;
    if (!dirty) return;
    const text = read();
    if (!text) return;
    store.write(text);
    if (!save) {
      dirty = false;
      onState?.('saved');
      return;
    }
    if (sending) return;
    dirty = false;
    sending = true;
    void save(text.html, text.json)
      .then(() => {
        if (dirty) return;
        store.clear();
        onState?.('saved');
      })
      .catch((error: unknown) => {
        // The draft stays, and the next change tries again.
        console.warn('Lipikit: saving failed.', error);
        onState?.('failed');
      })
      .finally(() => {
        sending = false;
        if (dirty && timer === undefined) run();
      });
  };

  return {
    changed: () => {
      dirty = true;
      onState?.('saving');
      clearTimeout(timer);
      timer = setTimeout(run, delay);
    },
    flush: run,
    dispose: () => {
      run();
      clearTimeout(timer);
    },
  };
}
