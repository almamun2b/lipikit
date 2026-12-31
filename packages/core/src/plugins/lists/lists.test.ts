import { describe, expect, it } from 'vitest';

import { currentList, setListStyle } from '../../index';
import { cellsOf, make, rowOf, selectCells, setup } from '../../test-editor';

describe('lists', () => {
  it('styles the list at the cursor, making one first', () => {
    const editor = make('<p>item</p>');
    setListStyle(editor, 'orderedList', 'lower-roman');
    expect(currentList(editor.state)).toEqual({ list: 'orderedList', listStyle: 'lower-roman' });
    expect(editor.getHTML()).toContain('list-style-type: lower-roman');
  });
  it('makes a list in every selected cell, and takes them all away again', () => {
    const { kit, editor } = setup(rowOf('<p>a</p>', '<ul><li><p>b</p></li></ul>', '<p>c</p>'), {
      toolbar: 'bulletList',
    });
    const press = () => kit.toolState('bulletList', editor)!.run();
    selectCells(editor, 0, 1);
    press();
    expect(cellsOf(editor)).toEqual([
      '<ul><li><p>a</p></li></ul>',
      '<ul><li><p>b</p></li></ul>',
      '<p>c</p>',
    ]);
    expect(currentList(editor.state).list).toBe('bulletList');
    setListStyle(editor, 'bulletList', 'square');
    expect(cellsOf(editor).filter((cell) => cell.includes('square'))).toHaveLength(2);
    press();
    expect(cellsOf(editor)).toEqual(['<p>a</p>', '<p>b</p>', '<p>c</p>']);
    editor.commands.undo();
    expect(cellsOf(editor).filter((cell) => cell.includes('<ul'))).toHaveLength(2);
  });
});
