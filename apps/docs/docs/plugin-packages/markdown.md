---
slug: /markdown
title: Markdown
description: 'Import and export Markdown in the Lipikit rich text editor: paste Markdown, open .md files, copy or download as Markdown.'
keywords: [markdown editor, WYSIWYG markdown, HTML to Markdown]
---

`@lipikit/plugin-markdown` brings Markdown in and out.

Try it, and copy the code: [demo](/demos/plugins/markdown).

```bash
npm install @lipikit/plugin-markdown
```

```tsx
import { markdown } from '@lipikit/plugin-markdown';
import { LipikitEditor } from '@lipikit/react';

const plugins = [markdown()];

export const Write = () => <LipikitEditor plugins={plugins} />;
```

The **Markdown** tool in the `+` menu inserts Markdown text, opens a `.md` file, and copies or
downloads the text as Markdown. Plain text that is clearly Markdown is formatted as it is pasted;
ordinary text is left as it is. `markdown({ paste: false })` turns that off, and `fileName` names
the download.

Headings, emphasis, links, pictures, lists, checklists, quotes, tables, code blocks and dividers
go both ways. Footnotes do too, and formulas when the [math plugin](./math.md) is added.

## What Markdown can't say

Colours, fonts, sizes and alignment are left out of the export. Underline, subscript, superscript
and collapsible sections stay as the HTML that Markdown allows.

## The converters alone

```ts
import { htmlToMarkdown, markdownToHtml } from '@lipikit/plugin-markdown';

const text = htmlToMarkdown(html);
const page = markdownToHtml(text, { footnotes: true, math: true });
```

`markdownToHtml` keeps HTML written inside the Markdown, so
[sanitize](../guides/saving-and-showing.md) its result before you show it.
