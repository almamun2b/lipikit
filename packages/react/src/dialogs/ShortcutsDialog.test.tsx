import { screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { setup } from '../test-editor';

describe('adapters', () => {
  it('reach the editor, mentions included', async () => {
    const search = vi.fn(async () => [{ id: '1', label: 'Ada' }]);
    const { user } = await setup({
      toolbar: 'help',
      adapters: { mentions: { char: '#', search } },
    });
    await user.click(screen.getByRole('button', { name: 'Keyboard shortcuts' }));
    const list = screen.getByRole('dialog', { name: 'Keyboard shortcuts' });
    expect(within(list).getByText('Mention').closest('tr')!.textContent).toContain('#');
  });
});

describe('keyboard shortcuts', () => {
  it('lists the keys, your own changes included', async () => {
    const { user } = await setup({ toolbar: 'help', shortcuts: { bold: 'Mod+Shift+9' } });
    await user.click(screen.getByRole('button', { name: 'Keyboard shortcuts' }));
    const list = screen.getByRole('dialog', { name: 'Keyboard shortcuts' });
    const bold = within(list).getByText('Bold').closest('tr')!;
    expect(bold.textContent).toContain('9');
    expect(within(list).getByText('Insert a block')).toBeDefined();
  });
});
