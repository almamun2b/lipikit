import {
  connectUi,
  createKit,
  createLipikitEditor,
  headlessBridge,
  storedHTML,
  validateDocument,
  type CommentStore,
  type FormRequest,
} from '@lipikit/core';
import { sanitize } from '@lipikit/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { comments, memoryCommentStore } from './index';

const editors: ReturnType<typeof createLipikitEditor>[] = [];
afterEach(() => {
  for (const editor of editors.splice(0)) editor.destroy();
  document.body.innerHTML = '';
});

const settled = () => new Promise((done) => setTimeout(done, 20));

async function setup(
  store: CommentStore = memoryCommentStore(),
  content = '<p>Some words</p>',
  ready = true,
) {
  const openDialog = vi.fn();
  const notify = vi.fn();
  const kit = createKit({ plugins: [comments({ store, user: { name: 'Ana' } })] });
  const frame = document.body.appendChild(document.createElement('div'));
  const element = frame.appendChild(document.createElement('div'));
  const editor = createLipikitEditor({ kit, content, element });
  connectUi(editor, { ...headlessBridge(), openDialog, notify });
  editors.push(editor);
  if (ready) await settled();
  const run = (id: string) => kit.toolState(id, editor)!.run();
  const panel = () => document.querySelector('.lipikit-comments');
  const press = (label: string) => {
    [...panel()!.querySelectorAll('button')].find((b) => b.textContent === label)!.click();
  };
  return {
    kit,
    editor,
    store,
    run,
    panel,
    press,
    openDialog,
    notify,
    html: () => storedHTML(kit.content, editor),
  };
}

async function comment(setupResult: Awaited<ReturnType<typeof setup>>, text: string) {
  const { editor, run, openDialog } = setupResult;
  editor.commands.setTextSelection({ from: 6, to: 11 });
  run('comment');
  const [, request] = openDialog.mock.calls.at(-1) as [string, FormRequest];
  editor.commands.insertContentAt(1, 'And ');
  request.onSubmit({ text });
  await settled();
}

describe('comments', () => {
  it('marks the words, keeps the thread and stores the mark', async () => {
    const all = await setup();
    const { store, html, panel, kit, editor } = all;
    await comment(all, 'Why <b>these</b>?');
    const [thread] = await store.list();
    expect(thread).toMatchObject({
      quote: 'words',
      resolved: false,
      comments: [{ author: 'Ana', text: 'Why <b>these</b>?' }],
    });
    const stored = `<p>And Some <span class="comment" data-comment="${thread!.id}">words</span></p>`;
    expect(html()).toBe(stored);
    expect(sanitize(stored)).toBe(stored);
    expect(validateDocument(kit.content, editor.getJSON())).toEqual([]);
    expect(panel()!.querySelector('.lipikit-comments-text')!.textContent).toBe('Why <b>these</b>?');
    expect(panel()!.querySelector('b')).toBeNull();
    expect(editor.view.dom.querySelector('.comment-open')).not.toBeNull();
  });

  it('takes replies, resolves, reopens and deletes', async () => {
    const all = await setup();
    const { store, html, panel, press, run, editor } = all;
    await comment(all, 'First');

    const field = panel()!.querySelector('textarea')!;
    field.value = 'Second';
    press('Send');
    await settled();
    expect((await store.list())[0]!.comments.map(({ text }) => text)).toEqual(['First', 'Second']);

    press('Resolve');
    await settled();
    expect(panel()!.textContent).toContain('No comments yet');
    expect(editor.view.dom.querySelector('.comment-open')).toBeNull();
    run('resolvedComments');
    press('Reopen');
    await settled();
    expect(editor.view.dom.querySelector('.comment-open')).not.toBeNull();

    press('Delete');
    expect(panel()!.textContent).toContain('for everyone?');
    press('Keep');
    expect(await store.list()).toHaveLength(1);
    press('Delete');
    press('Delete');
    await settled();
    expect(await store.list()).toEqual([]);
    expect(html()).toBe('<p>And Some words</p>');
    run('comments');
    expect(panel()).toBeNull();
  });

  it('keeps a comment made before the editor says it is ready', async () => {
    const all = await setup(undefined, undefined, false);
    await comment(all, 'Early');
    expect(await all.store.list()).toHaveLength(1);
    expect(all.panel()).not.toBeNull();
  });

  it('says when the words of a thread are gone, or the store fails', async () => {
    const all = await setup();
    const { editor, panel, notify, press, store } = all;
    await comment(all, 'About these');
    expect(panel()).not.toBeNull();
    editor.commands.setContent('<p>New</p>');
    await vi.waitFor(() => expect(panel()?.textContent).toContain('were removed'));

    store.setResolved = () => Promise.reject(new Error('offline'));
    press('Resolve');
    await vi.waitFor(() =>
      expect(notify).toHaveBeenCalledWith('The comment could not be saved.', 'error'),
    );
  });

  it('leaves no mark for a comment that could not be kept, and gives its words back', async () => {
    const all = await setup();
    const { store, html, notify, openDialog, editor } = all;
    const { create } = store;
    store.create = () => Promise.reject(new Error('offline'));
    await comment(all, 'Long thoughts');
    expect(notify).toHaveBeenCalledWith('The comment could not be saved.', 'error');
    expect(html()).toBe('<p>And Some words</p>');
    const [, again] = openDialog.mock.calls.at(-1) as [string, FormRequest];
    expect(again.fields[0]!.value).toBe('Long thoughts');

    store.create = create;
    editor.commands.insertContentAt(1, 'So ');
    void again.onSubmit({ text: 'Long thoughts' });
    await settled();
    expect(html()).toMatch(/So And Some <span [^>]+>words<\/span>/);
  });

  it('keeps the mark of a comment that could not be deleted', async () => {
    const all = await setup();
    await comment(all, 'Stays');
    all.store.remove = () => Promise.reject(new Error('offline'));
    all.press('Delete');
    all.press('Delete');
    await settled();
    expect(all.html()).toContain('class="comment"');
  });

  it('works in a text that can only be read, when asked to', async () => {
    const tool = (options: Parameters<typeof comments>[0]) => {
      const kit = createKit({ plugins: [comments(options)] });
      const editor = createLipikitEditor({
        kit,
        content: '<p>Some words</p>',
        element: document.createElement('div'),
      });
      editors.push(editor);
      editor.setEditable(false);
      editor.commands.setTextSelection({ from: 1, to: 5 });
      return kit.toolState('comment', editor)!;
    };
    expect(tool({})).toMatchObject({ disabled: true, whileReadOnly: false });
    expect(tool({ whileReadOnly: true })).toMatchObject({ disabled: false, whileReadOnly: true });
    await settled();
  });

  it('gives a reply back when it could not be kept, and sends it once', async () => {
    const all = await setup();
    const { store, panel, press } = all;
    await comment(all, 'First');
    const { reply } = store;
    const failing = vi.fn(() => Promise.reject(new Error('offline')));
    store.reply = failing;
    panel()!.querySelector('textarea')!.value = 'Long answer';
    press('Send');
    press('Send');
    await settled();
    expect(failing).toHaveBeenCalledOnce();
    expect(panel()!.querySelector('textarea')!.value).toBe('Long answer');
    store.reply = reply;
    press('Send');
    await settled();
    expect(panel()!.querySelector('textarea')!.value).toBe('');
    expect((await store.list())[0]!.comments).toHaveLength(2);
  });

  it('keeps the window open when the words were removed meanwhile', async () => {
    const { editor, run, openDialog } = await setup();
    editor.commands.setTextSelection({ from: 6, to: 11 });
    run('comment');
    const [, request] = openDialog.mock.calls.at(-1) as [string, FormRequest];
    expect(request.validate!({ text: 'Why?' })).toBeNull();
    editor.commands.deleteRange({ from: 5, to: 11 });
    expect(request.validate!({ text: 'Why?' })).toContain('were removed');
  });
});
