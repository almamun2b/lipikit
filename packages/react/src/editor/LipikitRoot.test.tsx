import { replaceMatches } from '@lipikit/core';
import { act, fireEvent, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { setup } from '../test-editor';

describe('a text that may only be read', () => {
  it('can be searched and never changed, by button or by key', async () => {
    const { user, ref, container } = await setup({
      editable: false,
      defaultValue: '<p>one two</p>',
    });
    const content = container.querySelector<HTMLElement>('[data-part="content"]')!;
    content.focus();
    act(() => {
      ref.current!.editor!.commands.setTextSelection({ from: 1, to: 4 });
    });
    fireEvent.keyDown(content, { key: 'k', code: 'KeyK', ctrlKey: true });
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.keyDown(content, { key: 'f', code: 'KeyF', ctrlKey: true });
    const search = await screen.findByRole('search');
    await user.type(within(search).getAllByRole('textbox')[0]!, 'one');
    expect(within(search).queryByRole('button', { name: 'Replace' })).toBeNull();
    expect(replaceMatches(ref.current!.editor!, 'x', true)).toBe(0);
    expect(ref.current!.getHTML()).toBe('<p>one two</p>');
  });
});

describe('a shared text', () => {
  it('is never replaced from outside', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const shared = { name: 'together', shared: true };
    const { ref } = await setup({ plugins: [shared], toolbar: 'bold' });
    act(() => {
      ref.current!.editor!.commands.insertContent('theirs');
      ref.current!.setContent('');
    });
    expect(ref.current!.getHTML()).toBe('<p>theirs</p>');
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });
});
