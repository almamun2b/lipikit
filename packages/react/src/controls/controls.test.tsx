import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { part, setup } from '../test-editor';

import { ColorPanel } from './ColorPanel';

describe('controls', () => {
  it('takes a colour typed in any format, and warns when it is hard to read', async () => {
    const { user, html, editor } = await setup({ defaultValue: '<p>Hello</p>', toolbar: 'color' });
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
    expect(document.activeElement).toBe(value);
    expect(screen.getByText(/hard to read/i).textContent).toContain('dark');
    await user.keyboard('{Enter}');
    await waitFor(() => expect(html()).toMatch(/color: (#101010|rgb\(16, 16, 16\))/));
  });

  it('draws a table of the size chosen with the arrows', async () => {
    const { user, editor, container } = await setup({ toolbar: 'table' });
    await user.click(screen.getByRole('button', { name: 'Table size' }));
    const grid = screen.getByRole('group', { name: 'Rows and columns' });
    await waitFor(() => expect(document.activeElement?.getAttribute('aria-label')).toBe('1 by 1'));
    expect(grid.contains(document.activeElement)).toBe(true);
    await user.keyboard('{ArrowRight}{ArrowDown}{Enter}');
    await waitFor(() => expect(container.querySelectorAll('tr')).toHaveLength(2));
    expect(editor().isActive('table')).toBe(true);
  });

  it('types, steps and picks a font size', async () => {
    const { user, html, editor } = await setup({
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
    await user.click(screen.getByRole('menuitemradio', { name: /^Default/ }));
    await waitFor(() => expect(html()).toBe('<p>Hello</p>'));
  });

  it('searches the fonts and applies one', async () => {
    const { user, html, editor } = await setup({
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
  it('says in words that a colour can not be read', async () => {
    const { user } = await part(() => <ColorPanel use="ink" close={() => undefined} />, {
      defaultValue: '<p>x</p>',
    });
    await user.click(screen.getByRole('button', { name: 'More colours' }));
    const value = screen.getByRole('textbox', { name: 'Colour value' });
    await user.clear(value);
    await user.type(value, 'nope');
    expect(screen.getByRole('alert').textContent).toMatch(/not a colour.*#/);
  });
});
