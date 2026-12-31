---
slug: /comments
title: Comments
description: 'Comments and review threads on selected text in the Lipikit rich text editor, saved through your own API.'
keywords: [rich text editor comments, annotations, review]
---

`@lipikit/plugin-comments` lets people comment on words, reply, resolve and delete, in a list
beside the text.

Try it, and copy the code: [demo](/demos/plugins/comments).

```bash
npm install @lipikit/plugin-comments
```

```tsx
import { comments } from '@lipikit/plugin-comments';
import { LipikitEditor } from '@lipikit/react';

const plugins = [comments({ store, user: { name: 'Ana' } })];

export const Write = () => <LipikitEditor plugins={plugins} />;
```

The `+` menu gets **Comment** (also `Mod+Alt+M`), **Comments** and **Show resolved comments**. To
put them on your own toolbar, name them `comment`, `comments` and `resolvedComments`.

## Keeping the threads

A `store` is how the threads reach your database. Without one they last as long as the page.

```ts
import type { CommentStore } from '@lipikit/core';

const api = (path: string, method: string, body?: unknown) =>
  fetch(`/api/comments${path}`, { method, body: JSON.stringify(body) }).then((response) => {
    if (!response.ok) throw new Error(response.statusText);
    return response;
  });

export const store: CommentStore = {
  list: () => api('', 'GET').then((response) => response.json()),
  create: async (thread) => void (await api('', 'POST', thread)),
  reply: async (id, comment) => void (await api(`/${id}/replies`, 'POST', comment)),
  setResolved: async (id, resolved) => void (await api(`/${id}`, 'PATCH', { resolved })),
  remove: async (id) => void (await api(`/${id}`, 'DELETE')),
};
```

A failed request is reported to the writer: a comment that could not be kept leaves no mark, and its
words are given back to try again. Add `subscribe(onChange)` to the store to show what
others write without a reload. When [collaborating](./collaboration.md),
`sharedCommentStore(document)` keeps the threads with the text.

**Check on your server who is asking.** The author name and the buttons in the page are only what
the page shows; your API decides who may add, resolve or delete.

## Commenting without changing the text

With `whileReadOnly: true`, people who may only read (`editable={false}`) can select words and
comment on them. The toolbar then shows the comment tools alone.

```tsx
const review = [comments({ store, user, whileReadOnly: true })];

<LipikitEditor editable={false} plugins={review} value={html} onChange={saveMarks} />;
```

The comment's mark changes the HTML, so `onChange` is called. On your server, accept from a reader
only a text that differs in its comment marks.

## In the saved text

The commented words are stored as `<span class="comment" data-comment="…">`. The
[sanitizer](../guides/saving-and-showing.md) keeps them, so the threads still point at their words when the
text is edited again. Published pages show them as ordinary text;
[`publishable`](../guides/saving-and-showing.md#before-it-is-public) takes the marks out. Save the text after a comment is
added, so that its mark is kept.
