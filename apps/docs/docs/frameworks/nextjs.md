---
title: Next.js
description: 'Add the Lipikit rich text editor to Next.js, with the App Router, server rendering and safe HTML on the server.'
keywords: [Next.js rich text editor, Next.js WYSIWYG, Lipikit Next.js]
---

The editor runs in the browser. On the server it renders its `fallback`, so it works with server
rendering without `dynamic(..., { ssr: false })`.

In the App Router, pass functions such as adapters and `onChange` from a client component:

```tsx title="app/write/editor.tsx"
'use client';

import { LipikitEditor } from 'lipikit';

export function Editor({ initial }: { initial: string }) {
  return <LipikitEditor name="body" defaultValue={initial} fallback={<p>Loading…</p>} />;
}
```

```tsx title="app/write/page.tsx"
import { sanitize } from 'lipikit/server';
import 'lipikit/styles.css';

import { Editor } from './editor';

export default function Page() {
  async function publish(form: FormData) {
    'use server';
    const html = sanitize(String(form.get('body')));
    // store `html`
  }

  return (
    <form action={publish}>
      <Editor initial="<p>Hello</p>" />
      <button>Publish</button>
    </form>
  );
}
```

[`examples/next`](https://github.com/almamun2b/lipikit/tree/main/examples/next) is a whole app: it also has an upload
route, a block of its own and the rule for that block on the server.

For pages that only show text, import the small `lipikit/content.css` instead of the editor styles.
