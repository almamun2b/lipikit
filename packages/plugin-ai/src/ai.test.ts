import {
  connectUi,
  createKit,
  createLipikitEditor,
  headlessBridge,
  storedHTML,
  type FormRequest,
} from '@lipikit/core';
import { CellSelection } from '@tiptap/pm/tables';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ai, textStream, type AiOptions } from './index';

const editors: ReturnType<typeof createLipikitEditor>[] = [];
afterEach(() => {
  for (const editor of editors.splice(0)) editor.destroy();
});

const settled = () => new Promise((done) => setTimeout(done, 10));

function setup(options: AiOptions, content = '<p>bad words here</p>') {
  const openDialog = vi.fn();
  const notify = vi.fn();
  const kit = createKit({ plugins: [ai(options)] });
  const editor = createLipikitEditor({ kit, content, element: document.createElement('div') });
  connectUi(editor, { ...headlessBridge(), openDialog, notify });
  editors.push(editor);
  const pick = (id: string) => {
    kit
      .toolState('ai', editor)!
      .options!.find((option) => option.id === id)!
      .run();
  };
  const dialog = () => openDialog.mock.calls.at(-1)![1] as FormRequest;
  return {
    kit,
    editor,
    pick,
    dialog,
    openDialog,
    notify,
    html: () => storedHTML(kit.content, editor),
  };
}

async function answerOf(request: FormRequest, signal = new AbortController().signal) {
  const seen: string[] = [];
  let error = '';
  await request.fill!(({ answer = '' }) => seen.push(answer), signal).catch((reason: unknown) => {
    error = (reason as Error).message;
  });
  return { seen, answer: seen.at(-1), error };
}

describe('the AI assistant', () => {
  it('asks about the selection and puts the reviewed answer in its place', async () => {
    const complete = vi.fn(() => Promise.resolve('good <words>'));
    const { editor, pick, dialog, html } = setup({ complete });
    editor.commands.setTextSelection({ from: 1, to: 10 });
    pick('improve');
    editor.commands.insertContentAt(1, 'So ');
    expect((await answerOf(dialog())).answer).toBe('good <words>');
    expect(complete.mock.calls[0]).toMatchObject([{ text: 'bad words' }]);
    void dialog().onSubmit({ answer: 'good <words>' });
    expect(html()).toBe('<p>So good &lt;words&gt; here</p>');
  });

  it('adds after the text when nothing is selected', () => {
    const { pick, dialog, html } = setup({ complete: () => Promise.resolve('') }, '<p>Start</p>');
    pick('continue');
    void dialog().onSubmit({ answer: 'One.\n\nTwo.' });
    expect(html()).toBe('<p>Start</p><p>One.</p><p>Two.</p>');
  });

  it('changes only the paragraph with the cursor when nothing is selected', async () => {
    const complete = vi.fn(() => Promise.resolve('Better.'));
    const table = '<table><tbody><tr><td><p>Cell</p></td></tr></tbody></table>';
    const { editor, pick, dialog, html } = setup({ complete }, `<h2>Title</h2><p>Bad.</p>${table}`);
    editor.commands.setTextSelection(9);
    pick('improve');
    await answerOf(dialog());
    expect(complete.mock.calls[0]).toMatchObject([{ text: 'Bad.' }]);
    void dialog().onSubmit({ answer: 'Better.' });
    expect(html()).toContain('<h2>Title</h2><p>Better.</p>');
    expect(html()).toContain('Cell');
  });

  it('shows the answer while it is written, and stops when asked', async () => {
    const stop = new AbortController();
    const complete = vi.fn(async function* () {
      yield 'One ';
      yield 'two ';
      await settled();
      stop.abort();
      yield 'three';
    });
    const { pick, dialog } = setup({ complete });
    pick('improve');
    const { seen, error } = await answerOf(dialog(), stop.signal);
    expect(seen).toEqual(['', 'One ', 'One two ']);
    expect(error).toBe('');
  });

  it('keeps the formatting of a text it reads as HTML', async () => {
    const complete = vi.fn(() =>
      Promise.resolve('```html\n<h2>New</h2><p>A <strong>bold</strong> word.</p>\n```'),
    );
    const { pick, dialog, html } = setup(
      { complete, format: 'html' },
      '<h2>Old</h2><p>A <strong>fat</strong> word.</p>',
    );
    pick('improve');
    const { answer } = await answerOf(dialog());
    expect(complete.mock.calls[0]).toMatchObject([
      { text: '<h2>Old</h2><p>A <strong>fat</strong> word.</p>' },
    ]);
    void dialog().onSubmit({ answer: answer! });
    expect(html()).toBe('<h2>New</h2><p>A <strong>bold</strong> word.</p>');
  });

  it('says when there is no answer, or an empty one', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const complete = vi.fn(() => Promise.reject<string>(new Error('down')));
    const { kit, pick, dialog, notify, editor, html } = setup({ complete });
    expect(kit.moreMenu).toContain('ai');
    expect(kit.blocks.map(({ id }) => id)).toContain('ai');
    pick('ask');
    void dialog().onSubmit({ instruction: ' Rhyme it ' });
    expect((await answerOf(dialog())).error).toBe('The assistant could not answer.');
    expect(complete.mock.calls[0]).toMatchObject([{ instruction: 'Rhyme it' }]);
    complete.mockResolvedValue(' ');
    expect((await answerOf(dialog())).error).toContain('nothing to say');
    expect(html()).toBe('<p>bad words here</p>');
    editor.commands.setContent('<p></p>');
    pick('fix');
    expect(notify).toHaveBeenLastCalledWith('Write something first.', 'info');
  });

  it('stops following the text once its window is closed', () => {
    const { editor, pick, dialog } = setup({ complete: () => Promise.resolve('x') });
    const listeners = () =>
      (editor as unknown as { callbacks: Record<string, unknown[]> }).callbacks.transaction?.length;
    const before = listeners();
    pick('improve');
    expect(listeners()).not.toBe(before);
    dialog().onCancel!();
    expect(listeners()).toBe(before);
  });

  it('reads a streamed response, and refuses a failed one', async () => {
    const all = [];
    for await (const piece of textStream(new Response('বাংলা text'))) all.push(piece);
    expect(all.join('')).toBe('বাংলা text');
    await expect(textStream(new Response('', { status: 500 })).next()).rejects.toThrow('500');
  });

  it('opens with its own keys', () => {
    const { editor, openDialog } = setup({ complete: () => Promise.resolve('x') });
    editor.view.dom.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'j', ctrlKey: true, bubbles: true, cancelable: true }),
    );
    expect(openDialog).toHaveBeenCalledOnce();
  });
  it('adds words that begin with a mark to the last line, not after it', () => {
    const { pick, dialog, html } = setup(
      { complete: () => Promise.resolve(''), toHtml: () => '<b>More</b> words' },
      '<p>Start</p>',
    );
    pick('continue');
    void dialog().onSubmit({ answer: 'x' });
    expect(html()).toBe('<p>Start <strong>More</strong> words</p>');
  });

  it('leaves a table whole when several cells are selected, and says why', () => {
    const { editor, pick, openDialog, notify, html } = setup(
      { complete: () => Promise.resolve('x') },
      '<table><tbody><tr><td><p>a</p></td><td><p>b</p></td></tr></tbody></table><p>c</p>',
    );
    const before = html();
    editor.view.dispatch(
      editor.state.tr.setSelection(CellSelection.create(editor.state.doc, 2, 7)),
    );
    pick('improve');
    expect(openDialog).not.toHaveBeenCalled();
    expect(notify).toHaveBeenCalledWith(expect.stringContaining('one cell'), 'info');
    expect(html()).toBe(before);
  });
});
