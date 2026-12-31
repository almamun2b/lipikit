import { closeHistory } from '@tiptap/pm/history';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import {
  createKit,
  createLipikitEditor,
  handOver,
  insertMedia,
  storedHTML,
  type Editor,
  type MediaAdapter,
  type RichDoc,
} from '../../index';

import { insertFiles } from './files';
import { WaitingFiles } from './waiting-files';

let editors: Editor[] = [];
const make = (media?: MediaAdapter, content: string | RichDoc = '') => {
  const kit = createKit(media ? { adapters: { media } } : {});
  const editor = createLipikitEditor({ kit, content, element: document.createElement('div') });
  editors.push(editor);
  return { kit, editor };
};

beforeAll(() => {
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

/** jsdom has no `ClipboardEvent`. */
const pasted = () => new Event('paste') as ClipboardEvent;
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
      stores: true,
      notify: (message) => editor.storage.lipikit.bridge.notify(message, 'error'),
    });
    expect(notify).toHaveBeenCalledWith("a.svg: This type of file can't be added.", 'error');
    expect(editor.getHTML()).not.toContain('figure');
  });

  it('shows a file nobody will store, and never says it was saved', async () => {
    const { editor, kit } = make();
    expect(paste(editor, png())).toBe(true);
    await settle();
    expect(editor.getHTML()).toContain('blob:');
    expect(editor.view.dom.hasAttribute('data-no-upload')).toBe(true);
    expect(storedHTML(kit.content, editor)).not.toContain('blob:');
    const result = await editor.storage.lipikitMedia.uploadPending();
    expect(result).toEqual({ ok: false, error: expect.stringContaining('1 file(s)') as string });
    editor.commands.setContent('<p>x</p>');
    await settle();
    expect(await editor.storage.lipikitMedia.uploadPending()).toMatchObject({ ok: true });
  });

  it('stores a picture written into the text itself', async () => {
    const upload = vi.fn((file: File) => Promise.resolve({ src: `https://cdn.test/${file.name}` }));
    const { editor, kit } = make(
      { upload },
      '<p>x</p><img src="data:image/png;base64,AAAA" alt="dot">',
    );
    await settle();
    expect(storedHTML(kit.content, editor)).toContain(
      '<img src="https://cdn.test/dot.png" alt="dot">',
    );
  });

  it('keeps the type of such a picture, and refuses one the rules refuse', async () => {
    const upload = vi.fn((file: File) => Promise.resolve({ src: `https://cdn.test/${file.name}` }));
    const { editor, kit } = make(
      { upload },
      '<img src="data:image/gif;base64,AAAA" alt="wave">' +
        '<img src="data:image/svg+xml,%3Csvg%3E%E0%A6%95%3C/svg%3E" alt="drawing.png">',
    );
    await settle();
    expect(upload.mock.calls.map(([file]) => file.name)).toEqual(['wave.gif']);
    expect(storedHTML(kit.content, editor)).toContain('wave.gif');
    expect(await editor.storage.lipikitMedia.uploadPending()).toMatchObject({ ok: false });

    let pastedHtml = '<img src="data:image/svg+xml,%3Csvg/%3E" alt="x">';
    editor.view.someProp('transformPastedHTML', (change) => {
      pastedHtml = change(pastedHtml, editor.view);
    });
    expect(pastedHtml).toContain('data-failed="This type of file can\'t be added."');
  });

  it('refuses a picture in the text that is too large', async () => {
    const upload = vi.fn(() => Promise.resolve({ src: 'https://cdn.test/a.png' }));
    const kit = createKit({
      adapters: { media: { upload } },
      content: { media: { maxSize: { image: 2 } } },
    });
    const editor = createLipikitEditor({
      kit,
      content: '<img src="data:image/png;base64,AAAA" alt="dot">',
      element: document.createElement('div'),
    });
    editors.push(editor);
    await settle();
    expect(upload).not.toHaveBeenCalled();
    expect(editor.getHTML()).toContain('too large');
  });

  it('hands a waiting file to the editor that takes over', async () => {
    const upload = () => Promise.resolve({ src: 'https://cdn.test/cat.png' });
    const first = make({ upload, uploadOn: 'save' });
    paste(first.editor, png());
    const text = handOver(first.editor);
    first.editor.destroy();
    const next = make({ upload, uploadOn: 'save' }, text);
    await settle();
    expect(await next.editor.storage.lipikitMedia.uploadPending()).toMatchObject({ ok: true });
    expect(storedHTML(next.kit.content, next.editor)).toContain('https://cdn.test/cat.png');
  });

  it('puts files of a library in, and refuses an address the rules don’t allow', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { editor, kit } = make(undefined, '<p>text</p>');
    editor.commands.setTextSelection(3);
    expect(
      insertMedia(editor, 'image', [
        { src: '/a.png', alt: 'A', id: '1', caption: 'C' },
        { src: 'https://a.test/b.png' },
      ]),
    ).toBe(true);
    const html = storedHTML(kit.content, editor);
    expect(html).toMatch(/^<p>text<\/p><figure[^>]*data-mediaid="1".*<figcaption>C.*b\.png/);
    expect(insertMedia(editor, 'video', { src: 'https://youtu.be/dQw4w9WgXcQ' })).toBe(true);
    expect(insertMedia(editor, 'audio', { src: '/a.mp3', alt: 'Song' })).toBe(true);
    expect(storedHTML(kit.content, editor)).toMatch(/youtube-nocookie.*aria-label="Song"/);
    for (const src of ['javascript:alert(1)', 'blob:x', 'http://a.test/x.png'])
      expect(insertMedia(editor, 'image', { src }), src).toBe(false);
    warn.mockRestore();
  });

  it('keeps a player that is cut and pasted, and drops the frame of any other site', () => {
    const player = 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ';
    const { editor, kit } = make(undefined, `<iframe src="${player}"></iframe>`);
    const copied = editor.getHTML();
    editor.commands.setContent('');
    editor.view.pasteHTML(copied, pasted());
    expect(storedHTML(kit.content, editor)).toContain(`src="${player}"`);
    editor.commands.setContent('');
    editor.view.pasteHTML('<p>a</p><iframe src="https://evil.test/x"></iframe>', pasted());
    expect(storedHTML(kit.content, editor)).not.toContain('iframe');
  });

  it('says so when the upload gives an address the rules don’t allow', async () => {
    const { editor, kit } = make({ upload: () => Promise.resolve({ src: 'http://a.test/x.png' }) });
    paste(editor, png());
    await settle();
    expect(editor.getHTML()).toContain('data-failed="This address');
    expect(storedHTML(kit.content, editor)).not.toContain('http://a.test');
    expect(await editor.storage.lipikitMedia.uploadPending()).toMatchObject({ ok: false });
  });

  it('sends three at a time, and the rest in turn', async () => {
    const waiting: (() => void)[] = [];
    let sent = 0;
    const upload = () =>
      new Promise<{ src: string }>((done) => {
        const src = `https://cdn.test/${++sent}.png`;
        waiting.push(() => {
          done({ src });
        });
      });
    const { editor } = make({ upload });
    for (let i = 0; i < 5; i += 1) paste(editor, png());
    await settle();
    expect(waiting).toHaveLength(3);
    const saved = editor.storage.lipikitMedia.uploadPending();
    waiting[0]!();
    await settle();
    expect(waiting).toHaveLength(4);
    for (let i = 1; i < 5; i += 1) {
      waiting[i]!();
      await settle();
    }
    expect(await saved).toMatchObject({ ok: true });
    expect(sent).toBe(5);
  });

  it('stops sending a file whose block is removed, and sends it when undo brings it back', async () => {
    const signals: AbortSignal[] = [];
    const upload = vi.fn(
      (_: File, { signal }: { signal: AbortSignal }) =>
        new Promise<{ src: string }>((done, fail) => {
          signals.push(signal);
          signal.addEventListener('abort', () => {
            fail(new Error('stopped'));
          });
          if (signals.length > 1) done({ src: 'https://cdn.test/cat.png' });
        }),
    );
    const { editor } = make({ upload });
    paste(editor, png());
    await settle();
    editor.view.dispatch(closeHistory(editor.state.tr));
    editor.commands.selectAll();
    editor.commands.deleteSelection();
    await settle();
    expect(signals[0]!.aborted).toBe(true);
    editor.commands.undo();
    await settle();
    expect(upload).toHaveBeenCalledTimes(2);
    expect(editor.getHTML()).toContain('src="https://cdn.test/cat.png"');
    expect(editor.getHTML()).not.toContain('data-failed');
  });
});
