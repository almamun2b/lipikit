import { definePlugin, type Editor } from '@lipikit/core';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { LipikitEditor, type LipikitEditorProps } from './LipikitEditor';
import type { LipikitHandle } from './types';

afterEach(cleanup);

const ready = (container: HTMLElement) =>
  waitFor(() => expect(container.querySelector('[data-part="content"]')).not.toBeNull());
const textbox = () => screen.getByRole('textbox', { name: 'Text editor' });

async function setup(props: LipikitEditorProps = {}) {
  const ref = createRef<LipikitHandle>();
  const view = render(<LipikitEditor ref={ref} {...props} />);
  await ready(view.container);
  const editor = () => ref.current!.editor as Editor;
  const toolbar = () => screen.getByRole('toolbar');
  const select = (from: number, to: number) => {
    act(() => {
      editor().commands.setTextSelection({ from, to });
    });
  };
  return { ...view, ref, editor, toolbar, select, user: userEvent.setup() };
}

const button = (root: HTMLElement, name: string | RegExp) =>
  within(root).getByRole('button', { name });

describe('<LipikitEditor>', () => {
  it('shows the text, a labelled field, the toolbar and the word count', async () => {
    const { toolbar, container } = await setup({
      defaultValue: '<p>Hello there</p>',
      label: 'Body',
    });
    expect(screen.getByRole('textbox', { name: 'Body' }).textContent).toContain('Hello there');
    expect(toolbar().getAttribute('aria-label')).toBe('Body: formatting');
    expect(container.querySelector('[data-part="status-bar"]')?.textContent).toContain('2 words');
  });

  it('formats from the toolbar, says so on the button and calls onChange with HTML', async () => {
    const onChange = vi.fn();
    const { toolbar, select, user } = await setup({ defaultValue: '<p>Hello</p>', onChange });
    select(1, 6);
    const bold = button(toolbar(), 'Bold');
    expect(bold.getAttribute('aria-pressed')).toBe('false');
    await user.click(bold);
    expect(onChange).toHaveBeenLastCalledWith('<p><strong>Hello</strong></p>', expect.anything());
    expect(button(toolbar(), 'Bold').getAttribute('aria-pressed')).toBe('true');
  });

  it('shows a new value from outside without calling onChange', async () => {
    const onChange = vi.fn();
    const { rerender, ref, editor } = await setup({ value: '<p>one</p>', onChange });
    rerender(<LipikitEditor ref={ref} value="<p>two</p>" onChange={onChange} />);
    await waitFor(() => expect(editor().getText()).toBe('two'));
    expect(onChange).not.toHaveBeenCalled();
    expect(ref.current!.getHTML()).toBe('<p>two</p>');
  });

  it('keeps the cursor when its own change comes back as value', async () => {
    let value = '<p>ab</p>';
    const ref = createRef<LipikitHandle>();
    const onChange = (next: string) => {
      value = next;
    };
    const view = render(<LipikitEditor ref={ref} value={value} onChange={onChange} />);
    await ready(view.container);
    act(() => {
      ref.current!.editor!.chain().setTextSelection(2).insertContent('X').run();
    });
    view.rerender(<LipikitEditor ref={ref} value={value} onChange={onChange} />);
    expect(ref.current!.editor!.state.selection.from).toBe(3);
  });

  it('sends the HTML with a surrounding form', async () => {
    const { container } = await setup({ name: 'body', defaultValue: '<p>x</p>' });
    await waitFor(() =>
      expect(container.querySelector<HTMLInputElement>('input[name="body"]')?.value).toBe(
        '<p>x</p>',
      ),
    );
  });

  it('takes a toolbar by name, and classes, icons, tokens and theme of your own', async () => {
    const { toolbar, container } = await setup({
      toolbar: 'italic | bold',
      classNames: { toolbar: 'mine', button: 'btn' },
      icons: { bold: <b data-testid="my-bold">B</b> },
      theme: { mode: 'dark', tokens: { 'color-accent': '#e11d48' } },
    });
    const names = within(toolbar())
      .getAllByRole('button')
      .map((item) => item.getAttribute('aria-label'));
    expect(names).toEqual(['Italic', 'Bold']);
    expect(toolbar().className).toContain('mine');
    expect(button(toolbar(), 'Bold').className).toContain('btn');
    expect(screen.getByTestId('my-bold')).toBeDefined();
    const root = container.querySelector<HTMLElement>('[data-lipikit]')!;
    expect(root.dataset.theme).toBe('dark');
    expect(root.style.getPropertyValue('--lipikit-color-accent')).toBe('#e11d48');
  });

  it('adds no class of its own when unstyled', async () => {
    const { toolbar, container } = await setup({
      unstyled: true,
      className: 'my-editor',
      classNames: { toolbar: 'mine' },
    });
    expect(toolbar().className).toBe('mine');
    expect(container.querySelector('[data-lipikit]')!.className).toBe('my-editor');
    expect(toolbar().querySelector('[data-part="button"]')).not.toBeNull();
  });

  it('draws its buttons and windows with your own components', async () => {
    const { toolbar, user } = await setup({
      toolbar: 'bold link',
      components: {
        Button: ({ label, onClick }) => (
          <button type="button" aria-label={label} data-mine="button" onClick={onClick} />
        ),
        Dialog: ({ title, children }) => (
          <section role="dialog" aria-label={title} data-mine="dialog">
            {children}
          </section>
        ),
      },
    });
    expect(button(toolbar(), 'Bold').dataset.mine).toBe('button');
    await user.click(button(toolbar(), 'Link'));
    expect(screen.getByRole('dialog', { name: /link/i }).dataset.mine).toBe('dialog');
  });

  it('runs a tool of your own from the toolbar', async () => {
    const stamp = definePlugin({
      name: 'stamp',
      tools: [
        {
          id: 'stamp',
          label: 'Add a stamp',
          icon: 'check',
          run: ({ editor }) => {
            editor.commands.insertContent('APPROVED');
          },
        },
      ],
    });
    const { toolbar, editor, user } = await setup({ plugins: [stamp], toolbar: 'stamp' });
    await user.click(button(toolbar(), 'Add a stamp'));
    expect(editor().getText()).toContain('APPROVED');
  });

  it('speaks Bengali, and takes your own words', async () => {
    const { toolbar } = await setup({ locale: 'bn', messages: { bn: { 'tool.bold': 'গাঢ়' } } });
    expect(button(toolbar(), 'গাঢ়')).toBeDefined();
  });

  it('moves along the toolbar with the arrow keys, as one tab stop', async () => {
    const { toolbar } = await setup({ toolbar: 'bold italic' });
    const bold = button(toolbar(), 'Bold');
    const italic = button(toolbar(), 'Italic');
    expect([bold.tabIndex, italic.tabIndex]).toEqual([0, -1]);
    bold.focus();
    fireEvent.keyDown(bold, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(italic);
    expect([bold.tabIndex, italic.tabIndex]).toEqual([-1, 0]);
  });

  it('adds a link in its window, and refuses an unsafe address', async () => {
    const { toolbar, select, user, ref } = await setup({ defaultValue: '<p>site</p>' });
    select(1, 5);
    await user.click(button(toolbar(), 'Link'));
    const dialog = await screen.findByRole('dialog', { name: 'Add a link' });
    const address = within(dialog).getByRole('textbox', { name: 'Address' });
    await user.type(address, 'javascript:alert(1){Enter}');
    expect(within(dialog).getByRole('alert')).toBeDefined();
    await user.clear(address);
    await user.type(address, 'example.com{Enter}');
    await waitFor(() => expect(ref.current!.getHTML()).toContain('href="https://example.com"'));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('opens the link window with Ctrl+K', async () => {
    await setup();
    fireEvent.keyDown(textbox(), { key: 'k', code: 'KeyK', ctrlKey: true });
    expect(await screen.findByRole('dialog', { name: 'Add a link' })).toBeDefined();
  });

  it('finds and replaces in one step that undo takes back', async () => {
    const { user, editor } = await setup({ defaultValue: '<p>cat and cat</p>' });
    fireEvent.keyDown(textbox(), { key: 'f', code: 'KeyF', ctrlKey: true });
    const panel = await screen.findByRole('search');
    await user.type(within(panel).getByRole('textbox', { name: 'Find' }), 'cat');
    expect(within(panel).getByRole('status').textContent).toBe('1 of 2');
    await user.type(within(panel).getByRole('textbox', { name: 'Replace with' }), 'dog');
    await user.click(button(panel, 'All'));
    expect(editor().getText()).toBe('dog and dog');
    act(() => {
      editor().commands.undo();
    });
    expect(editor().getText()).toBe('cat and cat');
    await user.click(button(panel, 'Close find'));
    expect(screen.queryByRole('search')).toBeNull();
  });

  it('turns full screen on and off', async () => {
    const { toolbar, user, container } = await setup({ label: 'Body' });
    await user.click(button(toolbar(), 'Full screen'));
    expect(screen.getByRole('dialog', { name: 'Body: full screen' })).toBeDefined();
    fireEvent.keyDown(screen.getByRole('textbox', { name: 'Body' }), { key: 'Escape' });
    expect(container.querySelector('[data-fullscreen]')).toBeNull();
  });

  it('shows no toolbar and takes no typing when it only shows a text', async () => {
    const { editor } = await setup({ editable: false, defaultValue: '<p>read me</p>' });
    expect(screen.queryByRole('toolbar')).toBeNull();
    expect(editor().isEditable).toBe(false);
    expect(textbox().getAttribute('aria-readonly')).toBe('true');
  });

  it('asks your preview for the page, and offers no preview without it', async () => {
    const preview = vi.fn(async (html: string) => `<h2>Shown</h2>${html}`);
    const { toolbar, user } = await setup({ adapters: { preview }, defaultValue: '<p>body</p>' });
    await user.click(button(toolbar(), 'Preview'));
    expect(await screen.findByRole('heading', { name: 'Shown' })).toBeDefined();
    expect(preview).toHaveBeenCalledWith('<p>body</p>');
    cleanup();
    const plain = await setup();
    expect(within(plain.toolbar()).queryByRole('button', { name: 'Preview' })).toBeNull();
  });

  it('shows the source and takes changes to it', async () => {
    const { user, editor } = await setup({ toolbar: 'source', defaultValue: '<p>old</p>' });
    await user.click(button(screen.getByRole('toolbar'), /source/i));
    const source = await screen.findByRole('textbox', { name: 'HTML' });
    fireEvent.change(source, { target: { value: '<p>new</p>' } });
    await user.click(screen.getByRole('button', { name: 'Apply' }));
    await waitFor(() => expect(editor().getText()).toBe('new'));
  });

  it('keeps a tool that is not in the bar in the + menu, and runs it from there', async () => {
    const { user, editor, select } = await setup({
      toolbar: 'bold',
      moreMenu: 'italic',
      defaultValue: '<p>word</p>',
    });
    select(1, 5);
    await user.click(screen.getByRole('button', { name: 'Insert and more tools' }));
    await user.click(await screen.findByRole('menuitemcheckbox', { name: /Italic/ }));
    await waitFor(() => expect(editor().getHTML()).toContain('<em>word</em>'));
  });

  it('picks a highlight colour from its panel', async () => {
    const { user, editor, select } = await setup({
      toolbar: 'highlight',
      defaultValue: '<p>word</p>',
    });
    select(1, 5);
    const bar = screen.getByRole('toolbar');
    await user.click(within(bar).getByRole('button', { name: 'Highlight colours' }));
    await user.click(await screen.findByRole('button', { name: 'Yellow' }));
    await waitFor(() => expect(editor().getHTML()).toContain('<mark'));
  });
  it('takes null for no text, at first and later', async () => {
    const { rerender, ref, editor } = await setup({ value: null });
    expect(editor().isEmpty).toBe(true);
    rerender(<LipikitEditor ref={ref} value="<p>two</p>" />);
    await waitFor(() => expect(editor().getText()).toBe('two'));
    rerender(<LipikitEditor ref={ref} value={null} />);
    await waitFor(() => expect(editor().isEmpty).toBe(true));
  });
});
