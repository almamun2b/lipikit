---
slug: /collaboration
title: Real-time collaboration
description: 'Several people editing one document at once in the Lipikit rich text editor, with Yjs, shared cursors and your own server.'
keywords: [collaborative rich text editor, real-time editing, Yjs, CRDT, multiplayer editor]
---

`@lipikit/plugin-collaboration` lets several people write one text at the same time, with each
other's cursors. It is built on [Yjs](https://yjs.dev). The server is yours to choose:
[y-websocket](https://github.com/yjs/y-websocket), [Hocuspocus](https://tiptap.dev/hocuspocus),
y-webrtc or any other Yjs provider.

Try it, and copy the code: [demo](/demos/plugins/collaboration).

```bash
npm install @lipikit/plugin-collaboration yjs y-protocols
```

```tsx
import { collaboration } from '@lipikit/plugin-collaboration';
import { LipikitEditor } from '@lipikit/react';
import { useState } from 'react';
import { WebsocketProvider } from 'y-websocket';
import * as Y from 'yjs';

function connect(room: string, name: string) {
  const shared = new Y.Doc();
  const provider = new WebsocketProvider('wss://your.server', room, shared);
  return [collaboration({ document: shared, provider, user: { name } })];
}

export function Write() {
  const [plugins] = useState(() => connect('article-42', 'Ana'));
  return <LipikitEditor plugins={plugins} />;
}
```

## What changes when a text is shared

- The text comes from the shared document. `value` and `defaultValue` are not used; read the text
  with `onChange`.
- To start a new document with some text, give `initialContent`. It is added once, after the
  provider has synced. If many people may open a new document at the same moment, fill it on your
  server instead.
- Undo takes back only your own changes.
- Autosave drafts are off: the shared document is the saved text.
- A file someone else is still uploading is theirs to send, and is not in your saved text until
  they have.

## Who is here

With a provider, the line under the text shows the people who have the document open and, when the
provider reports it, whether you are connected. Place it yourself with `people` in
[`statusBar`](../guides/writing-tools.md#the-status-line); `statusBar={false}` hides the whole line.

## Options

| Option           | What it is                                                  |
| ---------------- | ----------------------------------------------------------- |
| `document`       | the `Y.Doc`                                                 |
| `provider`       | carries the changes; with `awareness` it also shows cursors |
| `field`          | the name of this text in the document (default `content`)   |
| `user`           | `{ name, color }` for your cursor; `color` as `#rrggbb`     |
| `initialContent` | the text of a new document                                  |

**Who may open a room is your server's decision.** Check it where the provider connects.

## Trying it without a server

```ts
import { tabsProvider } from '@lipikit/plugin-collaboration/tabs';

const provider = tabsProvider(shared, 'demo');
```

It shares the document between tabs of one browser.

## Comments that are shared too

```ts
import { sharedCommentStore } from '@lipikit/plugin-collaboration';
import { comments } from '@lipikit/plugin-comments';

comments({ store: sharedCommentStore(shared), user: { name: 'Ana' } });
```
