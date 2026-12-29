import {
  connectUi,
  createKit,
  createLipikitEditor,
  headlessBridge,
  storedHTML,
  type FormRequest,
} from '@lipikit/core';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ai, type AiOptions } from './index';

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

describe('the AI assistant', () => {
  it('asks about the selection and puts the reviewed answer in its place', async () => {
    const complete = vi.fn(() => Promise.resolve('good <words>'));
    const { editor, pick, dialog, html } = setup({ complete });
    editor.commands.setTextSelection({ from: 1, to: 10 });
    pick('improve');
    // Written meanwhile, before the selection.
    editor.commands.insertContentAt(1, 'So ');
    await settled();
    expect(complete.mock.calls[0]).toMatchObject([{ text: 'bad words' }]);
    expect(dialog().fields[0]!.value).toBe('good <words>');
    dialog().onSubmit({ answer: 'good <words>' });
    expect(html()).toBe('<p>So good &lt;words&gt; here</p>');
  });

  it('takes all of the text when nothing is selected, and can add after it', async () => {
    const complete = vi.fn(() => Promise.resolve('One.\n\nTwo.'));
    const { pick, dialog, html } = setup({ complete }, '<p>Start</p>');
    pick('continue');
    await settled();
    dialog().onSubmit({ answer: 'One.\n\nTwo.' });
    expect(html()).toBe('<p>Start</p><p>One.</p><p>Two.</p>');
  });

  it('takes an instruction of your own, and says when there is no answer', async () => {
    const complete = vi.fn(() => Promise.reject(new Error('down')));
    const { kit, pick, dialog, notify, editor, html } = setup({ complete });
    expect(kit.moreMenu).toContain('ai');
    expect(kit.blocks.map(({ id }) => id)).toContain('ai');
    pick('ask');
    dialog().onSubmit({ instruction: ' Rhyme it ' });
    await settled();
    expect(complete.mock.calls[0]).toMatchObject([{ instruction: 'Rhyme it' }]);
    expect(notify).toHaveBeenLastCalledWith('The assistant could not answer.', 'error');
    expect(html()).toBe('<p>bad words here</p>');
    editor.commands.setContent('<p></p>');
    pick('fix');
    expect(notify).toHaveBeenLastCalledWith('Write something first.', 'info');
  });

  it('drops the answer of a request that another replaced', async () => {
    const answers: ((value: string) => void)[] = [];
    const complete = vi.fn(() => new Promise<string>((done) => answers.push(done)));
    const { pick, openDialog } = setup({ complete });
    pick('improve');
    pick('shorter');
    answers[0]!('late');
    answers[1]!('new');
    await settled();
    expect(openDialog).toHaveBeenCalledTimes(1);
  });
});
