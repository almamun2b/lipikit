import { act, cleanup, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { setup } from '../test-editor';

describe('the status line', () => {
  it('counts characters against a limit and warns near it', async () => {
    const { status, editor } = await setup({
      defaultValue: '<p>abc</p>',
      content: { limits: { characters: 10 } },
    });
    expect(status().textContent).toContain('3 of 10 characters');
    act(() => {
      editor().commands.insertContentAt(4, 'defghi');
    });
    expect(status().querySelector('[data-state="near"]')).not.toBeNull();
  });

  it('shows where the cursor is, and selects the block that is pressed', async () => {
    const { status, editor, user } = await setup({
      defaultValue: '<blockquote><p>abc</p></blockquote>',
    });
    act(() => {
      editor().commands.setTextSelection(3);
    });
    const path = within(status()).getByRole('group', { name: 'Position in the document' });
    expect(
      within(path)
        .getAllByRole('button')
        .map((button) => button.textContent),
    ).toEqual(['Quote', 'Text']);
    await user.click(within(path).getByRole('button', { name: 'Quote' }));
    expect(editor().state.selection.to - editor().state.selection.from).toBeGreaterThan(5);
  });

  it('takes items of your own, and can be hidden', async () => {
    const shown = await setup({
      statusBar: 'mine | words',
      statusItems: { mine: () => 'draft v2' },
    });
    expect(shown.status().textContent).toContain('draft v2');
    cleanup();
    const hidden = await setup({ statusBar: false });
    expect(hidden.status()).toBeNull();
  });
});
