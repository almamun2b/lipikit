import type { NodeSelection } from '@tiptap/pm/state';
import { afterEach, describe, expect, it } from 'vitest';

import { MARK_TYPES, NODE_TYPES } from '../../content/document';
import { createKit, createLipikitEditor, type LipikitOptions } from '../../kernel/kit';
import { storedHTML } from '../../kernel/output';
import { wrapInDetails } from '../details';
import { templates } from '../templates';

import { setAnchor, setFootnote } from './commands';

const known = { nodes: new Set<string>(NODE_TYPES), marks: new Set<string>(MARK_TYPES) };
const editors: ReturnType<typeof createLipikitEditor>[] = [];
afterEach(() => {
  for (const editor of editors.splice(0)) editor.destroy();
});

function setup(content = '<p></p>', options: LipikitOptions = {}) {
  const kit = createKit(options);
  const editor = createLipikitEditor({ kit, content, element: document.createElement('div') });
  editors.push(editor);
  return { kit, editor, html: () => storedHTML(kit.content, editor) };
}

describe('table of contents', () => {
  it('lists the headings and follows them, with ids that can be linked to', () => {
    const { editor, html } = setup(
      '<h2>Ink &amp; paper</h2><p>x</p><h3>লিপি</h3><h2>Ink paper</h2>',
    );
    editor.commands.insertContentAt(0, { type: 'toc' });
    expect(html()).toContain('<h2 id="ink-paper">Ink &amp; paper</h2>');
    expect(html()).toContain('<h3 id="লিপি">লিপি</h3>');
    expect(html()).toContain('<h2 id="ink-paper-2">Ink paper</h2>');
    expect(html()).toContain(
      '<nav class="toc" aria-label="Contents"><ol><li data-level="2"><a href="#ink-paper">Ink &amp; paper</a></li>',
    );
    editor.commands.insertContentAt(editor.state.doc.content.size, '<h2>End</h2>');
    expect(html()).toContain('<li data-level="2"><a href="#end">End</a></li>');
  });

  it('is read back from its own HTML', () => {
    const first = setup('<h2>One</h2>');
    first.editor.commands.insertContentAt(0, { type: 'toc' });
    expect(setup(first.html()).html()).toBe(first.html());
  });

  it('leaves headings without ids when there is no table', () => {
    const { editor, html } = setup('<h2>One</h2>');
    editor.commands.insertContentAt(editor.state.doc.content.size, '<p>y</p>');
    expect(html()).toBe('<h2>One</h2><p>y</p>');
  });
});

describe('footnotes', () => {
  it('are numbered in the order of the text, with their list at the end', () => {
    const { editor, html } = setup('<p>ab</p>');
    editor.commands.setTextSelection(3);
    expect(setFootnote(editor, 'second')).toBe(true);
    editor.commands.setTextSelection(2);
    setFootnote(editor, '  first \n note ');
    const out = html();
    expect(out.indexOf('data-note="first note"')).toBeLessThan(out.indexOf('data-note="second"'));
    expect(out).toMatch(/<a href="#fn-(\w+)" id="fnref-\1">1<\/a>/);
    expect(out).toMatch(
      /<section class="footnotes" aria-label="Footnotes"><ol><li id="fn-\w+"><p>first note <a class="footnote-back"/,
    );
    expect(out.match(/<section/g)).toHaveLength(1);
    expect(setup(out).html()).toBe(out);
  });

  it('can be changed, and take their list with them', () => {
    const { editor, html } = setup('<p>ab</p>');
    editor.commands.setTextSelection(3);
    setFootnote(editor, 'old');
    editor.commands.setNodeSelection(3);
    setFootnote(editor, 'new');
    expect((editor.state.selection as NodeSelection).node?.attrs.note ?? 'new').toBe('new');
    expect(html()).toContain('<p>new <a');
    editor.commands.setNodeSelection(3);
    editor.commands.deleteSelection();
    // The empty line after the list stays, as after any block at the end.
    expect(html()).toBe('<p>ab</p><p></p>');
  });

  it('give a copied mark an id of its own', () => {
    const mark = '<sup class="footnote" data-id="a1" data-note="n"><a>1</a></sup>';
    const { editor, html } = setup(`<p>x${mark}</p>`);
    editor.commands.insertContentAt(1, mark);
    const ids = [...html().matchAll(/<sup class="footnote" data-id="(\w+)"/g)].map((m) => m[1]);
    expect(new Set(ids).size).toBe(2);
  });
});

describe('anchors', () => {
  it('mark a place with a name', () => {
    const { editor, html } = setup('<p>ab</p>');
    editor.commands.setTextSelection(1);
    expect(setAnchor(editor, 'not a name')).toBe(false);
    expect(setAnchor(editor, 'start')).toBe(true);
    expect(html()).toBe('<p><span class="anchor" id="start"></span>ab</p>');
    expect(setup(html()).html()).toBe(html());
  });
});

describe('collapsible sections', () => {
  it('wrap the line, start open, and have a heading to type over', () => {
    const { editor, html } = setup('<p>hidden words</p>');
    expect(wrapInDetails(editor, 'Summary')).toBe(true);
    expect(html()).toBe(
      // A block at the end always has a line after it to go on writing in.
      '<details open=""><summary>Summary</summary><div data-type="detailsContent"><p>hidden words</p></div></details><p></p>',
    );
    const { from, to } = editor.state.selection;
    expect(editor.state.doc.textBetween(from, to)).toBe('Summary');
    expect(setup(html()).html()).toContain('<summary>Summary</summary>');
  });
});

describe('templates', () => {
  it('put their text at the cursor, and get a place in the + menu', () => {
    const items = [{ id: 'hi', label: 'Greeting', html: '<p>Hello <strong>you</strong></p>' }];
    const { kit, editor, html } = setup('<p></p>', { plugins: [templates(items)] });
    expect(kit.moreMenu).toContain('template');
    kit.toolState('template', editor)?.options?.[0]?.run();
    expect(html()).toBe('<p>Hello <strong>you</strong></p>');
    expect(createKit().tools.has('template')).toBe(false);
  });
});

describe('stored JSON', () => {
  it('knows every node and mark the built-in plugins write', () => {
    const { editor } = setup();
    expect(Object.keys(editor.schema.nodes).filter((name) => !known.nodes.has(name))).toEqual([]);
    expect(Object.keys(editor.schema.marks).filter((name) => !known.marks.has(name))).toEqual([]);
  });
});
