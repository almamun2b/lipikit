import { act, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { defineLipikitEditor, type LipikitEditorElement } from './element';

defineLipikitEditor();

afterEach(() => {
  act(() => {
    document.body.textContent = '';
  });
});

/** Puts the markup on the page and waits for the editor inside it. */
async function place(markup: string, before?: (element: LipikitEditorElement) => void) {
  const holder = document.createElement('div');
  holder.innerHTML = markup;
  const element = holder.querySelector('lipikit-editor')!;
  before?.(element);
  const ready = vi.fn();
  element.addEventListener('lipikit-ready', ready);
  act(() => {
    document.body.append(holder);
  });
  await waitFor(() => expect(ready).toHaveBeenCalled());
  return { element, holder };
}

const textOf = (element: Element) => element.querySelector('.ProseMirror')?.textContent;

describe('<lipikit-editor>', () => {
  it('starts with its own content and follows its attributes', async () => {
    const { element } = await place(
      '<lipikit-editor label="Body" toolbar="bold italic"><p>Hello</p></lipikit-editor>',
    );
    expect(element.value).toBe('<p>Hello</p>');
    expect(element.querySelector('[role="textbox"]')?.getAttribute('aria-label')).toBe('Body');
    const names = () =>
      [...element.querySelectorAll('[role="toolbar"] button')].map((b) =>
        b.getAttribute('aria-label'),
      );
    await waitFor(() => expect(names()).toContain('Italic'));
    act(() => element.setAttribute('toolbar', 'false'));
    await waitFor(() => expect(element.querySelector('[role="toolbar"]')).toBeNull());
    act(() => element.setAttribute('readonly', ''));
    await waitFor(() =>
      expect(element.querySelector('.ProseMirror')?.getAttribute('contenteditable')).toBe('false'),
    );
    expect(element.value).toBe('<p>Hello</p>');
  });

  it('has a value to read and write, and says input for changes by hand only', async () => {
    const { element, holder } = await place('<lipikit-editor></lipikit-editor>');
    const input = vi.fn();
    holder.addEventListener('input', input);
    expect(element.value).toBe('');
    act(() => {
      element.value = '<p>Set</p>';
    });
    await waitFor(() => expect(textOf(element)).toBe('Set'));
    expect(input).not.toHaveBeenCalled();
    act(() => {
      element.editor!.commands.insertContent(' more');
    });
    await waitFor(() => expect(input).toHaveBeenCalled());
    expect(element.value).toContain('more');
  });

  it('keeps the events of its own fields to itself', async () => {
    const { element, holder } = await place('<lipikit-editor></lipikit-editor>');
    const heard = vi.fn();
    holder.addEventListener('input', heard);
    holder.addEventListener('change', heard);
    const field = document.createElement('input');
    element.querySelector('.lipikit-root')!.append(field);
    field.dispatchEvent(new Event('input', { bubbles: true }));
    field.dispatchEvent(new Event('change', { bubbles: true }));
    expect(heard).not.toHaveBeenCalled();
  });

  it('keeps them from a listener added before the element was defined', async () => {
    // As a framework does when the script of the element comes later, such as from a CDN.
    const input = vi.fn();
    const native = document.createElement('x-late');
    native.addEventListener('input', input);
    document.body.append(native);
    class Late extends customElements.get('lipikit-editor')! {}
    act(() => customElements.define('x-late', Late));
    await waitFor(() => expect(native.querySelector('.ProseMirror')).not.toBeNull());
    native
      .querySelector('.ProseMirror')!
      .dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    expect(input).not.toHaveBeenCalled();
  });

  it('takes options set before it was on the page', async () => {
    const onChange = vi.fn();
    const { element } = await place('<lipikit-editor></lipikit-editor>', (it) => {
      it.options = { placeholder: 'Say it', onChange };
      it.value = '<p>Early</p>';
    });
    await waitFor(() => expect(textOf(element)).toBe('Early'));
    act(() => {
      element.editor!.commands.insertContent('!');
    });
    await waitFor(() => expect(onChange).toHaveBeenCalled());
  });

  it('keeps its text when it is moved, and reads it after it is gone', async () => {
    const { element } = await place('<lipikit-editor><p>Stay</p></lipikit-editor>');
    const other = document.body.appendChild(document.createElement('section'));
    const editor = element.editor;
    await act(async () => {
      other.append(element);
      await Promise.resolve();
    });
    expect(element.editor).toBe(editor);
    await act(async () => {
      element.remove();
      await Promise.resolve();
    });
    expect(element.value).toBe('<p>Stay</p>');
  });

  it('ignores being given the value it has, as two-way bindings do', async () => {
    const { element, holder } = await place('<lipikit-editor><p>One</p></lipikit-editor>');
    const change = vi.fn();
    holder.addEventListener('change', change);
    // What `:value="text"` with `@input="text = $event.target.value"` does.
    holder.addEventListener('input', () => {
      const same = element.value;
      element.value = same;
    });
    act(() => {
      element.editor!.commands.focus('start');
      element.editor!.commands.insertContent('A ');
    });
    act(() => {
      element.editor!.commands.insertContent('B ');
    });
    expect(element.value).toBe('<p>A B One</p>');
    act(() => {
      element.editor!.view.dom.dispatchEvent(new FocusEvent('blur'));
    });
    await waitFor(() => expect(change).toHaveBeenCalledTimes(1));
  });
});
