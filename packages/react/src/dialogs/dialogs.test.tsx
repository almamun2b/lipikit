import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import type userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { setup } from '../test-editor';

const open = async (user: ReturnType<typeof userEvent.setup>, tool: string) => {
  await user.click(within(screen.getByRole('toolbar')).getByRole('button', { name: tool }));
};

describe('windows', () => {
  it('finds a character, puts it in, and lists it as recent afterwards', async () => {
    const { user, html } = await setup({ defaultValue: '<p></p>', toolbar: 'characters emoji' });
    await open(user, 'Special character');
    const dialog = await screen.findByRole('dialog', { name: 'Special character' });
    await within(dialog).findByRole('group', { name: 'Kinds' });
    expect(within(dialog).queryByRole('button', { name: 'Recent' })).toBeNull();
    await user.type(within(dialog).getByRole('textbox', { name: 'Search characters' }), 'taka');
    expect(within(dialog).getByRole('status').textContent).toMatch(/found/);
    await user.keyboard('{Enter}');
    await waitFor(() => expect(html()).toContain('৳'));

    await open(user, 'Special character');
    const again = await screen.findByRole('dialog', { name: 'Special character' });
    const recent = await within(again).findByRole('button', { name: 'Recent' });
    expect(recent.getAttribute('aria-pressed')).toBe('true');
    const list = within(again).getByRole('group', { name: 'Recent' });
    expect(
      within(list)
        .getAllByRole('button')
        .map((b) => b.textContent),
    ).toEqual(['৳']);
  });

  it('shows one kind at a time and walks it with the arrows', async () => {
    const { user } = await setup({ toolbar: 'emoji' });
    await open(user, 'Emoji');
    const dialog = await screen.findByRole('dialog', { name: 'Emoji' });
    const kinds = await within(dialog).findByRole('group', { name: 'Kinds' });
    const [first, second] = within(kinds).getAllByRole('button');
    await user.click(second!);
    expect(second!.getAttribute('aria-pressed')).toBe('true');
    expect(first!.getAttribute('aria-pressed')).toBe('false');
    const list = within(dialog).getByRole('group', { name: second!.textContent! });
    const squares = within(list).getAllByRole('button');
    expect(squares.filter((square) => square.tabIndex === 0)).toHaveLength(1);
    act(() => squares[0]!.focus());
    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(squares[1]);
    await user.keyboard('{Home}');
    expect(document.activeElement).toBe(squares[0]);
  });

  it('lists what is wrong for readers and goes to it', async () => {
    const { user, editor } = await setup({
      defaultValue: '<h2>Start</h2><h4>Deep</h4>',
      toolbar: 'check',
    });
    await open(user, 'Accessibility check');
    const dialog = await screen.findByRole('dialog', { name: 'Accessibility check' });
    await user.click(within(dialog).getByRole('button', { name: /Heading level skipped/ }));
    await waitFor(() => expect(editor().state.selection.$from.parent.attrs.level).toBe(4));
  });

  it('writes where it was opened, also when the text before it grows meanwhile', async () => {
    const { user, editor, html } = await setup({
      defaultValue: '<p>First</p><p>our site</p>',
      toolbar: 'link source check',
    });
    const someoneElse = () => {
      act(() => {
        editor().commands.insertContentAt(1, 'The very ');
      });
    };
    act(() => {
      editor().commands.setTextSelection({ from: 12, to: 16 });
    });
    await open(user, 'Link');
    const link = await screen.findByRole('dialog', { name: 'Add a link' });
    someoneElse();
    await user.type(
      within(link).getByRole('textbox', { name: 'Address' }),
      'https://example.com{Enter}',
    );
    await waitFor(() =>
      expect(html()).toBe('<p>The very First</p><p>our <a href="https://example.com">site</a></p>'),
    );

    await open(user, 'Source code');
    const source = await screen.findByRole('dialog', { name: 'Source code' });
    someoneElse();
    const code = within(source).getByRole<HTMLTextAreaElement>('textbox', { name: 'HTML' });
    fireEvent.change(code, { target: { value: code.value.replace('our', 'my') } });
    await user.click(within(source).getByRole('button', { name: 'Apply' }));
    await waitFor(() =>
      expect(html()).toBe(
        '<p>The very The very First</p><p>my <a href="https://example.com">site</a></p>',
      ),
    );
  });

  it('inserts a picture from its address, and refuses one without a description', async () => {
    const { user, html } = await setup({ toolbar: 'image', defaultValue: '<p></p>' });
    await user.click(screen.getByRole('button', { name: 'More ways to add an image' }));
    await user.click(screen.getByRole('menuitem', { name: 'Insert from URL' }));
    const dialog = await screen.findByRole('dialog', { name: 'Image from URL' });
    const insert = within(dialog).getByRole('button', { name: 'Insert' });
    const [address, alt] = within(dialog).getAllByRole('textbox');
    await user.type(address!, 'javascript:alert(1)');
    expect(insert.hasAttribute('disabled')).toBe(true);
    await user.type(alt!, 'A dot');
    await user.click(insert);
    expect(within(dialog).getByRole('alert')).toBeTruthy();
    await user.clear(address!);
    await user.type(address!, 'https://example.com/dot.png{Enter}');
    await waitFor(() => expect(html()).toContain('src="https://example.com/dot.png"'));
  });
  it('previews the text as it is stored', async () => {
    const seen: string[] = [];
    const preview = (html: string) => {
      seen.push(html);
      return Promise.resolve(html);
    };
    const { user } = await setup({ toolbar: 'preview', adapters: { preview } });
    await user.click(screen.getByRole('button', { name: 'Preview' }));
    await waitFor(() => expect(seen).toEqual(['']));
  });
});
