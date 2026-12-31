---
slug: /pages
title: Pages, printing and PDF
description: 'Page breaks, a page view, and printing or PDF export with A4 or Letter paper, margins, header and footer in the Lipikit rich text editor.'
keywords: [document editor, print rich text, HTML to PDF editor, page break]
---

`@lipikit/plugin-pages` treats the text as a document for paper.

Try it, and copy the code: [demo](/demos/plugins/pages).

```bash
npm install @lipikit/plugin-pages
```

```tsx
import { pages } from '@lipikit/plugin-pages';
import { LipikitEditor } from '@lipikit/react';

const plugins = [
  pages({
    size: 'A4',
    margin: 20,
    header: 'Annual report',
    footer: '{page} / {pages}',
  }),
];

export const Write = () => <LipikitEditor plugins={plugins} />;
```

The `+` menu gets **Page break**, **Page view** and **Print or save as PDF**. To put them on your
own toolbar, name them `pageBreak`, `pageView` and `print`.

| Option        | What it sets                                                                |
| ------------- | --------------------------------------------------------------------------- |
| `size`        | `A4` (default), `A5`, `Letter`, `Legal`, or `{ width, height }` in mm       |
| `orientation` | `portrait` (default) or `landscape`                                         |
| `margin`      | millimetres, one number or `{ top, right, bottom, left }`; default 20       |
| `header`      | text at the top of each printed page                                        |
| `footer`      | text at the bottom; `{page}` and `{pages}` are the page numbers             |
| `view`        | `true` opens the editor in page view                                        |
| `title`       | the name a saved PDF gets                                                   |
| `render`      | changes the HTML before printing, such as `renderMath` of [math](./math.md) |

## Printing and PDF

Printing opens the browser's print window with the text alone, in the styles of your page. Choose
**Save as PDF** there to get a PDF. Nothing is sent to a server.

The browser draws headers, footers and page numbers. Chrome and Edge 131 or newer do; browsers
without CSS page margin boxes print without them.

## What the page view shows

The page view shows the width and margins of the paper, and a line about where each page will end.
It is a guide: the printer decides the real breaks, and fonts and printer settings can move them.
Add a page break where a page must end.

## From your server

The same CSS works with a headless browser:

```ts
import { pageCss, printPage } from '@lipikit/plugin-pages';

const css = pageCss({ size: 'Letter', footer: '{page}' });
```

`pageCss` returns the CSS to add to your own HTML page. `printPage` builds a whole page and needs a
`document` to take styles from, so it is for the browser.

Page breaks are stored as `<div class="page-break"></div>`, which the
[sanitizer](../guides/saving-and-showing.md) lets through.
