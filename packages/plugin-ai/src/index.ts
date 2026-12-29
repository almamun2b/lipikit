import { definePlugin, type LipikitPlugin, type ToolContext, type ToolOption } from '@lipikit/core';
import type { Editor } from '@tiptap/core';

/** One thing the assistant can be asked to do with the text. */
export interface AiAction {
  id: string;
  /** A message key, or the text itself. */
  label: string;
  /** What your model is told. */
  instruction: string;
  /** Writes after the text instead of replacing it. */
  append?: boolean;
}

export interface AiRequest {
  instruction: string;
  /** The selected words, or all of the text when nothing is selected. */
  text: string;
  /** Aborted when another request is made or the editor goes away. */
  signal: AbortSignal;
}

export interface AiOptions {
  /**
   * Answers a request: call your own server, which holds the key of the model you use. Never put
   * a key in the page.
   */
  complete: (request: AiRequest) => Promise<string>;
  /** Your own list in place of `AI_ACTIONS`. */
  actions?: readonly AiAction[];
  /** Turns the answer into HTML, such as `markdownToHtml`; by default it is taken as plain text. */
  toHtml?: (answer: string) => string;
}

export const AI_ACTIONS: readonly AiAction[] = [
  {
    id: 'improve',
    label: 'ai.improve',
    instruction: 'Improve the writing. Keep the meaning and the language.',
  },
  {
    id: 'fix',
    label: 'ai.fix',
    instruction: 'Correct spelling and grammar only. Keep the language.',
  },
  { id: 'shorter', label: 'ai.shorter', instruction: 'Make this shorter. Keep the language.' },
  {
    id: 'longer',
    label: 'ai.longer',
    instruction: 'Make this longer and more detailed. Keep the language.',
  },
  {
    id: 'summarize',
    label: 'ai.summarize',
    instruction: 'Summarize this in a few sentences, in its language.',
    append: true,
  },
  {
    id: 'continue',
    label: 'ai.continue',
    instruction: 'Continue this text in the same voice and language. Give only the new text.',
    append: true,
  },
  { id: 'english', label: 'ai.english', instruction: 'Translate this into English.' },
  { id: 'bangla', label: 'ai.bangla', instruction: 'Translate this into Bangla.' },
];

const MESSAGES = {
  en: {
    'ai.title': 'AI assistant',
    'ai.improve': 'Improve writing',
    'ai.fix': 'Fix spelling and grammar',
    'ai.shorter': 'Make shorter',
    'ai.longer': 'Make longer',
    'ai.summarize': 'Summarize',
    'ai.continue': 'Continue writing',
    'ai.english': 'Translate to English',
    'ai.bangla': 'Translate to Bangla',
    'ai.ask': 'Ask for something else',
    'ai.instruction': 'What should be done?',
    'ai.run': 'Ask',
    'ai.review': 'Review the answer',
    'ai.answer': 'Answer',
    'ai.accept': 'Use this',
    'ai.working': 'The assistant is writing…',
    'ai.empty': 'Write something first.',
    'ai.failed': 'The assistant could not answer.',
  },
  bn: {
    'ai.title': 'AI সহকারী',
    'ai.improve': 'লেখা আরও ভালো করুন',
    'ai.fix': 'বানান ও ব্যাকরণ ঠিক করুন',
    'ai.shorter': 'ছোট করুন',
    'ai.longer': 'বড় করুন',
    'ai.summarize': 'সারাংশ করুন',
    'ai.continue': 'লেখা চালিয়ে যান',
    'ai.english': 'ইংরেজিতে অনুবাদ',
    'ai.bangla': 'বাংলায় অনুবাদ',
    'ai.ask': 'অন্য কিছু বলুন',
    'ai.instruction': 'কী করতে হবে?',
    'ai.run': 'বলুন',
    'ai.review': 'উত্তর দেখে নিন',
    'ai.answer': 'উত্তর',
    'ai.accept': 'এটি ব্যবহার করুন',
    'ai.working': 'সহকারী লিখছে…',
    'ai.empty': 'আগে কিছু লিখুন।',
    'ai.failed': 'সহকারী উত্তর দিতে পারেনি।',
  },
};

const escape = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Plain text as the editor reads it: one line stays in its line, more become paragraphs. */
function textToHtml(text: string) {
  const parts = text.trim().split(/\n{2,}/);
  const lines = parts.map((part) => escape(part).replace(/\n/g, '<br>'));
  return lines.length === 1 ? lines[0]! : lines.map((line) => `<p>${line}</p>`).join('');
}

const running = new WeakMap<Editor, AbortController>();

/** An AI writing assistant that asks your model: `plugins={[ai({ complete })]}`. */
export function ai({
  complete,
  actions = AI_ACTIONS,
  toHtml = textToHtml,
}: AiOptions): LipikitPlugin {
  const ask = async (context: ToolContext, instruction: string, append = false) => {
    const { editor, ui, t } = context;
    const { selection, doc } = editor.state;
    const whole = selection.empty;
    let from = whole ? 0 : selection.from;
    let to = whole ? doc.content.size : selection.to;
    const text = doc.textBetween(from, to, '\n\n').trim();
    if (!text) {
      ui.notify(t('ai.empty'), 'info');
      return;
    }

    running.get(editor)?.abort();
    const abort = new AbortController();
    running.set(editor, abort);
    // The words move while the answer is on its way and read.
    const follow = ({
      transaction,
    }: {
      transaction: { mapping: { map: (p: number) => number } };
    }) => {
      from = transaction.mapping.map(from);
      to = transaction.mapping.map(to);
    };
    editor.on('transaction', follow);
    ui.notify(t('ai.working'), 'info');
    try {
      const answer = await complete({ instruction, text, signal: abort.signal });
      if (abort.signal.aborted || editor.isDestroyed || !answer.trim()) return;
      ui.openDialog('form', {
        title: 'ai.review',
        submitLabel: 'ai.accept',
        fields: [{ name: 'answer', label: 'ai.answer', multiline: true, value: answer.trim() }],
        onSubmit: ({ answer: kept = '' }: Record<string, string>) => {
          editor.off('transaction', follow);
          if (!kept.trim()) return;
          const html = toHtml(kept);
          const chain = editor.chain().focus();
          // Paragraphs added after the words go after their block, not into its last line.
          if (append && /^<(?!br|span|strong|em|a )/.test(html)) {
            const $to = editor.state.doc.resolve(to);
            chain.insertContentAt($to.depth ? $to.after(1) : to, html).run();
            return;
          }
          if (!append) chain.setTextSelection({ from, to }).run();
          else {
            chain.setTextSelection(to).run();
            editor.view.dispatch(editor.state.tr.insertText(' '));
          }
          // As if pasted: `insertContent` would take a line of text for itself, entities and all.
          editor.view.pasteHTML(html, new Event('paste') as ClipboardEvent);
        },
      });
    } catch {
      if (!abort.signal.aborted) {
        editor.off('transaction', follow);
        ui.notify(t('ai.failed'), 'error');
      }
    }
  };

  const askOwn = (context: ToolContext) => {
    context.ui.openDialog('form', {
      title: 'ai.ask',
      submitLabel: 'ai.run',
      fields: [{ name: 'instruction', label: 'ai.instruction', multiline: true }],
      validate: ({ instruction = '' }: Record<string, string>) =>
        instruction.trim() ? null : context.t('ai.empty'),
      onSubmit: ({ instruction = '' }: Record<string, string>) => {
        void ask(context, instruction.trim());
      },
    });
  };

  const options = (context: ToolContext): ToolOption[] => [
    ...actions.map(({ id, label, instruction, append }) => ({
      id,
      label: context.t(label),
      run: () => {
        void ask(context, instruction, append);
      },
    })),
    {
      id: 'ask',
      label: context.t('ai.ask'),
      run: () => {
        askOwn(context);
      },
    },
  ];

  return definePlugin({
    name: 'ai',
    messages: MESSAGES,
    tools: [
      {
        id: 'ai',
        label: 'ai.title',
        icon: 'ai',
        section: 'tools',
        inMenu: true,
        listOnly: true,
        shortcut: 'Mod+J',
        isDisabled: ({ editor }) => !editor.isEditable,
        options,
        run: askOwn,
      },
    ],
    blocks: [
      {
        id: 'ai',
        label: 'ai.title',
        keywords: 'ai assistant write generate',
        icon: 'ai',
        run: (context, range) => {
          if (range) context.editor.chain().focus().deleteRange(range).run();
          askOwn(context);
        },
      },
    ],
  });
}
