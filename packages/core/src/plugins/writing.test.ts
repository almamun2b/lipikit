import type { NodeSelection } from '@tiptap/pm/state';
import { afterEach, describe, expect, it } from 'vitest';

import { createKit, createLipikitEditor, type LipikitOptions } from '../kernel/kit';
import { storedHTML } from '../kernel/output';

import { dateTime } from './date-time';
import { elementPath } from './document';

const editors: ReturnType<typeof createLipikitEditor>[] = [];
afterEach(() => {
  for (const editor of editors.splice(0)) editor.destroy();
});

function setup(content: string, options: LipikitOptions = {}) {
  const kit = createKit(options);
  const editor = createLipikitEditor({ kit, content, element: document.createElement('div') });
  editors.push(editor);
  return { kit, editor };
}

describe('mentions', () => {
  const HTML =
    '<p>Hi <span data-id="u1" data-label="Ada" data-char="@" class="mention" data-type="mention">@Ada</span></p>';

  it('are kept as one piece, with or without a source', () => {
    const { kit, editor } = setup(HTML);
    expect(storedHTML(kit.content, editor)).toBe(HTML);
    expect(editor.getText()).toBe('Hi @Ada');
    expect(editor.state.doc.firstChild?.lastChild?.type.name).toBe('mention');
  });
});

describe('the path to the cursor', () => {
  it('names the blocks from the outside in', () => {
    const { editor } = setup('<blockquote><ul><li><p>a</p></li></ul></blockquote>');
    editor.commands.setTextSelection(5);
    expect(elementPath(editor).map((step) => step.label)).toEqual([
      'block.quote',
      'block.bulletList',
      'node.listItem',
      'block.paragraph',
    ]);
    const [quote] = elementPath(editor);
    editor.commands.setNodeSelection(quote!.pos);
    expect((editor.state.selection as NodeSelection).node.type.name).toBe('blockquote');
  });

  it('tells a heading by its level and names a selected picture', () => {
    const { editor } = setup(
      '<h3>a</h3><figure data-kind="mediaImage"><img src="/a.png"></figure>',
    );
    editor.commands.setTextSelection(1);
    expect(elementPath(editor).map((step) => step.label)).toEqual(['block.heading3']);
    editor.commands.setNodeSelection(3);
    expect(elementPath(editor).map((step) => step.label)).toEqual(['media.image']);
  });
});

describe('the date tool', () => {
  it('writes the chosen format in the language of the editor', () => {
    const { kit, editor } = setup('<p></p>', {
      locale: 'bn',
      plugins: [dateTime({ formats: [{ year: 'numeric' }] })],
    });
    const [option] = kit.toolState('date', editor)!.options!;
    expect(option!.label).toMatch(/^[০-৯]{4}/);
    option!.run();
    expect(editor.getText()).toBe(option!.label);
  });
});

describe('the status line', () => {
  it('follows the preset, a text of your own, and a character limit', () => {
    expect(createKit().statusBar).toBe('path | words readingTime autosave');
    expect(createKit({ preset: 'basic' }).statusBar).toBe('words readingTime autosave');
    expect(createKit({ content: { limits: { characters: 10 } } }).statusBar).toContain(
      'characters',
    );
    expect(createKit({ statusBar: 'words' }).statusBar).toBe('words');
    expect(createKit({ statusBar: false }).statusBar).toBe('');
  });

  it('counts no further than the limit', () => {
    const { editor } = setup('<p></p>', { content: { limits: { characters: 5 } } });
    editor.commands.insertContent('abcdefgh');
    expect(editor.getText().length).toBeLessThanOrEqual(5);
  });
});
