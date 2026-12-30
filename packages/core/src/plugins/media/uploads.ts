import type { Editor } from '@tiptap/core';
import type { Node } from '@tiptap/pm/model';

import { isMediaSrc, mediaKindOf, type ContentConfig } from '../../content';
import type { Translate } from '../../i18n/translate';
import { findByBlock } from '../../kernel/by-block';
import type { MediaAdapter, MediaItem } from '../../kernel/types';

import { FILE_NODES } from './element';
import { fromAddress, fromDataUri, isOwnId, type WaitingFiles } from './waiting-files';

const AT_ONCE = 3;
const PATIENCE = 5000;

export type UploadPendingResult = { ok: true; html: string } | { ok: false; error: string };

type Attrs = Record<string, string>;
const text = (node: Node, name: string) => String(node.attrs[name] ?? '');

/**
 * Loads a picture before the text shows it under this address. Until a new address has loaded a
 * picture is 0 high, and everything under it jumps.
 */
const loaded = (src: string) =>
  new Promise<void>((done) => {
    const image = new Image();
    const stop = setTimeout(done, PATIENCE);
    image.onload = image.onerror = () => {
      clearTimeout(stop);
      done();
    };
    image.src = src;
  });

const nowStored = ({ id, src }: MediaItem): Attrs => ({
  ...{ pending: '', source: '', name: '', progress: '', failed: '' },
  mediaId: id ?? '',
  src,
});

export interface UploaderOptions {
  editor: Editor;
  content: ContentConfig;
  t: Translate;
  files: WaitingFiles;
  upload: MediaAdapter['upload'];
  /** Others edit the text too: their waiting blocks are theirs to send. */
  shared?: boolean;
}

/** The blocks with a file on its way. Looked for after every change, so block by block. */
const waitingBlocks = findByBlock(
  (node) => FILE_NODES.includes(node.type.name) && Boolean(text(node, 'pending')),
);

export function createUploader(options: UploaderOptions) {
  const { editor, content, t, files, upload, shared = false } = options;
  const loading = new Map<string, Promise<void>>();
  const sending = new Map<string, Promise<void>>();
  const abort = new AbortController();

  const patch = (change: (id: string, node: Node) => Attrs | null) => {
    if (editor.isDestroyed) return;
    const { tr } = editor.state;
    for (const { node, pos } of waitingBlocks(editor.state.doc)) {
      const id = text(node, 'pending');
      if (shared && !isOwnId(id)) continue;
      for (const [name, value] of Object.entries(change(id, node) ?? {}))
        if (name in node.attrs && node.attrs[name] !== value) tr.setNodeAttribute(pos, name, value);
    }
    if (tr.docChanged) editor.view.dispatch(tr.setMeta('addToHistory', false));
  };
  const patchOne = (id: string, attrs: Attrs) => {
    patch((other) => (other === id ? attrs : null));
  };

  const load = (id: string, source: string, name: string) => {
    const job = (
      source.startsWith('data:')
        ? Promise.resolve().then(() => fromDataUri(source, name))
        : fromAddress(source, name)
    )
      .then(
        async (file) => {
          const src = files.add(id, file);
          await loaded(src);
          return { src, source: '' };
        },
        () => ({ failed: t('file.unreachable') }),
      )
      .then((attrs) => {
        loading.delete(id);
        patchOne(id, attrs);
      });
    loading.set(id, job);
  };

  const scan = () => {
    patch((id, node) => {
      const media = files.stored(id);
      if (media) return nowStored(media);
      const file = files.get(id);
      if (file) return { src: file.url, source: '' };
      if (text(node, 'failed') || loading.has(id)) return null;
      const source = text(node, 'source');
      if (!source) return { failed: t('file.lost') };
      load(id, source, text(node, 'name') || text(node, 'alt'));
      return null;
    });
  };

  const send = async (id: string) => {
    const waiting = files.get(id);
    if (!waiting || !upload) return;
    const kind = mediaKindOf(content, waiting.file);
    patchOne(id, { progress: '0', failed: '' });
    try {
      const media = await upload(waiting.file, {
        kind,
        signal: abort.signal,
        onProgress: (percent) => {
          patchOne(id, { progress: String(Math.round(percent)) });
        },
      });
      if (!isMediaSrc(content, media.src)) throw new Error(t('file.address'));
      if (kind === 'image') await loaded(media.src);
      files.keep(id, media);
      patchOne(id, nowStored(media));
    } catch (error) {
      patchOne(id, {
        failed: error instanceof Error && error.message ? error.message : t('file.failed'),
        progress: '',
      });
    }
  };

  const sendOnce = (id: string) => {
    const running = sending.get(id);
    if (running) return running;
    const job = send(id).finally(() => sending.delete(id));
    sending.set(id, job);
    return job;
  };

  const waitingIds = () => {
    const ids = new Map<string, string>();
    patch((id, node) => {
      ids.set(id, text(node, 'failed'));
      return null;
    });
    return ids;
  };

  const sendNew = () => {
    for (const [id, failed] of waitingIds())
      if (!failed && !sending.has(id) && files.get(id)) void sendOnce(id);
  };

  const uploadAll = async (): Promise<UploadPendingResult> => {
    await Promise.all(loading.values());
    scan();
    const { size } = waitingIds();
    if (!upload && size) return { ok: false, error: t('file.noUpload', { count: size }) };
    const tried = new Set<string>();
    for (;;) {
      // Again until nothing is left: something can be pasted meanwhile.
      const queue = [...waitingIds().keys()].filter((id) => !tried.has(id));
      if (!queue.length) break;
      const work = async () => {
        for (let id = queue.shift(); id; id = queue.shift()) {
          tried.add(id);
          await sendOnce(id);
        }
      };
      await Promise.all(Array.from({ length: AT_ONCE }, work));
    }
    if (editor.isDestroyed) return { ok: false, error: t('file.closed') };
    const failures = [...waitingIds().values()];
    const [reason] = failures;
    if (reason !== undefined)
      return {
        ok: false,
        error: t('file.unsaved', { count: failures.length, reason: reason || t('file.lost') }),
      };
    return { ok: true, html: editor.isEmpty ? '' : editor.getHTML() };
  };

  return {
    scan,
    sendNew,
    uploadAll,
    destroy: () => {
      abort.abort();
    },
  };
}
