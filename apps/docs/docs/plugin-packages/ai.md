---
slug: /ai
title: AI writing assistant
description: 'Add an AI assistant to the Lipikit rich text editor with your own model: improve, fix grammar, shorten, translate and continue writing.'
keywords: [AI rich text editor, AI writing assistant, LLM editor]
---

`@lipikit/plugin-ai` adds a writing assistant that asks **your** model. The editor calls a function
you write; you call your server; your server holds the key.

Try it, and copy the code: [demo](/demos/plugins/ai).

```bash
npm install @lipikit/plugin-ai
```

```tsx
import { ai, textStream } from '@lipikit/plugin-ai';
import { LipikitEditor } from '@lipikit/react';

const plugins = [
  ai({
    async *complete({ instruction, text, signal }) {
      yield* textStream(
        await fetch('/api/write', {
          method: 'POST',
          body: JSON.stringify({ instruction, text }),
          signal,
        }),
      );
    },
  }),
];

export const Write = () => <LipikitEditor plugins={plugins} />;
```

**AI assistant** in the `+` menu (also the `/` menu and `Mod+J`) improves, fixes, shortens,
lengthens, summarizes, continues and translates, or takes an instruction of your own. It works on
the selected words, or on the paragraph with the cursor when nothing is selected; **Summarize** and
**Continue writing** read all of the text and add below it. The answer is shown while it is written.
The writer can stop it, ask again, change it, use it or drop it. Undo brings the old text back.

`complete` may also return a promise of the whole answer. Its window then waits for it.

## Keeping the formatting

By default your model gets plain text and gives plain text. With `format: 'html'` it gets the HTML
of the selection, or of all of the text, is told to keep the tags, and its answer is read by the
[content rules](../customise/content-rules.md) of your editor. Headings, lists, links and styles then stay.

```tsx
ai({ complete, format: 'html' });
```

## Your server

Never put a model's key in the page. On your server, check who is asking, limit how often and how
much, pass `instruction` and `text` to your model, and return its text only.

## Options

| Option     | What it sets                                                                                            |
| ---------- | ------------------------------------------------------------------------------------------------------- |
| `complete` | required: `({ instruction, text, signal }) => Promise<string>`, or an async generator of its pieces     |
| `format`   | `'text'` (default) or `'html'`, what your model reads and writes                                        |
| `actions`  | your list of `{ id, label, instruction, append }` in place of the usual                                 |
| `toHtml`   | how a plain answer is read; `markdownToHtml` of [Markdown](./markdown.md) if your model writes Markdown |

The words that are sent leave the reader's browser for your server and your model. Say so where
your privacy rules ask for it.
