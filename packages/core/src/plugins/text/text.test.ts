import { describe, expect, it } from 'vitest';

import { applyCase, changeCase, clearFormat, togglePainter } from '../../index';
import { cellsOf, make, rowOf, selectCells } from '../../test-editor';

describe('text', () => {
  it('changes case and keeps the marks, with words split by bold as one', () => {
    expect(changeCase('lo wORLD', 'title', 'hel')).toBe('lo World');
    expect(changeCase('one. two', 'sentence')).toBe('One. Two');
    const editor = make('<p>hel<strong>lo</strong> world</p>');
    editor.commands.selectAll();
    applyCase(editor, 'title');
    expect(editor.getHTML()).toBe('<p>Hel<strong>lo</strong> World</p>');
  });

  it('clears the look and keeps what things are', () => {
    const editor = make(
      '<h2 style="text-align: center"><a href="https://a.com"><strong>Head</strong></a></h2>',
    );
    editor.commands.selectAll();
    clearFormat(editor);
    expect(editor.getHTML()).toContain('<h2><a');
    expect(editor.getHTML()).not.toContain('<strong>');
    expect(editor.getHTML()).not.toContain('text-align');
  });
  it('works on every selected table cell and no other', () => {
    const editor = make(
      rowOf(
        '<p><strong>one</strong></p>',
        '<p><strong>straße</strong></p>',
        '<p><strong>x</strong></p>',
      ),
    );
    selectCells(editor, 1, 0);
    applyCase(editor, 'upper');
    expect(cellsOf(editor)).toEqual([
      '<p><strong>ONE</strong></p>',
      '<p><strong>STRASSE</strong></p>',
      '<p><strong>x</strong></p>',
    ]);
    clearFormat(editor);
    expect(cellsOf(editor)).toEqual(['<p>ONE</p>', '<p>STRASSE</p>', '<p><strong>x</strong></p>']);
  });

  it('keeps the words selected when a change makes them longer', () => {
    const editor = make('<p>straße ist</p>');
    editor.commands.setTextSelection({ from: 1, to: 7 });
    applyCase(editor, 'upper');
    const { from, to } = editor.state.selection;
    expect(editor.state.doc.textBetween(from, to)).toBe('STRASSE');
  });

  it('paints every selected cell', () => {
    const editor = make(`<p><strong>bold</strong></p>${rowOf('<p>a</p>', '<p>b</p>', '<p>c</p>')}`);
    editor.commands.setTextSelection(2);
    togglePainter(editor);
    selectCells(editor, 1, 0);
    editor.view.dom.dispatchEvent(new KeyboardEvent('keyup', { key: 'Shift' }));
    expect(cellsOf(editor)).toEqual([
      '<p><strong>a</strong></p>',
      '<p><strong>b</strong></p>',
      '<p>c</p>',
    ]);
  });
});
