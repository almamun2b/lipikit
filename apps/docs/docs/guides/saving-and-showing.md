---
slug: /saving-and-showing
title: Saving and showing text
description: 'Save the editor HTML safely: sanitize it on your server, add heading ids, count reading time and style the published page.'
keywords: [sanitize HTML, XSS protection, save rich text]
---

:::danger Never trust the browser
Clean the HTML on your server before you store or show it. A request can carry any HTML, whatever
the editor would have written.
:::

The whole picture, with a Content Security Policy and uploads, is in [Security](./security.md).

## Clean it

```ts
import { createSanitizer } from 'lipikit/server';

import { content } from './content';

const sanitize = createSanitizer({ content }); // the same rules as the editor

const html = sanitize(request.body.html);
```

`sanitize` from `lipikit/server` uses the default rules. To keep the markup of your own plugins:

```ts
const sanitize = createSanitizer({
  content,
  extend: (options) => ({
    ...options,
    allowedAttributes: { ...options.allowedAttributes, p: ['data-signature'] },
  }),
});
```

## Before it is public

The saved text of an editor with [suggestions](../plugin-packages/track-changes.md) or [comments](../plugin-packages/comments.md) also
holds the removed words, the names of their authors and the comment marks. `publishable` gives the
text without them: suggestions as if they were accepted, commented words as ordinary text.

```ts
import { publishable } from 'lipikit/server';

const stored = sanitize(request.body.html); // keep this one for editing
const shown = publishable(stored); // send this one to readers
```

## Show it

```tsx
import { highlightCode, withHeadingIds, wrapTables } from 'lipikit/server';
import 'lipikit/content.css';

const { html, headings } = withHeadingIds(post.body, { levels: [2, 3] });
const body = wrapTables(highlightCode(html));

<article className="lipikit-content" dangerouslySetInnerHTML={{ __html: body }} />;
```

| Helper                          | What it does                                              |
| ------------------------------- | --------------------------------------------------------- |
| `publishable(html)`             | leaves out suggestions, their authors and comment marks   |
| `highlightCode(html)`           | colours code blocks as the editor does                    |
| `withHeadingIds(html, options)` | gives headings ids and lists them for a table of contents |
| `wrapTables(html, label)`       | lets a wide table scroll on a phone                       |
| `htmlToText(html)`              | plain text, for search and summaries                      |
| `readingMinutes(text, wpm)`     | whole minutes, at least 1                                 |
| `resizeMedia(html, src, size)`  | new proportions after a file was replaced                 |

All of them expect HTML that has been cleaned.

## HTML or JSON?

Both work as `value`. HTML can be shown as it is; JSON is easier to process. `onChange` gives the
first, `onChangeJSON` the second.
