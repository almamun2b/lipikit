import type { Editor } from '@lipikit/core';
import { act, cleanup, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { memory, setup } from '../test-editor';

describe('the warning before leaving', () => {
  const asks = () => {
    const event = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(event);
    return event.defaultPrevented;
  };
  const type = (editor: Editor, words: string) => {
    act(() => {
      editor.commands.insertContent(words);
    });
  };

  it('asks while a change is not saved, and never without the option', async () => {
    const { editor, ref } = await setup({ warnOnLeave: true, defaultValue: '<p>a</p>' });
    expect(asks()).toBe(false);
    type(editor(), 'b');
    expect(asks()).toBe(true);
    act(() => {
      ref.current!.markSaved();
    });
    expect(asks()).toBe(false);
    type(editor(), 'c');
    act(() => {
      ref.current!.setContent('<p>other</p>');
    });
    expect(asks()).toBe(false);
    cleanup();
    const plain = await setup();
    type(plain.editor(), 'b');
    expect(asks()).toBe(false);
  });

  it('is content once your server has the text', async () => {
    const save = vi.fn(() => Promise.resolve());
    const { editor } = await setup({
      warnOnLeave: true,
      adapters: { storage: memory() },
      autosave: { key: 'post', delay: 10, save },
    });
    type(editor(), 'words');
    expect(asks()).toBe(true);
    await waitFor(() => expect(save).toHaveBeenCalled());
    await waitFor(() => expect(asks()).toBe(false));
  });
});
