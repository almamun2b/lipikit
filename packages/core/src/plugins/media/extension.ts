import { Extension, type Editor } from '@tiptap/core';
import { Plugin } from '@tiptap/pm/state';

import type { MediaKind } from '../../content';
import type { PluginContext } from '../../kernel/types';

import {
  cleanPastedHtml,
  handleDrop,
  handlePaste,
  pickFiles,
  replaceWithFile,
  type FileContext,
} from './files';
import { createUploader, type UploadPendingResult } from './uploads';
import { WaitingFiles } from './waiting-files';

export interface MediaStorage {
  /** Opens the device's file window; does nothing without an upload adapter. */
  pickFiles: (kind: MediaKind) => void;
  /**
   * Sends the files that are only in this browser tab and gives the HTML with their stored
   * addresses. Call it before saving when `uploadOn` is `save`.
   */
  uploadPending: () => Promise<UploadPendingResult>;
  /**
   * Uploads `file` in place of the picture at `pos`, such as after cropping it. Returns what is
   * wrong, or null. Does nothing without an upload adapter.
   */
  replaceFile: (pos: number, file: File, size: { width: number; height: number }) => string | null;
}

declare module '@tiptap/core' {
  interface Storage {
    lipikitMedia: MediaStorage;
  }
}

const htmlOf = (editor: Editor) => (editor.isEmpty ? '' : editor.getHTML());

/** Files of the device: the file window, paste, drop and the uploads. */
export const mediaFiles = ({ content, t, adapters, context, shared }: PluginContext) => {
  const upload = adapters.media?.upload;
  const eager = (adapters.media?.uploadOn ?? 'insert') === 'insert';
  return Extension.create<object, MediaStorage>({
    name: 'lipikitMedia',
    addStorage: () => ({
      pickFiles: () => undefined,
      uploadPending: () => Promise.resolve({ ok: true, html: '' }),
      replaceFile: () => null,
    }),
    addProseMirrorPlugins() {
      const { editor, storage } = this;
      storage.uploadPending = () => Promise.resolve({ ok: true, html: htmlOf(editor) });
      if (!upload) return [];
      const files = new WaitingFiles();
      const uploader = createUploader({ editor, content, t, files, upload, shared });
      const fileContext: FileContext = {
        content,
        t,
        files,
        notify: (message) => {
          context(editor).ui.notify(message, 'error');
        },
      };
      storage.pickFiles = (kind) => {
        pickFiles(editor, kind, fileContext);
      };
      storage.uploadPending = uploader.uploadAll;
      storage.replaceFile = (pos, file, size) =>
        replaceWithFile(editor.view, pos, file, size, fileContext);

      let queued = false;
      // After the current change, so a transaction is never sent from inside one.
      const sync = () => {
        if (queued) return;
        queued = true;
        queueMicrotask(() => {
          queued = false;
          if (editor.isDestroyed) return;
          uploader.scan();
          if (eager) uploader.sendNew();
        });
      };

      return [
        new Plugin({
          props: {
            handlePaste: (view, event) => handlePaste(view, event, fileContext),
            handleDrop: (view, event, _slice, moved) =>
              handleDrop(view, event, Boolean(moved), fileContext),
            transformPastedHTML: (html) => cleanPastedHtml(html, fileContext),
          },
          view: () => {
            files.open();
            sync();
            return {
              update: (view, previous) => {
                if (!view.state.doc.eq(previous.doc)) sync();
              },
              destroy: () => {
                // The plugin views are also rebuilt when plugins change, not only at the end.
                files.close();
                if (editor.isDestroyed) uploader.destroy();
              },
            };
          },
        }),
      ];
    },
  });
};
