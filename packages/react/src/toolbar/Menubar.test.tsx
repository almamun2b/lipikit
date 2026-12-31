import { act, cleanup, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { setup } from '../test-editor';

describe('the menubar', () => {
  const bar = () => screen.getByRole('menubar');
  const names = () =>
    within(bar())
      .getAllByRole('menuitem')
      .map((item) => item.textContent);

  it('is off by default, and takes menus of your own', async () => {
    await setup();
    expect(screen.queryByRole('menubar')).toBeNull();
    cleanup();
    await setup({ menubar: [{ id: 'mine', label: 'Mine', items: 'bold | italic nothing' }] });
    expect(names()).toEqual(['Mine']);
  });

  it('runs a tool from a menu', async () => {
    const { editor, user } = await setup({ menubar: true, defaultValue: '<p>abc</p>' });
    expect(names()).toEqual(['Edit', 'View', 'Insert', 'Format', 'Table', 'Help']);
    act(() => {
      editor().commands.selectAll();
    });
    await user.click(within(bar()).getByRole('menuitem', { name: 'Format' }));
    await user.click(
      within(screen.getByRole('menu', { name: 'Format' })).getByRole('menuitemcheckbox', {
        name: /^Bold/,
      }),
    );
    await waitFor(() => expect(editor().getHTML()).toBe('<p><strong>abc</strong></p>'));
  });
});
