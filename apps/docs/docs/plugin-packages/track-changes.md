---
slug: /track-changes
title: Track changes
description: 'Suggestion mode in the Lipikit rich text editor: added and removed text is marked with its author, to be accepted or rejected, and saved to Word as tracked changes.'
keywords: [track changes editor, suggestion mode, redline, document review]
---

`@lipikit/plugin-track-changes` keeps what a writer adds and removes beside the text until someone
accepts or rejects it.

Try it, and copy the code: [demo](/demos/plugins/track-changes).

```bash
npm install @lipikit/plugin-track-changes
```

```tsx
import { trackChanges } from '@lipikit/plugin-track-changes';
import { LipikitEditor } from '@lipikit/react';

const plugins = [trackChanges({ user: { name: 'Ana' } })];

export const Write = () => <LipikitEditor plugins={plugins} />;
```

The `+` menu gets **Suggest changes** (also `Mod+Alt+E`), **Next change**, **Accept change**,
**Reject change**, **Accept all changes** and **Reject all changes**. To put them on your own
toolbar, name them `suggesting`, `nextChange`, `acceptChange`, `rejectChange`, `acceptAllChanges`
and `rejectAllChanges`.

| Option       | What it sets                                                          |
| ------------ | --------------------------------------------------------------------- |
| `user`       | `{ name }` kept with each change                                      |
| `enabled`    | `true` tracks from the start                                          |
| `canResolve` | `false` leaves out accept and reject, for people who may only suggest |

`canResolve` changes only what the page offers. Decide on your server who may save an accepted
text.

## What is tracked

Added, removed and replaced text, and changes of formatting such as bold, italic or colour.

**Not tracked**, and applied at once: splitting and joining paragraphs, turning a paragraph into a
heading or a list, table rows and columns, and adding or removing blocks without text, such as
pictures. Loading or replacing the whole text (`setContent`, the source view, opening a file) is
not tracked either.

## In the saved text

Changes are stored as `<ins data-change>` and `<del data-change>`, which the
[sanitizer](../guides/saving-and-showing.md) keeps, so the removed words are in the HTML. **Accept or reject
them before publishing**, pass the HTML through
[`publishable`](../guides/saving-and-showing.md#before-it-is-public), or publish the accepted reading of the
saved JSON:

```ts
import { acceptedDoc, originalDoc } from '@lipikit/plugin-track-changes';

const published = acceptedDoc(savedJson);
const before = originalDoc(savedJson);
```

A [Word download](./word.md) keeps them as Word's tracked changes. A
[Markdown export](./markdown.md) reads as if they were accepted.
