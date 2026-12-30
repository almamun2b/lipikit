import {
  definePlugin,
  htmlBetween,
  replaceWithHtml,
  type FormRequest,
  type LipikitPlugin,
  type ToolContext,
  type ToolOption,
} from '@lipikit/core';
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
  /**
   * What it is about, as plain text, or as HTML with `format: 'html'`: the selected words, or the
   * text when nothing is selected. Empty when something new is asked for in an empty line.
   */
  text: string;
  /** Aborted when the author stops the answer or closes its window. */
  signal: AbortSignal;
}

export interface AiOptions {
  /**
   * Answers a request: call your own server, which holds the key of the model you use. Never put
   * a key in the page. Return the pieces one by one, such as with `textStream(response)`, and the
   * author sees the answer while it is written.
   */
  complete: (request: AiRequest) => Promise<string> | AsyncIterable<string>;
  /** Your own list in place of `AI_ACTIONS`. */
  actions?: readonly AiAction[];
  /**
   * What your model reads and writes. `text` (default) is plain text: with nothing selected it
   * works on the paragraph with the cursor, so pictures, tables and headings are never replaced.
   * `html` keeps headings, lists, links and styles, and works on all of the text.
   */
  format?: 'text' | 'html';
  /** Turns a plain answer into HTML, such as `markdownToHtml`; without it, its lines are kept. */
  toHtml?: (answer: string) => string;
}

/** The pieces of a streamed answer: `return textStream(await fetch('/api/write', …))`. */
export async function* textStream(response: Response): AsyncGenerator<string> {
  if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
  if (!response.body) return;
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return;
      yield value;
    }
  } finally {
    void reader.cancel();
  }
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
    'ai.place': 'Select some words, or put the cursor in a paragraph.',
    'ai.noAnswer': 'The assistant had nothing to say. Try again.',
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
    'ai.place': 'কিছু লেখা সিলেক্ট করুন, বা কোনো অনুচ্ছেদে কার্সর রাখুন।',
    'ai.noAnswer': 'সহকারী কিছু বলেনি। আবার চেষ্টা করুন।',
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

const KEEP_TAGS =
  'The text is HTML. Answer with HTML only, and keep its tags, attributes, links and pictures.';

/** Models like to put HTML in a fence. */
const unfenced = (answer: string) =>
  answer
    .trim()
    .replace(/^```(?:html)?\s*\n/i, '')
    .replace(/\n?```$/, '');

interface Place {
  from: number;
  to: number;
  text: string;
}

/** An AI writing assistant that asks your model: `plugins={[ai({ complete })]}`. */
export function ai({
  complete,
  actions = AI_ACTIONS,
  format = 'text',
  toHtml = textToHtml,
}: AiOptions): LipikitPlugin {
  const html = format === 'html';

  const placeOf = (editor: Editor, append: boolean): Place | null => {
    const { selection, doc } = editor.state;
    const { $from, empty } = selection;
    const place = (from: number, to: number) => ({
      from,
      to,
      text: html ? htmlBetween(editor, from, to) : doc.textBetween(from, to, '\n\n').trim(),
    });
    if (!empty) {
      const chosen = place(selection.from, selection.to);
      // A picture says nothing, and must not be written over.
      return chosen.text ? chosen : null;
    }
    const { parent } = $from;
    // An empty line is where something new is written.
    if (append || (html && parent.content.size)) return place(0, doc.content.size);
    return parent.isTextblock ? place($from.start(), $from.end()) : null;
  };

  /** Puts the accepted answer in its place. */
  const put = (editor: Editor, { from, to }: Place, answer: string, append: boolean) => {
    const written = html ? unfenced(answer) : toHtml(answer);
    editor.commands.focus();
    // Paragraphs added after the words go after their block, not into its last line.
    if (append && (html || /^<(?!br|span|strong|em|a )/.test(written))) {
      const $to = editor.state.doc.resolve(to);
      const after = $to.depth ? $to.after(1) : to;
      replaceWithHtml(editor, after, after, written);
      return;
    }
    if (html) {
      replaceWithHtml(editor, from, to, written);
      return;
    }
    if (append) {
      editor.commands.setTextSelection(to);
      editor.view.dispatch(editor.state.tr.insertText(' '));
    } else editor.commands.setTextSelection({ from, to });
    // As if pasted: `insertContent` would take a line of text for itself, entities and all.
    editor.view.pasteHTML(written, new Event('paste') as ClipboardEvent);
  };

  const ask = (
    context: ToolContext,
    instruction: string,
    { append = false, anew = false }: { append?: boolean | undefined; anew?: boolean } = {},
  ) => {
    const { editor, ui, t } = context;
    const place = placeOf(editor, append);
    if (!place || (!place.text && !anew)) {
      ui.notify(t(editor.isEmpty ? 'ai.empty' : 'ai.place'), 'info');
      return;
    }
    // The words move while the answer is on its way and read.
    const follow = ({
      transaction,
    }: {
      transaction: { mapping: { map: (p: number) => number } };
    }) => {
      place.from = transaction.mapping.map(place.from);
      place.to = transaction.mapping.map(place.to);
    };
    const { text } = place;
    editor.on('transaction', follow);
    ui.openDialog('form', {
      title: 'ai.review',
      submitLabel: 'ai.accept',
      fillLabel: 'ai.working',
      fields: [{ name: 'answer', label: 'ai.answer', multiline: true, html }],
      fill: async (set, signal) => {
        set({ answer: '' });
        let answer = '';
        try {
          const coming = complete({
            instruction: html && text ? `${instruction} ${KEEP_TAGS}` : instruction,
            text,
            signal,
          });
          if (Symbol.asyncIterator in coming)
            for await (const piece of coming) {
              if (signal.aborted) return;
              answer += piece;
              set({ answer: html ? unfenced(answer) : answer });
            }
          else answer = await coming;
        } catch (error) {
          if (signal.aborted) return;
          console.warn('Lipikit: the assistant failed.', error);
          throw new Error(t('ai.failed'), { cause: error });
        }
        if (!answer.trim()) throw new Error(t('ai.noAnswer'));
        set({ answer: html ? unfenced(answer) : answer.trim() });
      },
      validate: ({ answer = '' }) => (answer.trim() ? null : 'ai.noAnswer'),
      onSubmit: ({ answer = '' }) => {
        editor.off('transaction', follow);
        if (!editor.isDestroyed) put(editor, place, answer, append);
      },
      onCancel: () => {
        editor.off('transaction', follow);
      },
    } satisfies FormRequest);
  };

  const askOwn = (context: ToolContext) => {
    context.ui.openDialog('form', {
      title: 'ai.ask',
      submitLabel: 'ai.run',
      fields: [{ name: 'instruction', label: 'ai.instruction', multiline: true }],
      validate: ({ instruction = '' }: Record<string, string>) =>
        instruction.trim() ? null : context.t('ai.empty'),
      onSubmit: ({ instruction = '' }: Record<string, string>) => {
        ask(context, instruction.trim(), { anew: true });
      },
    });
  };

  const options = (context: ToolContext): ToolOption[] => [
    ...actions.map(({ id, label, instruction, append }) => ({
      id,
      label: context.t(label),
      run: () => {
        ask(context, instruction, { append });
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
    key: JSON.stringify([format, actions]),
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
