import { Extension } from '@tiptap/core';
import { Plugin } from '@tiptap/pm/state';

import type { ContentConfig, MediaKind } from '../../content';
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
  /** The content rules of this editor. */
  content: ContentConfig | null;
  /** Opens the device's file window. */
  pickFiles: (kind: MediaKind) => void;
  /**
   * Sends the files that are only in this browser tab and gives the HTML with their stored
   * addresses. Call it before saving when `uploadOn` is `save`. Without an upload adapter it fails
   * while a file waits, so none is lost unseen.
   */
  uploadPending: () => Promise<UploadPendingResult>;
  /**
   * Uploads `file` in place of the picture at `pos`, such as after cropping it. Returns what is
   * wrong, or null.
   */
  replaceFile: (pos: number, file: File, size: { width: number; height: number }) => string | null;
}

declare module '@tiptap/core' {
  interface Storage {
    lipikitMedia: MediaStorage;
  }
}

/** Files of the device: the file window, paste, drop and the uploads. */
export const mediaFiles = ({ content, t, adapters, context, shared }: PluginContext) => {
  const upload = adapters.media?.upload;
  const eager = Boolean(upload) && (adapters.media?.uploadOn ?? 'insert') === 'insert';
  return Extension.create<object, MediaStorage>({
    name: 'lipikitMedia',
    addStorage: () => ({
      content,
      pickFiles: () => undefined,
      uploadPending: () => Promise.resolve({ ok: true, html: '' }),
      replaceFile: () => null,
    }),
    addProseMirrorPlugins() {
      const { editor, storage } = this;
      const files = new WaitingFiles();
      const uploader = createUploader({ editor, content, t, files, upload, shared });
      const fileContext: FileContext = {
        content,
        t,
        files,
        stores: Boolean(upload),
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
            // The style sheet says on each waiting block that nobody will store it.
            ...(upload ? {} : { attributes: { 'data-no-upload': '' } }),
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
