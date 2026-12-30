import { describe, expect, it } from 'vitest';

import {
  defaultContent,
  moveBlock,
  moveIndent,
  setAlign,
  setDirection,
  setLineHeight,
} from '../../index';
import { make } from '../../test-editor';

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
});
