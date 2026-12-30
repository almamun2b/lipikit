import {
  definePlugin,
  downloadFile,
  storedJSON,
  type LipikitPlugin,
  type ToolContext,
} from '@lipikit/core';
import type { Editor } from '@tiptap/core';

import type { DocxOptions } from './export';
import type { ImportOptions } from './import';

export type { DocxOptions, FetchImage } from './export';
export type { ImportOptions } from './import';

export interface WordOptions extends DocxOptions, Pick<ImportOptions, 'styleMap'> {
  /** The name of the downloaded file. */
  fileName?: string;
}

const MESSAGES = {
  en: {
    'docx.title': 'Word',
    'docx.open': 'Open a Word file',
    'docx.download': 'Download as Word',
    'docx.openFailed': 'The file is not a Word document that can be read.',
    'docx.saveFailed': 'The Word file could not be made.',
  },
  bn: {
    'docx.title': 'Word',
    'docx.open': 'Word ফাইল খুলুন',
    'docx.download': 'Word হিসেবে ডাউনলোড',
    'docx.openFailed': 'ফাইলটি পড়ার মতো Word ডকুমেন্ট নয়।',
    'docx.saveFailed': 'Word ফাইল তৈরি করা যায়নি।',
  },
};

const TYPE = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

/** Puts a Word file's text in place of the document. The reader is loaded when first needed. */
export async function openDocx(editor: Editor, file: Blob, options: ImportOptions = {}) {
  const { docxToHtml } = await import('./import');
  const html = await docxToHtml(await file.arrayBuffer(), {
    pageBreaks: 'pageBreak' in editor.schema.nodes,
    footnotes: 'footnote' in editor.schema.nodes,
    ...options,
  });
  // An event of our own: without one the editor would try to make a clipboard event.
  editor.chain().focus().selectAll().run();
  editor.view.pasteHTML(html, new Event('paste') as ClipboardEvent);
}

function open(context: ToolContext, options: WordOptions) {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = `.docx,${TYPE}`;
  input.onchange = () => {
    const file = input.files?.[0];
    if (!file) return;
    const { editor, ui, t } = context;
    const replaces = !editor.isEmpty;
    openDocx(editor, file, options.styleMap ? { styleMap: options.styleMap } : {}).then(
      () => {
        if (replaces) ui.notify(t('dialog.replaced'), 'info');
      },
      () => {
        ui.notify(t('docx.openFailed'), 'error');
      },
    );
  };
  input.click();
}

async function download({ editor, content, t, ui }: ToolContext, options: WordOptions) {
  try {
    const { toDocx } = await import('./export');
    const blob = await toDocx(storedJSON(content, editor), options);
    downloadFile(blob, options.fileName ?? 'document.docx');
  } catch {
    ui.notify(t('docx.saveFailed'), 'error');
  }
}

/** Word files in and out: `plugins={[word()]}`. */
export function word(options: WordOptions = {}): LipikitPlugin {
  return definePlugin({
    name: 'docx',
    messages: MESSAGES,
    tools: [
      {
        id: 'word',
        label: 'docx.title',
        icon: 'word',
        section: 'tools',
        inMenu: true,
        listOnly: true,
        options: (context) => [
          {
            id: 'open',
            label: context.t('docx.open'),
            run: () => {
              open(context, options);
            },
          },
          {
            id: 'download',
            label: context.t('docx.download'),
            run: () => {
              void download(context, options);
            },
          },
        ],
      },
    ],
  });
}
