import {
  definePlugin,
  downloadFile,
  storedHTML,
  type LipikitPlugin,
  type ToolContext,
} from '@lipikit/core';
import { Extension, type Editor } from '@tiptap/core';
import { Plugin } from '@tiptap/pm/state';

import { looksLikeMarkdown, markdownToHtml } from './to-html';
import { htmlToMarkdown } from './to-markdown';

export { looksLikeMarkdown, markdownToHtml, type ToHtmlOptions } from './to-html';
export { htmlToMarkdown } from './to-markdown';

export interface MarkdownOptions {
  /** Plain text that is surely Markdown is formatted as it is pasted. */
  paste?: boolean;
  /** The name of the downloaded file. */
  fileName?: string;
}

const MESSAGES = {
  en: {
    'markdown.title': 'Markdown',
    'markdown.insert': 'Insert Markdown',
    'markdown.open': 'Open a Markdown file',
    'markdown.copy': 'Copy as Markdown',
    'markdown.download': 'Download as Markdown',
    'markdown.text': 'Markdown text',
    'markdown.add': 'Insert',
    'markdown.empty': 'Paste or write some Markdown first.',
    'markdown.copied': 'Copied as Markdown.',
    'markdown.copyFailed': 'The browser did not allow copying.',
    'markdown.openFailed': 'The file could not be read.',
  },
  bn: {
    'markdown.title': 'Markdown',
    'markdown.insert': 'Markdown বসান',
    'markdown.open': 'Markdown ফাইল খুলুন',
    'markdown.copy': 'Markdown হিসেবে কপি',
    'markdown.download': 'Markdown হিসেবে ডাউনলোড',
    'markdown.text': 'Markdown লেখা',
    'markdown.add': 'বসান',
    'markdown.empty': 'আগে কিছু Markdown পেস্ট বা টাইপ করুন।',
    'markdown.copied': 'Markdown হিসেবে কপি হয়েছে।',
    'markdown.copyFailed': 'ব্রাউজার কপি করতে দেয়নি।',
    'markdown.openFailed': 'ফাইলটি পড়া যায়নি।',
  },
};

/** What this editor can hold, so nothing is read into a form it would then drop. */
const reading = (editor: Editor) => ({
  math: 'inlineMath' in editor.schema.nodes,
  footnotes: 'footnote' in editor.schema.nodes,
});

/** The editor's text as Markdown. */
export const toMarkdown = ({ editor, content }: Pick<ToolContext, 'editor' | 'content'>) =>
  htmlToMarkdown(storedHTML(content, editor));

/** Puts Markdown in place of the selection; pictures go through the editor's usual paste. */
export function insertMarkdown(editor: Editor, markdown: string) {
  // An event of our own: without one the editor would try to make a clipboard event.
  const event = new Event('paste') as ClipboardEvent;
  editor.view.pasteHTML(markdownToHtml(markdown, reading(editor)), event);
}

function openFile(context: ToolContext) {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.md,.markdown,.txt,text/markdown,text/plain';
  input.onchange = () => {
    const file = input.files?.[0];
    if (!file) return;
    file.text().then(
      (text) => {
        const { editor, ui, t } = context;
        const replaces = !editor.isEmpty;
        editor.commands.selectAll();
        insertMarkdown(editor, text);
        if (replaces) ui.notify(t('dialog.replaced'), 'info');
      },
      () => {
        context.ui.notify(context.t('markdown.openFailed'), 'error');
      },
    );
  };
  input.click();
}

function download(context: ToolContext, fileName: string) {
  downloadFile(new Blob([toMarkdown(context)], { type: 'text/markdown' }), fileName);
}

function copy(context: ToolContext) {
  const { t, ui } = context;
  Promise.resolve()
    .then(() => navigator.clipboard.writeText(toMarkdown(context)))
    .then(
      () => {
        ui.notify(t('markdown.copied'), 'info');
      },
      () => {
        ui.notify(t('markdown.copyFailed'), 'error');
      },
    );
}

/** Markdown in and out: `plugins={[markdown()]}`. */
export function markdown({
  paste = true,
  fileName = 'document.md',
}: MarkdownOptions = {}): LipikitPlugin {
  const PasteMarkdown = Extension.create({
    name: 'pasteMarkdown',
    addProseMirrorPlugins() {
      const { editor } = this;
      return [
        new Plugin({
          props: {
            handlePaste: (view, event) => {
              const data = event.clipboardData;
              if (!data || data.getData('text/html')) return false;
              const text = data.getData('text/plain');
              if (view.state.selection.$from.parent.type.spec.code || !looksLikeMarkdown(text))
                return false;
              insertMarkdown(editor, text);
              return true;
            },
          },
        }),
      ];
    },
  });

  return definePlugin({
    name: 'markdown',
    messages: MESSAGES,
    extensions: () => (paste ? [PasteMarkdown] : []),
    tools: [
      {
        id: 'markdown',
        label: 'markdown.title',
        icon: 'markdown',
        section: 'tools',
        inMenu: true,
        listOnly: true,
        options: (context) => [
          {
            id: 'insert',
            label: context.t('markdown.insert'),
            run: () => {
              context.ui.openDialog('form', {
                title: 'markdown.insert',
                submitLabel: 'markdown.add',
                fields: [{ name: 'text', label: 'markdown.text', multiline: true, code: true }],
                validate: ({ text = '' }: Record<string, string>) =>
                  text.trim() ? null : 'markdown.empty',
                onSubmit: ({ text = '' }: Record<string, string>) => {
                  insertMarkdown(context.editor, text);
                },
              });
            },
          },
          {
            id: 'open',
            label: context.t('markdown.open'),
            run: () => {
              openFile(context);
            },
          },
          {
            id: 'copy',
            label: context.t('markdown.copy'),
            run: () => {
              copy(context);
            },
          },
          {
            id: 'download',
            label: context.t('markdown.download'),
            run: () => {
              download(context, fileName);
            },
          },
        ],
      },
    ],
  });
}
