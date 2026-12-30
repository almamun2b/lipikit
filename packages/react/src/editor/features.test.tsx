import { replaceMatches, type Editor } from '@lipikit/core';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { LipikitEditor, type LipikitEditorProps } from './LipikitEditor';
import type { LipikitHandle } from './types';

afterEach(cleanup);

const memory = () => {
  const values = new Map<string, string>();
  return {
    values,
    get: (key: string) => values.get(key) ?? null,
    set: (key: string, value: string) => {
      values.set(key, value);
    },
  };
};

async function setup(props: LipikitEditorProps = {}) {
  const ref = createRef<LipikitHandle>();
  const view = render(<LipikitEditor ref={ref} {...props} />);
  await waitFor(() => expect(view.container.querySelector('[data-part="content"]')).not.toBeNull());
  const editor = () => ref.current!.editor as Editor;
  const status = () => view.container.querySelector<HTMLElement>('[data-part="status-bar"]')!;
  return { ...view, ref, editor, status, user: userEvent.setup() };
}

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
});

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
      within(screen.getByRole('menu', { name: 'Format' })).getByRole('menuitem', { name: /^Bold/ }),
    );
    await waitFor(() => expect(editor().getHTML()).toBe('<p><strong>abc</strong></p>'));
  });
});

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
