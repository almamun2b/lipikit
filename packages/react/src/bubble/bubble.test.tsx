import { checkA11y } from '@lipikit/core';
import { act, screen, waitFor } from '@testing-library/react';
import { NodeSelection } from '@tiptap/pm/state';
import { describe, expect, it, vi } from 'vitest';

import { part } from '../test-editor';

import { CodeLanguage } from './CodeLanguage';
import { MediaPanel } from './MediaPanel';
import { TableButtons } from './TableButtons';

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
  it('says that a picture only decorates, which the check then accepts', async () => {
    const { html, editor, user } = await part(() => <MediaPanel />, {
      defaultValue: '<figure data-kind="mediaImage"><img src="/a.png" alt="A"></figure><p>x</p>',
    });
    act(() => {
      editor().commands.setNodeSelection(0);
    });
    await user.click(await screen.findByRole('checkbox', { name: /Decoration only/ }));
    expect(html()).toContain('data-decorative="true"');
    expect(html()).toContain('alt=""');
    expect(screen.getByRole<HTMLInputElement>('textbox', { name: /Alt text/ }).disabled).toBe(true);
    const backgrounds = { light: '#ffffff', dark: '#000000' };
    expect(checkA11y(editor().state.doc, { backgrounds })).toEqual([]);
    await user.click(screen.getByRole('checkbox', { name: /Decoration only/ }));
    expect(checkA11y(editor().state.doc, { backgrounds })).toMatchObject([{ rule: 'alt' }]);
  });
});
