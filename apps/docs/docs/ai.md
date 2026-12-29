---
title: AI writing assistant
description: 'Add an AI assistant to the Lipikit rich text editor with your own model: improve, fix grammar, shorten, translate and continue writing.'
keywords: [AI rich text editor, AI writing assistant, LLM editor]
---

`@lipikit/plugin-ai` adds a writing assistant that asks **your** model. The editor calls a function
you write; you call your server; your server holds the key.

```bash
npm install @lipikit/plugin-ai
```

```tsx
import { ai } from '@lipikit/plugin-ai';
import { LipikitEditor } from '@lipikit/react';

const plugins = [
  ai({
    complete: async ({ instruction, text, signal }) => {
      const response = await fetch('/api/write', {
        method: 'POST',
        body: JSON.stringify({ instruction, text }),
        signal,
      });
      if (!response.ok) throw new Error(response.statusText);
      return response.text();
    },
  }),
];

export const Write = () => <LipikitEditor plugins={plugins} />;
```

**AI assistant** in the `+` menu (also the `/` menu and `Mod+J`) improves, fixes, shortens,
lengthens, summarizes, continues and translates, or takes an instruction of your own. It works on
the selected words, or on all of the text when nothing is selected. The answer is shown first, to
be changed, used or dropped. Undo brings the old text back.

## Your server

Never put a model's key in the page. On your server, check who is asking, limit how often and how
much, pass `instruction` and `text` to your model, and return its text only.

## Options

| Option     | What it sets                                                                                        |
| ---------- | --------------------------------------------------------------------------------------------------- |
| `complete` | required: `({ instruction, text, signal }) => Promise<string>`                                      |
| `actions`  | your list of `{ id, label, instruction, append }` in place of the usual                             |
| `toHtml`   | how the answer is read; `markdownToHtml` of [Markdown](./markdown.md) if your model writes Markdown |

The words that are sent leave the reader's browser for your server and your model. Say so where
your privacy rules ask for it.
