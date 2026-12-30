import { describe, expect, it } from 'vitest';

import { currentList, setListStyle } from '../../index';
import { make } from '../../test-editor';

describe('lists', () => {
  it('styles the list at the cursor, making one first', () => {
    const editor = make('<p>item</p>');
    setListStyle(editor, 'orderedList', 'lower-roman');
    expect(currentList(editor.state)).toEqual({ list: 'orderedList', listStyle: 'lower-roman' });
    expect(editor.getHTML()).toContain('list-style-type: lower-roman');
  });
});
