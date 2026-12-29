import type { Editor } from '@lipikit/core';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NodeSelection } from '@tiptap/pm/state';
import { createRef, type ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { CodeLanguage } from '../bubble/CodeLanguage';
import { MediaPanel } from '../bubble/MediaPanel';
import { TableButtons } from '../bubble/TableButtons';

import { useLipikit } from './context';
import { LipikitContent } from './LipikitContent';
import { LipikitEditor, type LipikitEditorProps } from './LipikitEditor';
import { LipikitRoot } from './LipikitRoot';
import type { LipikitHandle, LipikitRootProps } from './types';
import { useEditorVersion } from './use-editor-version';

afterEach(() => {
  cleanup();
  localStorage.clear();
});

const ready = (container: HTMLElement) =>
  waitFor(() => expect(container.querySelector('[data-part="content"]')).not.toBeNull());

const handle = () => {
  const ref = createRef<LipikitHandle>();
  const editor = () => ref.current!.editor as Editor;
  const html = () => ref.current!.getHTML();
  return { ref, editor, html, user: userEvent.setup() };
};

async function full(props: LipikitEditorProps) {
  const it = handle();
  const view = render(<LipikitEditor ref={it.ref} {...props} />);
  await ready(view.container);
  return { ...view, ...it };
}

/** Draws again after every change of the text, as the menus do. */
function Live({ children }: { children: () => ReactNode }) {
  const { editor } = useLipikit();
  useEditorVersion(editor);
  return children();
}

/** One part of the editor, without the menu that would hold it. */
async function part(draw: () => ReactNode, props: Omit<LipikitRootProps, 'children'>) {
  const it = handle();
  const view = render(
    <LipikitRoot ref={it.ref} {...props}>
      <LipikitContent />
      <div data-testid="part">
        <Live>{draw}</Live>
      </div>
    </LipikitRoot>,
  );
  await ready(view.container);
  const inPart = () => within(screen.getByTestId('part'));
  return { ...view, ...it, inPart };
}

const open = async (user: ReturnType<typeof userEvent.setup>, tool: string) => {
  await user.click(within(screen.getByRole('toolbar')).getByRole('button', { name: tool }));
};

describe('windows', () => {
  it('finds a character, puts it in, and lists it as recent afterwards', async () => {
    const { user, html } = await full({ defaultValue: '<p></p>', toolbar: 'characters emoji' });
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
    const { user } = await full({ toolbar: 'emoji' });
    await open(user, 'Emoji');
    const dialog = await screen.findByRole('dialog', { name: 'Emoji' });
    const kinds = await within(dialog).findByRole('group', { name: 'Kinds' });
    const [first, second] = within(kinds).getAllByRole('button');
    await user.click(second!);
    expect(second!.getAttribute('aria-pressed')).toBe('true');
    expect(first!.getAttribute('aria-pressed')).toBe('false');
    const list = within(dialog).getByRole('group', { name: second!.textContent! });
    const squares = within(list).getAllByRole('button');
    // One stop for Tab.
    expect(squares.filter((square) => square.tabIndex === 0)).toHaveLength(1);
    act(() => squares[0]!.focus());
    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(squares[1]);
    await user.keyboard('{Home}');
    expect(document.activeElement).toBe(squares[0]);
  });

  it('lists what is wrong for readers and goes to it', async () => {
    const { user, editor } = await full({
      defaultValue: '<h2>Start</h2><h4>Deep</h4>',
      toolbar: 'check',
    });
    await open(user, 'Accessibility check');
    const dialog = await screen.findByRole('dialog', { name: 'Accessibility check' });
    await user.click(within(dialog).getByRole('button', { name: /Heading level skipped/ }));
    await waitFor(() => expect(editor().state.selection.$from.parent.attrs.level).toBe(4));
  });

  it('inserts a picture from its address, and refuses one without a description', async () => {
    const { user, html } = await full({ toolbar: 'image', defaultValue: '<p></p>' });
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
});

describe('controls', () => {
  it('takes a colour typed in any format, and warns when it is hard to read', async () => {
    const { user, html, editor } = await full({ defaultValue: '<p>Hello</p>', toolbar: 'color' });
    act(() => {
      editor().commands.selectAll();
    });
    await user.click(screen.getByRole('button', { name: 'Text colours' }));
    await user.click(screen.getByRole('button', { name: 'More colours' }));
    const area = screen.getByRole('slider', { name: 'Saturation and brightness' });
    const before = Number(area.getAttribute('aria-valuenow'));
    fireEvent.keyDown(area, { key: 'ArrowLeft', shiftKey: true });
    expect(Number(area.getAttribute('aria-valuenow'))).toBe(before - 10);
    fireEvent.change(screen.getByRole('slider', { name: 'Hue' }), { target: { value: '120' } });
    await user.selectOptions(screen.getByRole('combobox', { name: 'Colour format' }), 'hsl');
    const value = screen.getByRole<HTMLInputElement>('textbox', { name: 'Colour value' });
    expect(value.value).toMatch(/^hsl\(120 /);
    await user.clear(value);
    await user.type(value, 'nonsense');
    expect(screen.getByRole('button', { name: 'Use this colour' }).hasAttribute('disabled')).toBe(
      true,
    );
    await user.clear(value);
    await user.type(value, '#101010');
    // Typing stays in the field.
    expect(document.activeElement).toBe(value);
    expect(screen.getByText(/hard to read/i).textContent).toContain('dark');
    await user.keyboard('{Enter}');
    await waitFor(() => expect(html()).toMatch(/color: (#101010|rgb\(16, 16, 16\))/));
  });

  it('draws a table of the size chosen with the arrows', async () => {
    const { user, editor, container } = await full({ toolbar: 'table' });
    await user.click(screen.getByRole('button', { name: 'Table size' }));
    const grid = screen.getByRole('group', { name: 'Rows and columns' });
    await waitFor(() => expect(document.activeElement?.getAttribute('aria-label')).toBe('1 by 1'));
    expect(grid.contains(document.activeElement)).toBe(true);
    await user.keyboard('{ArrowRight}{ArrowDown}{Enter}');
    await waitFor(() => expect(container.querySelectorAll('tr')).toHaveLength(2));
    expect(editor().isActive('table')).toBe(true);
  });

  it('types, steps and picks a font size', async () => {
    const { user, html, editor } = await full({
      defaultValue: '<p>Hello</p>',
      toolbar: 'fontSize',
    });
    act(() => {
      editor().commands.selectAll();
    });
    const input = screen.getByRole('textbox', { name: 'Font size in pixels' });
    await user.clear(input);
    await user.type(input, '24{Enter}');
    await waitFor(() => expect(html()).toContain('font-size: 24px'));
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    await waitFor(() => expect(html()).toContain('font-size: 25px'));
    await user.click(screen.getByRole('button', { name: 'Choose a font size' }));
    await user.click(screen.getByRole('menuitem', { name: /^Default/ }));
    await waitFor(() => expect(html()).toBe('<p>Hello</p>'));
  });

  it('searches the fonts and applies one', async () => {
    const { user, html, editor } = await full({
      defaultValue: '<p>Hello</p>',
      toolbar: 'fontFamily',
    });
    act(() => {
      editor().commands.selectAll();
    });
    await user.click(screen.getByRole('button', { name: /^Font/ }));
    const search = screen.getByRole('combobox', { name: 'Search fonts' });
    const all = screen.getAllByRole('option');
    await user.keyboard('{ArrowDown}');
    expect(search.getAttribute('aria-activedescendant')).toBe(all[1]!.id);
    await user.keyboard('{Enter}');
    await waitFor(() => expect(html()).toContain('font-family'));
  });
});

describe('controls of the selected block', () => {
  it('adds and removes rows and columns', async () => {
    const { user, editor, inPart } = await part(() => <TableButtons />, {
      defaultValue: '<table><tbody><tr><td><p>a</p></td></tr></tbody></table>',
    });
    act(() => {
      editor().commands.setTextSelection(4);
    });
    const press = (name: string) => user.click(inPart().getByRole('button', { name }));
    const count = (selector: string) => editor().view.dom.querySelectorAll(selector).length;
    await press('Add row below');
    expect(count('tr')).toBe(2);
    await press('Add column after');
    expect(count('tr:first-child > *')).toBe(2);
    await press('Header row');
    expect(count('th')).toBe(2);
    expect(inPart().getByRole('button', { name: 'Split cell' }).hasAttribute('disabled')).toBe(
      true,
    );
    await press('Delete column');
    await press('Delete row');
    expect(count('tr')).toBe(1);
    await press('Delete table');
    expect(count('table')).toBe(0);
  });

  it('sets the language of a code block', async () => {
    const { user, editor, html, inPart } = await part(() => <CodeLanguage />, {
      defaultValue: '<pre><code class="language-cobol">x</code></pre>',
    });
    act(() => {
      editor().commands.setTextSelection(1);
    });
    const select = inPart().getByRole<HTMLSelectElement>('combobox', { name: 'Code language' });
    // One it doesn't know stays listed.
    expect(select.value).toBe('cobol');
    await user.selectOptions(select, 'javascript');
    await waitFor(() => expect(html()).toContain('language-javascript'));
    await user.selectOptions(select, '');
    await waitFor(() => expect(html()).not.toContain('language-'));
  });

  it('changes the words, address and size of a picture', async () => {
    const pick = vi.fn(async () => ({ src: '/library.png', alt: 'From the library' }));
    const { user, editor, html, inPart } = await part(() => <MediaPanel />, {
      defaultValue:
        '<figure data-kind="mediaImage"><img src="/a.png" width="200" height="100" alt="A"></figure>',
      adapters: { media: { pick } },
    });
    act(() => {
      editor().view.dispatch(
        editor().state.tr.setSelection(NodeSelection.create(editor().state.doc, 0)),
      );
    });
    const field = (name: string) => inPart().getByRole('textbox', { name });
    await user.type(field('Alt text (description)'), 'BC');
    await user.type(field('Caption'), 'Note');
    await waitFor(() => expect(html()).toContain('<figcaption>Note</figcaption>'));
    expect(html()).toContain('alt="ABC"');

    // Locked: the other side follows.
    await user.clear(field('Width in pixels'));
    await user.type(field('Width in pixels'), '300');
    await waitFor(() => expect(html()).toContain('height="150"'));
    await user.click(inPart().getByRole('button', { name: 'Keep proportions' }));
    await user.clear(field('Height in pixels'));
    await user.type(field('Height in pixels'), '90');
    await waitFor(() => expect(html()).toContain('height="90"'));
    expect(html()).toContain('width="300"');
    await user.click(inPart().getByRole('button', { name: 'Original size' }));
    await waitFor(() => expect(html()).not.toContain('width='));

    // Emptied and left, the address comes back.
    await user.clear(field('Image link'));
    await user.tab();
    expect((field('Image link') as HTMLInputElement).value).toBe('/a.png');
    await user.click(inPart().getByRole('button', { name: 'Library' }));
    expect(pick).toHaveBeenCalledWith('image');
  });

  it('offers another try for a file that could not be added', async () => {
    const { user, editor, inPart } = await part(() => <MediaPanel />, {
      defaultValue: '<p></p>',
    });
    act(() => {
      editor()
        .chain()
        .insertContentAt(0, {
          type: 'audioFile',
          attrs: { src: 'blob:test/x', failed: 'Too large' },
        })
        .setNodeSelection(0)
        .run();
    });
    expect(inPart().getByText('Too large')).toBeTruthy();
    await user.click(inPart().getByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(inPart().queryByText('Too large')).toBeNull());
  });
});
