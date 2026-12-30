import {
  connectUi,
  createKit,
  createLipikitEditor,
  headlessBridge,
  storedHTML,
  validateDocument,
  type RichDoc,
} from '@lipikit/core';
import { sanitize } from '@lipikit/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { acceptedDoc, originalDoc, trackChanges } from './index';

const editors: ReturnType<typeof createLipikitEditor>[] = [];
afterEach(() => {
  for (const editor of editors.splice(0)) editor.destroy();
});

function setup(content = '<p>The quick fox</p>', enabled = true) {
  const notify = vi.fn();
  const kit = createKit({ plugins: [trackChanges({ user: { name: 'Ana' }, enabled })] });
  const editor = createLipikitEditor({ kit, content, element: document.createElement('div') });
  connectUi(editor, { ...headlessBridge(), notify });
  editors.push(editor);
  const run = (id: string) => kit.toolState(id, editor)!.run();
  const html = () =>
    storedHTML(kit.content, editor).replace(/ data-(?:change|author|date)="[^"]*"/g, '');
  const press = (key: string) => {
    const event = new KeyboardEvent('keydown', { key });
    const handled = editor.view.someProp('handleKeyDown', (run) => run(editor.view, event));
    if (handled) return;
    // Deleting one letter is the browser's own work; this does it for the test.
    const { from } = editor.state.selection;
    const range = key === 'Backspace' ? [from - 1, from] : [from, from + 1];
    editor.view.dispatch(editor.state.tr.delete(range[0]!, range[1]!));
  };
  return { kit, editor, run, html, press, notify };
}

describe('tracked changes', () => {
  it('marks what is added, as one change while typing goes on', () => {
    const { editor, html, kit } = setup();
    editor.commands.setTextSelection(5);
    for (const letter of 'very ') editor.commands.insertContent(letter);
    expect(html()).toBe('<p>The <ins>very </ins>quick fox</p>');
    expect(storedHTML(kit.content, editor).match(/<ins/g)).toHaveLength(1);
    expect(validateDocument(kit.content, editor.getJSON())).toEqual([]);
    expect(sanitize(storedHTML(kit.content, editor))).toContain('data-author="Ana"');
  });

  it('keeps what is removed, and moves the cursor as deleting does', () => {
    const { editor, html, press } = setup();
    editor.commands.setTextSelection(10);
    press('Backspace');
    press('Backspace');
    expect(html()).toBe('<p>The qui<del>ck</del> fox</p>');
    expect(editor.state.selection.from).toBe(8);
    editor.commands.setTextSelection(1);
    press('Delete');
    press('Delete');
    expect(html()).toBe('<p><del>Th</del>e qui<del>ck</del> fox</p>');
    expect(editor.state.selection.from).toBe(3);
  });

  it('takes out its own insertions for good, and keeps replaced words', () => {
    const { editor, html } = setup();
    editor.commands.setTextSelection(5);
    editor.commands.insertContent('very ');
    editor.commands.deleteRange({ from: 5, to: 10 });
    expect(html()).toBe('<p>The quick fox</p>');
    editor.chain().setTextSelection({ from: 5, to: 10 }).insertContent('slow').run();
    expect(html()).toBe('<p>The <del>quick</del><ins>slow</ins> fox</p>');
  });

  it('accepts and rejects, one change or all of them', () => {
    const { editor, html, run, notify } = setup();
    editor.chain().setTextSelection({ from: 5, to: 10 }).insertContent('slow').run();
    editor.chain().setTextSelection(1).insertContent('So. ').run();

    editor.commands.setTextSelection(1);
    run('nextChange');
    expect(notify.mock.calls[0]![0]).toContain('Added by Ana');
    run('acceptChange');
    expect(html()).toBe('<p>So. The <del>quick</del><ins>slow</ins> fox</p>');
    run('rejectAllChanges');
    expect(html()).toBe('<p>So. The quick fox</p>');
    editor.commands.undo();
    expect(html()).toContain('<del>quick</del>');
    run('acceptAllChanges');
    expect(html()).toBe('<p>So. The slow fox</p>');
    run('nextChange');
    expect(notify).toHaveBeenLastCalledWith('There are no changes.', 'info');
  });

  it('tracks formatting and puts it back when rejected', () => {
    const { editor, html, run } = setup('<p>a <em>word</em></p>');
    editor.chain().setTextSelection({ from: 3, to: 7 }).toggleBold().toggleItalic().run();
    expect(html()).toContain('class="format-change"');
    expect(html()).toContain('<strong>');
    run('rejectAllChanges');
    expect(html()).toBe('<p>a <em>word</em></p>');
  });

  it('rejects a formatting change whose record is broken', () => {
    for (const before of ['5', '{}', '[null,7]', 'x']) {
      const { run, html } = setup(
        `<p><span class="format-change" data-change="a" data-before='${before}'><strong>big</strong></span></p>`,
        false,
      );
      run('rejectAllChanges');
      expect(html(), before).toBe('<p>big</p>');
    }
  });

  it('does nothing while off, and can be turned on', () => {
    const { editor, html, run, kit } = setup('<p>a</p>', false);
    editor.commands.setTextSelection(2);
    editor.commands.insertContent('b');
    expect(html()).toBe('<p>ab</p>');
    run('suggesting');
    expect(kit.toolState('suggesting', editor)?.active).toBe(true);
    editor.commands.insertContent('c');
    expect(html()).toBe('<p>ab<ins>c</ins></p>');
  });

  it('reads a saved document with the changes accepted, or as it was', () => {
    const { editor } = setup();
    editor.chain().setTextSelection({ from: 5, to: 10 }).insertContent('slow').run();
    const saved = editor.getJSON() as RichDoc;
    const read = (doc: RichDoc) =>
      doc.content
        .flatMap((block) => block.content ?? [])
        .map(({ text }) => text)
        .join('');
    expect(read(acceptedDoc(saved))).toBe('The slow fox');
    expect(read(originalDoc(saved))).toBe('The quick fox');
    expect(JSON.stringify(acceptedDoc(saved))).not.toContain('insertion');
  });

  it('deletes across paragraphs, and joins them again when accepted', () => {
    const { editor, html, run } = setup('<p>abcd</p><p>efgh</p>');
    editor.commands.deleteRange({ from: 3, to: 9 });
    expect(html()).toBe('<p>ab<del>cd</del></p><p><del>ef</del>gh</p>');
    run('acceptAllChanges');
    expect(html()).toBe('<p>abgh</p>');
    editor.commands.undo();
    run('rejectAllChanges');
    expect(html()).toBe('<p>abcd</p><p>efgh</p>');
  });

  it('takes pasted paragraphs out again without leaving a break', () => {
    const { editor, html, run } = setup('<p>abgh</p>');
    editor.commands.setTextSelection(3);
    vi.stubGlobal('ClipboardEvent', class extends Event {});
    editor.view.pasteHTML('<p>cd</p><p>ef</p>');
    vi.unstubAllGlobals();
    expect(html()).toBe('<p>ab<ins>cd</ins></p><p><ins>ef</ins>gh</p>');
    run('rejectAllChanges');
    expect(html()).toBe('<p>abgh</p>');
  });

  it('leaves a removal with the one who suggested it first', () => {
    const { editor, kit } = setup(
      '<p>a<del data-change="x" data-author="Bo" data-date="d">bc</del>d</p>',
    );
    editor.commands.deleteRange({ from: 2, to: 5 });
    const stored = storedHTML(kit.content, editor);
    expect(stored).toContain('data-author="Bo"');
    expect(stored.match(/<del/g)).toHaveLength(2);
    expect(stored).toContain('data-author="Ana"');
  });

  it('does not track a text being loaded, or lose changes to clear formatting', () => {
    const { editor, html, run } = setup('<p>old</p>');
    editor.commands.setContent('<p>new</p>', { emitUpdate: true });
    expect(html()).toBe('<p>new</p>');
    editor.commands.setTextSelection(4);
    editor.commands.insertContent('er');
    editor.commands.setTextSelection({ from: 1, to: 6 });
    run('clear');
    expect(html()).toBe('<p>new<ins>er</ins></p>');
  });
  it('brings back only a style the editor could have written', () => {
    const before = JSON.stringify([
      { type: 'textStyle', attrs: { color: 'red; background: url(https://evil.example/x)' } },
      { type: 'link', attrs: { href: 'javascript:alert(1)' } },
      { type: 'italic' },
    ]).replace(/"/g, '&quot;');
    const { editor, run } = setup(
      `<p><span class="format-change" data-change="c" data-author="A" data-date="" data-before="${before}"><strong>word</strong></span></p>`,
    );
    editor.commands.selectAll();
    run('rejectAllChanges');
    expect(JSON.stringify(editor.getJSON())).not.toMatch(/evil|javascript/);
    expect(editor.getHTML()).toBe('<p><em>word</em></p>');
  });
});
