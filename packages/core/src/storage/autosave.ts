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

const FIRST_WAIT = 2000;
const LONGEST_WAIT = 60_000;

interface Text {
  html: string;
  json: RichDoc;
}

export interface Autosaver {
  /** The text has changed. */
  changed: () => void;
  /** Saves what waits now, also what failed before, as when the page is being closed. */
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
  read: () => Text | null;
  store: DraftStore;
  onState?: (state: SaveState) => void;
}): Autosaver {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let dirty = false;
  /** One save at a time, so an older text can't arrive after a newer one. */
  let sending = false;
  let stopped = false;
  let wait = FIRST_WAIT;

  const run = () => {
    clearTimeout(timer);
    timer = undefined;
    if (!dirty) return;
    const text = read();
    if (!text) return;
    const kept = store.write(text);
    if (!save) {
      dirty = !kept;
      onState?.(kept ? 'saved' : 'failed');
      return;
    }
    if (sending) return;
    dirty = false;
    sending = true;
    let failed = false;
    // Inside the promise, so one that throws at once is caught as well.
    void Promise.resolve()
      .then(() => save(text.html, text.json))
      .then(() => {
        wait = FIRST_WAIT;
        if (dirty) return;
        store.clear();
        onState?.('saved');
      })
      .catch((error: unknown) => {
        console.warn('Lipikit: saving failed.', error);
        failed = true;
        onState?.('failed');
      })
      .finally(() => {
        sending = false;
        if (failed) {
          const newer = dirty;
          dirty = true;
          if (stopped || (newer && timer !== undefined)) return;
          timer = setTimeout(run, wait);
          wait = Math.min(wait * 2, LONGEST_WAIT);
        } else if (dirty && timer === undefined) run();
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
      stopped = true;
      run();
      clearTimeout(timer);
    },
  };
}
