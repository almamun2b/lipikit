---
title: Next.js
---

The editor runs in the browser. On the server it renders its `fallback`, so it works with server
rendering without `dynamic(..., { ssr: false })`.

In the App Router, pass functions such as adapters and `onChange` from a client component:

```tsx title="app/write/editor.tsx"
'use client';

import { KolomEditor } from 'kolom';

export function Editor({ initial }: { initial: string }) {
  return <KolomEditor name="body" defaultValue={initial} fallback={<p>Loading…</p>} />;
}
```

```tsx title="app/write/page.tsx"
import { sanitize } from 'kolom/server';
import 'kolom/styles.css';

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

For pages that only show text, import the small `kolom/content.css` instead of the editor styles.
