import { describe, expect, it } from 'vitest';

import {
  blockFormat,
  defaultContent,
  moveBlock,
  moveIndent,
  setAlign,
  setDirection,
  setLineHeight,
} from '../../index';
import { cellsOf, make, rowOf, selectCells, setup } from '../../test-editor';

describe('blocks', () => {
  it('moves a block up and down', () => {
    const editor = make('<p>one</p><p>two</p>');
    editor.commands.setTextSelection(7);
    expect(moveBlock(editor, -1)).toBe(true);
    expect(editor.getHTML()).toBe('<p>two</p><p>one</p>');
    expect(moveBlock(editor, -1)).toBe(false);
  });

  it('indents, spaces, turns and aligns', () => {
    const editor = make('<p>text</p>');
    moveIndent(defaultContent, editor, 1);
    setLineHeight(editor, '2');
    setDirection(editor, 'rtl');
    setAlign(editor, 'justify');
    const html = editor.getHTML();
    expect(html).toContain('data-indent="1"');
    expect(html).toContain('line-height: 2');
    expect(html).toContain('dir="rtl"');
    expect(html).toContain('text-align: justify');
    moveIndent(defaultContent, editor, -1);
    expect(editor.getHTML()).not.toContain('data-indent');
  });

  it('turns a heading into text before joining it with Backspace', () => {
    const editor = make('<p>a</p><h2>b</h2>');
    editor.commands.setTextSelection(4);
    editor.commands.keyboardShortcut('Backspace');
    expect(editor.getHTML()).toBe('<p>a</p><p>b</p><p></p>');
  });

  it('removes an empty block above and keeps the heading a heading', () => {
    const editor = make('<p>a</p><p></p><h2>b</h2>');
    editor.commands.setTextSelection(6);
    editor.commands.keyboardShortcut('Backspace');
    expect(editor.getHTML()).toBe('<p>a</p><h2>b</h2><p></p>');
  });
  it('formats every selected table cell and no other', () => {
    const editor = make(rowOf('<p>a</p>', '<p>b</p>', '<p>c</p>'));
    // From right to left, as people also drag.
    selectCells(editor, 1, 0);
    setLineHeight(editor, '2');
    moveIndent(defaultContent, editor, 1);
    setAlign(editor, 'center');
    setDirection(editor, 'rtl');
    const [a, b, c] = cellsOf(editor);
    for (const cell of [a, b]) {
      expect(cell).toContain('line-height: 2');
      expect(cell).toContain('data-indent="1"');
      expect(cell).toContain('text-align: center');
      expect(cell).toContain('dir="rtl"');
    }
    expect(c).toBe('<p>c</p>');
    expect(blockFormat(defaultContent, editor.state)).toMatchObject({
      lineHeight: '2',
      rtl: true,
      canOutdent: true,
    });
  });

  it('turns only the cell the cursor is in', () => {
    const editor = make(rowOf('<p>a</p>', '<p>b</p>'));
    editor.commands.setTextSelection(4);
    setDirection(editor, 'rtl');
    expect(cellsOf(editor)).toEqual(['<p dir="rtl">a</p>', '<p>b</p>']);
  });

  it('turns single blocks to the left in a text that runs from the right', () => {
    const { kit, editor } = setup('<p>a</p><ul dir="ltr"><li><p>b</p></li></ul>', {
      toolbar: 'align ltr rtl',
    });
    document.body.append(editor.view.dom);
    editor.view.dom.style.direction = 'rtl';
    const active = (id: string) => kit.toolState(id, editor)!.active;
    editor.commands.setTextSelection(1);
    expect([active('ltr'), active('rtl')]).toEqual([false, true]);
    expect(kit.toolState('align', editor)!.icon).toBe('align-right');
    setDirection(editor, 'ltr');
    expect(editor.getHTML()).toContain('<p dir="ltr">a</p>');
    expect([active('ltr'), active('rtl')]).toEqual([true, false]);
    setDirection(editor, 'rtl');
    expect(editor.getHTML()).toContain('<p>a</p>');
    editor.commands.setTextSelection(6);
    expect([active('ltr'), active('rtl')]).toEqual([true, false]);
  });

  it('knows the block when everything is selected', () => {
    const editor = make('<p>a</p><p>b</p>');
    editor.commands.selectAll();
    expect(blockFormat(defaultContent, editor.state).canIndent).toBe(true);
  });

  it('moves all the selected blocks together and stops at the edges', () => {
    const { kit, editor } = setup('<p>one</p><p>two</p><p>three</p>', { toolbar: 'up down' });
    const can = (id: string) => !kit.toolState(id, editor)!.disabled;
    editor.commands.setTextSelection({ from: 2, to: 8 });
    expect([can('up'), can('down')]).toEqual([false, true]);
    expect(moveBlock(editor, 1)).toBe(true);
    expect(editor.getHTML()).toBe('<p>three</p><p>one</p><p>two</p>');
    const { from, to } = editor.state.selection;
    expect(editor.state.doc.textBetween(from, to, '|')).toBe('ne|tw');
    expect([can('up'), can('down')]).toEqual([true, false]);
    moveBlock(editor, -1);
    expect(editor.getHTML()).toBe('<p>one</p><p>two</p><p>three</p>');
  });
});
