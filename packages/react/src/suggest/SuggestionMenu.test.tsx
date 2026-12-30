import { act, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { setup } from '../test-editor';

const typeSlash = async (words: string) => {
  const it = await setup({ defaultValue: '<p></p>' });
  act(() => {
    it.editor().commands.focus();
    it.editor().commands.insertContent(words);
  });
  return it;
};
const press = (dom: HTMLElement, key: string) => {
  act(() => {
    dom.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
  });
};

describe('the lists that open while typing', () => {
  it('tell the text field which row is meant, and tidy up after themselves', async () => {
    const { editor } = await typeSlash('/');
    const list = await screen.findByRole('listbox');
    const { dom } = editor().view;
    expect(dom.getAttribute('aria-controls')).toBe(list.id);
    const meant = () => document.getElementById(dom.getAttribute('aria-activedescendant')!);
    const first = meant();
    expect(first?.getAttribute('aria-selected')).toBe('true');
    press(dom, 'ArrowDown');
    expect(meant()).not.toBe(first);
    expect(meant()?.getAttribute('aria-selected')).toBe('true');
    press(dom, 'Escape');
    await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull());
    expect(dom.hasAttribute('aria-activedescendant')).toBe(false);
    expect(dom.hasAttribute('aria-controls')).toBe(false);
  });

  it('take a row with Tab as with Enter', async () => {
    const { editor, html } = await typeSlash('/quote');
    await screen.findByRole('listbox');
    press(editor().view.dom, 'Tab');
    await waitFor(() => expect(html()).toContain('<blockquote>'));
    expect(html()).not.toContain('/quote');
  });
});
