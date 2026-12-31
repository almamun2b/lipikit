---
slug: /word
title: Word documents (.docx)
description: 'Open .docx files and download Word documents from the Lipikit rich text editor, in the browser or on your server, with no conversion service.'
keywords: [docx editor, Word document editor, HTML to docx, docx export, docx import]
---

`@lipikit/plugin-docx` opens Word files in the editor and makes Word files from it, in the browser.
No file is sent to a service.

Try it, and copy the code: [demo](/demos/plugins/word).

```bash
npm install @lipikit/plugin-docx
```

```tsx
import { word } from '@lipikit/plugin-docx';
import { LipikitEditor } from '@lipikit/react';

const plugins = [word({ size: 'A4', footer: '{page} / {pages}', fileName: 'report.docx' })];

export const Write = () => <LipikitEditor plugins={plugins} />;
```

The **Word** tool in the `+` menu has **Open a Word file** and **Download as Word**. The parts that
read and write are loaded only when first used.

## What is written

Headings, paragraphs with alignment, indent and line height; bold, italic, underline, strike,
code, colours, fonts and sizes; links; bulleted, numbered and checklists; quotes, callouts and
code blocks; tables with merged cells; pictures with captions; footnotes; page breaks; the paper
size, margins, header, footer and page numbers.

- Formulas are written as their LaTeX source.
- Videos and sounds become links.
- Bengali and Greek list numbers become 1, 2, 3.
- A table of contents is written as plain lines.
- A picture on another site is included only if that site allows your page to fetch it (CORS);
  otherwise it becomes a link. `fetchImage` lets you get it your own way.
- The site's named colours are written in their light-theme shades. Change them with
  `colors: { 'ink-red': '#c00000' }`.

## What is read

Headings, emphasis, underline, strike, links, lists, tables, pictures, quotes, footnotes and page
breaks. Colours, fonts, sizes, alignment and the layout of the page are not read, so a file does
not come back exactly as it was. Opening a file replaces the text; undo brings it back.

Pictures from a file are uploaded like pasted ones, with your [media adapter](../guides/media.md).

## Other options

| Option                          | What it sets                                                                                                      |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `size`, `orientation`, `margin` | the paper, as in [pages](./pages.md)                                                                              |
| `header`, `footer`              | text on every page; `{page}` and `{pages}` are numbers                                                            |
| `title`                         | the title in the file's properties                                                                                |
| `dir`                           | the direction of blocks that have none of their own: `'rtl'` or `'ltr'`. A download follows the editor            |
| `styleMap`                      | more [mammoth style rules](https://github.com/mwilliamson/mammoth.js#writing-style-maps) for your own Word styles |

## On a server

```ts
import { toDocx } from '@lipikit/plugin-docx/export';

const blob = await toDocx(savedJson, { fetchImage });
```

`savedJson` is the editor's `getJSON()`. Reading a file (`@lipikit/plugin-docx/import`) needs a
`DOMParser`, so it is for the browser unless you give Node one.
