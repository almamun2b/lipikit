import { act, cleanup, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { memory, setup } from '../test-editor';

describe('autosave', () => {
  it('offers the unsaved text of last time and restores it', async () => {
    const storage = memory();
    storage.set(
      'lipikit-draft:post',
      JSON.stringify({
        html: '<p>lost words</p>',
        json: {
          type: 'doc',
          content: [{ type: 'paragraph', content: [{ type: 'text', text: 'lost words' }] }],
        },
        at: Date.now(),
      }),
    );
    const onChange = vi.fn();
    const { editor, user } = await setup({
      defaultValue: '<p>old</p>',
      adapters: { storage },
      autosave: { key: 'post' },
      onChange,
    });
    expect(screen.getByText(/unsaved draft/)).toBeDefined();
    await user.click(screen.getByRole('button', { name: 'Restore' }));
    expect(editor().getText()).toBe('lost words');
    expect(onChange).toHaveBeenLastCalledWith('<p>lost words</p>', expect.anything());
    expect(screen.queryByText(/unsaved draft/)).toBeNull();
  });

  it('writes a draft after typing, says so, and lets it go when asked', async () => {
    const storage = memory();
    const { editor, status, ref } = await setup({
      adapters: { storage },
      autosave: { key: 'post', delay: 10 },
    });
    act(() => {
      editor().commands.insertContent('words');
    });
    await waitFor(() => expect(status().textContent).toContain('Saved'));
    expect(storage.values.get('lipikit-draft:post')).toContain('<p>words</p>');
    act(() => {
      ref.current!.clearDraft();
    });
    expect(storage.values.get('lipikit-draft:post')).toBe('');
  });

  it('goes on saving while the author has not decided about the old draft, and keeps both', async () => {
    const storage = memory();
    const old = JSON.stringify({
      html: '<p>old draft</p>',
      json: {
        type: 'doc',
        content: [{ type: 'paragraph', content: [{ type: 'text', text: 'old draft' }] }],
      },
      at: 5,
    });
    storage.set('lipikit-draft:post', old);
    const save = vi.fn(() => Promise.reject(new Error('offline')));
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const props = {
      defaultValue: '<p>first</p>',
      adapters: { storage },
      autosave: { key: 'post', delay: 10, save },
    };
    const { editor, user } = await setup(props);
    act(() => {
      editor().commands.insertContentAt(6, ' new');
    });
    await waitFor(() => expect(save).toHaveBeenCalled());
    expect(storage.values.get('lipikit-draft:post')).toBe(old);
    cleanup();

    await setup(props);
    await user.click(screen.getByRole('button', { name: 'Discard' }));
    expect(screen.getByText(/unsaved draft/)).toBeDefined();
    await user.click(screen.getByRole('button', { name: 'Restore' }));
    expect(screen.queryByText(/unsaved draft/)).toBeNull();
    expect(document.querySelector('[data-part="content"]')!.textContent).toBe('old draft');
  });

  it('shows a draft in a language with a name of your own', async () => {
    const storage = memory();
    storage.set(
      'lipikit-draft:post',
      JSON.stringify({ html: '<p>x</p>', json: { type: 'doc', content: [] }, at: 5 }),
    );
    await setup({ locale: 'acme-english-uk', adapters: { storage }, autosave: { key: 'post' } });
    expect(screen.getByText(/unsaved draft/)).toBeDefined();
  });
  it('offers to try again when saving failed', async () => {
    const save = vi.fn().mockRejectedValueOnce(new Error('Offline')).mockResolvedValue(undefined);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { editor, status, user } = await setup({
      defaultValue: '<p>a</p>',
      autosave: { key: 'retry', delay: 5, save },
    });
    act(() => {
      editor().commands.insertContent('b');
    });
    const failed = await within(status()).findByRole('alert');
    expect(failed.textContent).toContain('Not saved');
    await user.click(within(failed).getByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(status().textContent).toContain('Saved'));
    expect(save).toHaveBeenCalledTimes(2);
  });
});
