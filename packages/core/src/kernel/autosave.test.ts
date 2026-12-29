import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createAutosaver, type SaveState } from './autosave';
import { createDraftStore } from './drafts';

const memory = () => {
  const values = new Map<string, string>();
  return {
    get: (key: string) => values.get(key) ?? null,
    set: (key: string, value: string) => {
      values.set(key, value);
    },
  };
};
const doc = (html: string) => ({ html, json: { type: 'doc' as const, content: [] } });

describe('drafts', () => {
  it('keeps one per key and forgets it when asked', () => {
    const storage = memory();
    const store = createDraftStore(storage, 'post-1', () => 5);
    expect(store.read()).toBeNull();
    store.write(doc('<p>a</p>'));
    expect(store.read()).toMatchObject({ html: '<p>a</p>', at: 5 });
    expect(createDraftStore(storage, 'post-2').read()).toBeNull();
    store.clear();
    expect(store.read()).toBeNull();
  });

  it('ignores what is not a draft', () => {
    const storage = memory();
    const store = createDraftStore(storage, 'x');
    for (const bad of ['{', '"text"', '{"html":1}', '{"html":"a","at":1,"json":{"type":"p"}}']) {
      storage.set('lipikit-draft:x', bad);
      expect(store.read()).toBeNull();
    }
  });
});

describe('autosave', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  const setup = (save?: (html: string) => Promise<void>) => {
    let html = '';
    const store = createDraftStore(memory(), 'k');
    const states: SaveState[] = [];
    const saver = createAutosaver({
      store,
      delay: 100,
      read: () => doc(html),
      onState: (state) => states.push(state),
      ...(save ? { save } : {}),
    });
    const type = (next: string) => {
      html = next;
      saver.changed();
    };
    return { store, states, saver, type };
  };

  it('writes the draft once the author pauses', async () => {
    const { store, states, type } = setup();
    type('<p>a</p>');
    await vi.advanceTimersByTimeAsync(60);
    type('<p>ab</p>');
    await vi.advanceTimersByTimeAsync(60);
    expect(store.read()).toBeNull();
    await vi.advanceTimersByTimeAsync(60);
    expect(store.read()?.html).toBe('<p>ab</p>');
    expect(states.at(-1)).toBe('saved');
  });

  it('lets go of the draft once the server has the text', async () => {
    const save = vi.fn(async (_html: string) => {});
    const { store, states, type } = setup(save);
    type('<p>a</p>');
    await vi.advanceTimersByTimeAsync(100);
    expect(save).toHaveBeenCalledWith('<p>a</p>', expect.anything());
    expect(store.read()).toBeNull();
    expect(states.at(-1)).toBe('saved');
  });

  it('keeps the draft when saving fails', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { store, states, type } = setup(async () => {
      throw new Error('offline');
    });
    type('<p>a</p>');
    await vi.advanceTimersByTimeAsync(100);
    expect(store.read()?.html).toBe('<p>a</p>');
    expect(states.at(-1)).toBe('failed');
  });

  it('sends one text at a time, the newest last', async () => {
    let finish: () => void = () => {};
    const sent: string[] = [];
    const { store, type } = setup(
      (html) =>
        new Promise<void>((done) => {
          sent.push(html);
          finish = done;
        }),
    );
    type('<p>1</p>');
    await vi.advanceTimersByTimeAsync(100);
    type('<p>2</p>');
    await vi.advanceTimersByTimeAsync(100);
    expect(sent).toEqual(['<p>1</p>']);
    // What is not on the server yet is in the browser.
    expect(store.read()?.html).toBe('<p>2</p>');
    finish();
    await vi.advanceTimersByTimeAsync(0);
    expect(sent).toEqual(['<p>1</p>', '<p>2</p>']);
    finish();
    await vi.advanceTimersByTimeAsync(0);
    expect(store.read()).toBeNull();
  });

  it('saves what waits when it is stopped', () => {
    const { store, saver, type } = setup();
    type('<p>a</p>');
    saver.dispose();
    expect(store.read()?.html).toBe('<p>a</p>');
  });
});
