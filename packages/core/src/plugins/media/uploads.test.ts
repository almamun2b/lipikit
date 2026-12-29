import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { createKit, createLipikitEditor, type Editor, type MediaAdapter } from '../../index';

import { insertFiles } from './files';
import { WaitingFiles } from './waiting-files';

let editors: Editor[] = [];
const make = (media: MediaAdapter) => {
  const kit = createKit({ adapters: { media } });
  const editor = createLipikitEditor({ kit, element: document.createElement('div') });
  editors.push(editor);
  return { kit, editor };
};

beforeAll(() => {
  // A picture that has "loaded" at once.
  vi.stubGlobal(
    'Image',
    class {
      onload: (() => void) | null = null;
      set src(_: string) {
        queueMicrotask(() => this.onload?.());
      }
    },
  );
});
afterEach(() => {
  editors.forEach((editor) => {
    editor.destroy();
  });
  editors = [];
});

/** Pastes a file the way the clipboard does. */
const paste = (editor: Editor, file: File) => {
  const data = { files: [file], getData: () => '' };
  const event = Object.assign(new Event('paste'), {
    clipboardData: data,
  }) as unknown as ClipboardEvent;
  return editor.view.someProp('handlePaste', (handler) => {
    const run = handler as unknown as (view: typeof editor.view, event: ClipboardEvent) => unknown;
    return run(editor.view, event);
  });
};

const png = () => new File(['x'], 'cat.png', { type: 'image/png' });
const settle = () => new Promise((done) => setTimeout(done, 10));

describe('uploading a file', () => {
  it('sends it as soon as it is added', async () => {
    const upload = vi.fn(() => Promise.resolve({ src: 'https://cdn.test/cat.png', id: '7' }));
    const { editor } = make({ upload });
    expect(paste(editor, png())).toBe(true);
    expect(editor.getHTML()).toContain('blob:');
    await settle();
    expect(upload).toHaveBeenCalledOnce();
    expect(editor.getHTML()).toContain('src="https://cdn.test/cat.png"');
    expect(editor.getHTML()).toContain('data-mediaid="7"');
    expect(editor.getHTML()).not.toContain('data-pending');
  });

  it('waits for uploadPending when asked to', async () => {
    const upload = vi.fn(() => Promise.resolve({ src: 'https://cdn.test/cat.png' }));
    const { editor } = make({ upload, uploadOn: 'save' });
    paste(editor, png());
    await settle();
    expect(upload).not.toHaveBeenCalled();
    const result = await editor.storage.lipikitMedia.uploadPending();
    expect(result).toEqual({ ok: true, html: editor.getHTML() });
    expect(result.ok && result.html).toContain('cdn.test');
  });

  it('shows why it failed and keeps the block for another try', async () => {
    const upload = vi.fn(() => Promise.reject(new Error('Storage is full')));
    const { editor } = make({ upload });
    paste(editor, png());
    await settle();
    expect(editor.getHTML()).toContain('data-failed="Storage is full"');
    const result = await editor.storage.lipikitMedia.uploadPending();
    expect(result).toMatchObject({ ok: false });
  });

  it('refuses a file that is not accepted and says so', () => {
    const { editor, kit } = make({ upload: () => Promise.resolve({ src: '' }) });
    const notify = vi.fn();
    editor.storage.lipikit.bridge = { ...editor.storage.lipikit.bridge, notify };
    const file = new File(['x'], 'a.svg', { type: 'image/svg+xml' });
    insertFiles(editor.view, [file], 0, {
      content: kit.content,
      t: kit.t,
      files: new WaitingFiles(),
      notify: (message) => editor.storage.lipikit.bridge.notify(message, 'error'),
    });
    expect(notify).toHaveBeenCalledWith("a.svg: This type of file can't be added.", 'error');
    expect(editor.getHTML()).not.toContain('figure');
  });
});
