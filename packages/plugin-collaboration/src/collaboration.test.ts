import { createKit, createLipikitEditor, openSource, placesIn, storedHTML } from '@lipikit/core';
import { afterEach, describe, expect, it } from 'vitest';
import { Awareness } from 'y-protocols/awareness';
import * as Y from 'yjs';

import { collaboration, sharedCommentStore, type CollaborationOptions } from './index';

const editors: ReturnType<typeof createLipikitEditor>[] = [];
afterEach(() => {
  for (const editor of editors.splice(0)) editor.destroy();
});

const settled = () => new Promise((done) => setTimeout(done, 20));

function pair() {
  const a = new Y.Doc();
  const b = new Y.Doc();
  a.on('update', (update: Uint8Array, origin) => {
    if (origin !== b) Y.applyUpdate(b, update, a);
  });
  b.on('update', (update: Uint8Array, origin) => {
    if (origin !== a) Y.applyUpdate(a, update, b);
  });
  return [a, b] as const;
}

async function open(options: CollaborationOptions) {
  const kit = createKit({ plugins: [collaboration(options)] });
  const element = document.body.appendChild(document.createElement('div'));
  const editor = createLipikitEditor({ kit, element, content: '<p>ignored</p>' });
  editors.push(editor);
  await settled();
  return { kit, editor, html: () => storedHTML(kit.content, editor) };
}

describe('collaboration', () => {
  it('shares one text, seeded once, where undo is your own', async () => {
    const [docA, docB] = pair();
    const initialContent = '<p>Start</p>';
    const a = await open({ document: docA, initialContent, user: { name: 'Ana' } });
    const b = await open({ document: docB, initialContent, user: { name: 'Bo' } });
    expect(a.html()).toBe('<p>Start</p>');
    expect(b.html()).toBe('<p>Start</p>');

    a.editor.chain().setTextSelection(6).insertContent(' from A').run();
    await settled();
    b.editor.chain().setTextSelection(1).insertContent('B: ').run();
    await settled();
    expect(a.html()).toBe('<p>B: Start from A</p>');
    expect(b.html()).toBe(a.html());

    a.editor.commands.undo();
    await settled();
    expect(b.html()).toBe('<p>B: Start</p>');
  });

  it('keeps a place right while someone else writes before it, in the same line too', async () => {
    const [docA, docB] = pair();
    const a = await open({ document: docA, initialContent: '<p>One</p><p>Two words</p>' });
    const b = await open({ document: docB });
    const words = placesIn(a.editor, [10, 15]);
    const stop = words.follow();
    b.editor.chain().setTextSelection(1).insertContent('Number ').run();
    b.editor.chain().setTextSelection(13).insertContent('Exactly ').run();
    await settled();
    expect(a.html()).toBe('<p>Number One</p><p>Exactly Two words</p>');
    const [from, to] = words.now();
    expect(a.editor.state.doc.textBetween(from!, to!)).toBe('words');
    stop();
  });

  it('changes from the source view keep what others wrote meanwhile', async () => {
    const [docA, docB] = pair();
    const initialContent = '<p>One</p><p>Two</p><p>Three</p>';
    const a = await open({ document: docA, initialContent });
    const b = await open({ document: docB });
    const source = openSource(a.editor);
    source.follow();
    b.editor.chain().setTextSelection(4).insertContent(' by Bo').run();
    b.editor.commands.insertContentAt(b.editor.state.doc.content.size, '<p>Four</p>');
    await settled();
    source.apply(source.html.replace('Two', 'Two, by Ana'));
    await settled();
    expect(b.html()).toBe('<p>One by Bo</p><p>Two, by Ana</p><p>Three</p><p>Four</p>');
    expect(a.html()).toBe(b.html());
  });

  it('shows cursors when the provider knows who is here, after its text arrived', async () => {
    const doc = new Y.Doc();
    const awareness = new Awareness(doc);
    const listening = new Set<string>();
    let sync: ((state?: unknown) => void) | undefined;
    const { editor, html } = await open({
      document: doc,
      provider: {
        awareness,
        synced: false,
        on: (event, callback) => {
          listening.add(event);
          if (event === 'sync') sync = callback;
        },
        off: (event) => {
          listening.delete(event);
        },
      },
      user: { name: 'Ana', color: '#123456' },
      initialContent: '<p>Seed</p>',
    });
    expect(awareness.getLocalState()?.user).toEqual({ name: 'Ana', color: '#123456' });
    expect(html()).toBe('');
    sync!(true);
    await settled();
    expect(html()).toBe('<p>Seed</p>');
    expect(editor.storage.collaborationCaret.users).toHaveLength(1);
    editor.destroy();
    expect(listening.size).toBe(0);
    awareness.destroy();
  });

  it('lists who is here and says when the connection is gone', async () => {
    const doc = new Y.Doc();
    const awareness = new Awareness(doc);
    const heard = new Map<string, (state?: unknown) => void>();
    const { kit, editor } = await open({
      document: doc,
      provider: {
        awareness,
        status: 'connecting',
        on: (event, callback) => heard.set(event, callback),
        off: (event) => heard.delete(event),
      },
      user: { name: 'Ana' },
    });
    expect(kit.statusBar.split(' ')).toContain('people');
    const line = document.createElement('div');
    const stop = kit.statusEntries[0]!.mount(line, kit.context(editor));
    const said = () => line.querySelector('[role="status"]')!.textContent;
    const names = () => [...line.querySelectorAll('li')].map((row) => row.title);
    expect(names()).toEqual(['Ana (you)']);
    expect(said()).toBe('Connecting…');

    const others = Array.from({ length: 6 }, (_, i) => `P${i}`);
    for (const [i, name] of others.entries()) {
      awareness.states.set(i + 1, { user: { name, color: '#123456' } });
    }
    awareness.emit('change', [{ added: [1], updated: [], removed: [] }, 'test']);
    expect(names()).toEqual(['Ana (you)', 'P0', 'P1', 'P2', 'P3', 'P4, P5']);
    heard.get('status')!({ status: 'disconnected' });
    expect(said()).toContain('Offline');
    heard.get('status')!({ connected: true });
    expect(said()).toBe('Connected');
    stop();
    expect(heard.has('status')).toBe(false);
    expect(line.childNodes).toHaveLength(0);
    awareness.destroy();
  });

  it('keeps comment threads in the document, with every reply', () => {
    const [docA, docB] = pair();
    const a = sharedCommentStore(docA);
    const b = sharedCommentStore(docB);
    let changes = 0;
    const stop = b.subscribe!(() => (changes += 1));
    const entry = (id: string) => ({ id, author: id, text: id, createdAt: '2026-01-01T00:00:00Z' });

    void a.create({ id: 't', quote: 'word', resolved: false, comments: [entry('1')] });
    void b.reply('t', entry('2'));
    void a.reply('t', entry('3'));
    void b.setResolved('t', true);
    expect(a.list()).toEqual(b.list());
    expect((a.list() as { comments: unknown[] }[])[0]!.comments).toHaveLength(3);
    expect(changes).toBeGreaterThan(0);
    void a.remove('t');
    expect(b.list()).toEqual([]);
    stop();
  });
  it('reads a thread another program left half written', () => {
    const doc = new Y.Doc();
    const threads = doc.getMap<unknown>('comments');
    threads.set('half', new Y.Map());
    threads.set('odd', 'text');
    expect(sharedCommentStore(doc).list()).toEqual([
      { id: 'half', quote: '', resolved: false, comments: [] },
    ]);
  });
});
